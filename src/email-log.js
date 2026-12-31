// Open and click tracking for /stats. Every email we send is logged here with its kind
// (welcome, cards, forecast...), and Resend's webhook fills in delivered / opened / clicked.
// Needs open and click tracking switched on for the domain in Resend, and a webhook
// pointing at /api/resend/webhook whose signing secret is the RESEND_WEBHOOK_SECRET Worker Secret.

import { campaignKey, linkName } from './campaign.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

// Log a sent email. Never throws: a logging problem must not look like a failed send.
export async function logSent(env, res, kind, subject, merch = null) {
  if (!env.DB || !kind) return;
  try {
    const { id } = await res.json();
    if (!id) return;
    await env.DB.prepare('INSERT OR IGNORE INTO email_log (id, kind, subject, merch) VALUES (?, ?, ?, ?)').bind(id, kind, String(subject || '').slice(0, 200), merch).run();
  } catch (e) {
    console.error('email log', e);
  }
}

// Resend tag that rides along with each email, so webhook events can be matched to a kind
// even if the send was never logged. Tag values may only hold letters, numbers, _ and -.
export const kindTag = (kind) => [{ name: 'kind', value: String(kind).replace(/[^A-Za-z0-9_-]/g, '-') }];

// Webhook event type -> column it stamps (first time only) and counter it bumps.
const EVENTS = {
  'email.delivered': ['delivered_at'],
  'email.opened': ['opened_at', 'opens'],
  'email.clicked': ['clicked_at', 'clicks'],
  'email.bounced': ['bounced_at'],
  'email.complained': ['complained_at'],
};

export async function resendWebhook(request, env) {
  if (!env.RESEND_WEBHOOK_SECRET) return json({ error: 'Not configured' }, 503);
  const body = await request.text();
  const ok = await verifySvix(env.RESEND_WEBHOOK_SECRET, request.headers, body);
  if (!ok) return json({ error: 'Bad signature' }, 401);
  let event;
  try { event = JSON.parse(body); } catch { return json({ error: 'Bad JSON' }, 400); }
  const map = EVENTS[event.type];
  const d = event.data || {};
  if (!map || !d.email_id) return json({ ok: true, ignored: true });
  // The Resend account is shared with other projects: keep only this site's emails.
  if (!/@fourpillarsastro\.com>?$/i.test(String(d.from || '').trim())) return json({ ok: true, ignored: true });
  const [col, counter] = map;
  const at = toSqlTime(event.created_at);
  const kind = (d.tags && !Array.isArray(d.tags) ? d.tags.kind : null) || null;
  await env.DB.prepare(`INSERT INTO email_log (id, kind, subject, sent_at, ${col}${counter ? `, ${counter}` : ''})
      VALUES (?1, ?2, ?3, ?4, ?4${counter ? ', 1' : ''})
      ON CONFLICT(id) DO UPDATE SET ${col} = COALESCE(${col}, ?4)${counter ? `, ${counter} = ${counter} + 1` : ''},
        kind = COALESCE(kind, ?2)`)
    .bind(d.email_id, kind, String(d.subject || '').slice(0, 200), toSqlTime(d.created_at) || at)
    .run();
  if (event.type === 'email.clicked') await logLink(env, d);
  return json({ ok: true });
}

// Which page of the email was clicked, per campaign (counts only). Never fails the webhook.
async function logLink(env, d) {
  try {
    const link = linkName(d.click?.link, env.SITE_URL || undefined);
    if (!link) return;
    const row = await env.DB.prepare('SELECT kind, subject FROM email_log WHERE id = ?').bind(d.email_id).first();
    if (!row?.kind) return;
    await env.DB.prepare('INSERT INTO email_link_clicks (campaign, link, clicks) VALUES (?, ?, 1) ON CONFLICT(campaign, link) DO UPDATE SET clicks = clicks + 1')
      .bind(campaignKey(row.kind, row.subject), link).run();
  } catch (e) { console.error('email link', e); }
}

function toSqlTime(iso) {
  const t = Date.parse(iso);
  const d = Number.isFinite(t) ? new Date(t) : new Date();
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

// Resend signs webhooks with Svix: HMAC-SHA256 over "<svix-id>.<svix-timestamp>.<body>",
// key = base64 part of the whsec_ secret; svix-signature holds one or more "v1,<base64>".
export async function verifySvix(secret, headers, body, now = Date.now()) {
  const id = headers.get('svix-id'), ts = headers.get('svix-timestamp'), sigs = headers.get('svix-signature');
  if (!id || !ts || !sigs) return false;
  if (Math.abs(now / 1000 - Number(ts)) > 5 * 60) return false;
  const keyBytes = Uint8Array.from(atob(secret.replace(/^whsec_/, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${id}.${ts}.${body}`)));
  const expected = btoa(String.fromCharCode(...mac));
  return sigs.split(' ').some((s) => {
    const [v, sig] = s.split(',');
    if (v !== 'v1' || !sig || sig.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
    return diff === 0;
  });
}
