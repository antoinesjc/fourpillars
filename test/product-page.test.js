import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LISTINGS } from '../public/js/listings.js';
import { pageInfo, fillPage, productPage } from '../src/shop/page.js';

const HTML = readFileSync(new URL('../public/product.html', import.meta.url), 'utf8');
const SITE = 'https://fourpillarsastro.com';

test('every piece has its own title, description, share picture and product data', () => {
  const seen = { title: new Set(), description: new Set() };
  for (const l of LISTINGS) {
    const i = pageInfo(l.slug);
    for (const k of ['title', 'description']) { assert.ok(!seen[k].has(i[k]), `${l.slug}: ${k} is used twice`); seen[k].add(i[k]); }
    assert.ok(existsSync(new URL(`../public${i.image.slice(SITE.length)}`, import.meta.url)), i.image);
    const page = fillPage(HTML, i);
    assert.equal(page.match(/<title>/g).length, 1);
    assert.equal(page.match(/name="description"/g).length, 1);
    assert.ok(page.includes(`<link rel="canonical" href="${SITE}/shop/${l.slug}">`));
    const product = JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(page)[1])['@graph'][0];
    assert.equal(product.name, l.title);
    assert.ok(Number(product.offers.price) >= 19, l.slug);
    assert.match(page, /id="pd-title">[^<]/);
    assert.match(page, /id="pd-desc">[^<]/);
  }
});

test('a shared animal link shows that animal, under one address', () => {
  const i = pageInfo('paper-animal-mug', 'rat');
  assert.match(i.image, /paperanimal-rat\/mug-/);
  assert.equal(i.url, `${SITE}/shop/paper-animal-mug`);
  assert.equal(pageInfo('paper-animal-mug', 'cat').image, pageInfo('paper-animal-mug').image);
});

test('the sitemap lists every piece, and no others', () => {
  const map = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  assert.deepEqual([...map.matchAll(/\/shop\/([\w-]+)<\/loc>/g)].map((m) => m[1]).sort(), LISTINGS.map((l) => l.slug).sort());
});

test('unknown pieces go to the shop, and no shared etag is sent', async () => {
  const env = { ASSETS: { fetch: async () => new Response(HTML, { headers: { etag: '"x"', 'content-type': 'text/html' } }) } };
  const get = (path) => { const url = new URL(path, SITE); return productPage(new Request(url), url, env); };
  const gone = await get('/shop/nope');
  assert.equal(gone.status, 302);
  assert.equal(gone.headers.get('location'), `${SITE}/shop`);
  const ok = await get('/shop/paper-new-year-tee');
  assert.equal(ok.headers.get('etag'), null);
  assert.match(await ok.text(), /<title>Three Goats tee, Lunar New Year 2027 · Four Pillars<\/title>/);
});
