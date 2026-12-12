import test from 'node:test';
import assert from 'node:assert/strict';
import { openCheckout, canEmbed } from '../src/shop/stripe.js';
import { orderConfirmEmail, membershipConfirmEmail } from '../src/confirm-email.js';

test('popup only when key modes match', () => {
  assert.equal(canEmbed({ STRIPE_PUBLISHABLE_KEY: 'pk_live_x', STRIPE_SECRET_KEY: 'rk_live_y' }), true);
  assert.equal(canEmbed({ STRIPE_PUBLISHABLE_KEY: 'pk_live_x', STRIPE_SECRET_KEY: 'sk_test_y' }), false);
  assert.equal(canEmbed({ STRIPE_SECRET_KEY: 'sk_live_y' }), false);
});

test('embedded session swaps success/cancel urls for return_url, falls back to hosted on error', async () => {
  const env = { STRIPE_PUBLISHABLE_KEY: 'pk_test_x', STRIPE_SECRET_KEY: 'sk_test_y' };
  const calls = [];
  const real = globalThis.fetch;
  let fail = false;
  globalThis.fetch = async (_u, init) => {
    const body = new URLSearchParams(init.body);
    calls.push(body);
    if (fail && body.get('ui_mode')) return new Response('{"error":{"message":"nope"}}', { status: 400 });
    return new Response(JSON.stringify(body.get('ui_mode') ? { id: 'cs_1', client_secret: 'cs_1_secret' } : { id: 'cs_2', url: 'https://checkout.stripe.com/x' }));
  };
  try {
    const params = { mode: 'payment', success_url: 'https://s/ok?session_id={CHECKOUT_SESSION_ID}', cancel_url: 'https://s/no' };
    let r = await openCheckout(env, params, { embedded: true });
    assert.deepEqual(r.reply, { clientSecret: 'cs_1_secret', publishableKey: 'pk_test_x' });
    assert.equal(calls[0].get('ui_mode'), 'embedded_page');
    assert.equal(calls[0].get('return_url'), 'https://s/ok?session_id={CHECKOUT_SESSION_ID}');
    assert.equal(calls[0].get('success_url'), null);
    assert.equal(calls[0].get('cancel_url'), null);
    r = await openCheckout(env, params, {});
    assert.deepEqual(r.reply, { url: 'https://checkout.stripe.com/x' });
    fail = true;
    r = await openCheckout(env, params, { embedded: true });
    assert.deepEqual(r.reply, { url: 'https://checkout.stripe.com/x' });
  } finally {
    globalThis.fetch = real;
  }
});

test('confirmation emails render', () => {
  const site = 'https://fourpillarsastro.com';
  const o = orderConfirmEmail(site, { product: 'Tee <b>', design: 'Goat 羊', imageUrl: `${site}/x.png`, amount: 3800, currency: 'usd', shipName: 'Mei Lin', shipAddress: { line1: '1 Road', city: 'Taipei', country: 'TW' }, ref: 'FP-ABC', firstName: 'Mei' });
  assert.match(o.subject, /Order confirmed/);
  assert.match(o.html, /Tee &lt;b&gt;/);
  assert.match(o.html, /\$38/);
  assert.match(o.html, /Taipei/);
  const m = membershipConfirmEmail(site, { plan: 'lifetime', amount: 3700, currency: 'usd', name: 'Mei' });
  assert.match(m.subject, /lifetime/);
  assert.match(m.html, /\$37 once/);
  const mo = membershipConfirmEmail(site, { plan: 'monthly', amount: 500, currency: 'usd' });
  assert.match(mo.text, /\$5 per month/);
});
