// Checkout in a popup on our own page (Stripe Embedded Checkout). Falls back to the Stripe page
// whenever the popup can't open (Stripe.js blocked, old browser, server not set up for it).
//
//   import { pay } from '/js/pay.js';
//   await pay('/api/checkout', { ...order });   // throws Error(message) on a server error

import { visit } from '/js/hit.js';

const STRIPE_JS = 'https://js.stripe.com/endive/stripe.js';
let loading = null;
let current = null;

function loadStripe() {
  if (window.Stripe) return Promise.resolve(window.Stripe);
  loading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = STRIPE_JS;
    s.onload = () => (window.Stripe ? resolve(window.Stripe) : reject(new Error('Stripe.js missing')));
    s.onerror = () => { loading = null; reject(new Error('Stripe.js blocked')); };
    document.head.append(s);
  });
  return loading;
}

async function post(endpoint, body) {
  const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !(data.url || data.clientSecret)) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

function modal() {
  const wrap = document.createElement('div');
  wrap.className = 'pay-modal';
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', 'Checkout');
  wrap.innerHTML = `<div class="pay-box">
<div class="pay-head"><span class="pay-title">SECURE CHECKOUT</span><button type="button" class="pay-close" aria-label="Close checkout">✕</button></div>
<div class="pay-body"><p class="pay-wait">Loading checkout<span class="px-blink">_</span></p><div class="pay-mount"></div></div>
<p class="pay-note">Payments are handled by Stripe. Your card details never reach Four Pillars.</p>
</div>`;
  document.body.append(wrap);
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  const close = () => {
    try { current?.destroy(); } catch {}
    current = null;
    wrap.remove();
    document.body.style.overflow = prevOverflow;
    removeEventListener('keydown', onKey);
  };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  addEventListener('keydown', onKey);
  wrap.querySelector('.pay-close').addEventListener('click', close);
  wrap.addEventListener('click', (ev) => { if (ev.target === wrap) close(); });
  wrap.querySelector('.pay-close').focus();
  return { wrap, close, mount: wrap.querySelector('.pay-mount'), wait: wrap.querySelector('.pay-wait') };
}

/** Open checkout for `endpoint` (POST body). Resolves once the popup is open or the page is leaving. */
export async function pay(endpoint, body) {
  // Start loading Stripe.js while the server creates the session.
  const stripeReady = loadStripe().catch(() => null);
  let data = await post(endpoint, { ...body, embedded: true, visit: visit() });
  const Stripe = data.clientSecret ? await stripeReady : null;
  if (data.clientSecret && Stripe) {
    const m = modal();
    try {
      const stripe = Stripe(data.publishableKey);
      const create = (stripe.createEmbeddedCheckoutPage || stripe.initEmbeddedCheckout).bind(stripe);
      current = await create({ fetchClientSecret: async () => data.clientSecret });
      current.mount(m.mount);
      m.wait.remove();
      return;
    } catch (err) {
      console.error(err);
      m.close();
    }
  }
  // Fallback: the Stripe-hosted page.
  if (!data.url) data = await post(endpoint, { ...body, embedded: false, visit: visit() });
  location.href = data.url;
}
