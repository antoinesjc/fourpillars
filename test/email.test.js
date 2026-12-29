import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEmail, SERIES } from '../src/email.js';
import { STEPS, dueQuery } from '../src/series.js';

const opts = (date) => ({ site: 'https://fourpillarsastro.com', unsub: 'https://fourpillarsastro.com/api/unsubscribe?token=abc', now: Date.UTC(...date) });

test('every series email builds with subject, html, text and unsubscribe link', () => {
  for (const kind of SERIES) {
    const e = buildEmail(kind, opts([2026, 11, 20]));
    assert.ok(e.subject.length > 10);
    assert.match(e.html, /^<!doctype html>/);
    assert.ok(e.html.includes('/api/unsubscribe?token=abc'));
    assert.ok(e.text.includes('/api/unsubscribe?token=abc'));
    assert.ok(!/undefined|NaN/.test(e.html + e.text), kind);
    assert.ok(e.html.length < 100_000, 'Gmail clips messages over ~102 KB');
  }
});

test('Fire Goat email lists all twelve animals', () => {
  const e = buildEmail('fireGoat', opts([2026, 11, 20]));
  for (const zh of '鼠牛虎兔龍蛇馬羊猴雞狗豬') assert.ok(e.html.includes(zh));
  assert.ok(e.html.includes('BEFORE 4 FEBRUARY'));
  assert.ok(buildEmail('fireGoat', opts([2027, 2, 1])).html.includes('FOR THE YEAR AHEAD'));
});

test('collection email drops the New Year order-by date once it has passed', () => {
  assert.ok(buildEmail('collection', opts([2027, 0, 10])).html.includes('ORDER BY 20 JANUARY'));
  const late = buildEmail('collection', opts([2027, 0, 25]));
  assert.ok(!late.html.includes('ORDER BY'));
  assert.ok(late.subject.includes('in time'));
  assert.ok(!buildEmail('collection', opts([2027, 1, 10])).subject.includes('in time'));
});

test('series steps: 7 then 14 days, test addresses excluded', () => {
  assert.deepEqual(STEPS.map((s) => s.after), ['-7 days', '-14 days']);
  for (const s of STEPS) {
    const q = dueQuery(s);
    assert.ok(q.includes("NOT LIKE '%@resend.dev'"));
    assert.ok(q.includes('unsubscribed_at IS NULL'));
  }
});

test('launch email builds with the four steps and links', () => {
  const site = 'https://fourpillarsastro.com';
  const e = buildEmail('launch', { site, unsub: `${site}/api/unsubscribe?token=t` });
  assert.match(e.subject, /Four Pillars is open/);
  for (const path of ['/#chart', '/2027-fire-goat', '/what-is-bazi', '/shop', '/api/unsubscribe?token=t']) {
    assert.ok(e.html.includes(site + path), path);
    assert.ok(e.text.includes(site + path), `text ${path}`);
  }
});

test('launch only picks unsent, subscribed waitlist imports, within the daily cap', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFileSync, readdirSync } = await import('node:fs');
  const { launchQuery, LAUNCH } = await import('../src/series.js');
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const add = db.prepare(`INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, welcome_sent_at, unsubscribed_at, launch_sent_at) VALUES (?, ?, datetime('now'), ?, ?, ?, ?)`);
  add.run('a@x.com', 'import', 't1', null, null, null);
  add.run('b@x.com', 'import-nosub', 't2', null, null, null);
  add.run('c@x.com', 'import', 't3', null, null, '2026-12-12 00:00:00');
  add.run('d@x.com', 'import', 't4', null, '2026-12-12 00:00:00', null);
  add.run('e@x.com', 'site', 't5', '2026-12-12 00:00:00', null, null);
  add.run('f@resend.dev', 'import', 't6', null, null, null);
  const rows = db.prepare(launchQuery(10)).all().map((r) => r.email);
  assert.deepEqual(rows, ['a@x.com', 'b@x.com']);
  assert.ok(LAUNCH.daily <= 80 && LAUNCH.perRun <= LAUNCH.daily);
});

test('card email builds with the account link and all ten Day Masters', () => {
  const site = 'https://fourpillarsastro.com';
  const e = buildEmail('cards', { site, unsub: `${site}/api/unsubscribe?token=t` });
  assert.match(e.subject, /Which card are you/);
  for (const s of [`${site}/account`, `${site}/email/day-master-cards.jpg`, `${site}/api/unsubscribe?token=t`]) assert.ok(e.html.includes(s), s);
  for (const zh of '甲乙丙丁戊己庚辛壬癸') assert.ok(e.html.includes(zh) && e.text.includes(zh), zh);
  assert.ok(e.text.includes(`${site}/account`));
});

test('card email picks subscribed people without an account, joined before the cutoff', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFileSync, readdirSync } = await import('node:fs');
  const { cardsQuery, CARDS, CARDS_CRON } = await import('../src/series.js');
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const add = db.prepare(`INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at, card_email_sent_at, created_at, launch_sent_at) VALUES (?, ?, datetime('now'), ?, ?, ?, ?, ?)`);
  add.run('a@x.com', 'import', 't1', null, null, '2026-12-12 00:00:00', null);
  add.run('b@x.com', 'reading', 't2', null, null, '2026-12-15 00:00:00', null);
  add.run('c@x.com', 'import', 't3', '2026-12-13 00:00:00', null, '2026-12-12 00:00:00', null);
  add.run('d@x.com', 'import', 't4', null, '2026-01-01 10:00:00', '2026-12-12 00:00:00', null);
  add.run('E@x.com', 'reading', 't5', null, null, '2026-12-14 00:00:00', null);
  add.run('f@resend.dev', 'import', 't6', null, null, '2026-12-12 00:00:00', null);
  add.run('g@x.com', 'reading', 't7', null, null, '2026-12-20 00:00:00', null);
  db.prepare(`INSERT INTO accounts (email, email_token) VALUES ('e@x.com', 'k')`).run();
  const rows = db.prepare(cardsQuery(10)).all().map((r) => r.email);
  assert.deepEqual(rows, ['a@x.com', 'b@x.com']);
  assert.ok(CARDS.perRun <= 20);
  assert.ok(readFileSync('wrangler.jsonc', 'utf8').includes(`"${CARDS_CRON}"`));
});

test('Christmas email: right chart, links and image, and it only goes out in its window, once each', async (t) => {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFileSync, readdirSync, existsSync } = await import('node:fs');
  const { runChristmas, CHRISTMAS } = await import('../src/series.js');
  const site = 'https://fourpillarsastro.com';
  const e = buildEmail('christmas', { site, unsub: `${site}/api/unsubscribe?token=t` });
  for (const s of [`${site}/2027-fire-goat`, `${site}/shop/paper-twelve-tote`, `${site}/api/unsubscribe?token=t`]) assert.ok(e.html.includes(s) && e.text.includes(s), s);
  assert.ok(existsSync('public/email/logo-paper.png') && existsSync('public/email/twelve-tote-paper.jpg'));
  assert.ok(e.html.includes(`${site}/email/christmas-papercut.gif`) && existsSync('public/email/christmas-papercut.gif'));
  const { default: lunar } = await import('lunar-javascript');
  const day = lunar.Solar.fromYmdHms(2026, 12, 25, 12, 0, 0).getLunar().getEightChar();
  assert.ok(e.text.includes(`Year ${day.getYear()} Fire Horse, month ${day.getMonth()} Metal Rat, day ${day.getDay()} Water Rooster`));
  assert.equal(new Date(CHRISTMAS.from).toLocaleString('en-US', { timeZone: 'America/New_York' }), '12/25/2026, 8:00:00 AM');

  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const add = db.prepare(`INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at) VALUES (?, 'import', datetime('now'), ?, ?)`);
  add.run('a@x.com', 't1', null);
  add.run('b@x.com', 't2', null);
  add.run('gone@x.com', 't3', '2026-12-13 00:00:00');
  add.run('f@resend.dev', 't4', null);
  const bound = (sql, args) => ({
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  });
  const env = {
    SITE_URL: site, RESEND_API_KEY: 'k', EMAIL_FROM: 'Four Pillars <x@y.z>',
    DB: { prepare: (sql) => ({ ...bound(sql, []), bind: (...args) => bound(sql, args) }) },
  };
  const to = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const { to: [email] } = JSON.parse(init.body);
    to.push(email);
    return new Response(JSON.stringify({ id: email }));
  });
  assert.equal(await runChristmas(env, CHRISTMAS.from - 1), 0);
  assert.equal(await runChristmas(env, CHRISTMAS.until), 0);
  assert.equal(await runChristmas(env, CHRISTMAS.from), 2);
  assert.equal(await runChristmas(env, CHRISTMAS.from + 600000), 0);
  assert.deepEqual(to, ['a@x.com', 'b@x.com']);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM email_log WHERE kind = 'christmas'`).get().n, 2);
});

test('New Year email: right days, links and images, and it only goes out in its window, once each', async (t) => {
  const { DatabaseSync } = await import('node:sqlite');
  const { readFileSync, readdirSync, existsSync } = await import('node:fs');
  const { runNewYear, NEWYEAR } = await import('../src/series.js');
  const { default: lunar } = await import('lunar-javascript');
  const site = 'https://fourpillarsastro.com';
  const e = buildEmail('newyear', { site, unsub: `${site}/api/unsubscribe?token=t` });
  for (const s of [`${site}/2027`, `${site}/shop#newyear`, `${site}/api/unsubscribe?token=t`]) assert.ok(e.html.includes(`"${s}"`) && e.text.includes(s), s);
  const horoscopes = [...new Set(e.html.match(/\/blog\/[a-z]+-2027-horoscope/g))];
  assert.equal(horoscopes.length, 12);
  for (const h of horoscopes) assert.ok(existsSync(`public${h}.html`), h);
  for (const [, img] of e.html.matchAll(/<img[^>]* src="https:\/\/fourpillarsastro\.com(\/[^"]+)"/g)) assert.ok(existsSync(`public${img}`), img);
  assert.ok(!/undefined|\$\{/.test(e.html + e.text));
  const on = (y, m, d) => lunar.Solar.fromYmdHms(y, m, d, 12, 0, 0).getLunar();
  assert.equal(on(2027, 1, 1).getEightChar().getDay(), '庚辰');
  assert.equal(on(2027, 2, 4).getEightChar().getYear(), '丁未');
  assert.deepEqual([on(2027, 2, 6).getMonth(), on(2027, 2, 6).getDay()], [1, 1]);
  assert.equal(new Date(NEWYEAR.from).toLocaleString('en-US', { timeZone: 'America/New_York' }), '12/31/2026, 8:00:00 AM');
  assert.equal(new Date(NEWYEAR.from).toLocaleString('en-US', { timeZone: 'Asia/Taipei' }), '12/31/2026, 9:00:00 PM');

  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const add = db.prepare(`INSERT INTO subscribers (email, source, consent_at, unsubscribe_token, unsubscribed_at) VALUES (?, 'import', datetime('now'), ?, ?)`);
  add.run('a@x.com', 't1', null);
  add.run('b@x.com', 't2', null);
  add.run('gone@x.com', 't3', '2026-12-13 00:00:00');
  add.run('f@resend.dev', 't4', null);
  const bound = (sql, args) => ({
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
  });
  const env = {
    SITE_URL: site, RESEND_API_KEY: 'k', EMAIL_FROM: 'Four Pillars <x@y.z>',
    DB: { prepare: (sql) => ({ ...bound(sql, []), bind: (...args) => bound(sql, args) }) },
  };
  const to = [];
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    const { to: [email] } = JSON.parse(init.body);
    to.push(email);
    return new Response(JSON.stringify({ id: email }));
  });
  assert.equal(await runNewYear(env, NEWYEAR.from - 1), 0);
  assert.equal(await runNewYear(env, NEWYEAR.until), 0);
  assert.equal(await runNewYear(env, NEWYEAR.from), 2);
  assert.equal(await runNewYear(env, NEWYEAR.from + 600000), 0);
  assert.deepEqual(to, ['a@x.com', 'b@x.com']);
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM email_log WHERE kind = 'newyear'`).get().n, 2);
});
