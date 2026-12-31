import { logSent, kindTag } from './email-log.js';
import { campaignKey, tagLinks } from './campaign.js';
import * as paper from './email-paper.js';

// The old newsletter emails (welcome series, launch, cards), sent through Resend. Since Dec 19
// 2026 the site is account-only: new accounts get the account welcome email (account-email.js)
// and the series below is no longer sent. sendEmail() at the bottom sends every email.
//
// Original notes: Emails only go out when RESEND_API_KEY and EMAIL_FROM are set.
// Use a Resend API key restricted to the Four Pillars sending domain.
//
//   1. welcome     on sign-up        (subscribe() in index.js)
//   2. fireGoat    7 days later      (runSeries() in series.js, hourly cron)
//   3. collection  14 days later
//
// The emails are general on purpose: most people who sign up have no chart on file, and
// birth data is never stored. Layout is table-based with inline styles so it holds up in
// Gmail and Outlook. The pixel fonts load in Apple Mail and iOS; elsewhere they fall back
// to a plain monospace face. Images are static files in public/email/.

export const INK = '#22211F';
export const PAPER = '#F2EEE6';
export const CARD = '#FAF8F3';
export const RED = '#A33A2C';
export const MUTED = '#4F4B46';
export const BODY = '#3D3A36';
const WOOD = '#5E8A5C';
const EARTH = '#5C3D24';

const ORDER = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const ZH = { rat: '鼠', ox: '牛', tiger: '虎', rabbit: '兔', dragon: '龍', snake: '蛇', horse: '馬', goat: '羊', monkey: '猴', rooster: '雞', dog: '狗', pig: '豬' };
// Image sizes in CSS px (the PNGs are drawn at 2x).
const ICON = { rat: [64, 44], ox: [64, 56], tiger: [64, 56], rabbit: [48, 52], dragon: [64, 60], snake: [56, 52], horse: [68, 60], goat: [56, 56], monkey: [56, 56], rooster: [56, 56], dog: [56, 52], pig: [64, 44] };

// How the Goat (未) meets each sign. Same associations as YEAR_AHEAD in content.js.
const GOAT_MEETS = {
  goat: ['本命', 'Your own year. Move carefully, finish what you start, wear a little red.', RED],
  horse: ['六合', 'Secret friend. Quiet support and help from unexpected places.', WOOD],
  rabbit: ['三合', 'Affinity. Build momentum and join forces.', WOOD],
  pig: ['三合', 'Affinity. Build momentum and join forces.', WOOD],
  ox: ['沖', 'Clash. Change and movement: travel, renovate, pause before big decisions.', RED],
  rat: ['害', 'Friction. Say what you mean, keep promises light.', '#8A6A2E'],
};
const EASY = 'Easy company. A calm, steady year.';

// Year-of-the-Goat dates (UTC midnight is close enough for choosing copy).
const LICHUN = Date.UTC(2027, 1, 4);
const NEW_YEAR = Date.UTC(2027, 1, 6);
const ORDER_BY = Date.UTC(2027, 0, 21); // last day to order for US delivery before New Year: 20 January

export const PIXEL = "'FP Five', 'Pixelify Sans','Courier New',monospace";
export const MONO = "'Space Grotesk',Arial,Helvetica,sans-serif"; // readable body text (was VT323)
export const SMALL = "'Space Grotesk',Arial,Helvetica,sans-serif;font-weight:700;text-transform:uppercase"; // small labels (was Silkscreen)
export const CJK_PX = "'DotGothic16','Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif"; // big pixel characters
export const CJK = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif";

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// --- building blocks -----------------------------------------------------------------

export const kicker = (t) => `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${INK};color:${PAPER};font-family:${SMALL};font-size:12px;letter-spacing:.04em;padding:5px 10px">${t}</td></tr></table>`;
export const h1 = (t, size = 38) => `<h1 style="margin:16px 0 0;font-family:${PIXEL};font-weight:500;font-size:${size}px;line-height:1.08;color:${INK}">${t}</h1>`;
export const h2 = (t) => `<h2 style="margin:8px 0 0;font-family:${PIXEL};font-weight:500;font-size:25px;line-height:1.12;color:${INK}">${t}</h2>`;
export const p = (t, style = '') => `<p style="margin:12px 0 0;font-family:${MONO};font-size:16px;line-height:1.5;color:${BODY};${style}">${t}</p>`;
export const label = (t, color = MUTED) => `<p style="margin:0;font-family:${SMALL};font-size:11px;letter-spacing:.06em;color:${color}">${t}</p>`;
export const cjk = (t, style = '') => `<span style="font-family:${CJK};${style}">${t}</span>`;
export const button = (href, t) => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:${RED};border:3px solid ${INK};box-shadow:4px 4px 0 ${INK}"><a href="${href}" style="display:inline-block;padding:14px 22px;font-family:${PIXEL};font-weight:500;font-size:17px;letter-spacing:.02em;color:${PAPER};text-decoration:none">${t}</a></td></tr></table>`;
export const section = (inner, style = '') => `<tr><td class="fp-pad" style="padding:28px;${style}">${inner}</td></tr>`;
const next = (t) => `<tr><td class="fp-pad" style="padding:0 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border:3px dashed #8E887F;padding:14px 16px">${label('COMING NEXT')}${p(t, 'margin-top:6px')}</td></tr></table></td></tr>`;

export function shell({ site, unsub, preheader, title, rows, footer }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<title>${esc(title)}</title>
<link href="https://fonts.googleapis.com/css2?family=DotGothic16&amp;family=Pixelify+Sans:wght@500&amp;family=Space+Grotesk:wght@400;700&amp;family=Noto+Sans+TC:wght@400&amp;display=swap" rel="stylesheet">
<style>@font-face{font-family:'FP Five';src:url(${site}/fonts/fp-five.woff2) format('woff2');unicode-range:U+35}@media (max-width:620px){.fp-wrap{width:100%!important}.fp-col{display:block!important;width:100%!important;box-sizing:border-box}.fp-gap{display:none!important}.fp-pad{padding-left:16px!important;padding-right:16px!important}.fp-tile{padding:0 2px 5px!important}}</style>
</head>
<body style="margin:0;padding:0;background:#E4DED3">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#E4DED3"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" class="fp-wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:${PAPER};border:3px solid ${INK}">
<tr><td class="fp-pad" style="padding:18px 28px;border-bottom:3px solid ${INK}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><a href="${site}"><img src="${site}/email/logo.png" width="124" height="36" alt="Four Pillars" style="display:block;border:0;height:36px;width:124px"></a></td>
<td align="right" style="font-family:${SMALL};font-size:11px;letter-spacing:.06em;color:${MUTED}">${cjk('四柱')} · BAZI</td>
</tr></table></td></tr>
${rows}
<tr><td class="fp-pad" style="padding:20px 28px;border-top:3px solid ${INK};font-family:${MONO};font-size:15px;line-height:1.5;color:${MUTED}">
${footer || `Reply to this email any time. It goes to a real person.<br>
For reflection, not prediction. · <a href="${unsub}" style="color:${MUTED}">Unsubscribe</a> · <a href="${site}" style="color:${MUTED}">fourpillarsastro.com</a>`}
</td></tr>
</table></td></tr></table>
</body></html>`;
}

const animalImg = (site, a, scale = 1) => {
  const [w, h] = ICON[a];
  return `<img src="${site}/email/animals/${a}.png" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}" alt="${a}" style="display:block;border:0;margin:0 auto">`;
};

// --- 1. welcome ------------------------------------------------------------------------

function welcome(site) {
  const reading = `${site}/#chart`;
  const grid = [ORDER.slice(0, 6), ORDER.slice(6)].map((row) => `<tr>${row.map((a) => `<td align="center" valign="bottom" width="16%" style="padding:8px 2px">${animalImg(site, a, 0.7)}<div style="margin-top:6px;font-family:${CJK};font-size:17px;color:${INK}">${ZH[a]}</div></td>`).join('')}</tr>`).join('');
  const pillar = (t, chars, cols) => `<td width="25%" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${CARD};border:3px solid ${INK};padding:10px 0">${label(t)}<div style="font-family:${CJK_PX};font-size:38px;line-height:1.1;color:${cols[0]}">${chars[0]}</div><div style="font-family:${CJK_PX};font-size:38px;line-height:1.1;color:${cols[1]}">${chars[1]}</div></td></tr></table></td>`;
  const bullet = (b, t) => `<tr><td valign="top" style="padding:4px 10px 4px 0;color:${RED};font-family:${MONO};font-size:16px">■</td><td style="padding:4px 0;font-family:${MONO};font-size:16px;line-height:1.45;color:${BODY}"><b style="color:${INK}">${b}</b> ${t}</td></tr>`;
  const card = (href, title, sub) => `<td class="fp-col" width="50%" valign="top" style="padding:0 6px 8px 0"><a href="${href}" style="display:block;text-decoration:none;background:${CARD};border:2px solid ${INK};padding:12px 14px"><span style="display:block;font-family:${PIXEL};font-size:21px;color:${INK}">${title}</span><span style="display:block;font-family:${MONO};font-size:15px;color:${MUTED}">${sub}</span></a></td>`;
  const rows = section(`${kicker(`WELCOME · ${cjk('歡迎')}`)}
${h1('Welcome to Four Pillars.')}
${p('Thank you for joining. Over the next two weeks we will send you two short emails: what the coming Fire Goat year means for each sign, and something to mark the New Year.')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:${CARD};border:3px solid ${INK}"><tr><td style="padding:10px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${grid}</table></td></tr></table>`)
    + section(`${label('YOU ARE MORE THAN YOUR ANIMAL')}
${h2('Your birth moment is written in eight characters.')}
${p(`BaZi (${cjk('八字')}), the Four Pillars of Destiny, turns the year, month, day and hour you were born into four pairs of characters. Each one carries an element: wood, fire, earth, metal or water.`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px"><tr>${pillar('HOUR', '丙午', [RED, RED])}${pillar('DAY', '乙卯', [WOOD, WOOD])}${pillar('MONTH', '戊寅', [EARTH, WOOD])}${pillar('YEAR', '丁未', [RED, EARTH])}</tr></table>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px">${bullet('Your year animal', 'is only one of the eight.')}${bullet('Your Day Master,', 'the top of the day pillar, is the real “you” of the chart.')}${bullet('The balance of elements', 'shows what you have plenty of, and what you look for.')}</table>
${button(reading, 'GET YOUR FREE READING →')}
${p('Takes a minute: your birth date, and the time and place if you know them. Nothing is stored.', `font-size:15px;color:${MUTED}`)}`, `border-top:3px solid ${INK}`)
    + section(`${label('NEW HERE? START WITH')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px"><tr>${card(`${site}/what-is-bazi`, 'What is BaZi?', 'A 5-minute guide to the four pillars')}${card('https://www.instagram.com/fourpillars.astro/', '@fourpillars.astro', 'Daily notes on Instagram')}</tr></table>`, 'padding-top:0')
    + next(`In a week: 2027 is the Fire Goat ${cjk('丁未')}. What it means for your sign, and the two dates to know before it starts.`);
  return {
    subject: 'Welcome to Four Pillars 四柱',
    preheader: 'You are more than your animal. Here is what the other seven characters say.',
    rows,
    text: `Welcome to Four Pillars.

Thank you for joining. Over the next two weeks we will send you two short emails: what the coming Fire Goat year means for each sign, and something to mark the New Year.

YOU ARE MORE THAN YOUR ANIMAL
BaZi (八字), the Four Pillars of Destiny, turns the year, month, day and hour you were born into four pairs of characters. Each one carries an element: wood, fire, earth, metal or water.
- Your year animal is only one of the eight.
- Your Day Master, the top of the day pillar, is the real "you" of the chart.
- The balance of elements shows what you have plenty of, and what you look for.

Get your free reading (takes a minute, nothing is stored): ${reading}

New here? What is BaZi: ${site}/what-is-bazi
Instagram: https://www.instagram.com/fourpillars.astro/

Coming next, in a week: 2027 is the Fire Goat 丁未, and what it means for your sign.`,
  };
}

// --- 2. Fire Goat 2027 -----------------------------------------------------------------

function fireGoat(site, now) {
  const reading = `${site}/#chart`;
  const beforeSpring = now < LICHUN;
  const cell = (a) => {
    const [tag, desc, col] = GOAT_MEETS[a] || ['', EASY, MUTED];
    return `<td class="fp-col" width="50%" valign="top" style="padding:0 4px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CARD};border:2px solid ${INK}"><tr>
<td width="44" valign="middle" style="padding:8px 4px 8px 10px">${animalImg(site, a, 0.6)}</td>
<td valign="middle" style="padding:8px 10px 8px 6px;font-family:${MONO};line-height:1.1"><span style="font-size:16px;color:${INK}">${a[0].toUpperCase() + a.slice(1)} ${cjk(ZH[a])}</span>${tag ? ` ${cjk(tag, `font-size:14px;color:${col}`)}` : ''}<br><span style="font-size:14px;color:${MUTED}">${desc}</span></td>
</tr></table></td>`;
  };
  const pairs = [];
  for (let i = 0; i < ORDER.length; i += 2) pairs.push(`<tr>${cell(ORDER[i])}${cell(ORDER[i + 1])}</tr>`);
  const date = (bg, fg, sub, day, zh, what) => `<td class="fp-col" width="50%" valign="top" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${bg};padding:14px;color:${PAPER}"><p style="margin:0;font-family:${SMALL};font-size:11px;color:${fg}">${sub}</p><p style="margin:4px 0 0;font-family:${PIXEL};font-size:30px;line-height:1">${day}</p><p style="margin:4px 0 0;font-family:${MONO};font-size:15px">${cjk(zh)} ${what}</p></td></tr></table></td>`;
  const tradition = beforeSpring ? 'BEFORE 4 FEBRUARY, TRADITION SAYS' : 'FOR THE YEAR AHEAD, TRADITION SAYS';
  const rows = section(`${kicker(`THE YEAR AHEAD · ${cjk('丁未')}`)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px"><tr>
<td class="fp-col" width="200" valign="top" style="padding-right:20px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${CARD};border:3px solid ${INK};padding:14px"><img src="${site}/email/goat-fire.png" width="140" height="140" alt="Pixel goat" style="display:block;border:0"><div style="margin-top:6px;font-family:${CJK_PX};font-size:28px;color:${RED}">丁未</div></td></tr></table></td>
<td class="fp-col" valign="middle">${h1('2027 is the Fire Goat.', 36)}${p(`${cjk('丁')} Yin Fire, a candle flame, sits on ${cjk('未')} the Goat, warm earth at the end of summer. Fire feeds earth: a gentle, creative, home-making year.`)}</td>
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr>${date(INK, '#E8B4A8', 'BAZI YEAR BEGINS', '4 Feb', '立春', 'start of spring')}${date(RED, '#F6D8D0', 'LUNAR NEW YEAR', '6 Feb', '春節', 'the celebration')}</tr></table>
${p(`Why two dates? BaZi counts the year from ${cjk('立春')}, the solar start of spring. If you were born between New Year’s Day and 4 February, your animal may be the one before the one you were told.`, `font-size:15px;color:${MUTED}`)}`)
    + section(`${label('HOW THE GOAT MEETS EACH SIGN')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">${pairs.join('')}</table>
<p style="margin:16px 0 0">${label(tradition)}</p>
<ol style="margin:8px 0 0;padding-left:24px;font-family:${MONO};font-size:16px;line-height:1.5;color:${BODY}"><li>Clear the clutter and settle small debts.</li><li>Born in a Goat year? Wear a little red for protection.</li><li>Write down one thing to grow this year.</li></ol>
${button(`${site}/2027-fire-goat`, 'READ THE FULL 2027 GUIDE →')}
${p(`Your animal is one pillar of four. <a href="${reading}" style="color:${RED}">Get your free reading</a> to check 2027 against your whole chart.`, `font-size:15px;color:${MUTED}`)}`, `border-top:3px solid ${INK}`)
    + next(now < NEW_YEAR ? 'Next week: the Zodiac Collection, with time to arrive before Lunar New Year.' : 'Next week: the Zodiac Collection, twelve pixel animals for the Year of the Goat.');
  const meets = ORDER.map((a) => `- ${a[0].toUpperCase() + a.slice(1)} ${ZH[a]}: ${(GOAT_MEETS[a] || ['', EASY])[1]}`).join('\n');
  return {
    subject: '2027 is the Fire Goat 丁未. Here is what it means for your sign',
    preheader: `All twelve animals, the two dates to know${beforeSpring ? ', and three things to do before 4 February' : ''}.`,
    rows,
    text: `2027 is the Fire Goat (丁未).

丁 Yin Fire, a candle flame, sits on 未 the Goat, warm earth at the end of summer. Fire feeds earth: a gentle, creative, home-making year.

4 February (立春): the BaZi year begins.
6 February (春節): Lunar New Year.
BaZi counts the year from 立春, so if you were born between New Year's Day and 4 February, your animal may be the one before the one you were told.

HOW THE GOAT MEETS EACH SIGN
${meets}

${tradition[0] + tradition.slice(1).toLowerCase()}:
1. Clear the clutter and settle small debts.
2. Born in a Goat year? Wear a little red for protection.
3. Write down one thing to grow this year.

The full 2027 guide: ${site}/2027-fire-goat
See how 2027 meets your whole chart: ${reading}`,
  };
}

// --- 3. Zodiac Collection -------------------------------------------------------------

function collection(site, now) {
  const shop = `${site}/shop`;
  const beforeNewYear = now < NEW_YEAR;
  const product = (slug, img, name, price) => `<td class="fp-col" width="33%" valign="top" style="padding:0 6px 10px 0"><a href="${shop}/${slug}" style="text-decoration:none;color:${INK}"><img src="${site}/email/${img}" width="172" height="172" alt="${name}" style="display:block;width:100%;max-width:172px;height:auto;border:2px solid ${INK}"><span style="display:block;margin-top:6px;font-family:${MONO};font-size:15px;color:${INK}">${name}</span><span style="display:block;font-family:${SMALL};font-size:12px;color:${RED}">${price}</span></a></td>`;
  let shipping;
  if (now < ORDER_BY) shipping = ['FREE SHIPPING · ORDER BY 20 JANUARY', 'to arrive before Lunar New Year on 6 February (US). Every piece is printed to order, so it takes a little longer than off the shelf.'];
  else shipping = ['FREE SHIPPING', 'Every piece is printed to order when you buy it, so allow one to two weeks for delivery.'];
  const rows = section(`${kicker('THE ZODIAC COLLECTION')}
${h1(beforeNewYear ? 'Twelve animals, in pixels. Ready for the New Year.' : 'Twelve animals, in pixels. For the Year of the Goat.', 34)}
${p('Minimal black pixel animals with their Chinese character, on tees, totes, prints, mugs and more. Pick your sign, or the Goat for the year ahead.')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr>${product('zodiac-tee', 'goat-tee.jpg', 'Zodiac animal tee', '$38')}${product('twelve-tote', 'twelve-tote.jpg', 'The Twelve tote', '$24')}${product('zodiac-print', 'animal-print.jpg', 'Zodiac animal print', '$28')}</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px;background:${CARD};border:2px solid ${INK}"><tr>
<td width="56" align="center" style="padding:12px 0 12px 12px;font-family:${CJK_PX};font-size:40px;line-height:1;color:${RED}">福</td>
<td style="padding:12px 14px;font-family:${MONO};line-height:1.15"><a href="${shop}/goat-new-year-cards" style="font-size:16px;color:${INK};text-decoration:none">Year of the Goat New Year cards, pack of 10 · $32</a><br><span style="font-size:14px;color:${MUTED}">Plus stickers, caps, crewnecks, phone cases and red socks.</span></td>
</tr></table>
${button(shop, 'SHOP ALL TWELVE →')}`)
    + `<tr><td class="fp-pad" style="padding:0 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:3px solid ${INK}"><tr>
<td class="fp-col" width="200" valign="top" style="border-right:3px solid ${INK}"><img src="${site}/email/chart-tee.jpg" width="200" height="222" alt="Black tee with a pixel goat and the eight characters of a chart" style="display:block;width:100%;height:auto;border:0"></td>
<td class="fp-col" valign="middle" style="padding:16px">${label('ONE OF ONE')}<p style="margin:6px 0 0;font-family:${PIXEL};font-size:23px;line-height:1.1;color:${INK}">Or wear your own chart</p>${p('Get your free reading, then add your eight characters under your animal. Printed one at a time.', `font-size:15px;color:${MUTED};margin-top:8px`)}<p style="margin:10px 0 0"><a href="${site}/#chart" style="font-family:${SMALL};font-size:13px;color:${RED}">GET YOUR READING →</a></p></td>
</tr></table></td></tr>
<tr><td class="fp-pad" style="padding:24px 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${INK};padding:14px 16px"><p style="margin:0;font-family:${SMALL};font-size:11px;color:#E8B4A8">${shipping[0]}</p><p style="margin:4px 0 0;font-family:${MONO};font-size:16px;line-height:1.45;color:${PAPER}">${shipping[1]}</p></td></tr></table></td></tr>`;
  return {
    subject: beforeNewYear ? 'The Zodiac Collection, in time for the Year of the Goat' : 'The Zodiac Collection: twelve animals for the Year of the Goat',
    preheader: now < ORDER_BY ? 'Twelve pixel animals on tees, totes, prints and cards. Order by 20 January for delivery before 6 February.' : 'Twelve pixel animals on tees, totes, prints and cards. Free shipping.',
    rows,
    text: `The Zodiac Collection

Minimal black pixel animals with their Chinese character, on tees, totes, prints, mugs and more. Pick your sign, or the Goat for the year ahead.

- Zodiac animal tee, $38: ${shop}/zodiac-tee
- The Twelve tote, $24: ${shop}/twelve-tote
- Zodiac animal print, $28: ${shop}/zodiac-print
- Year of the Goat New Year cards, pack of 10, $32: ${shop}/goat-new-year-cards

Shop all twelve: ${shop}

Or wear your own chart: get your free reading, then add your eight characters under your animal. ${site}/#chart

${shipping[0]}: ${shipping[1]}`,
  };
}

// --- one-off: waitlist launch ------------------------------------------------------------

function launch(site) {
  const reading = `${site}/#chart`;
  const ig = 'https://www.instagram.com/fourpillars.astro/';
  const grid = [ORDER.slice(0, 6), ORDER.slice(6)].map((row) => `<tr>${row.map((a) => `<td align="center" valign="bottom" width="16%" style="padding:8px 2px">${animalImg(site, a, 0.7)}<div style="margin-top:6px;font-family:${CJK};font-size:17px;color:${INK}">${ZH[a]}</div></td>`).join('')}</tr>`).join('');
  const item = (n, title, body, href, link) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;background:${CARD};border:2px solid ${INK}"><tr>
<td width="30" valign="top" style="padding:14px 0 14px 16px;font-family:${PIXEL};font-size:30px;line-height:1;color:${RED}">${n}</td>
<td valign="top" style="padding:14px 16px 14px 12px"><p style="margin:0;font-family:${PIXEL};font-size:22px;line-height:1.1;color:${INK}">${title}</p>${p(body, 'margin-top:4px;font-size:15px;line-height:1.45')}<p style="margin:6px 0 0"><a href="${href}" style="font-family:${SMALL};font-size:12px;color:${RED}">${link}</a></p></td>
</tr></table>`;
  const rows = section(`${kicker(`IT’S HERE · ${cjk('開張')}`)}
${h1('You waited. Four Pillars is open.')}
${p('You joined the waiting list for the Four Pillars app. Thank you for your patience. Instead of an app you have to download, we built it as a website, so it works on any phone or computer, free, with no account.')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;background:${CARD};border:3px solid ${INK}"><tr><td style="padding:10px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${grid}</table></td></tr></table>`)
    + section(`${label('WHAT YOU CAN DO TODAY')}
${item('1', 'Get your free BaZi reading', 'Your four pillars, your Day Master, your five-element balance and your best matches. Birth date, plus time and place if you know them. Nothing is stored.', reading, 'GET YOUR READING →')}
${item('2', 'See what 2027 holds', `The Fire Goat ${cjk('丁未')} arrives on 4 February (${cjk('立春')}) and Lunar New Year is 6 February. Our 2027 guide shows how the Goat meets each of the twelve signs.`, `${site}/2027-fire-goat`, 'READ THE 2027 GUIDE →')}
${item('3', 'New to BaZi?', 'A 5-minute guide to the four pillars, the ten Day Masters and the five elements.', `${site}/what-is-bazi`, 'WHAT IS BAZI →')}
${item('4', 'The Zodiac Collection', 'Twelve pixel animals on tees, totes, prints, mugs and New Year cards. Or put your own eight characters under your animal.', `${site}/shop`, 'VISIT THE SHOP →')}
${button(site, 'OPEN FOUR PILLARS →')}`, `border-top:3px solid ${INK}`)
    + section(`${p(`Follow <a href="${ig}" style="color:${INK};font-weight:bold">@fourpillars.astro</a> on Instagram for short notes on the elements, the animals and the year ahead.`, 'margin-top:0')}
${p('We’ll write now and then when there’s something worth your time: new designs, the seasons, the year ahead. If that’s not for you, unsubscribe below. No hard feelings.', `color:${MUTED};font-size:19px`)}
${p('Thank you for being here first.<br>Antoine · Four Pillars')}`, `border-top:3px solid ${INK}`);
  return {
    subject: 'Four Pillars is open: your free BaZi reading is ready',
    preheader: 'You joined the waiting list. Here is what we built, and it is free.',
    rows,
    text: `You waited. Four Pillars is open.

You joined the waiting list for the Four Pillars app. Thank you for your patience. Instead of an app you have to download, we built it as a website, so it works on any phone or computer, free, with no account.

WHAT YOU CAN DO TODAY

1. Get your free BaZi reading
Your four pillars, your Day Master, your five-element balance and your best matches. Nothing is stored.
${reading}

2. See what 2027 holds
The Fire Goat 丁未 arrives on 4 February (立春) and Lunar New Year is 6 February. Our 2027 guide shows how the Goat meets each of the twelve signs.
${site}/2027-fire-goat

3. New to BaZi?
A 5-minute guide to the four pillars, the ten Day Masters and the five elements.
${site}/what-is-bazi

4. The Zodiac Collection
Twelve pixel animals on tees, totes, prints, mugs and New Year cards.
${site}/shop

Follow @fourpillars.astro on Instagram: ${ig}

We'll write now and then when there's something worth your time. If that's not for you, unsubscribe below. No hard feelings.

Thank you for being here first.
Antoine · Four Pillars`,
  };
}

// --- one-off: Day Master cards ("Which card are you?") -------------------------------------

const CARD_TEN = [['I', '甲', 'Tall Tree', WOOD], ['II', '乙', 'Climbing Vine', WOOD], ['III', '丙', 'Sun', RED], ['IV', '丁', 'Candle Flame', RED], ['V', '戊', 'Mountain', EARTH], ['VI', '己', 'Garden Soil', EARTH], ['VII', '庚', 'Sword', '#6E6A64'], ['VIII', '辛', 'Jewel', '#6E6A64'], ['IX', '壬', 'Great River', '#3B5B7A'], ['X', '癸', 'Rain', '#3B5B7A']];

function cards(site) {
  const account = `${site}/account`;
  const tile = ([n, zh, name, col]) => `<td class="fp-tile" width="20%" valign="top" style="padding:0 3px 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${CARD};border:2px solid ${INK};border-top:6px solid ${col};padding:8px 2px 9px"><div style="font-family:${PIXEL};font-size:12px;color:#B08A3A">${n}</div><div style="font-family:${CJK_PX};font-size:30px;line-height:1.15;color:${col}">${zh}</div><div style="font-family:${MONO};font-size:12px;line-height:1.2;color:${INK}">${name}</div></td></tr></table></td>`;
  const step = (n, b, t) => `<tr><td valign="top" width="40" style="padding:6px 12px 6px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" width="32" height="32" style="background:${INK};color:${PAPER};font-family:${PIXEL};font-size:18px;line-height:32px">${n}</td></tr></table></td><td style="padding:6px 0;font-family:${MONO};font-size:16px;line-height:1.45;color:${BODY}"><b style="color:${INK}">${b}</b><br>${t}</td></tr>`;
  const rows = section(`${kicker(`NEW · ${cjk('新')}`)}
${h1('Which card are you?')}
${p('Your Day Master is the heart of your birth chart: the element you were born as. We drew it as a card. There are ten of them, and one is yours.')}`, 'padding-bottom:8px')
    + `<tr><td class="fp-pad" style="padding:8px 28px 0"><a href="${account}"><img src="${site}/email/day-master-cards.jpg" width="544" alt="Three Day Master cards: The Tall Tree, The Sun and The Rain" style="display:block;width:100%;max-width:544px;height:auto;border:0;margin:0 auto"></a></td></tr>`
    + section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
${button(account, 'CREATE YOUR FREE ACCOUNT →')}
<p style="margin:12px 0 0;font-family:${MONO};font-size:14px;color:${MUTED}">Free, no password. Your card is ready in about a minute.</p></td></tr></table>`, 'padding-top:4px')
    + section(`${label('HOW IT WORKS')}
${h2('Your card, drawn from your own chart.')}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px">
${step('1', 'Create a free account.', 'Just your email. We send you a 6-digit code to log in.')}
${step('2', 'Add your birth details.', 'Date, and the time and place if you know them. We save your chart so you never type it again.')}
${step('3', 'Open “My cards”.', 'Your card carries your own four pillars. Pick from four designs, download it, or share it to your stories.')}
</table>`, `border-top:3px solid ${INK}`)
    + section(`${label('THE TEN DAY MASTERS')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>${CARD_TEN.slice(0, 5).map(tile).join('')}</tr><tr>${CARD_TEN.slice(5).map(tile).join('')}</tr></table>
${p(`Not sure which is yours? It is the top character of your day pillar, ${cjk('日主')}. Your account works it out for you.`, `font-size:15px;color:${MUTED}`)}`, 'padding-top:0')
    + `<tr><td class="fp-pad" style="padding:0 28px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${INK};padding:22px 22px 24px">
<p style="margin:0;font-family:${SMALL};font-size:11px;letter-spacing:.06em;color:#E8B4A8">ALSO IN YOUR ACCOUNT</p>
<p style="margin:8px 0 0;font-family:${MONO};font-size:16px;line-height:1.5;color:${PAPER}">Your saved chart, your orders, and a short weekly note on your best day and the day to go easy.</p>
<p style="margin:10px 0 0;font-family:${MONO};font-size:16px"><a href="${account}" style="color:${PAPER}">Create your account →</a></p>
</td></tr></table></td></tr>`;
  return {
    subject: 'Which card are you? 你是哪張牌',
    preheader: 'Ten Day Master cards. One of them is yours. Create a free account to see it.',
    rows,
    text: `Which card are you?

Your Day Master is the heart of your birth chart: the element you were born as. We drew it as a card. There are ten of them, and one is yours.

Create your free account: ${account}
Free, no password. Your card is ready in about a minute.

HOW IT WORKS
1. Create a free account. Just your email. We send you a 6-digit code to log in.
2. Add your birth details. Date, and the time and place if you know them. We save your chart so you never type it again.
3. Open "My cards". Your card carries your own four pillars. Pick from four designs, download it, or share it to your stories.

THE TEN DAY MASTERS
${CARD_TEN.map(([n, zh, name]) => `${n}. ${zh} The ${name}`).join('\n')}

Not sure which is yours? It is the top character of your day pillar, 日主. Your account works it out for you.

Also in your account: your saved chart, your orders, and a short weekly note on your best day and the day to go easy.`,
  };
}

// --- one-off: Merry Christmas 2026 ------------------------------------------------------------

function christmas(site) {
  const guide = `${site}/2027-fire-goat`;
  const tote = `${site}/shop/paper-twelve-tote`;
  const pillar = (t, top, bottom, name) => `<td width="33%" valign="top" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:#FFFFFF;border-radius:14px;padding:16px 4px 14px">${paper.label(t)}<div style="font-size:0;line-height:0;height:8px">&nbsp;</div>${paper.bigTc(...top)}${paper.bigTc(...bottom)}<div style="margin-top:8px;font-family:${paper.TEXT};font-weight:700;font-size:15px;line-height:1.3;color:${paper.INK}">${name}</div></td></tr></table></td>`;
  const { fire, metal, water } = paper.EL;
  const rows = paper.hero(`${site}/email/christmas-papercut.gif`, 'A paper-cut goat in a Santa hat, out in the snow at night between two red lanterns', 300)
    + paper.section(`${paper.label(`25 December · ${paper.tc('聖誕快樂')}`)}
<div style="font-size:0;line-height:0;height:10px">&nbsp;</div>${paper.h1('Merry Christmas!')}
${paper.p('Thank you for being here. Some of you signed up long before there was anything to see, and you stayed. That means a lot to us.', 'margin-top:18px')}
${paper.p('Wherever you are today, we hope it is warm, the food is good, and someone you love is close by. And if Christmas isn’t your holiday, have a lovely, slow Friday.')}`)
    + paper.block(`${paper.label('A little something for today', '#C9C9C6')}
${paper.h2('Christmas Day has a birth chart too.', '#FFFFFF')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr>${pillar('Year', ['丙', fire], ['午', fire], 'Fire<br>Horse')}${pillar('Month', ['庚', metal], ['子', water], 'Metal<br>Rat')}${pillar('Day', ['癸', water], ['酉', metal], 'Water<br>Rooster')}</tr></table>`, paper.INK)
    + paper.section(`${paper.p(`The day is ${paper.tc('癸')}, soft rain, resting on ${paper.tc('酉')}, the Rooster, which is metal. In BaZi, metal feeds water, so this is a gentle day with quiet support underneath it. A good one for long talks, second helpings and an early night.`, 'margin-top:0')}
${paper.p(`The Fire Horse year still has a few weeks to run. The softer Fire Goat arrives on 4 February, and there is no rush to be ready. When you feel like it, <a href="${guide}" style="color:${paper.FIRE};font-weight:700">here is what 2027 may bring for your sign</a>.`)}
${paper.p('Rest well, and happy holidays.<br><b>Four Pillars</b>', 'margin-top:20px')}`, 'padding-top:26px')
    + paper.merchCard({ href: tote, img: `${site}/email/twelve-tote-paper.jpg`, alt: 'Canvas tote with twelve paper-cut zodiac animals', kicker: 'A treat for the new year', title: 'The Twelve tote', text: 'All twelve animals on one canvas bag, so the whole family is on it.', cta: 'See the tote' });
  return {
    subject: 'Merry Christmas from Four Pillars',
    preheader: 'A thank you, and a small birth chart for Christmas Day.',
    rows,
    text: `Merry Christmas! 聖誕快樂

Thank you for being here. Some of you signed up long before there was anything to see, and you stayed. That means a lot to us.

Wherever you are today, we hope it is warm, the food is good, and someone you love is close by. And if Christmas isn't your holiday, have a lovely, slow Friday.

CHRISTMAS DAY HAS A BIRTH CHART TOO
Year 丙午 Fire Horse, month 庚子 Metal Rat, day 癸酉 Water Rooster.
The day is 癸, soft rain, resting on 酉, the Rooster, which is metal. In BaZi, metal feeds water, so this is a gentle day with quiet support underneath it. A good one for long talks, second helpings and an early night.

The Fire Horse year still has a few weeks to run. The softer Fire Goat arrives on 4 February, and there is no rush to be ready. What 2027 may bring for your sign: ${guide}

Rest well, and happy holidays.
Four Pillars

A treat for the new year: The Twelve tote, all twelve animals on one canvas bag. ${tote}`,
  };
}

// --- one-off: Happy New Year 2027 -------------------------------------------------------------

const SIGNS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];

function newyear(site) {
  const hub = `${site}/2027`;
  const shop = `${site}/shop#newyear`;
  const sign = (s) => `${site}/blog/${s.toLowerCase()}-2027-horoscope`;
  const { fire, wood } = paper.EL;
  const gap = '<div style="font-size:0;line-height:0;height:10px">&nbsp;</div>';
  const start = (date, zh, color, name, note) => `<td width="33%" valign="top" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:#FFFFFF;border-radius:14px;padding:16px 6px 16px">${paper.label(date, paper.INK)}<div style="font-size:0;line-height:0;height:8px">&nbsp;</div>${paper.bigTc(zh, color, 40)}<div style="margin-top:10px;font-family:${paper.TEXT};font-weight:700;font-size:15px;line-height:1.3;color:${paper.INK}">${name}</div><div style="margin-top:4px;font-family:${paper.TEXT};font-size:14px;line-height:1.35;color:${paper.ASH}">${note}</div></td></tr></table></td>`;
  const animal = (s) => `<td width="25%" align="center" valign="top" style="padding:14px 2px 0"><a href="${sign(s)}" style="font-family:${paper.TEXT};font-weight:700;font-size:15px;line-height:1.3;color:${paper.INK};text-decoration:none"><img src="${site}/email/paper/${s.toLowerCase()}${s === 'Goat' ? '' : '-grey'}.png" width="64" height="64" alt="" style="display:block;margin:0 auto 6px;border:0;width:64px;height:64px">${s}</a></td>`;
  const grid = [0, 4, 8].map((i) => `<tr>${SIGNS.slice(i, i + 4).map(animal).join('')}</tr>`).join('');
  const rows = paper.hero(`${site}/email/newyear-papercut.gif`, 'Paper-cut fireworks in the night sky over the number 2027', 320)
    + paper.section(`${paper.label(`31 December · ${paper.tc('新年快樂')}`)}
${gap}${paper.h1('Happy New Year!')}
${paper.p('2026 was a Fire Horse year: fast, bright, and a bit much at times. If you’re ending it a little tired, that makes sense. Thank you for spending some of it with us.', 'margin-top:18px')}
${paper.p('Whether tonight is a big party or the sofa and an early night, we hope it’s a good one.')}`)
    + paper.block(`${paper.label('No pressure on 1 January', '#C9C9C6')}
${paper.h2('You get three fresh starts.', '#FFFFFF')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr>${start('1 Jan', '元旦', paper.INK, 'New Year’s Day', 'The calendar turns')}${start('4 Feb', '立春', wood, 'Start of spring', 'The BaZi year turns')}${start('6 Feb', '春節', fire, 'Chinese New Year', 'The lunar year turns')}</tr></table>`, paper.INK)
    + paper.section(`${paper.p('So if a resolution slips by the second week of January, you have two more chances to begin again.', 'margin-top:0')}
${paper.p(`The first one starts well, too. 1 January is ${paper.tc('庚辰')}, a Metal Dragon day. The Dragon is earth, and earth feeds metal, so there is solid ground under whatever you begin. Pick one thing, keep it small, and start.`)}`, 'padding-top:26px')
    + paper.block(`${paper.label(`2027 · ${paper.tc('丁未')} Fire Goat`, paper.FIRE)}
${paper.h2('What will your 2027 look like?')}
${paper.p('The Goat brings a softer, warmer year than the Horse. Tap your animal to read yours.', 'margin-top:10px')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px">${grid}</table>
${paper.p('Born in January or early February? Your animal is usually the one from the year before.', `font-size:14px;color:${paper.ASH};margin-top:18px`)}
${paper.button(hub, 'See everything for 2027')}`)
    + paper.section(paper.p('See you in the new year.<br><b>Four Pillars</b>', 'margin-top:0'), 'padding-top:26px')
    + `<tr><td style="padding:28px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:20px"><tr><td style="font-size:0;line-height:0"><a href="${shop}"><img src="${site}/email/lunar-new-year.jpg" width="600" height="300" alt="The Lunar New Year collection: a red mug with three goats, a door print, a hoodie, greeting cards and pillows" style="display:block;width:100%;height:auto;border:0;border-radius:20px 20px 0 0"></a></td></tr><tr><td class="fp-block" style="padding:24px 24px 26px">${paper.label(`New in the shop · ${paper.tc('三羊開泰')}`, paper.FIRE)}${paper.h2('The Lunar New Year collection')}${paper.p('Three goats, mandarins and good fortune in red and gold: cards to send, a print for the door, mugs, hoodies and little ones’ tees for the Year of the Goat.', 'margin-top:10px')}${paper.p('In the United States, order by 20 January to have it for 6 February. Elsewhere, it may arrive after the holiday.', `font-size:14px;color:${paper.ASH};margin-top:12px`)}${paper.button(shop, 'See the collection', paper.INK)}</td></tr></table></td></tr>`;
  return {
    subject: 'Happy New Year from Four Pillars',
    preheader: 'You get three fresh starts in 2027. The first one is a Dragon day.',
    rows,
    text: `Happy New Year! 新年快樂

2026 was a Fire Horse year: fast, bright, and a bit much at times. If you're ending it a little tired, that makes sense. Thank you for spending some of it with us.

Whether tonight is a big party or the sofa and an early night, we hope it's a good one.

YOU GET THREE FRESH STARTS
1 January 元旦: New Year's Day, the calendar turns.
4 February 立春: the start of spring, the BaZi year turns.
6 February 春節: Chinese New Year, the lunar year turns.

So if a resolution slips by the second week of January, you have two more chances to begin again.

The first one starts well, too. 1 January is 庚辰, a Metal Dragon day. The Dragon is earth, and earth feeds metal, so there is solid ground under whatever you begin. Pick one thing, keep it small, and start.

WHAT WILL YOUR 2027 LOOK LIKE?
The Goat brings a softer, warmer year than the Horse. Find your animal:
${SIGNS.map((s) => `${s}: ${sign(s)}`).join('\n')}
Born in January or early February? Your animal is usually the one from the year before.
Everything for 2027: ${hub}

See you in the new year.
Four Pillars

NEW IN THE SHOP: THE LUNAR NEW YEAR COLLECTION
Three goats, mandarins and good fortune in red and gold: cards to send, a print for the door, mugs, hoodies and little ones' tees for the Year of the Goat. ${shop}
In the United States, order by 20 January to have it for 6 February. Elsewhere, it may arrive after the holiday.`,
  };
}

const BUILDERS = { welcome, fireGoat, collection, launch, cards, christmas, newyear };
export const SERIES = ['welcome', 'fireGoat', 'collection'];

// Returns { subject, html, text } for one email of the series. `now` (ms) picks date-dependent copy.
export function buildEmail(kind, { site, unsub, now = Date.now() }) {
  const e = BUILDERS[kind](site, now);
  const wrap = ['christmas', 'newyear'].includes(kind) ? paper.paperShell : shell;
  const html = wrap({ site, unsub, preheader: e.preheader, title: e.subject, rows: e.rows });
  const text = `${e.text}\n\nReply to this email any time. It goes to a real person.\nFor reflection, not prediction.\nUnsubscribe: ${unsub}`;
  return { subject: e.subject, html, text };
}

export async function sendSeriesEmail(env, kind, { email, token }) {
  const site = env.SITE_URL.replace(/\/$/, '');
  const unsub = `${site}/api/unsubscribe?token=${token}&e=${campaignKey(kind)}`;
  const { subject, html, text } = buildEmail(kind, { site, unsub });
  const body = {
    from: env.EMAIL_FROM, to: [email], subject, html: tagLinks(html, site, campaignKey(kind, subject)), text,
    headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    tags: kindTag(kind),
  };
  if (env.EMAIL_REPLY_TO) body.reply_to = env.EMAIL_REPLY_TO;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  await logSent(env, res, kind, subject);
}

export const sendWelcome = (env, { email, token }) => sendSeriesEmail(env, 'welcome', { email, token });

// Send one email through Resend. Throws on failure. `kind` names it on /stats (open and click rates).
export async function sendEmail(env, { to, subject, html, text, headers, kind, merch }) {
  const site = String(env.SITE_URL || '').replace(/\/$/, '');
  const body = { from: env.EMAIL_FROM, to: [to], subject, html: kind ? tagLinks(html, site, campaignKey(kind, subject)) : html, text };
  if (kind) body.tags = kindTag(kind);
  if (headers) body.headers = headers;
  if (env.EMAIL_REPLY_TO) body.reply_to = env.EMAIL_REPLY_TO;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
  await logSent(env, res, kind, subject, merch || null);
}
