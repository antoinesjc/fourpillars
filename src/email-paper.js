// Building blocks for emails in the site's paper-cut look (public/css/paper.css): sand background, white
// cards, ink blocks, Archivo capitals. Colour is kept for the five elements, buttons and pictures.
// Table-based with inline styles, like email.js. Archivo and Dela Gothic One load in Apple Mail and iOS;
// Gmail and Outlook fall back to Arial Black and Arial. Small Chinese is always regular weight.
// Pictures are PNG, JPG or GIF: Outlook does not show WebP.

import { esc } from './email.js';

export const INK = '#17191C';
export const SAND = '#F3F2EE';
export const STONE = '#DDDCD8';
export const ASH = '#5B5F65';
export const FIRE = '#CF3F27';
export const EL = { wood: '#257A4C', fire: '#CF3F27', earth: '#A8650A', metal: '#66717A', water: '#2F6FB0' };

export const HEAD = "Archivo,'Arial Black',Arial,Helvetica,sans-serif;font-weight:900;font-stretch:125%;text-transform:uppercase";
export const TEXT = "Archivo,Arial,Helvetica,'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";
export const TC = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;font-weight:400";
export const BIG_TC = "'Dela Gothic One','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";

export const h1 = (t, size = 40) => `<h1 class="fp-h1" style="margin:0;font-family:${HEAD};font-size:${size}px;line-height:1.04;letter-spacing:-.01em;color:${INK}">${t}</h1>`;
export const h2 = (t, color = INK) => `<h2 class="fp-h2" style="margin:8px 0 0;font-family:${HEAD};font-size:24px;line-height:1.12;color:${color}">${t}</h2>`;
export const p = (t, style = '') => `<p style="margin:14px 0 0;font-family:${TEXT};font-size:17px;line-height:1.55;color:${INK};${style}">${t}</p>`;
export const label = (t, color = ASH) => `<p style="margin:0;font-family:${TEXT};font-weight:700;font-size:12px;line-height:1.4;letter-spacing:.06em;text-transform:uppercase;color:${color}">${t}</p>`;
export const tc = (t, style = '') => `<span style="font-family:${TC};${style}">${t}</span>`;
/** A big character (40px and up): the only place for the heavy Chinese face. */
export const bigTc = (t, color, size = 46) => `<div style="font-family:${BIG_TC};font-size:${size}px;line-height:1.14;color:${color}">${t}</div>`;
export const button = (href, t, bg = FIRE) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:22px"><tr><td style="background:${bg};border-radius:999px"><a href="${href}" style="display:inline-block;padding:15px 28px;font-family:${TEXT};font-weight:800;font-size:16px;line-height:1.2;color:#FFFFFF;text-decoration:none">${t}</a></td></tr></table>`;

export const section = (inner, style = '') => `<tr><td class="fp-pad" style="padding:32px 12px 0;${style}">${inner}</td></tr>`;
/** A rounded block across the email: white card or ink band. */
export const block = (inner, bg = '#FFFFFF', pad = '24px 24px 26px') => `<tr><td style="padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="fp-block" style="background:${bg};border-radius:20px;padding:${pad}">${inner}</td></tr></table></td></tr>`;
/** The picture at the top. */
export const hero = (src, alt, height) => `<tr><td style="padding:12px 0 0;font-size:0;line-height:0"><img src="${src}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;height:auto;border:0;border-radius:20px"></td></tr>`;
/** One merch piece: photo on the left, words and a button on the right. */
export const merchCard = ({ href, img, alt, kicker, title, text, cta }) => `<tr><td style="padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:20px"><tr>
<td class="fp-col" width="250" valign="middle" style="font-size:0;line-height:0"><a href="${href}"><img class="fp-merch" src="${img}" width="250" height="250" alt="${alt}" style="display:block;width:100%;height:auto;border:0;border-radius:20px 0 0 20px"></a></td>
<td class="fp-col" valign="middle" style="padding:22px 24px 24px">${label(kicker, FIRE)}<p style="margin:8px 0 0;font-family:${HEAD};font-size:21px;line-height:1.12;color:${INK}">${title}</p>${p(text, `font-size:16px;line-height:1.5;color:${ASH};margin-top:10px`)}${button(href, cta, INK).replace('margin-top:22px', 'margin-top:16px')}</td>
</tr></table></td></tr>`;

export function paperShell({ site, unsub, preheader, title, rows, footer }) {
  const link = 'color:#FFFFFF';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&amp;family=Dela+Gothic+One&amp;family=Noto+Sans+TC:wght@400&amp;display=swap" rel="stylesheet">
<style>body{font-synthesis-weight:none}@media (max-width:620px){.fp-wrap{width:100%!important}.fp-col{display:block!important;width:100%!important;box-sizing:border-box}.fp-pad{padding-left:6px!important;padding-right:6px!important}.fp-block{padding:22px 16px 24px!important}.fp-h1{font-size:33px!important}.fp-h2{font-size:21px!important}.fp-tile3{margin-bottom:8px}.fp-gap{display:none!important}.fp-merch{border-radius:20px 20px 0 0!important}}</style>
</head>
<body style="margin:0;padding:0;background:${SAND}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${SAND}"><tr><td align="center" style="padding:20px 12px 28px">
<table role="presentation" class="fp-wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px">
<tr><td style="background:#FFFFFF;border-radius:999px;padding:14px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><a href="${site}"><img src="${site}/email/logo-paper.png" width="188" height="22" alt="Four Pillars" style="display:block;border:0;width:188px;height:22px"></a></td>
<td align="right" style="font-family:${TC};font-size:15px;color:${ASH}">四柱</td>
</tr></table></td></tr>
${rows}
<tr><td style="padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td class="fp-block" style="background:${INK};border-radius:20px;padding:22px 24px;font-family:${TEXT};font-size:14px;line-height:1.6;color:#C9C9C6">
${(footer || `Reply to this email any time. It goes to a real person.<br>
For reflection, not prediction. · <a href="${unsub}">Unsubscribe</a> · <a href="${site}">fourpillarsastro.com</a>`).replaceAll('<a href', `<a style="${link}" href`)}
</td></tr></table></td></tr>
</table></td></tr></table>
</body></html>`;
}
