"""Check responsive image references without downloading third-party assets."""

import json
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


class Images(HTMLParser):
    def __init__(self, page):
        super().__init__()
        self.paths = set()
        self.originals = []
        self.thumbnails = []
        self.feed((ROOT / page).read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag not in ("source", "img"):
            return
        if "data-fallback-src" in attrs:
            self.originals.append(attrs["data-fallback-src"])
        if "tile-" in (attrs.get("srcset") or attrs.get("data-srcset", "")):
            self.thumbnails.append(attrs)
        for key in ("src", "srcset", "data-srcset", "data-fallback-src"):
            for candidate in attrs.get(key, "").split(","):
                if candidate.strip().startswith("/"):
                    self.paths.add(urlsplit(candidate.split()[0]).path)


class SiteAssets(unittest.TestCase):
    def test_carousel_and_gallery(self):
        home = Images("index.html")
        gallery = Images("photographs/index.html")
        photos = json.loads((ROOT / "photographs/photos.json").read_text())
        self.assertEqual(home.originals, [photo["fallback"] for photo in photos])
        self.assertEqual(len(gallery.thumbnails), len(photos))
        for photo in photos:
            self.assertIn(photo["src"], home.paths)
        for path in home.paths | gallery.paths:
            with self.subTest(path=path):
                self.assertTrue((ROOT / path.lstrip("/")).is_file())

    def test_gallery_defers_offscreen_requests(self):
        thumbnails = Images("photographs/index.html").thumbnails
        self.assertEqual(sum("srcset" in img for img in thumbnails), 2)
        for img in thumbnails[2:]:
            self.assertIn("data-srcset", img)
            self.assertNotIn("src", img)
