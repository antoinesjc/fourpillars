// Account emails: the sign-in code, the welcome email when an account is created, and the
// Sunday weekly forecast. Same table-based, inline-styled look as email.js. The welcome and
// weekly emails end with a merch box (src/merch-promo.js), a different piece each time.

import { shell, kicker, h1, h2, p, label, cjk, button, section, esc, INK, PAPER, CARD, RED, MUTED, BODY, PIXEL, MONO, SMALL, CJK, CJK_PX } from './email.js';
import { fmtDay } from './forecast.js';
import { promoBlock } from './merch-promo.js';

const dots = (n) => '●'.repeat(n) + '○'.repeat(4 - n);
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

function dayRow(d, bestDate) {
  const best = d.date === bestDate;
  const low = d.rating === 1;
  const bg = best ? INK : CARD;
  const fg = best ? PAPER : INK;
  const sub = best ? '#D6D0C6' : BODY;
  const border = low ? `3px dashed ${RED}` : `3px solid ${INK}`;
  const titleCol = best ? PAPER : (low ? RED : INK);
  const notes = d.notes.length ? d.notes.join(' ') : d.text;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;background:${bg};border:${border}"><tr>
<td width="74" align="center" valign="top" style="padding:12px 4px 12px 10px;color:${fg}"><div style="font-family:${SMALL};font-size:11px">${d.dow} ${Number(d.date.slice(8))}</div><div style="font-family:${CJK_PX};font-size:30px;line-height:1.05">${d.stem}<br>${d.branch}</div></td>
<td valign="top" style="padding:12px 14px 12px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="font-family:${PIXEL};font-weight:500;font-size:21px;color:${titleCol}">${esc(d.title)} <span style="font-family:${CJK};font-size:15px;font-weight:400">${d.tenGod}</span></td>
<td align="right" style="font-family:${MONO};font-size:15px;color:${fg};white-space:nowrap">${dots(d.rating)}</td></tr></table>
<p style="margin:4px 0 0;font-family:${MONO};font-size:15px;line-height:1.45;color:${sub}">${esc(d.text)}${d.notes.length ? ` ${esc(notes)}` : ''}</p></td>
</tr></table>`;
}

// This week's story card (src/card): the image, a download link and a link to the account page,
// where the phone's share sheet can post it to Instagram stories.
function cardSection({ cardUrl, shareUrl }) {
  return section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="150" valign="top" style="padding-right:18px"><a href="${cardUrl}"><img src="${cardUrl}" width="150" height="267" alt="My week card" style="display:block;width:150px;height:auto;border:3px solid ${INK}"></a></td>
<td valign="top">${label('YOUR WEEK CARD · FOR STORIES')}
${p('Your week as a story-sized card: best day, go-easy day and colour. Save it and post it to Instagram or TikTok stories.', 'margin-top:6px')}
${button(`${cardUrl}&download=1`, 'SAVE MY CARD ↓')}
<p style="margin:14px 0 0;font-family:${MONO};font-size:14px"><a href="${shareUrl}" style="color:${INK}">Share to stories from your phone →</a></p></td>
</tr></table>`, 'padding-top:0');
}

export function forecastEmail({ site, name, forecast: f, accountUrl, stopUrl, first, cardUrl = null, shareUrl = null, chart = null, promo = null, token = null }) {
  const hi = name ? `Hi ${esc(name)}, ` : '';
  const box = (bg, border, lab, labCol, val, valCol) => `<td class="fp-col" width="33%" valign="top" style="padding:0 4px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:${bg};border:${border};padding:10px 12px">${label(lab, labCol)}<p style="margin:2px 0 0;font-family:${PIXEL};font-size:21px;line-height:1.1;color:${valCol}">${val}</p></td></tr></table></td>`;
  const best = f.best ? box(INK, `3px solid ${INK}`, 'BEST DAY', '#D6D0C6', `${f.best.dow} ${Number(f.best.date.slice(8))} · ${cjk(f.best.pillar)}`, PAPER) : '';
  const easy = f.easy ? box(CARD, `3px dashed ${RED}`, 'GO EASY', RED, `${f.easy.dow} ${Number(f.easy.date.slice(8))} · ${cjk(f.easy.pillar)}`, INK) : '';
  const colour = box(CARD, `3px solid ${INK}`, 'COLOUR', MUTED, cap(f.colour.name), RED);
  const headline = f.best && f.easy ? `${f.best.dow[0]}${f.best.dow.slice(1).toLowerCase()} is yours, ${f.easy.dow[0]}${f.easy.dow.slice(1).toLowerCase()} needs care.` : 'Your week ahead.';
  const rows = section(`${kicker(`YOUR WEEK · ${f.label.toUpperCase()}`)}
${h1(`${hi}${headline}`, 32)}
${p(esc(f.intro))}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px"><tr>${best}${easy}${colour}</tr></table>`)
    + (cardUrl ? cardSection({ cardUrl, shareUrl: shareUrl || accountUrl }) : '')
    + section(`${label("DAY BY DAY · THE DAY'S PILLAR AGAINST YOURS")}
${f.days.map((d) => dayRow(d, f.best?.date)).join('\n')}
${p('●●●● a day that works with your chart · ●○○○ a day that pushes against it.', `font-size:14px;color:${MUTED}`)}
${button(accountUrl, 'OPEN MY CHART →')}`, 'padding-top:0');
  const merch = promo ? promoBlock({ site, id: promo, kind: 'forecast', token, chart, kicker: 'THIS WEEK · MADE FROM YOUR CHART' }) : null;
  const allRows = rows + (merch ? merch.html : '');
  const subject = `Your week, ${f.label}${f.best ? `: ${f.best.dow[0]}${f.best.dow.slice(1).toLowerCase()} is your day` : ''}`;
  const footer = `${first ? 'Your weekly forecast is now part of your free Four Pillars account. It arrives every Sunday morning.' : 'You get this because you have a free Four Pillars account with weekly forecasts on.'} Reply any time: it goes to a real person.<br>
For reflection, not prediction. · <a href="${accountUrl}" style="color:${MUTED}">My account</a> · <a href="${accountUrl}#ac-settings" style="color:${MUTED}">Email settings</a> · <a href="${stopUrl}" style="color:${MUTED}">Stop weekly emails</a>`;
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
    html: shell({ site, unsub: stopUrl, preheader: f.intro, title: subject, rows: allRows, footer }),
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
