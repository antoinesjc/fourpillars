// The merch box at the end of every account email (welcome and the Sunday forecast).
// Each email shows one piece made from the reader's chart: the welcome email a random one,
// the weekly email the next one in the rotation, so nobody gets the same piece two weeks
// running. Links go through /go/merch, which counts the click per product and per email
// (email_merch_clicks, shown on /stats) and then opens that piece on the account page.
// Photos are static examples in public/email/merch/ (an example chart, not the reader's), except
// the personal saying: with 20 of them, each reader sees their own (scripts/build-email-photos.mjs).

import { sayingFor } from './saying.js';
import { sayingCode } from './design/saying.js';
import * as paper from './email-paper.js';
import { label, p, INK, RED, MUTED, PIXEL, SMALL, CJK } from './email.js';

const sayingLine = (chart) => {
  const s = sayingFor(chart);
  return `<span style="font-family:${CJK}">${s.zh.join(' ')}</span>: “${s.en}.”`;
};
const photo = (x, chart) => {
  if (!x.saying) return `${x.id}.jpg`;
  const s = chart ? sayingFor(chart) : null;
  return `saying/${x.saying}-${s ? sayingCode(s.stem, s.strong) : 's1s'}.jpg`;
};
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

// `saying`: the piece carries the reader's Chinese saying. Spread out, so they don't come in a row.
export const PROMOS = [
  { id: 'tee', title: 'Wear your eight characters', text: (c) => `Your ${cap(c.animal)} and your four pillars on a heavyweight tee. Printed one at a time.` },
  { id: 'pendant', title: 'Your chart, engraved', text: (c) => `A round pendant with your ${cap(c.animal)} and your eight characters, laser engraved. Steel or gold plated, in a gift box.` },
  { id: 'saying-tee', saying: 'tee', title: 'Wear your Chinese saying', text: (c) => `${sayingLine(c)} In brush characters on a heavyweight tee, with a red seal of your Day Master.`, paper: (c) => `${sayingLine(c)} In heavy cut-paper characters on a heavyweight tee, with the picture of your Day Master.` },
  { id: 'dogtag', title: 'A dog tag of your four pillars', text: (c) => `Your ${cap(c.animal)} on the front and your eight characters below, engraved on steel or gold plate.` },
  { id: 'bar', title: 'Eight characters on a bar', text: () => 'A slim bar necklace engraved with the eight characters of your chart. Small enough to wear every day.' },
  { id: 'saying-bar', saying: 'bar', title: 'Your saying on a necklace', text: (c) => `${sayingLine(c)} Engraved top to bottom on a slim bar, in steel, gold, rose gold or black.` },
  { id: 'bracelet', title: 'Your chart on your wrist', text: () => 'A bar bracelet engraved with your four pillars, in steel, gold or rose gold plate.' },
  { id: 'cardprint', title: 'Your Day Master card, printed', text: (c) => `Your ${cap(c.dayMaster.polarity)} ${cap(c.dayMaster.element)} <span style="font-family:${CJK}">${c.dayMaster.stem}</span> card as a poster or a framed print.` },
  { id: 'saying-bracelet', saying: 'bracelet', title: 'Your saying on your wrist', text: (c) => `${sayingLine(c)} Engraved in brush characters on a bar bracelet, in steel, gold or rose gold.`, paper: (c) => `${sayingLine(c)} Engraved on a bar bracelet, in steel, gold or rose gold.` },
];
export const PROMO_IDS = PROMOS.map((x) => x.id);
const byId = Object.fromEntries(PROMOS.map((x) => [x.id, x]));

/** Welcome email: any piece, at random. */
export const randomPromo = (rand = Math.random) => PROMOS[Math.floor(rand() * PROMOS.length) % PROMOS.length].id;

/** Weekly email: the next piece each week, offset per account so a week's sends are mixed. */
export function weeklyPromo(accountId, monday) {
  const week = Math.floor(Date.parse(`${monday}T00:00:00Z`) / (7 * 86400000));
  return PROMOS[(week + Number(accountId || 0)) % PROMOS.length].id;
}

/** Where a click lands: the piece on the account's merch tab (card prints live under My cards). */
export const promoTarget = (id) => (id === 'cardprint' ? '/account#ac-cards' : `/account?pick=${id}#merch`);

/** The tracked link in an email. */
export const promoLink = (site, id, kind, token) => `${site}/go/merch?${new URLSearchParams({ p: id, e: kind, ...(token ? { t: token } : {}) })}`;

/** HTML row (for the email table) and a plain-text line. look: 'paper' (paper-cut) or 'pixel'. Without a chart, the copy stays general. */
export function promoBlock({ site, id, kind, token, chart, kicker = 'MADE FROM YOUR CHART', look = 'pixel' }) {
  const x = byId[id] || PROMOS[0];
  const href = promoLink(site, x.id, kind, token);
  const text = chart ? ((look === 'paper' && x.paper) || x.text)(chart) : 'Add your birth details on your account page, and this piece is made from your own chart.';
  if (look === 'paper') {
    const html = paper.merchCard({ href, img: `${site}/email/merch/paper/${photo(x, chart)}`, alt: x.title, kicker, title: x.title, text, cta: x.saying ? 'See it with my saying' : 'See it with my chart' });
    return { html, text: `${x.title}: ${href}` };
  }
  const html = `<tr><td class="fp-pad" style="padding:0 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:3px solid ${INK};box-shadow:4px 4px 0 ${RED}"><tr>
<td class="fp-col" width="200" valign="top" style="border-right:3px solid ${INK}"><a href="${href}"><img src="${site}/email/merch/${photo(x, chart)}" width="200" height="200" alt="${x.title}" style="display:block;width:100%;height:auto;border:0"></a></td>
<td class="fp-col" valign="middle" style="padding:16px 18px">${label(kicker, RED)}<p style="margin:6px 0 0;font-family:${PIXEL};font-weight:500;font-size:23px;line-height:1.1;color:${INK}">${x.title}</p>${p(text, `font-size:15px;color:${MUTED};margin-top:8px`)}<p style="margin:12px 0 0"><a href="${href}" style="font-family:${SMALL};font-size:13px;color:${RED}">${x.saying ? 'SEE IT WITH MY SAYING' : 'SEE IT WITH MY CHART'} →</a></p></td>
</tr></table></td></tr>`;
  return { html, text: `${x.title}: ${href}` };
}

// GET /go/merch?p=<piece>&e=<email kind>&t=<account email token>: count, then open the piece.
export async function merchClick(url, env) {
  const id = url.searchParams.get('p');
  const promo = byId[id] ? id : null;
  const kind = ['account-welcome', 'forecast'].includes(url.searchParams.get('e')) ? url.searchParams.get('e') : null;
  if (promo && kind && env.DB) {
    const t = url.searchParams.get('t') || '';
    try {
      const acc = /^[a-f0-9]{32}$/.test(t) ? await env.DB.prepare('SELECT id FROM accounts WHERE email_token = ?').bind(t).first() : null;
      await env.DB.prepare('INSERT INTO email_merch_clicks (kind, product, account_id) VALUES (?, ?, ?)').bind(kind, promo, acc?.id ?? null).run();
    } catch (e) { console.error('merch click', e); }
  }
  const to = new URL(promo ? promoTarget(promo) : '/account#merch', env.SITE_URL);
  // Keep the campaign tags, so the visit still counts as coming from that email.
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign']) if (url.searchParams.get(k)) to.searchParams.set(k, url.searchParams.get(k));
  return Response.redirect(to.toString(), 302);
}
