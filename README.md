# rajadhanda.me

Raja Dhanda’s personal website: projects, photographs, writing, and Substack notes.

## Run locally

No build step or dependencies are required. From the repository root:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. GitHub Pages deploys the `main` branch.

## Homepage

The Sunday Edition design uses the existing cream palette and serif typography,
with Daylight and Midnight modes, interactive social bubbles beside the name,
and a pointer-following EyesOff feature at the centre. The introduction uses the
existing portrait and original bio. The framed camera-roll carousel cycles through all 29 gallery photographs every
six seconds. It pauses on hover, keyboard focus, when out of view,
and when the page is hidden. Previous and next buttons appear beside
the frame on hover or focus. The arrows are also visible on mobile.
Arrow keys and touch swipes provide manual navigation. Clicking a photo opens
the full Photographs page.
Each frame follows the photograph’s original proportions. Reduced-motion users
start with autoplay paused.

`assets/css/edition.css` and `assets/js/edition.js` power the homepage. Existing
content pages continue to use `assets/css/site.css` and `assets/js/site.js`.
The carousel covers the complete gallery listed in `photographs/photos.json`.
Responsive AVIF and WebP carousel previews and square WebP thumbnails live
in `assets/images/previews/`. To regenerate them, install sharp 0.34 locally
(`npm install --no-save --package-lock=false sharp@0.34.5`) and run
`node scripts/photo-previews.mjs`. This is optional for serving the site.
Originals remain in `photographs/images/`. The lightbox uses Cloudinary.

## Article pages

The homepage and content pages use `assets/js/site.js` for the theme button.
Keep the small theme initializer inline so the saved theme applies before paint.

The two published articles share `assets/css/article.css`. All three article
pages use `assets/js/article.js` for reading progress and optional controls.
Use `data-start-at-top` on the progress bar to count the article header and
`data-horizontal` for the sample post’s horizontal bar. Table of contents
links should match the IDs on the article’s headings.

## Substack notes

The homepage and blog read `/blog/notes.json`. The six newest valid notes appear
on the homepage pinboard, linking to the originals. The homepage also includes
fallback notes for visitors without JavaScript or when the cache cannot be read.

GitHub Actions refreshes the cache every six hours using the public Open RSS
feed for the profile. It adds only verified original notes, preserves the
existing cache on a feed failure, and requests a Pages build when the live cache
differs. The workflow can also be run manually from GitHub Actions.

## Validation

```sh
for file in assets/js/*.js; do node --check "$file" || exit 1; done
python3 -m unittest discover -s tests
git diff --check
```

Check desktop and mobile layouts, Daylight/Midnight switching, carousel controls,
photo navigation and keyboard focus, and the Substack links before publishing.

© 2026 Raja Dhanda. All rights reserved.

## Search and publication

Public pages have canonical URLs and JSON-LD in their HTML. When publishing
an article, add its link to the blog, update the Blog schema, add an Atom
entry in `feed.xml` and include its canonical URL in `sitemap.xml`. Link its
byline to the author profile on the homepage. The Paddock and sample article
are public by URL and marked noindex. This does not restrict access.

Cloudflare manages crawler policy. The repository's `robots.txt` adds the
sitemap location. Search access does not imply permission to train models.

The Site quality workflow runs mobile Lighthouse on pull requests and
main updates other than notes-only refreshes. JSON reports are kept for
seven days. Intentional noindex pages skip only the SEO score threshold.
