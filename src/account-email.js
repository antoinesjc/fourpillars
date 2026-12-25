// Account emails: the sign-in code, the welcome email when an account is created, and the
// Sunday weekly forecast. The forecast has the site's paper-cut look (email-paper.js); the other two still
// have the older pixel look of email.js. The welcome and
// weekly emails end with a merch box (src/merch-promo.js), a different piece each time.

import { shell, kicker, h1, h2, p, label, cjk, button, section, esc, INK, PAPER, CARD, RED, MUTED, BODY, PIXEL, MONO, SMALL, CJK, CJK_PX } from './email.js';
import * as paper from './email-paper.js';
import { BRANCH_INFO } from './bazi.js';
import { DAY_NAMES } from './card/cards.js';
import { fmtDay } from './forecast.js';
import { promoBlock } from './merch-promo.js';

const dots = (n) => '●'.repeat(n) + '○'.repeat(4 - n);
const TINT = { wood: '#CBE3CC', fire: '#F7CDBD', earth: '#F7E3AE', metal: '#D9DEE2', water: '#C3DAEE' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function signInEmail({ site, code, isNew }) {
  const box = `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr><td style="background:${CARD};border:3px solid ${INK};box-shadow:4px 4px 0 ${RED};padding:14px 24px;font-family:${PIXEL};font-weight:500;font-size:40px;letter-spacing:.18em;color:${INK}">${code}</td></tr></table>`;
  const rows = section(`${kicker(isNew ? 'CREATE YOUR ACCOUNT' : 'SIGN IN')}
${h1(isNew ? 'Your code to save your chart.' : 'Your sign-in code.', 34)}
${p(isNew ? 'Type this code on the Four Pillars page you just left. Your account and chart are saved the moment you do.' : 'Type this code on the Four Pillars page to sign in.')}
${box}
${p('It works once, for 10 minutes. If you did not ask for it, ignore this email and nothing happens.', `font-size:14px;color:${MUTED}`)}`);
  const footer = `Reply to this email any time. It goes to a real person.<br><a href="${site}" style="color:${MUTED}">fourpillarsastro.com</a>`;
  const subject = `${code} is your Four Pillars code`;
  return {
    subject,
    html: shell({ site, unsub: site, preheader: `Your code is ${code}. It works for 10 minutes.`, title: subject, rows, footer }),
    text: `Your Four Pillars ${isNew ? 'account' : 'sign-in'} code: ${code}\n\nType it on the Four Pillars page. It works once, for 10 minutes. If you did not ask for it, ignore this email.`,
  };
}

const dayName = (dow) => `${dow[0]}${dow.slice(1).toLowerCase()}`;
const gap = (h) => `<div style="font-size:0;line-height:0;height:${h}px">&nbsp;</div>`;

// One day: the day's animal (grey; in colour on the best day), the date and its pillar, then the reading.
function dayRow(site, d, { best, easy }) {
  const isBest = d.date === best; const isEasy = d.date === easy;
  const { animal, element } = BRANCH_INFO[d.branch];
  const fg = isBest ? '#FFFFFF' : paper.INK;
  const soft = isBest ? '#C9C9C6' : paper.ASH;
  const tag = isBest ? paper.label('Best day', '#F0B53A') : isEasy ? paper.label('Go easy', paper.FIRE) : '';
  const marks = `<span style="color:${isBest ? '#F0B53A' : isEasy ? paper.FIRE : paper.INK}">${'●'.repeat(d.rating)}</span><span style="color:${isBest ? '#5B5F65' : '#C9C9C6'}">${'●'.repeat(4 - d.rating)}</span>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px"><tr>
<td width="84" align="center" valign="top" style="background:${isBest ? paper.INK : '#FFFFFF'};border-radius:18px 0 0 18px;padding:16px 0 16px 14px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${isBest ? TINT[element] : paper.SAND};border-radius:14px;padding:6px"><img src="${site}/email/paper/${animal}${isBest ? '' : '-grey'}.png" width="56" height="56" alt="${cap(animal)}" style="display:block;border:0;width:56px;height:56px"></td></tr></table>
<div style="margin-top:8px;font-family:${paper.TC};font-size:22px;line-height:1.2;color:${fg}">${d.pillar}</div></td>
<td valign="top" style="background:${isBest ? paper.INK : '#FFFFFF'};border-radius:0 18px 18px 0;padding:16px 18px 18px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td>${paper.label(`${dayName(d.dow)} ${fmtDay(d.date)}`, soft)}</td>
<td align="right" style="font-family:Arial,sans-serif;font-size:14px;letter-spacing:2px;white-space:nowrap">${marks}</td></tr></table>${tag ? `<div style="margin-top:6px">${tag}</div>` : ''}
<p style="margin:4px 0 0;font-family:${paper.TEXT};font-weight:800;font-size:20px;line-height:1.25;color:${fg}">${esc(d.title)} ${paper.tc(d.tenGod, `font-size:16px;color:${soft}`)}</p>
<p style="margin:6px 0 0;font-family:${paper.TEXT};font-size:15px;line-height:1.5;color:${isBest ? '#E4E3DF' : '#3C4045'}">${esc(d.text)}${d.notes.length ? ` ${esc(d.notes.join(' '))}` : ''}</p></td>
</tr></table>`;
}

// This week's story card (src/card): the image, a download link and a link to the account page,
// where the phone's share sheet can post it to Instagram stories.
function cardSection({ cardUrl, shareUrl }) {
  return paper.block(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="150" valign="top" style="padding-right:20px"><a href="${cardUrl}"><img src="${cardUrl}" width="150" height="267" alt="My week card" style="display:block;width:150px;height:auto;border:0;border-radius:14px"></a></td>
<td valign="middle">${paper.label('Your week card')}
${paper.h2('Share it to your stories')}
${paper.p('Your best day, your go-easy day and your colour, sized for Instagram and TikTok.', 'margin-top:10px;font-size:15px;line-height:1.5')}
${paper.button(`${cardUrl}&download=1`, 'Save my card', paper.INK).replace('margin-top:22px', 'margin-top:16px')}
<p style="margin:14px 0 0;font-family:${paper.TEXT};font-size:14px"><a href="${shareUrl}" style="color:${paper.INK}">Share from my phone</a></p></td>
</tr></table>`);
}

export function forecastEmail({ site, name, forecast: f, accountUrl, stopUrl, first, cardUrl = null, shareUrl = null, chart = null, promo = null, token = null }) {
  const hi = name ? `Hi ${esc(name)}, ` : '';
  const headline = f.best && f.easy ? `${DAY_NAMES[f.best.dow]} is yours, ${DAY_NAMES[f.easy.dow]} needs care.` : 'Your week ahead.';
  const tile = (bg, lab, labCol, val, valCol, more, moreCol) => `<td class="fp-col fp-tile3" width="33%" valign="top" style="background:${bg};border-radius:16px;padding:14px 16px 16px">${paper.label(lab, labCol)}<p style="margin:4px 0 0;font-family:${paper.TEXT};font-weight:800;font-size:19px;line-height:1.25;color:${valCol}">${val}</p><p style="margin:3px 0 0;font-family:${paper.TEXT};font-size:14px;line-height:1.4;color:${moreCol}">${more}</p></td>`;
  const day = (d) => `${dayName(d.dow)} ${fmtDay(d.date)}`;
  const best = f.best ? tile(paper.INK, 'Best day', '#F0B53A', day(f.best), '#FFFFFF', `${paper.tc(f.best.pillar)} · ${esc(f.best.title)}`, '#C9C9C6') : '';
  const easy = f.easy ? tile('#FFFFFF', 'Go easy', paper.FIRE, day(f.easy), paper.INK, `${paper.tc(f.easy.pillar)} · ${esc(f.easy.title)}`, paper.ASH) : '';
  const colour = tile(TINT[f.colour.element], 'Your colour', paper.INK, cap(f.colour.name), paper.INK, `The colour of ${f.colour.element}`, '#3C4045');
  const dm = chart?.dayMaster;
  const rows = (dm ? paper.hero(`${site}/email/paper/day-${dm.polarity}-${dm.element}.gif`, `Your Day Master, ${dm.polarity} ${dm.element}, over paper hills`, 260) : '')
    + paper.section(`${paper.label(`Your week · ${f.label}`)}
${gap(10)}${paper.h1(`${hi}${headline}`, 32)}
${paper.p(esc(f.intro), 'margin-top:16px')}`)
    + `<tr><td style="padding:22px 0 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${[best, easy, colour].filter(Boolean).join('<td class="fp-gap" width="8" style="font-size:0">&nbsp;</td>')}</tr></table></td></tr>`
    + `<tr><td style="padding:28px 0 0"><div class="fp-pad" style="padding:0 12px">${paper.label("The day's pillar against yours")}${paper.h2('Day by day')}</div>${gap(6)}
${f.days.map((d) => dayRow(site, d, { best: f.best?.date, easy: f.easy?.date })).join('\n')}
<div class="fp-pad" style="padding:0 12px">${paper.p('Four dots: a day that works with your chart. One dot: a day that pushes against it.', `font-size:14px;color:${paper.ASH}`)}
${paper.button(accountUrl, 'Open my chart')}</div></td></tr>`
    + (cardUrl ? cardSection({ cardUrl, shareUrl: shareUrl || accountUrl }) : '');
  const merch = promo ? promoBlock({ site, id: promo, kind: 'forecast', token, chart, kicker: 'This week, made from your chart', look: 'paper' }) : null;
  const allRows = rows + (merch ? merch.html : '');
  const subject = `Your week, ${f.label}${f.best ? `: ${f.best.dow[0]}${f.best.dow.slice(1).toLowerCase()} is your day` : ''}`;
  const footer = `${first ? 'Your weekly forecast is now part of your free Four Pillars account. It arrives every Sunday morning.' : 'You get this because you have a free Four Pillars account with weekly forecasts on.'} Reply any time: it goes to a real person.<br>
For reflection, not prediction. · <a href="${accountUrl}">My account</a> · <a href="${accountUrl}#ac-settings">Email settings</a> · <a href="${stopUrl}">Stop weekly emails</a>`;
  const text = `${hi}${headline}
${f.label}

${f.intro}
${f.best ? `Best day: ${f.best.dow} ${fmtDay(f.best.date)} (${f.best.pillar})\n` : ''}${f.easy ? `Go easy: ${f.easy.dow} ${fmtDay(f.easy.date)} (${f.easy.pillar})\n` : ''}Colour: ${f.colour.name}

${f.days.map((d) => `${d.dow} ${fmtDay(d.date)} ${d.pillar} · ${d.title} (${d.tenGod}) ${dots(d.rating)}\n${d.text}${d.notes.length ? ` ${d.notes.join(' ')}` : ''}`).join('\n\n')}

${cardUrl ? `Your week card for stories: ${cardUrl}\n` : ''}${merch ? `${merch.text}\n` : ''}Your account: ${accountUrl}
Stop weekly emails: ${stopUrl}
For reflection, not prediction.`;
  return {
    subject,
    html: paper.paperShell({ site, unsub: stopUrl, preheader: f.intro, title: subject, rows: allRows, footer }),
    text,
  };
}

// --- welcome, sent once when an account is created -------------------------------------------

const EL_HEX = { wood: '#5E8A5C', fire: '#A33A2C', earth: '#5C3D24', metal: '#22211F', water: '#3B5B7A' };

export function accountWelcomeEmail({ site, name, chart, promo, token }) {
  const accountUrl = `${site}/account`;
  const pillar = (t, pl, you) => {
    if (!pl) return `<td width="25%" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${CARD};border:3px dashed #8E887F;padding:10px 0">${label(t)}<div style="font-family:${CJK_PX};font-size:38px;line-height:1.1;color:#8E887F">?<br>?</div></td></tr></table></td>`;
    const col = (el) => (you ? PAPER : EL_HEX[el] || INK);
    return `<td width="25%" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="background:${you ? INK : CARD};border:3px solid ${INK};padding:10px 0">${label(t, you ? '#D6D0C6' : MUTED)}<div style="font-family:${CJK_PX};font-size:38px;line-height:1.1;color:${col(pl.stemInfo.element)}">${pl.stem}</div><div style="font-family:${CJK_PX};font-size:38px;line-height:1.1;color:${col(pl.branchInfo.element)}">${pl.branch}</div></td></tr></table></td>`;
  };
  const feat = (k, title, text) => `<tr><td valign="top" width="46" style="padding:12px 12px 12px 0;font-family:${CJK_PX};font-size:30px;line-height:1;color:${RED}">${k}</td><td style="padding:10px 0;border-bottom:2px dotted #C9C2B6"><p style="margin:0;font-family:${PIXEL};font-weight:500;font-size:19px;color:${INK}">${title}</p><p style="margin:3px 0 0;font-family:${MONO};font-size:15px;line-height:1.45;color:${BODY}">${text}</p></td></tr>`;
  const hello = name ? `Welcome, ${esc(name)}.` : 'Welcome to Four Pillars.';
  let top;
  if (chart) {
    const P = chart.pillars;
    const dm = chart.dayMaster;
    top = `${h1(`${hello} Your chart is saved.`, 34)}
${p('Your Four Pillars account is free, and it is built around one thing: your own chart, read for you week after week. Here it is.')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:18px"><tr>${pillar('HOUR', P.hour)}${pillar('DAY · YOU', P.day, true)}${pillar('MONTH', P.month)}${pillar('YEAR', P.year)}</tr></table>
${p(`You are <b style="color:${INK}">${cap(dm.polarity)} ${cap(dm.element)} ${cjk(dm.stem)}</b>, born in the year of the ${cap(chart.animal)}. The top of your day pillar is your Day Master: the real “you” of the chart.`)}`;
  } else {
    top = `${h1(`${hello} Your account is ready.`, 34)}
${p('Your Four Pillars account is free, and it is built around one thing: your own chart, read for you week after week. Add your birth date (and the time and place if you know them) and everything below switches on.')}
${button(accountUrl, 'ADD MY BIRTH DETAILS →')}`;
  }
  const rows = section(`${kicker(`WELCOME · ${cjk('歡迎')}`)}
${top}`)
    + section(`${label('WHAT YOUR ACCOUNT GIVES YOU')}
${h2('Everything is free.')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px">
${feat('週', 'Your week, every Sunday', `At 8am your time: the seven days ahead read against your pillars. Your best day, the day to go easy, and a story card to share.${chart ? ' The first one arrives this Sunday.' : ''}`)}
${feat('運', 'Your luck pillars', 'Your life in ten-year eras: which decade you are in now, what it brings, and what comes next.')}
${feat('合', 'My people', 'Save the charts of your partner, family and friends, compare any two, and get the full relationship deep dive.')}
${feat('福', 'Your lucky colours, numbers and directions', 'From the element your chart needs most.')}
${feat('印', 'Your Day Master cards', 'Four story-sized designs of your Day Master, ready for Instagram.')}
</table>
${chart ? button(accountUrl, 'OPEN MY ACCOUNT →') : ''}`, `border-top:3px solid ${INK}`);
  const merch = promoBlock({ site, id: promo, kind: 'account-welcome', token, chart });
  const footer = `You get the Sunday forecast and the occasional Four Pillars letter because you created an account. Untick either one any time in <a href="${accountUrl}#ac-settings" style="color:${MUTED}">your email settings</a>. Reply any time: it goes to a real person.<br>
For reflection, not prediction. · <a href="${site}" style="color:${MUTED}">fourpillarsastro.com</a>`;
  const subject = chart ? 'Welcome to Four Pillars: your chart is saved' : 'Welcome to Four Pillars';
  const text = `${hello} ${chart ? 'Your chart is saved.' : 'Your account is ready.'}

Your Four Pillars account is free. What it gives you:
- Your week, every Sunday at 8am your time, read against your pillars${chart ? ' (the first one arrives this Sunday)' : ''}
- Your luck pillars: your life in ten-year eras
- My people: save charts of partner, family and friends, compare any two, with the relationship deep dive
- Your lucky colours, numbers and directions
- Your Day Master cards for Instagram stories

${chart ? 'Open your account' : 'Add your birth details'}: ${accountUrl}

${merch.text}

Untick the weekly forecast or the letter any time in your email settings: ${accountUrl}#ac-settings
For reflection, not prediction.`;
  return {
    subject,
    html: shell({ site, unsub: `${accountUrl}#ac-settings`, preheader: chart ? 'Your chart is saved. Your first weekly forecast arrives this Sunday.' : 'Add your birth details and your weekly forecast starts.', title: subject, rows: rows + merch.html, footer }),
    text,
  };
}
