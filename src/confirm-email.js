// Confirmation emails to buyers (Stripe's own receipts are off): merch orders.
// Same table-based look as the other emails in email.js.

import { shell, kicker, h1, p, label, button, section, esc, INK, CARD, MUTED, MONO, sendEmail } from './email.js';

const money = (cents, currency = 'usd') => (cents == null ? '' : `$${(cents / 100).toFixed(2).replace(/\.00$/, '')}${String(currency).toLowerCase() === 'usd' ? '' : ` ${String(currency).toUpperCase()}`}`);
const footer = (site) => `Questions? Reply to this email. It goes to a real person.<br><a href="${site}" style="color:${MUTED}">fourpillarsastro.com</a>`;
const row = (k, v) => `<tr><td valign="top" style="padding:6px 12px 6px 0;width:110px">${label(k)}</td><td style="padding:6px 0;font-family:${MONO};font-size:15px;line-height:1.45;color:${INK}">${v}</td></tr>`;
const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;background:${CARD};border:3px solid ${INK}"><tr><td style="padding:10px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table>`;

function address(a = {}, name) {
  const lines = [name, a.line1, a.line2, [a.postal_code, a.city].filter(Boolean).join(' '), a.state, a.country].filter(Boolean);
  return lines.map(esc).join('<br>');
}

/** order = { product, design, imageUrl, imageBg, amount, currency, shipName, shipAddress, ref, firstName } */
export function orderConfirmEmail(site, o) {
  const hi = o.firstName ? `Thank you, ${esc(o.firstName)}.` : 'Thank you for your order.';
  const img = o.imageUrl ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr><td style="background:${o.imageBg || '#FFFFFF'};border:3px solid ${INK};padding:12px"><img src="${esc(o.imageUrl)}" width="220" alt="Your design" style="display:block;width:220px;max-width:100%;height:auto;border:0"></td></tr></table>` : '';
  const rows = section(`${kicker('ORDER CONFIRMED')}
${h1(hi, 32)}
${p('Your payment went through. We print each piece to order, so it usually ships within 1 to 3 weeks, with free shipping.')}
${img}
${table(row('Item', esc(o.product)) + row('Design', esc(o.design)) + row('Paid', esc(money(o.amount, o.currency))) + (o.shipAddress ? row('Ships to', address(o.shipAddress, o.shipName)) : '') + row('Order ref', esc(o.ref)))}
${p('Want to know where it is, or need to change the address? Just reply to this email.', `font-size:15px;color:${MUTED}`)}`);
  const subject = `Order confirmed: ${o.product}`;
  return {
    subject,
    html: shell({ site, unsub: site, preheader: 'Your payment went through. Your piece is being made.', title: subject, rows, footer: footer(site) }),
    text: `${hi}\n\nYour payment went through. We print each piece to order, so it usually ships within 1 to 3 weeks, with free shipping.\n\nItem: ${o.product}\nDesign: ${o.design}\nPaid: ${money(o.amount, o.currency)}\nOrder ref: ${o.ref}\n\nQuestions or address changes: reply to this email.\n${site}`,
  };
}

export const sendConfirm = (env, to, mail, kind) => sendEmail(env, { to, ...mail, kind });
