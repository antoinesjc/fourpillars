import { wirePlaceSearch } from '/js/signup.js';
import { signupBox, signupPopup } from '/js/signup-box.js';
import { track, visit } from '/js/hit.js';
import { pay } from '/js/pay.js';
import { cardButtons, cardInfo, cardLooks } from '/js/share-card.js';
import { printOffer } from '/js/card-prints.js';
import { renderCollection, PAPER_V } from '/js/collection.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// Site-wide element colours (also in css/bazi.css and the homepage icons).
const EL_HEX = { wood: '#257A4C', fire: '#CF3F27', earth: '#A8650A', metal: '#66717A', water: '#2F6FB0' };
const EL_CHAR = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

const form = $('rd-form');
const params = new URLSearchParams(location.search);

wirePlaceSearch(form.elements.place, $('cities'));
fillTimeZones();
for (const [k, v] of params) {
  const el = form.elements[k];
  if (!el) continue;
  if (el.type === 'checkbox') el.checked = v === '1'; else el.value = v;
}
if (params.get('tz') || params.get('solar')) $('rd-advanced').open = true;

form.addEventListener('submit', (ev) => {
  // "Save & create account" goes to /account with the birth details (a plain GET).
  if (ev.submitter && ev.submitter.getAttribute('formaction') === '/account') return;
  // Drop empty fields so shared links stay short.
  ev.preventDefault();
  const q = new URLSearchParams();
  for (const [k, v] of new FormData(form)) if (v) q.set(k, v);
  location.search = q.toString();
});

// Back from Stripe without paying: reopen the reading they came from.
if (params.get('resume')) {
  const saved = sessionStorage.getItem('fp-reading');
  if (saved) location.replace(`/reading${saved}#merch`);
}
// A tab that already showed a reading is recalculating or reloading: counted once in /stats.
const again = sessionStorage.getItem('fp-reading') !== null;
if (params.get('date')) { sessionStorage.setItem('fp-reading', location.search); load(); }
else {
  $('rd-title').textContent = 'Find your four pillars';
}

function fillTimeZones() {
  const sel = $('rd-tz');
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [];
  for (const z of zones) {
    const o = document.createElement('option');
    o.value = z; o.textContent = z.replaceAll('_', ' ');
    sel.append(o);
  }
}

async function load() {
  const q = new URLSearchParams();
  for (const k of ['date', 'time', 'place', 'tz', 'solar']) if (params.get(k)) q.set(k, params.get(k));
  // A place chosen from the list wins over a manual time zone.
  if (q.get('place')) q.delete('tz');
  if (again) q.set('again', '1');
  try { q.set('viewer', Intl.DateTimeFormat().resolvedOptions().timeZone); } catch {}
  q.set('tab', visit().tab); // links this reading to merch picked in the same tab (/stats)
  try { if (localStorage.getItem('fp-owner')) q.set('owner', '1'); } catch {}
  try {
    const res = await fetch(`/api/reading?${q}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Something went wrong.');
    render(data);
  } catch (err) {
    $('rd-title').textContent = 'Let’s try that again';
    $('rd-error').textContent = err.message;
    $('rd-error').hidden = false;
  }
}

function render({ chart, reading, collection, week, place }) {
  const dm = reading.dayMaster;
  document.title = `${chart.dayMaster.stem} ${dm.name}, ${cap(chart.yearElement)} ${cap(chart.animal)} · Four Pillars`;
  $('rd-title').textContent = `You are ${dm.name}: ${dm.image}.`;
  const when = new Date(`${chart.input.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('rd-subtitle').textContent = `Born ${when}${chart.input.time ? ` at ${chart.input.time}` : ''}${place ? ` in ${place}` : chart.input.timeZone ? ` (${chart.input.timeZone.replaceAll('_', ' ')})` : ''}. A ${cap(chart.yearElement)} ${cap(chart.animal)} with a ${dm.name} Day Master.`;
  form.querySelector('button').textContent = 'Recalculate';
  $('rd-advanced').removeAttribute('open');

  if (chart.notes.length) {
    $('rd-notes').innerHTML = chart.notes.map((n) => `<p style="margin: 0">⚠ ${esc(n)}</p>`).join('');
    $('rd-notes').hidden = false;
  }

  // Pillars, year first, as on the homepage.
  const order = [['year', 'YEAR · 年'], ['month', 'MONTH · 月'], ['day', 'DAY · 日 · YOU'], ['hour', 'HOUR · 時']];
  $('rd-pillars').innerHTML = order.map(([key, label]) => {
    const p = chart.pillars[key];
    if (!p) {
      return `<div class="rd-pillar is-empty"><span class="rd-label" style="color: #B4B5B4">${label}</span><span class="rd-chars">?<br>?</span><span class="rd-sub" style="color: #B4B5B4">Add your birth time to see this pillar.</span></div>`;
    }
    const tg = p.stemTenGod && reading.tenGodMeaning[p.stemTenGod];
    const god = tg ? `${tg.plain} <span class="cjk" style="font-family: 'Noto Sans TC', sans-serif">${p.stemTenGod}</span>` : 'This is you <span class="cjk" style="font-family: \'Noto Sans TC\', sans-serif">日主</span>';
    const hidden = p.hiddenStems.map((h) => `${h.stem} ${reading.tenGodMeaning[h.tenGod].plain}`).join(' · ');
    return `<div class="rd-pillar${key === 'day' ? ' is-day' : ''}">
<span class="rd-label">${label}</span>
<span class="rd-chars" aria-label="${esc(p.ganZhi)}">${esc(p.stem)}<br>${esc(p.branch)}</span>
<span class="rd-sub">${cap(p.stemInfo.polarity)} ${cap(p.stemInfo.element)} over ${cap(p.branchInfo.element)} ${cap(p.branchInfo.animal)}</span>
<span class="rd-sub" style="font-size: 18px">${god}</span>
<span class="rd-sub" style="font-size: 18px; opacity: .85">${esc(reading.pillarMeaning[key])}</span>
<span class="rd-hidden">Hidden inside: ${esc(hidden)}</span>
</div>`;
  }).join('');

  const method = [];
  if (chart.input.trueSolarTime) method.push(`true solar time ${chart.input.solarTime}`);
  else if (chart.input.timeZone) method.push(`local clock time, ${chart.input.timeZone.replaceAll('_', ' ')} (UTC${fmtOffset(chart.input.utcOffsetMinutes)} on that date)`);
  else method.push('clock time as entered; add a birthplace for exact solar-term timing');
  method.push("year and month change at the exact solar terms, checked against Taiwan's Central Weather Administration");
  $('rd-method').textContent = `Calculated with ${method.join('; ')}.`;

  // Day Master
  $('rd-dm-title').textContent = dm.heading;
  $('rd-dm-text').innerHTML = `<p>${esc(dm.essence)}</p><p class="rd-small">Your Day Master is the top character of your birth day. BaZi treats it as you, and reads every other character against it.</p>`;
  $('rd-dm-strengths').innerHTML = dm.strengths.map((s) => `<li>${esc(s)}</li>`).join('');
  $('rd-dm-watch').innerHTML = dm.watch.map((s) => `<li>${esc(s)}</li>`).join('');
  $('rd-dm-thrives').textContent = dm.thrives;

  // Elements
  const el = reading.elements;
  $('rd-el-title').textContent = el.heading;
  $('rd-el-text').innerHTML = [...(el.strong || []), ...el.weak].map((t) => `<p>${esc(t)}</p>`).join('')
    + `<p class="rd-small">We counted the elements in your ${el.total} characters. A full professional reading also weighs the season you were born in, so treat this as a sketch.</p>`;
  $('rd-el-bars').innerHTML = el.rows.map((r) => `<div class="rd-bar" role="listitem" aria-label="${r.name}: ${r.count} of ${el.total}">
<span style="font-family: Archivo, 'Noto Sans TC', sans-serif; font-size: 15px; font-weight: 600; letter-spacing: .03em; text-transform: uppercase">${r.name.toUpperCase()} <span class="cjk" style="font-family: 'Noto Sans TC', sans-serif">${r.char}</span></span>
<span class="rd-blocks" aria-hidden="true">${Array.from({ length: el.total }, (_, i) => `<span class="rd-block" style="${i < r.count ? `background: ${EL_HEX[r.element]}` : ''}"></span>`).join('')}</span>
<span style="text-align: right">${r.count}</span></div>`).join('');
  $('rd-yinyang').textContent = `Yin and yang: ${el.yinYang.yang} yang, ${el.yinYang.yin} yin.`;

  // Animal and year ahead
  const an = reading.animal;
  $('rd-an-title').textContent = an.heading;
  $('rd-an-text').innerHTML = `<p>${esc(an.text)}</p><p>You get on easily with ${esc(an.harmony)}, ${esc(an.trine.join(' and '))} people. The ${esc(an.clash)} is your opposite sign: exciting, but with more friction.</p>`;
  const ya = reading.yearAhead;
  $('rd-ya-title').textContent = ya.heading;
  $('rd-ya-text').innerHTML = `<p>${esc(ya.text)}</p><p class="rd-small">The Fire Goat year begins ${esc(ya.starts)}.</p>`;

  // Life areas, then the Ten Gods glossary for anyone who wants the terms.
  renderLife(reading.lifeAreas);
  $('rd-gloss').innerHTML = Object.entries(reading.tenGodMeaning).map(([k, v]) => `<span><b style="font-family: 'Noto Sans TC', sans-serif; font-weight: 500">${k}</b> ${esc(v.plain)} (${esc(v.en)}): ${esc(v.meaning)}</span>`).join('');
  renderSummary(chart, reading);

  // The Zodiac Collection
  renderCollection(collection, chart, {
    onNotify: () => $('waitlist').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }),
  });

  $('rd-keep-img').src = `/api/design/preview.svg?code=p${collection.code}&product=print&colour=paper&size=16x20&v=${PAPER_V}`;

  renderShare(collection.code, dm);

  $('rd-result').hidden = false;
  $('rd-spacer').hidden = true;
  showSavePrompt(collection.code, dm, week);
}

// One card per life area: plain verdict first, the reason and the BaZi term last.
function renderLife(cards) {
  $('rd-life').innerHTML = cards.map((c) => `<article class="la-card" id="life-${c.key}">
<header class="la-head"><span class="la-icon" aria-hidden="true" style="background: ${EL_HEX[c.element]}">${esc(c.icon)}</span><span class="rd-label">${esc(c.title)}</span></header>
<h3 class="la-title">${esc(c.head)}</h3>
<p class="la-body">${esc(c.body)}</p>
${c.extra ? `<p class="la-body">${esc(c.extra)}</p>` : ''}
<p class="la-tip"><b>Try this:</b> ${esc(c.tip)}</p>
<p class="la-why">${esc(c.why)} <span class="la-term">${esc(c.term)}</span></p>
</article>`).join('');
}

// Three lines on top, for people who will not scroll.
function renderSummary(chart, reading) {
  const dm = reading.dayMaster;
  const find = (k) => reading.lifeAreas.find((c) => c.key === k);
  const items = [
    `<b>You are ${esc(dm.name)}, ${esc(dm.image.toLowerCase())}.</b> ${esc(dm.essence.split('. ')[0])}.`,
    `<b>Love:</b> ${esc(find('love').head.toLowerCase())}. <b>Money:</b> ${esc(find('money').head.toLowerCase())}. <b>Work:</b> ${esc(find('career').head.toLowerCase())}.`,
    `<b>2027:</b> ${esc(reading.yearAhead.text.split('. ')[0])}.`,
  ];
  $('rd-tldr-list').innerHTML = items.map((t) => `<li>${t}</li>`).join('');
  $('rd-tldr').hidden = false;
}

// The Day Master story card, in four designs and two styles. Anyone sees a preview; downloading and sharing need a free account.
const STYLES = [['landscape', 'Landscape'], ['chart', 'Chart'], ['tarot', 'Tarot'], ['poster', 'Poster']];
function renderShare(code, dm) {
  const signedIn = /(?:^|;\s*)fp_in=1/.test(document.cookie);
  const src = (style, look) => `${cardInfo(code, style, look, dm.name).url}${signedIn ? '' : '&preview=1'}`;
  $('rd-share-title').textContent = `${dm.image}: your card, ready for stories.`;
  const picks = $('rd-share-picks');
  picks.innerHTML = STYLES.map(([s, t]) => `<button type="button" class="sc-pick" data-style="${s}" aria-pressed="false"><img alt="" width="540" height="960" loading="lazy"><span>${t}</span></button>`).join('');
  const box = $('rd-share-actions');
  if (!signedIn) {
    const q = new URLSearchParams();
    for (const k of ['date', 'time', 'place', 'tz', 'solar']) if (params.get(k)) q.set(k, params.get(k));
    q.set('then', 'card');
    box.innerHTML = `<div class="sc-btns"><a class="rd-btn" href="/account?${q}">Create a free account or log in to download</a><p class="rd-small sc-note">Free, no card needed. Your chart is saved and all your cards are waiting on your account page.</p></div>`;
  }
  let style = 'tarot';
  const alt = () => `Day Master card, ${style} design: ${dm.name}, ${dm.image.toLowerCase()}`;
  const actions = (look) => {
    if (signedIn) box.replaceChildren(cardButtons({ ...cardInfo(code, style, look, dm.name), text: `I'm ${dm.name}, ${dm.image.toLowerCase()}. Which Day Master are you? fourpillarsastro.com` }));
  };
  const looks = cardLooks((look) => {
    for (const b of picks.children) b.firstElementChild.src = src(b.dataset.style, look);
    actions(look);
  });
  const card = looks.card((look) => src(style, look), alt());
  $('rd-share-img').replaceChildren(card);
  $('rd-share-looks').replaceChildren(looks.element);
  const choose = (next) => {
    if (next !== style) {
      style = next;
      card.draw((look) => src(style, look), alt());
      actions(looks.look);
    }
    for (const b of picks.children) b.setAttribute('aria-pressed', String(b.dataset.style === style));
  };
  for (const b of picks.children) b.addEventListener('click', () => choose(b.dataset.style));
  choose(style);
  $('rd-share').hidden = false;
  printOffer({ code, from: 'reading' }).then((el) => $('rd-prints').replaceChildren(el)).catch(() => {});
}

const birthDetails = () => ({
  date: params.get('date'), time: params.get('time') || null, place: params.get('place') || null,
  tz: params.get('tz') || null, solar: params.get('solar') === '1',
});

// The start of what an account adds: this chart's card, and the first lines of its week.
function renderMore(code, dm, week) {
  $('fm-title').textContent = week.open.today ? 'Your week has already started' : 'Your next week is ready';
  $('fm-card').innerHTML = `<img src="${cardInfo(code, 'tarot', 'paper', dm.name).url}&preview=1" alt="Your ${esc(dm.name)} Day Master card" width="540" height="960" loading="lazy"><figcaption><b>Your Day Master card</b> Four designs to download and share.</figcaption>`;
  const o = week.open;
  const hidden = '<i class="fm-px" role="img" aria-label="hidden until you save your chart"></i>';
  $('fm-week').innerHTML = `<p class="rd-label">YOUR WEEK · ${esc(week.label)}</p>
<p class="fm-intro">${esc(week.intro)}</p>
<div class="ac-days" aria-hidden="true">${week.days.map((d) => `<div class="ac-day${d.date === o.date ? ' is-open' : ''}"><b>${d.dow}</b><span class="cjk">${esc(d.pillar[0])}<br>${esc(d.pillar[1])}</span></div>`).join('')}</div>
<div class="fm-day"><span class="rd-label">${o.today ? 'TODAY' : o.dow} · ${esc(o.day)}</span><b>${esc(o.title)}</b><p>${esc(o.text)}${o.note ? ` ${esc(o.note)}` : ''}</p></div>
<p class="fm-line"><b>Your best day</b>${hidden}</p>
<p class="fm-line"><b>The day to go easy</b>${hidden}</p>
<p class="fm-line"><b>The other six days</b>${hidden}</p>`;
  $('more').hidden = false;
}

// Not signed in (no fp_in cookie): a banner on top, the preview with an email box after the pillars,
// the same box at the end, and a small window after 30 seconds. The code is typed right there.
function showSavePrompt(code, dm, week) {
  if (/(?:^|;\s*)fp_in=1/.test(document.cookie)) {
    $('rd-acc-link').hidden = false;
    $('rd-saying').hidden = false;
    return;
  }
  renderMore(code, dm, week);
  const birth = birthDetails();
  const box = signupBox({ where: 'chart', birth, title: 'Save my chart and open the rest' });
  $('fm-join').replaceChildren(box);
  $('rd-acc-join').replaceChildren(signupBox({ where: 'bottom', birth }));
  $('rd-save-link').addEventListener('click', (ev) => {
    ev.preventDefault();
    box.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    box.focusEmail();
  });
  $('rd-save').hidden = false;
  signupPopup({ birth, name: dm.name, card: `${cardInfo(code, 'tarot', 'paper', dm.name).url}&preview=1` });
}

function fmtOffset(min) {
  const s = min < 0 ? '−' : '+';
  const a = Math.abs(min);
  return `${s}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
}

