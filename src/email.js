// Welcome email through Resend. Only runs when RESEND_API_KEY and EMAIL_FROM are set.
// Use a Resend API key restricted to the Four Pillars sending domain.
import { ANIMALS } from './content.js';

export async function sendWelcome(env, { email, animal, token }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const unsub = `${site}/api/unsubscribe?token=${token}`;
  const a = animal ? ANIMALS[animal] : null;
  const line = a ? `Fellow ${a.name} ${a.char}, welcome.` : 'Welcome.';
  const html = `<!doctype html><html><body style="margin:0;background:#F2EEE6;color:#22211F;font-family:Georgia,serif">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<p style="font-family:monospace;letter-spacing:.12em;font-size:13px">FOUR PILLARS · 四柱</p>
<h1 style="font-size:26px;font-weight:normal">${line}</h1>
<p style="font-size:17px;line-height:1.5">Thank you for joining Four Pillars. You will hear from us when new chart-made designs drop, and before the Fire Goat year begins on 4 February 2027.</p>
<p style="font-size:17px;line-height:1.5">Your free reading is always at <a href="${site}" style="color:#A33A2C">${site.replace(/^https?:\/\//, '')}</a>.</p>
<p style="font-size:13px;color:#4F4B46;margin-top:32px">For reflection, not prediction. <a href="${unsub}" style="color:#4F4B46">Unsubscribe</a>.</p>
</div></body></html>`;
  const text = `${line}\n\nThank you for joining Four Pillars. You will hear from us when new chart-made designs drop, and before the Fire Goat year begins on 4 February 2027.\n\nYour free reading: ${site}\n\nUnsubscribe: ${unsub}`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_FROM, to: [email], subject: 'Welcome to Four Pillars', html, text,
      headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
