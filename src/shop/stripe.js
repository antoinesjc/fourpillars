// Minimal Stripe client for Workers: Checkout Sessions and webhook signatures.
// Uses STRIPE_SECRET_KEY (a Worker Secret). Test keys (sk_test_...) give test mode.

const API = 'https://api.stripe.com/v1';

// Stripe wants form encoding with bracketed keys: a[b][0][c]=1
export function formEncode(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) => (typeof item === 'object' ? formEncode(item, `${key}[${i}]`, out) : out.append(`${key}[${i}]`, String(item))));
    else if (typeof v === 'object') formEncode(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}

export async function stripe(env, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'content-type': 'application/x-www-form-urlencoded',
      ...(body?.idempotencyKey ? { 'idempotency-key': body.idempotencyKey } : {}),
    },
    body: body ? formEncode(body.params) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Stripe ${path}: ${data.error?.message || res.status}`);
  return data;
}

export const createCheckoutSession = (env, params, idempotencyKey) => stripe(env, 'POST', '/checkout/sessions', { params, idempotencyKey });
export const getCheckoutSession = (env, id) => stripe(env, 'GET', `/checkout/sessions/${encodeURIComponent(id)}`);

// Verify a Stripe-Signature header (v1 = HMAC-SHA256 of "t.payload").
export async function verifyStripeSignature(payload, header, secret, toleranceSec = 300, now = Date.now()) {
  if (!header || !secret) return false;
  const parts = {};
  const sigs = [];
  for (const p of header.split(',')) {
    const [k, v] = p.split('=');
    if (k === 't') parts.t = v;
    if (k === 'v1') sigs.push(v);
  }
  const t = Number(parts.t);
  if (!t || !sigs.length || Math.abs(now / 1000 - t) > toleranceSec) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts.t}.${payload}`)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('');
  return sigs.some((s) => timingSafeEqual(s, hex));
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// Checkout in a popup on our own pages (Stripe Embedded Checkout) when the browser asks for it and a
// publishable key of the same mode (live/test) as the secret key is set. Otherwise the hosted Stripe page.
export function canEmbed(env) {
  const pk = env.STRIPE_PUBLISHABLE_KEY || '';
  const sk = env.STRIPE_SECRET_KEY || '';
  if (!pk || !sk) return false;
  return pk.startsWith('pk_live_') === /^(sk|rk)_live_/.test(sk);
}

/** Create a Checkout Session; `params` carries success_url (used as the return page) and cancel_url. */
export async function openCheckout(env, params, { embedded = false, idempotencyKey } = {}) {
  if (embedded && canEmbed(env)) {
    const { success_url: returnUrl, cancel_url: _cancel, ...rest } = params;
    try {
      const session = await createCheckoutSession(env, { ...rest, ui_mode: 'embedded_page', return_url: returnUrl }, idempotencyKey && `${idempotencyKey}-e`);
      return { session, reply: { clientSecret: session.client_secret, publishableKey: env.STRIPE_PUBLISHABLE_KEY } };
    } catch (err) {
      console.error('embedded checkout failed, using the Stripe page', err);
    }
  }
  const session = await createCheckoutSession(env, params, idempotencyKey);
  return { session, reply: { url: session.url } };
}
