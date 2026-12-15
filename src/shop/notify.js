// "New order" email to the shop owner after each paid order, so nothing waits unseen in Printify.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const STATUS = {
  on_hold: { title: 'New order: approve it in Printify', line: 'It is waiting On hold in Printify. Check the design, then send it to production.', button: 'Approve in Printify' },
  in_production: { title: 'New order: sent to production', line: 'It went straight to production in Printify.', button: 'Open in Printify' },
  send_failed: { title: 'New order NEEDS ATTENTION: approve it in Printify', line: 'The Printify order was created, but sending it to production failed (often a missing Printify payment method or balance). It is waiting On hold: fix the cause, then send it to production by hand.', button: 'Open in Printify' },
  failed: { title: 'New order NEEDS ATTENTION', line: 'The customer paid, but the Printify order could not be created. Stripe will retry; if this keeps failing, place it by hand.', button: 'Open Printify orders' },
};

export function printifyOrderUrl(shopId, orderId) {
  return orderId ? `https://printify.com/app/store/${shopId}/order/${orderId}` : `https://printify.com/app/store/${shopId}/orders/1`;
}

const money = (cents, currency) => (cents == null ? '?' : `${(cents / 100).toFixed(2)} ${String(currency || 'usd').toUpperCase()}`);

/**
 * Build the email. `order` = { status: 'on_hold'|'in_production'|'failed', product, design, imageUrl,
 * amount, currency, country, customer, sessionId, printifyId, shopId, error }.
 */
export function buildOrderEmail(order) {
  const s = STATUS[order.status] || STATUS.failed;
  const link = printifyOrderUrl(order.shopId, order.printifyId);
  const rows = [
    ['Product', order.product],
    ['Design', order.design],
    ['Paid', money(order.amount, order.currency)],
    ['Ships to', order.country || '?'],
    ['Customer', order.customer || '?'],
    ['Printify order', order.printifyId || 'not created'],
    ['Stripe session', order.sessionId],
  ];
  if (order.error) rows.push(['Error', order.error]);
  const subject = `${s.title} · ${order.product} · ${money(order.amount, order.currency)}`;
  const html = `<!doctype html><html><body style="margin:0;background:#F4F1EA;font-family:Helvetica,Arial,sans-serif;color:#22211F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F1EA"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #E2DCD0">
<tr><td style="padding:24px 28px 8px"><p style="margin:0;font-size:12px;letter-spacing:3px">FOUR PILLARS · SHOP</p>
<h1 style="margin:12px 0 6px;font-size:22px;font-weight:normal">${esc(s.title)}</h1>
<p style="margin:0;font-size:14px;color:#5A5650">${esc(s.line)}</p></td></tr>
${order.imageUrl ? `<tr><td align="center" style="padding:16px 28px"><img src="${esc(order.imageUrl)}" alt="Print file" width="240" style="display:block;width:240px;max-width:100%;height:auto;background:${esc(order.imageBg || '#FFFFFF')};border:1px solid #E2DCD0"></td></tr>` : ''}
<tr><td style="padding:8px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
${rows.map(([k, v]) => `<tr><td style="padding:5px 0;color:#8A847A;width:130px;vertical-align:top">${esc(k)}</td><td style="padding:5px 0">${esc(v)}</td></tr>`).join('\n')}
</table></td></tr>
<tr><td style="padding:16px 28px 28px"><a href="${esc(link)}" style="display:inline-block;background:#22211F;color:#FFFFFF;text-decoration:none;padding:12px 22px;font-size:14px;letter-spacing:1px">${esc(s.button)}</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [s.title, s.line, '', ...rows.map(([k, v]) => `${k}: ${v}`), '', `${s.button}: ${link}`, order.imageUrl ? `Print file: ${order.imageUrl}` : ''].join('\n');
  return { subject, html, text };
}

// Never throws: a failed notification must not fail the order.
export async function sendOrderEmail(env, order) {
  if (!env.RESEND_API_KEY) return false;
  try {
    const { subject, html, text } = buildOrderEmail({ shopId: env.PRINTIFY_SHOP_ID, ...order });
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [env.ORDER_NOTIFY_TO || 'hello@fourpillarsastro.com'], subject, html, text }),
    });
    if (!res.ok) console.error(`order email: Resend ${res.status}: ${await res.text()}`);
    return res.ok;
  } catch (err) {
    console.error('order email failed', err);
    return false;
  }
}
