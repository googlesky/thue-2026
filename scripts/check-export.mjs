// Run after `npx next build`: every tool has its own static page with its own metadata and content.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { tsImport } from 'tsx/esm/api';

const load = (path) => tsImport(path, import.meta.url);
const { TOOL_META, toolPath } = await load('../src/lib/toolPages.ts');
const { TOOL_CONTENT } = await load('../src/lib/toolPageContent.ts');
const { SITE_NAME, SITE_URL } = await load('../src/lib/site.ts');

const out = new URL('../out/', import.meta.url);
const read = (path) => readFileSync(new URL(path, out), 'utf8');

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'" };
const decode = (s) => s.replace(/&(amp|lt|gt|quot|#x27|#39);/g, (_, e) => entities[e]);
const all = (html, re) => [...html.matchAll(re)].map((m) => decode(m[1]));
const one = (html, re, what) => {
  const found = all(html, re);
  assert.equal(found.length, 1, `${what}: expected 1, found ${found.length}`);
  return found[0];
};
const meta = (html, key, what) =>
  one(html, new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`, 'g'), `${what} ${key}`);

const titles = [];
const descriptions = [];
const collect = (html, what) => {
  titles.push(one(html, /<title>([^<]*)<\/title>/g, `${what} title`));
  descriptions.push(meta(html, 'description', what));
};
collect(read('index.html'), '/');

const tabs = Object.keys(TOOL_META);
assert.equal(tabs.length, 51);
for (const tab of tabs) {
  const path = toolPath(tab);
  const file = `${path.slice(1)}index.html`;
  assert.ok(existsSync(new URL(file, out)), `missing ${file}`);
  const html = read(file);
  const { title, h1 } = TOOL_META[tab];
  const { lede, faq } = TOOL_CONTENT[tab];
  const fullTitle = `${title} | ${SITE_NAME}`;
  collect(html, path);
  assert.equal(titles.at(-1), fullTitle, `${path} title`);
  assert.equal(descriptions.at(-1), lede, `${path} description`);
  assert.equal(one(html, /<link rel="canonical" href="([^"]*)"/g, `${path} canonical`), SITE_URL + path);
  assert.equal(meta(html, 'og:url', path), SITE_URL + path);
  assert.equal(meta(html, 'og:title', path), title);
  assert.equal(meta(html, 'twitter:title', path), title);
  assert.equal(meta(html, 'og:image', path), `${SITE_URL}/og-2027.png`);

  // Visible text only: the JSON-LD and the RSC payload live in <script> and must not satisfy these
  const body = html.replace(/<script\b[\s\S]*?<\/script>/g, '').replace(/<!-- -->/g, '');
  assert.equal(one(body, /<h1\b[^>]*>([\s\S]*?)<\/h1>/g, `${path} h1`), h1);
  const text = decode(body);
  for (const { q, a } of faq) assert.ok(text.includes(q) && text.includes(a), `${path} FAQ: ${q}`);

  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const ofType = (type) => schemas.filter((s) => s['@type'] === type);
  assert.equal(ofType('BreadcrumbList').length, 1, `${path} BreadcrumbList`);
  assert.equal(ofType('FAQPage').length, 1, `${path} FAQPage`);
  assert.deepEqual(ofType('FAQPage')[0].mainEntity.map((x) => x.name), faq.map((x) => x.q));
}

assert.equal(new Set(titles).size, 52, 'titles must be unique');
assert.equal(new Set(descriptions).size, 52, 'descriptions must be unique');
assert.equal(read('sitemap.xml').match(/<loc>/g)?.length, 52, 'sitemap urls');
assert.ok(!existsSync(new URL('og-image.png', out)), 'old share image is gone');

// Next 16.0 prefetched "Range: bytes=0-63" of each page. Chrome then kept those 64 bytes in its HTTP cache
// and showed a blank page on the next full load, because GitHub Pages resumes with a gzip body.
for (const file of readdirSync(new URL('_next/static/', out), { recursive: true })) {
  if (file.endsWith('.js')) assert.ok(!read(`_next/static/${file}`).includes('bytes=0-'), `${file} prefetches a byte range of the HTML`);
}

console.log('export OK: 51 tool pages + home');
