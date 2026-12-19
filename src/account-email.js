// Account emails: the sign-in code and the Sunday weekly forecast (every account with a chart, free).
// Same table-based, inline-styled look as the welcome series in email.js.

import { shell, kicker, h1, p, label, cjk, button, section, esc, INK, PAPER, CARD, RED, MUTED, BODY, PIXEL, MONO, SMALL, CJK, CJK_PX } from './email.js';
import { fmtDay } from './forecast.js';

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

export function forecastEmail({ site, name, forecast: f, accountUrl, stopUrl, first, cardUrl = null, shareUrl = null }) {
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
  const subject = `Your week, ${f.label}${f.best ? `: ${f.best.dow[0]}${f.best.dow.slice(1).toLowerCase()} is your day` : ''}`;
  const footer = `${first ? 'Your weekly forecast is now part of your free Four Pillars account. It arrives every Sunday morning.' : 'You get this because you have a free Four Pillars account with weekly forecasts on.'} Reply any time: it goes to a real person.<br>
For reflection, not prediction. · <a href="${accountUrl}" style="color:${MUTED}">My account</a> · <a href="${stopUrl}" style="color:${MUTED}">Stop weekly emails</a>`;
  const text = `${hi}${headline}
${f.label}

${f.intro}
${f.best ? `Best day: ${f.best.dow} ${fmtDay(f.best.date)} (${f.best.pillar})\n` : ''}${f.easy ? `Go easy: ${f.easy.dow} ${fmtDay(f.easy.date)} (${f.easy.pillar})\n` : ''}Colour: ${f.colour.name}

${f.days.map((d) => `${d.dow} ${fmtDay(d.date)} ${d.pillar} · ${d.title} (${d.tenGod}) ${dots(d.rating)}\n${d.text}${d.notes.length ? ` ${d.notes.join(' ')}` : ''}`).join('\n\n')}

${cardUrl ? `Your week card for stories: ${cardUrl}\n` : ''}Your account: ${accountUrl}
Stop weekly emails: ${stopUrl}
For reflection, not prediction.`;
  return {
    subject,
    html: shell({ site, unsub: stopUrl, preheader: f.intro, title: subject, rows, footer }),
    text,
  };
}
