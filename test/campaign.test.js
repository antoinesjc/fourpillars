import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { campaignKey, tagLinks, linkName } from '../src/campaign.js';
import { merchClick } from '../src/merch-promo.js';
import { gatherStats, renderStats, classify } from '../src/stats.js';

const site = 'https://fourpillarsastro.com';

test('each email is a campaign, and each Sunday forecast its own', () => {
  assert.equal(campaignKey('christmas', 'x'), 'christmas');
  assert.equal(campaignKey('fireGoat'), 'firegoat');
  assert.equal(campaignKey('forecast', 'Your week, 28 Dec–3 Jan: Sun is your day'), 'forecast-28-dec-3-jan');
  assert.equal(campaignKey('forecast', 'Your week, 28 Dec–3 Jan: Thu is your day'), 'forecast-28-dec-3-jan');
});

test('links to our pages get campaign tags; images, unsubscribe and other sites do not', () => {
  const tags = 'utm_source=email&amp;utm_medium=email&amp;utm_campaign=newyear';
  const t = (href) => tagLinks(`<a class="b" href="${href}">x</a>`, site, 'newyear').match(/href="([^"]+)"/)[1];
  assert.equal(t(site), `${site}/?${tags}`);
  assert.equal(t(`${site}/account#merch`), `${site}/account?${tags}#merch`);
  assert.equal(t(`${site}/go/merch?p=tee&e=forecast`), `${site}/go/merch?p=tee&e=forecast&amp;${tags}`);
  assert.equal(t(`${site}/api/unsubscribe?token=a`), `${site}/api/unsubscribe?token=a`);
  assert.equal(t('https://instagram.com/x'), 'https://instagram.com/x');
  assert.equal(t(`${site}.evil.com/`), `${site}.evil.com/`);
  const img = `<img src="${site}/email/logo.png">`;
  assert.equal(tagLinks(img, site, 'newyear'), img);
});

test('clicked links are stored without tokens or tags', () => {
  assert.equal(linkName(`${site}/go/merch?p=tee&e=forecast&t=secret`), 'merch box: tee');
  assert.equal(linkName(`${site}/api/unsubscribe?token=secret`), 'unsubscribe');
  assert.equal(linkName(`${site}/shop/twelve-tote?utm_source=email`), '/shop/twelve-tote');
  assert.equal(linkName('https://www.instagram.com/fourpillars.astro?x=1'), 'instagram.com/fourpillars.astro');
  assert.equal(linkName('nonsense'), null);
});

test('the merch box link reaches the Worker and keeps the campaign', async () => {
  assert.match(readFileSync('wrangler.jsonc', 'utf8'), /"run_worker_first": \[[^\]]*"\/go\/\*"/, 'otherwise the 404 page answers');
  const res = await merchClick(new URL(`${site}/go/merch?p=tee&e=x&utm_source=email&utm_medium=email&utm_campaign=forecast-1`), { SITE_URL: site });
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), `${site}/account?pick=tee&utm_source=email&utm_medium=email&utm_campaign=forecast-1#merch`);
});

test('visits, buy presses and orders are traced back to their campaign', async () => {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const DB = { prepare: (sql) => ({ all: async () => ({ results: db.prepare(sql).all() }) }) };
  db.exec(`INSERT INTO email_log (id, kind, subject, delivered_at, opened_at, clicked_at) VALUES
      ('a', 'forecast', 'Your week, 28 Dec–3 Jan: Sun is your day', datetime('now'), datetime('now'), datetime('now')),
      ('b', 'forecast', 'Your week, 28 Dec–3 Jan: Thu is your day', datetime('now'), NULL, NULL),
      ('c', 'forecast', 'Your week, 4–10 Jan: Thu is your day', NULL, NULL, NULL);
    INSERT INTO events (kind, path, entry, tab, src, medium, campaign) VALUES ('view', '/account', 1, 'aaaaaaaaaaaa', 'email', 'email', 'forecast-28-dec-3-jan');
    INSERT INTO events (kind, path, label, tab) VALUES ('open', '/account', 'chart-tee', 'aaaaaaaaaaaa'), ('buy', '/account', 'chart-tee', 'aaaaaaaaaaaa');
    INSERT INTO orders (stripe_session_id, design_code, product, colour, size, amount, currency, status, tab, src, medium, campaign, placement)
      VALUES ('cs_live_1', '4-56-33-43', 'tee', 'black', 'm', 3800, 'usd', 'in_production', 'aaaaaaaaaaaa', 'email', 'email', 'forecast-28-dec-3-jan', '/account');
    INSERT INTO email_link_clicks VALUES ('forecast-28-dec-3-jan', 'merch box: tee', 2);
    INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, launch_sent_at) VALUES ('a@x.com', 'import', datetime('now'), 't', '2026-12-12 08:00:00');`);
  const s = await gatherStats({ DB });
  const w = s.mails.find((m) => m.key === 'forecast-28-dec-3-jan');
  assert.deepEqual([w.sent, w.opened, w.visits, w.merch, w.buyers, w.orders, w.revenue], [2, 1, 1, 1, 1, 1, 3800]);
  assert.equal(s.mails.filter((m) => m.kind === 'forecast').length, 2);
  assert.equal(s.mails.find((m) => m.kind === 'launch').untracked, true);
  const html = renderStats(s, { tab: 'emails' });
  assert.match(html, /Sunday forecast, 28 Dec–3 Jan/);
  assert.match(html, /merch box: tee/);
});

test('AI assistants and the Instagram "ig" tag are recognised', () => {
  assert.deepEqual(classify('', 'chatgpt.com', ''), { channel: 'AI assistants', source: 'ChatGPT' });
  assert.deepEqual(classify('instagram.com', 'ig', 'social'), { channel: 'Social', source: 'Instagram (tagged)' });
  assert.equal(classify('', 'email', 'email').source, 'Our emails');
});
