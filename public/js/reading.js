import { wireSignups, wirePlaceSearch } from '/js/signup.js';
import { track } from '/js/hit.js';
import { pay } from '/js/pay.js';
import { cardButtons, CARD_V } from '/js/share-card.js';
import { printOffer } from '/js/card-prints.js';
import { renderCollection } from '/js/collection.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// Site-wide element colours (also in css/bazi.css and the homepage icons).
const EL_HEX = { wood: '#5E8A5C', fire: '#A33A2C', earth: '#5C3D24', metal: '#22211F', water: '#3B5B7A' };
const EL_CHAR = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

const form = $('rd-form');
const params = new URLSearchParams(location.search);

wirePlaceSearch(form.elements.place, $('cities'));
wireSignups();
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

function render({ chart, reading, collection, place }) {
  const dm = reading.dayMaster;
  document.title = `${chart.dayMaster.stem} ${dm.name}, ${cap(chart.yearElement)} ${cap(chart.animal)} · Four Pillars`;
  $('rd-title').textContent = `You are ${dm.name}: ${dm.image}.`;
  const when = new Date(`${chart.input.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  $('rd-subtitle').textContent = `Born ${when}${chart.input.time ? ` at ${chart.input.time}` : ''}${place ? ` in ${place}` : chart.input.timeZone ? ` (${chart.input.timeZone.replaceAll('_', ' ')})` : ''}. A ${cap(chart.yearElement)} ${cap(chart.animal)} with a ${dm.name} Day Master.`;
  form.querySelector('button').textContent = '▶ RECALCULATE';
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
      return `<div class="rd-pillar is-empty"><span class="rd-label" style="color: #BDB6AB">${label}</span><span class="rd-chars">?<br>?</span><span class="rd-sub" style="color: #BDB6AB">Add your birth time to see this pillar.</span></div>`;
    }
    const god = p.stemTenGod ? `${reading.tenGodMeaning[p.stemTenGod].en} ${p.stemTenGod}` : 'Day Master 日主';
    const hidden = p.hiddenStems.map((h) => `${h.stem} ${reading.tenGodMeaning[h.tenGod].en}`).join(' · ');
    return `<div class="rd-pillar${key === 'day' ? ' is-day' : ''}">
<span class="rd-label">${label}</span>
<span class="rd-chars" aria-label="${esc(p.ganZhi)}">${esc(p.stem)}<br>${esc(p.branch)}</span>
<span class="rd-sub">${cap(p.stemInfo.polarity)} ${cap(p.stemInfo.element)} over ${cap(p.branchInfo.element)} ${cap(p.branchInfo.animal)}</span>
<span class="rd-sub" style="font-size: 18px">${esc(god)}</span>
<span class="rd-hidden">Hidden: ${esc(hidden)}</span>
<span class="rd-sub" style="font-size: 18px; opacity: .85">${esc(reading.pillarMeaning[key])}</span>
</div>`;
  }).join('');

  const method = [];
  if (chart.input.trueSolarTime) method.push(`true solar time ${chart.input.solarTime}`);
  else if (chart.input.timeZone) method.push(`local clock time, ${chart.input.timeZone.replaceAll('_', ' ')} (UTC${fmtOffset(chart.input.utcOffsetMinutes)} on that date)`);
  else method.push('clock time as entered; add a birthplace for exact solar-term timing');
  method.push("year and month change at the exact solar terms, checked against Taiwan's Central Weather Administration");
  $('rd-method').textContent = `// calculated with ${method.join('; ')}.`;

  // Day Master
  $('rd-dm-title').textContent = dm.heading;
  $('rd-dm-text').innerHTML = `<p>${esc(dm.essence)}</p><p>Your Day Master is the stem of your day pillar. In BaZi it stands for you, and every other character in the chart is read in relation to it.</p>`;
  $('rd-dm-strengths').innerHTML = dm.strengths.map((s) => `<li>${esc(s)}</li>`).join('');
  $('rd-dm-watch').innerHTML = dm.watch.map((s) => `<li>${esc(s)}</li>`).join('');
  $('rd-dm-thrives').textContent = dm.thrives;

  // Elements
  const el = reading.elements;
  $('rd-el-title').textContent = el.heading;
  $('rd-el-text').innerHTML = [...(el.strong || []), ...el.weak].map((t) => `<p>${esc(t)}</p>`).join('')
    + `<p class="rd-small">Counted across the ${el.total} visible characters. Hidden stems, seasons and combinations shift the balance in a full professional reading.</p>`;
  $('rd-el-bars').innerHTML = el.rows.map((r) => `<div class="rd-bar" role="listitem" aria-label="${r.name}: ${r.count} of ${el.total}">
<span style="font-family: 'Space Grotesk', 'Noto Sans TC', sans-serif; font-size: 15px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase">${r.name.toUpperCase()} <span class="cjk" style="font-family: 'Noto Sans TC', sans-serif">${r.char}</span></span>
<span class="rd-blocks" aria-hidden="true">${Array.from({ length: el.total }, (_, i) => `<span class="rd-block" style="${i < r.count ? `background: ${EL_HEX[r.element]}` : ''}"></span>`).join('')}</span>
<span style="text-align: right">${r.count}</span></div>`).join('');
  $('rd-yinyang').textContent = `Yin and yang: ${el.yinYang.yang} yang, ${el.yinYang.yin} yin.`;

  // Animal and year ahead
  const an = reading.animal;
  $('rd-an-title').textContent = an.heading;
  $('rd-an-text').innerHTML = `<p>${esc(an.text)}</p><p>Natural allies: the ${esc(an.harmony)} (secret friend) and the ${esc(an.trine.join(' and '))}. Opposite sign: the ${esc(an.clash)}.</p>`;
  const ya = reading.yearAhead;
  $('rd-ya-title').textContent = ya.heading;
  $('rd-ya-text').innerHTML = `<p>${esc(ya.text)}</p><p class="rd-small">The Fire Goat year begins ${esc(ya.starts)}.</p>`;

  // Career star
  if (reading.monthStar) {
    $('rd-ca-title').textContent = `${reading.monthStar.en} · ${reading.monthStar.god}`;
    $('rd-ca-text').textContent = reading.monthStar.text;
    $('rd-gloss').innerHTML = Object.entries(reading.tenGodMeaning).map(([k, v]) => `<span><b style="font-family: 'Noto Sans TC', sans-serif; font-weight: 500">${k}</b> ${esc(v.en)}: ${esc(v.meaning)}</span>`).join('');
  } else $('rd-career-wrap').hidden = true;

  // The Zodiac Collection
  const signup = $('rd-signup');
  signup.elements.animal.value = chart.animal;
  signup.elements.dayMaster.value = chart.dayMaster.stem;
  renderCollection(collection, chart, {
    onNotify: (productId) => {
      signup.elements.productId.value = productId;
      $('waitlist').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      signup.querySelector('input[type=email]').focus({ preventScroll: true });
    },
  });

  renderShare(collection.code, dm);

  $('rd-result').hidden = false;
  $('rd-spacer').hidden = true;
  showSavePrompt();
}

// The Day Master story card, in four designs. Anyone sees a preview; downloading and sharing need a free account.
const STYLES = [['landscape', 'Landscape'], ['chart', 'Chart'], ['tarot', 'Tarot'], ['poster', 'Poster']];
function renderShare(code, dm) {
  const signedIn = /(?:^|;\s*)fp_in=1/.test(document.cookie);
  const src = (style) => `/api/card/dm/${code}.png?style=${style}&v=${CARD_V}${signedIn ? '' : '&preview=1'}`;
  $('rd-share-title').textContent = `${dm.image}: your card, ready for stories.`;
  const picks = $('rd-share-picks');
  picks.innerHTML = STYLES.map(([s, t]) => `<button type="button" class="sc-pick" data-style="${s}" aria-pressed="false"><img src="${src(s)}" alt="" width="540" height="960" loading="lazy"><span>${t}</span></button>`).join('');
  const box = $('rd-share-actions');
  const choose = (style) => {
    const title = STYLES.find(([s]) => s === style)[1];
    $('rd-share-img').src = src(style);
    $('rd-share-img').alt = `Day Master card, ${title.toLowerCase()} design: ${dm.name}, ${dm.image.toLowerCase()}`;
    for (const b of picks.querySelectorAll('.sc-pick')) b.setAttribute('aria-pressed', String(b.dataset.style === style));
    box.innerHTML = '';
    if (signedIn) {
      const url = `/api/card/dm/${code}.png?style=${style}&v=${CARD_V}`;
      box.append(cardButtons({ url, filename: `four-pillars-${dm.name.toLowerCase().replace(' ', '-')}-${style}.png`, text: `I'm ${dm.name}, ${dm.image.toLowerCase()}. Which Day Master are you? fourpillarsastro.com`, label: `dm-${style}` }));
    } else {
      const q = new URLSearchParams();
      for (const k of ['date', 'time', 'place', 'tz', 'solar']) if (params.get(k)) q.set(k, params.get(k));
      q.set('then', 'card');
      box.innerHTML = `<div class="sc-btns"><a class="rd-btn" href="/account?${q}">+ CREATE A FREE ACCOUNT OR LOG IN TO DOWNLOAD</a><p class="rd-small sc-note">Free, no card needed. Your chart is saved and all four cards are waiting on your account page.</p></div>`;
    }
  };
  for (const b of picks.querySelectorAll('.sc-pick')) b.addEventListener('click', () => choose(b.dataset.style));
  choose('tarot');
  $('rd-share').hidden = false;
  printOffer({ code, from: 'reading' }).then((el) => $('rd-prints').replaceChildren(el)).catch(() => {});
}

// Not signed in (no fp_in cookie): a banner on top offers a free account that saves this chart.
// The link carries the birth details, so /account opens with them filled in.
function showSavePrompt() {
  if (/(?:^|;\s*)fp_in=1/.test(document.cookie)) return;
  const q = new URLSearchParams();
  for (const k of ['date', 'time', 'place', 'tz', 'solar']) if (params.get(k)) q.set(k, params.get(k));
  $('rd-save-link').href = `/account?${q}`;
  $('rd-save').hidden = false;
}

function fmtOffset(min) {
  const s = min < 0 ? '−' : '+';
  const a = Math.abs(min);
  return `${s}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
}

