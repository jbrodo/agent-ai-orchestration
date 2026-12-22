import re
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
        for name in ("style.css","academy.css","observability.css","story.css","resilience.css","arena.css","telemetry.css"):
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

    def test_telemetry_has_local_assets(self):
        code=(ROOT/"telemetry.mjs").read_text().replace("http://www.w3.org/2000/svg","")
        for marker in ("document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
            self.assertNotIn(marker,code)
        self.assertIn("connect-src 'self'",(ROOT/"telemetry.html").read_text())

    def test_every_page_is_locked_to_own_origin(self):
        for html in ROOT.glob("*.html"):
            page=html.read_text(encoding="utf-8")
            with self.subTest(page=html.name):
                self.assertIn("default-src 'self'",page)
                self.assertIn('name="referrer" content="no-referrer"',page)
                self.assertIn('href="privacy.html"',page)
                self.assertRegex(page,r'<body class="academy[ "]')

    def test_no_browser_storage_in_site_code(self):
        # The privacy page states that nothing is stored: update it before relaxing this.
        markers=("document.cookie","cookieStore","localStorage","sessionStorage","indexedDB","sendBeacon","serviceWorker")
        for code in [*ROOT.glob("*.js"),*ROOT.glob("*.mjs"),*(ROOT/"vendor").glob("*.js")]:
            source=code.read_text(encoding="utf-8")
            for marker in markers:
                with self.subTest(file=code.name,marker=marker):
                    self.assertNotIn(marker,source)

    def test_styles_stay_local_and_scoped(self):
        for sheet in ROOT.glob("*.css"):
            css=re.sub(r"/\*.*?\*/","",sheet.read_text(encoding="utf-8"),flags=re.S)
            with self.subTest(sheet=sheet.name):
                for marker in ("@import","url(","@font-face"):
                    self.assertNotIn(marker,css)
                if sheet.name=="style.css":
                    continue  # shared base: the only sheet allowed to style bare elements
                css=re.sub(r"@keyframes\s+[\w-]+\s*\{(?:[^{}]*\{[^}]*\})*\s*\}","",css)
                css=re.sub(r"@media[^{]*\{","",css)
                for group in re.findall(r"([^{}]+)\{",css):
                    for selector in re.split(r",(?![^(]*\))",group):
                        self.assertRegex(selector.strip(),r"^[.#]")

    def test_organization_has_no_network_or_storage(self):
        for name in ("organization.mjs","organization-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_memory_has_no_network_or_storage(self):
        for name in ("memory.mjs","memory-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_security_has_no_network_or_storage(self):
        for name in ("security.mjs","security-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_evaluation_has_no_network_or_storage(self):
        for name in ("evaluation.mjs","evaluation-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_cost_has_no_network_or_storage(self):
        for name in ("cost.mjs","cost-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8").replace("http://www.w3.org/2000/svg","")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_rag_has_no_network_or_storage(self):
        for name in ("rag.mjs","rag-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_builder_has_no_network_or_storage(self):
        for name in ("builder.mjs","builder-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8").replace("http://www.w3.org/2000/svg","")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)

    def test_learning_has_no_network_or_storage(self):
        for name in ("learning.mjs","learning-model.mjs"):
            code=(ROOT/name).read_text(encoding="utf-8")
            for marker in ("fetch(","XMLHttpRequest","WebSocket","document.cookie","localStorage","sessionStorage","sendBeacon","https://","http://"):
                self.assertNotIn(marker,code)
