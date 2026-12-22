"""Static regression checks for all pages in the GitHub Pages site."""
import unittest
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1] / "docs"
LEGAL = {"privacy.html", "licenses.html"}
PAGES = {p.name for p in ROOT.glob("*.html")}

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.nav = None
        self.links = []
        self.ids = set()
        self.meta = {}
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "nav":
            self.nav = a.get("aria-label")
        if tag == "a" and "href" in a:
            self.links.append((self.nav, a))
        if tag == "meta":
            self.meta[a.get("name") or a.get("http-equiv")] = a.get("content")

    def handle_endtag(self, tag):
        if tag == "nav":
            self.nav = None

def destination(href, origin):
    parts = urlsplit(href)
    path = unquote(parts.path)
    target = ROOT / path if path else ROOT / origin
    if target.is_dir():
        target = target / "index.html"
    return target, unquote(parts.fragment)

class NavigationTests(unittest.TestCase):
    def test_same_menu_on_every_page(self):
        expected = None
        for name in sorted(PAGES):
            page = Page(ROOT / name)
            menu = [a for nav, a in page.links if nav == "Navigazione principale"]
            with self.subTest(page=name):
                self.assertTrue(menu)
                hrefs = [a["href"] for a in menu]
                if expected is None:
                    expected = hrefs
                self.assertEqual(expected, hrefs)
                internal = {destination(h, name)[0].name for h in hrefs if not urlsplit(h).netloc}
                self.assertEqual(PAGES - LEGAL, internal)
                self.assertEqual(len(internal) + 1, len(hrefs))
                footer = [a for nav, a in page.links if nav == "Informazioni legali"]
                self.assertEqual(LEGAL, {a["href"] for a in footer})
                active = [a for a in menu + footer if a.get("aria-current") == "page"]
                self.assertEqual(1, len(active))
                self.assertEqual(name, destination(active[0]["href"], name)[0].name)

    def test_all_static_local_links_and_fragments(self):
        for name in sorted(PAGES):
            page = Page(ROOT / name)
            for _, a in page.links:
                h = a["href"]
                if urlsplit(h).scheme or urlsplit(h).netloc:
                    continue
                target, fragment = destination(h, name)
                with self.subTest(page=name, href=h):
                    self.assertTrue(target.is_file(), str(target))
                    if fragment and target.suffix == ".html":
                        self.assertIn(fragment, Page(target).ids)

    def test_skip_link_on_every_page(self):
        for name in sorted(PAGES):
            page = Page(ROOT / name)
            skip = [a for _, a in page.links if a.get("class") == "skip"]
            with self.subTest(page=name):
                self.assertEqual(1, len(skip))
                self.assertIn(urlsplit(skip[0]["href"]).fragment, page.ids)

    def test_privacy_meta_on_every_page(self):
        for name in sorted(PAGES):
            page = Page(ROOT / name)
            with self.subTest(page=name):
                self.assertEqual("no-referrer", page.meta["referrer"])
                csp = dict((part.strip().split()[0], part.strip().split()[1:]) for part in page.meta["Content-Security-Policy"].split(";") if part.strip())
                for key in ("default-src", "script-src", "style-src", "connect-src", "font-src"):
                    self.assertEqual(["'self'"], csp[key])
                for key in ("object-src", "base-uri", "form-action"):
                    self.assertEqual(["'none'"], csp[key])
