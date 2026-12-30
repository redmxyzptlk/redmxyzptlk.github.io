# redmxyzptlk-pages

Static, public copy of the redmxyzptlk comics site, served by GitHub Pages at
https://redmxyzptlk.github.io. The real site (dashboard, database, uploads) stays
local in `../redmxyzptlk`; this repo only holds what visitors can read.

## Publish after writing something
1. Publish the post in the local dashboard (http://localhost:4180).
2. Run `./publish.sh`. It exports, commits `site/` and pushes; GitHub deploys in about a minute.

## How the export works (`export.mjs`)
- Runs a throwaway copy of the site on port 4185 against a **copy** of `data/site.db`
  and `data/uploads` (the real database is never opened), with Headcount switched off.
- Saves every public page reachable from the home page: `/reviews` becomes
  `reviews.html` (GitHub serves it at `/reviews`), filters `?type=x` become `/reviews-type-x`.
- Leaves out sign-in, comment forms and the dashboard (a static host cannot run them);
  existing comments stay visible, with "Comments are closed for now."
- Adds the Simple Analytics tag to every page and says so on the Privacy page (`--no-stats` leaves both out).
  See the visits at https://simpleanalytics.com after adding `redmxyzptlk.github.io` to an account there.
- Adds canonical links, `sitemap.xml`, `robots.txt`, `404.html`.

Options: `node export.mjs --app DIR --data DIR --url https://... --port N`.

Drafts never appear: the exporter is not signed in, so the site only shows published pages.
The date at the top of the home page is the export date.
