import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { resendWebhook, verifySvix } from '../src/email-log.js';
import { sendSeriesEmail } from '../src/email.js';
import { gatherStats, renderStats, mailRates } from '../src/stats.js';

function fakeDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of readdirSync('migrations').sort()) db.exec(readFileSync(`migrations/${f}`, 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    first: async () => db.prepare(sql).get(...args) ?? null,
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
  });
  return { raw: db, prepare: (sql) => stmt(sql) };
}

const SECRET = 'whsec_' + Buffer.from('test-secret-key-0123456789').toString('base64');
function signed(payload, { secret = SECRET, ts = Math.floor(Date.now() / 1000) } = {}) {
  const body = JSON.stringify(payload);
  const sig = createHmac('sha256', Buffer.from(secret.slice(6), 'base64')).update(`msg_1.${ts}.${body}`).digest('base64');
  return new Request('https://x/api/resend/webhook', {
    method: 'POST', body,
    headers: { 'svix-id': 'msg_1', 'svix-timestamp': String(ts), 'svix-signature': `v1,${sig}` },
  });
}
const ev = (type, id, extra = {}) => ({
  type, created_at: new Date().toISOString(),
  data: { email_id: id, created_at: new Date().toISOString(), from: 'Four Pillars <reading@fourpillarsastro.com>', subject: 'Hi', ...extra },
});

test('webhook signature: good passes, tampered or stale fails', async () => {
  const req = signed(ev('email.opened', 'e1'));
  const body = await req.text();
  assert.equal(await verifySvix(SECRET, req.headers, body), true);
  assert.equal(await verifySvix(SECRET, req.headers, body + ' '), false);
  assert.equal(await verifySvix(SECRET, req.headers, body, Date.now() + 10 * 60e3), false);
  const DB = fakeDb();
  const bad = signed(ev('email.opened', 'e1'), { secret: 'whsec_' + Buffer.from('other').toString('base64') });
  assert.equal((await resendWebhook(bad, { DB, RESEND_WEBHOOK_SECRET: SECRET })).status, 401);
});

test('sent emails are logged with their kind, webhook events fill opens and clicks, stats show rates', async () => {
  const DB = fakeDb();
  const env = { DB, RESEND_API_KEY: 'k', EMAIL_FROM: 'Four Pillars <reading@fourpillarsastro.com>', SITE_URL: 'https://fourpillarsastro.com', RESEND_WEBHOOK_SECRET: SECRET };
  const realFetch = globalThis.fetch;
  const sent = [];
  let n = 0;
  globalThis.fetch = async (_u, init) => { sent.push(JSON.parse(init.body)); return new Response(JSON.stringify({ id: `c${++n}` })); };
  try {
    for (let i = 0; i < 4; i++) await sendSeriesEmail(env, 'cards', { email: `p${i}@x.com`, token: 't' });
  } finally { globalThis.fetch = realFetch; }
  assert.deepEqual(sent[0].tags, [{ name: 'kind', value: 'cards' }]);

  const hook = (p) => resendWebhook(signed(p), env);
  for (const id of ['c1', 'c2', 'c3', 'c4']) await hook(ev('email.delivered', id));
  await hook(ev('email.opened', 'c1'));
  await hook(ev('email.opened', 'c1')); // opened twice: still one person
  await hook(ev('email.opened', 'c2'));
  await hook(ev('email.clicked', 'c2'));
  await hook(ev('email.clicked', 'c3')); // clicked with images off: counts as opened too
  await hook(ev('email.opened', 'mz1', { from: 'Mandarin Zest <hi@sakurazest.com>' })); // other project on the same Resend account
  await hook(ev('email.opened', 'old1', { tags: { kind: 'launch' } })); // sent before logging existed

  const row = DB.raw.prepare("SELECT * FROM email_log WHERE id = 'c1'").get();
  assert.equal(row.opens, 2);
  assert.equal(DB.raw.prepare("SELECT COUNT(*) AS n FROM email_log WHERE id = 'mz1'").get().n, 0);
  assert.equal(DB.raw.prepare("SELECT kind FROM email_log WHERE id = 'old1'").get().kind, 'launch');

  const s = await gatherStats({ DB });
  const cards = s.mails.find((m) => m.kind === 'cards');
  assert.deepEqual([cards.sent, cards.delivered, cards.opened, cards.clicked], [4, 4, 3, 2]);
  assert.deepEqual(mailRates(cards), { base: 4, open: '75%', click: '50%', clickToOpen: '67%' });
  assert.equal(s.mailing.sent, 5);
  const html = renderStats(s);
  assert.match(html, /Which card are you\?/);
  assert.match(html, /click-through rate/);
});
