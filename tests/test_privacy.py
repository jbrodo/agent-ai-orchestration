import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parents[1]/"docs"

class Resources(HTMLParser):
    def __init__(self):
        super().__init__()
        self.resources=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag in {"script","img","iframe","embed","audio","video","source","track"} and a.get("src"):
            self.resources.append(a["src"])
        if tag=="link" and a.get("href"):
            self.resources.append(a["href"])

class PrivacyTests(unittest.TestCase):
    def test_local_resources(self):
        for html in ROOT.glob("*.html"):
            parser=Resources()
            parser.feed(html.read_text(encoding="utf-8"))
            for resource in parser.resources:
                self.assertFalse(urlparse(resource).scheme,resource)
                self.assertFalse(resource.startswith("//"),resource)
                self.assertTrue((html.parent/urlparse(resource).path).is_file(),resource)

    def test_viewer_does_not_declare_tracking(self):
        code=(ROOT/"app.js").read_text(encoding="utf-8")
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
            # SVG namespace is a string identifier, not a network request.
            self.assertNotIn(marker,code.replace("http://www.w3.org/2000/svg",""))
        self.assertIn("connect-src 'self'",(ROOT/"index.html").read_text())
        for name in ("style.css","academy.css","observability.css","story.css","resilience.css","arena.css"):
            css=(ROOT/name).read_text()
            self.assertNotIn("@import",css)
            self.assertNotIn("url(",css)
        inspector=(ROOT.parent/"frontend/src/inspector.jsx").read_text()
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","fetch(","https://","http://"):
            self.assertNotIn(marker,inspector)
        self.assertTrue((ROOT/"vendor/inspector.bundle.js").is_file())
        self.assertTrue((ROOT/"vendor/LICENSE-inspector.txt").is_file())
        observability=(ROOT.parent/"frontend/src/observability.jsx").read_text()
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
            self.assertNotIn(marker,observability)
        self.assertTrue((ROOT/"vendor/observability.bundle.js").is_file())
        self.assertTrue((ROOT/"vendor/LICENSE-observability.txt").is_file())

    def test_story_has_local_assets(self):
        code=(ROOT/"story.mjs").read_text().replace("http://www.w3.org/2000/svg","")
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
            self.assertNotIn(marker,code)
        self.assertIn("connect-src 'self'",(ROOT/"story.html").read_text())
        self.assertTrue((ROOT/"vendor/LICENSE-kokonut.txt").is_file())

    def test_resilience_has_local_assets(self):
        code=(ROOT/"resilience.mjs").read_text().replace("http://www.w3.org/2000/svg","")
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","fetch(","https://","http://"):
            self.assertNotIn(marker,code)
        self.assertIn("connect-src 'self'",(ROOT/"resilience.html").read_text())

    def test_arena_has_local_assets(self):
        code=(ROOT/"arena.mjs").read_text().replace("http://www.w3.org/2000/svg","").replace("https://github.com/jbrodo/agent-ai-orchestration/blob/main/","")
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
            self.assertNotIn(marker,code)
        self.assertIn("connect-src 'self'",(ROOT/"frameworks.html").read_text())
