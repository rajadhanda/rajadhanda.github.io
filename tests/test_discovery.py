"""Validate search metadata in server-rendered HTML, without a JS runtime."""

import json
import unittest
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://rajadhanda.me/"
PRIVATE = {"paddock/"}


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.tags = []
        self.graph = []
        self.in_schema = False
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.tags.append((tag, attrs))
        self.in_schema = tag == "script" and attrs.get("type") == "application/ld+json"

    def handle_data(self, data):
        if self.in_schema:
            self.graph.extend(json.loads(data)["@graph"])

    def handle_endtag(self, tag):
        self.in_schema = False

    def find(self, tag, **attrs):
        return [a for t, a in self.tags if t == tag and attrs.items() <= a.items()]


class Discovery(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {
            BASE + p.relative_to(ROOT).as_posix().removesuffix("index.html"):
                Page(p.read_text(encoding="utf-8"))
            for p in ROOT.rglob("*.html")
            if not any(part.startswith(".") or part == "node_modules"
                       for part in p.relative_to(ROOT).parts)
        }
        cls.public = set(cls.pages) - {BASE + route for route in PRIVATE}

    def test_sitemap(self):
        sitemap = ET.parse(ROOT / "sitemap.xml")
        self.assertEqual({loc.text for loc in sitemap.findall("*/{*}loc")}, self.public)
        for loc in sitemap.findall(".//{http://www.google.com/schemas/sitemap-image/1.1}loc"):
            self.assertTrue((ROOT / urlsplit(loc.text).path.lstrip("/")).is_file())
        self.assertIn("Sitemap: " + BASE + "sitemap.xml", (ROOT / "robots.txt").read_text())

    def test_metadata(self):
        for url, page in self.pages.items():
            with self.subTest(url=url):
                if page.find("button", id="themeToggle"):
                    self.assertTrue(any(a.get("src", "").split("?")[0] == "/assets/js/site.js"
                                        for a in page.find("script")))
                self.assertEqual(len(page.find("main")), 1)
                robots = page.find("meta", name="robots")
                self.assertEqual(any("noindex" in m["content"] for m in robots), url not in self.public)
                if url not in self.public:
                    continue
                self.assertEqual([a["href"] for a in page.find("link", rel="canonical")], [url])
                self.assertEqual(page.graph[0]["url"], url)
                self.assertEqual(page.find("meta", name="description")[0]["content"],
                                 page.graph[0]["description"])

    def test_homepage_profile(self):
        home = self.pages[BASE]
        person = home.graph[0]["mainEntity"]
        self.assertIn(person["worksFor"]["name"], home.graph[0]["description"])
        self.assertIn(person["jobTitle"], home.graph[0]["description"])
        for work in home.graph:
            if "creator" in work:
                self.assertEqual(work["creator"]["@id"], person["@id"])
                self.assertTrue(home.find("a", href=work["url"]))
        projects = self.pages[BASE + "projects/"].graph[0]
        self.assertEqual(projects["mainEntity"]["creator"]["@id"], person["@id"])
        self.assertIn(projects["mainEntity"]["@id"], [node["@id"] for node in home.graph if "@id" in node])

    def test_x_profile_and_card_attribution(self):
        home = self.pages[BASE]
        profile = "https://x.com/rajadhanda1"
        self.assertTrue(home.find("a", href=profile))
        self.assertIn(profile, home.graph[0]["mainEntity"]["sameAs"])
        for url in self.public:
            with self.subTest(url=url):
                for field in ("twitter:site", "twitter:creator"):
                    tags = self.pages[url].find("meta", name=field)
                    self.assertEqual([tag["content"] for tag in tags], ["@rajadhanda1"])

    def test_reachable_from_home(self):
        reached = {BASE}
        pending = [BASE]
        while pending:
            current = pending.pop()
            for a in self.pages[current].find("a"):
                link = urljoin(current, a.get("href", ""))
                if link in self.public and link not in reached:
                    reached.add(link)
                    pending.append(link)
        # Legacy indexes still serve bookmarks and remain in the sitemap.
        self.assertEqual(self.public - reached, {BASE + "blog/", BASE + "projects/"})

    def test_feed(self):
        entries = ET.parse(ROOT / "feed.xml").findall("{*}entry")
        posts = {url for url in self.public if self.pages[url].graph[0]["@type"] == "BlogPosting"}
        self.assertEqual({entry.findtext("{*}id") for entry in entries}, posts)
        for url in posts:
            self.assertTrue(self.pages[BASE].find("a", href=urlsplit(url).path))
            post = self.pages[url].graph[0]
            self.assertEqual(post["author"]["url"], BASE)
            self.assertTrue(self.pages[url].find("time", datetime=post["datePublished"]))
