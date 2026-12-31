#!/usr/bin/env node
// Export the public pages of the redmxyzptlk site into site/ as plain files for GitHub Pages.
//
//   node export.mjs                # uses ../redmxyzptlk and its data/
//   node export.mjs --app DIR --data DIR --url https://redmxyzptlk.github.io
//
// It runs a throwaway copy of the site on a spare port, against a COPY of data/
// (the real database is never opened), with Headcount switched off in the copy.
// Then it saves every public page reachable from the home page. Sign-in, comment
// forms and the dashboard are left out: on a static host they cannot work.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const here = import.meta.dirname;
const arg = (name, def) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : def; };
const APP = path.resolve(arg('app', path.join(here, '..', 'redmxyzptlk')));
const DATA = path.resolve(arg('data', path.join(APP, 'data')));
const URL_ = arg('url', 'https://redmxyzptlk.github.io').replace(/\/$/, '');
const PORT = Number(arg('port', 4185));
const OUT = path.join(here, 'site');
const BASE = `http://127.0.0.1:${PORT}`;
// Visits to the public site are counted by Simple Analytics (no cookies). It recognises the site by
// its address, so there is no key here. Turn it off with --no-stats.
const STATS = !process.argv.includes('--no-stats');
const STATS_TAG = '<script async src="https://scripts.simpleanalyticscdn.com/latest.js"></script>';
const STATS_NOTE = '<p>Visits are counted by <a href="https://www.simpleanalytics.com">Simple Analytics</a>, without cookies: the page you opened, the site you came from, your country, your type of device and browser, and how long the page was open. It does not store your network address or build a profile of you.</p>';
const PRIVACY_START = 'nothing follows you around.</p>';
const withStats = (html) => (STATS ? html.replace('</body>', () => `${STATS_TAG}\n</body>`) : html);
const SKIP = /^\/(login|signup|setup|logout|account|admin|comments)(\/|$|\?)/;

// 1. copy data/ and switch analytics off in the copy
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'redmxyzptlk-export-'));
for (const f of ['site.db', 'site.db-wal', 'site.db-shm']) if (fs.existsSync(path.join(DATA, f))) fs.copyFileSync(path.join(DATA, f), path.join(tmp, f));
if (!fs.existsSync(path.join(tmp, 'site.db'))) throw new Error(`no site.db in ${DATA}`);
fs.cpSync(path.join(DATA, 'uploads'), path.join(tmp, 'uploads'), { recursive: true });
{ const db = new DatabaseSync(path.join(tmp, 'site.db')); db.exec("UPDATE settings SET value = '' WHERE key = 'analytics'"); db.close(); }

// 2. start the throwaway server
const server = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', path.join(APP, 'src', 'main.ts')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', DATA_DIR: tmp, SITE_URL: URL_ }, stdio: ['ignore', 'pipe', 'inherit'],
});
const stop = () => { server.kill('SIGTERM'); fs.rmSync(tmp, { recursive: true, force: true }); };
process.on('exit', stop);
await new Promise((ok, fail) => {
  server.stdout.on('data', (d) => /Site:/.test(String(d)) && ok());
  server.on('exit', (c) => fail(new Error(`server exited (${c})`)));
  setTimeout(() => fail(new Error('server did not start in 20 s')), 20000);
});

// 3. crawl
const staticName = (p) => {           // URL path (+query) -> file path under site/
  let [pathname, query] = p.split('?');
  const type = new URLSearchParams(query || '').get('type');
  if (type) pathname = `${pathname}-type-${type.replace(/ /g, '-')}`;
  if (pathname === '/') return 'index.html';
  return /\.[a-z0-9]+$/i.test(pathname) ? pathname.slice(1) : `${pathname.slice(1)}.html`;
};
const linkFor = (p) => {              // link the static site uses for that URL
  const [pathname, query] = p.split('?');
  const type = new URLSearchParams(query || '').get('type');
  return type ? `${pathname}-type-${type.replace(/ /g, '-')}` : pathname;
};

fs.rmSync(OUT, { recursive: true, force: true });
const seen = new Set(), queue = ['/', '/feed.xml', '/guide.json', '/guide-brain.js', '/about', '/privacy', '/reviews', '/reading-orders', '/stories', '/journal', '/shop', '/work'];
const pages = [];
while (queue.length) {
  const p = queue.shift();
  if (seen.has(p) || SKIP.test(p)) continue;
  seen.add(p);
  const res = await fetch(BASE + p, { redirect: 'manual' });
  if (res.status !== 200) { if (res.status !== 404) console.warn(`skip ${p}: ${res.status}`); continue; }
  const type = res.headers.get('content-type') || '';
  const file = path.join(OUT, staticName(p));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!/text\/(html|css)/.test(type)) { fs.writeFileSync(file, Buffer.from(await res.arrayBuffer())); continue; }
  let text = await res.text();
  // links, images, scripts, fonts in CSS, and absolute links to the public address (og:image)
  const raw = type.includes('css')
    ? [...text.matchAll(/url\(\s*['"]?([^'")#]+)/g)].map((m) => m[1])
    : [...text.matchAll(/\b(?:href|src|content)="([^"#]+)"/g)].map((m) => m[1].replace(/&amp;/g, '&'));
  for (let r of raw) {
    if (r.startsWith(URL_ + '/')) r = r.slice(URL_.length);
    else if (/^[a-z]+:|^\/\/|^data:/i.test(r)) continue;
    else if (!r.startsWith('/') && !type.includes('css')) continue;  // plain words in content="", not links
    const u = new URL(r, BASE + p);
    if (u.origin !== BASE) continue;
    const ref = u.pathname + u.search;
    if (!seen.has(ref)) queue.push(ref);
  }
  if (type.includes('html')) {
    text = text
      // filtered lists: /reviews?type=x -> /reviews-type-x
      .replace(/href="(\/[^"?#]*)\?type=([^"&#]+)"/g, (_, a, t) => `href="${linkFor(`${a}?type=${t}`)}"`)
      // sign-in link in the menu, and the comment prompt
      .replace(/<a href="\/login\?next=[^"]*">Sign in<\/a>/g, '')
      .replace(/<p><a class="button" href="\/login\?next=[^"]*">Sign in to comment<\/a><\/p>/g, '<p class="small">Comments are closed for now.</p>')
      .replace(/<form method="post"[\s\S]*?<\/form>/g, '')
      // never ship a visit counter that points at this computer
      .replace(/<script async src="https?:\/\/[^"]*\/script\.js"><\/script>\n?/g, '');
    const noindex = /<meta name="robots" content="noindex">/.test(text);
    const canonical = `${URL_}${p === '/' ? '/' : linkFor(p)}`;
    if (!noindex) pages.push(canonical);
    if (STATS && p === '/privacy') {
      if (!text.includes(PRIVACY_START)) throw new Error('the Privacy page changed: say there that visits are counted');
      text = text.replace(PRIVACY_START, PRIVACY_START + STATS_NOTE);
    }
    text = withStats(text);
    text = text.replace('</head>', `<link rel="canonical" href="${canonical}">\n<meta property="og:url" content="${canonical}">\n</head>`);
  }
  fs.writeFileSync(file, text);
}

// 4. 404 page, sitemap, robots, .nojekyll
const nf = await fetch(BASE + '/this-page-does-not-exist');
fs.writeFileSync(path.join(OUT, '404.html'), withStats((await nf.text()).replace(/<a href="\/login\?next=[^"]*">Sign in<\/a>/g, '')));
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((u) => `  <url><loc>${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${URL_}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

const count = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? count(path.join(d, e.name)) : 1), 0);
console.log(`exported ${pages.length} indexable pages, ${count(OUT)} files into site/ for ${URL_}`);
process.exit(0);
