import { wireSignups, wirePlaceSearch } from '/js/signup.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const EL_HEX = { wood: '#2F6B45', fire: '#A33A2C', earth: '#9A7A3C', metal: '#6F6C68', water: '#22324A' };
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
  method.push('year and month change at the exact solar terms');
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
<span style="font-family: 'Silkscreen', monospace; font-size: 15px">${r.name.toUpperCase()} <span class="cjk" style="font-family: 'DotGothic16', sans-serif">${r.char}</span></span>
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
    $('rd-gloss').innerHTML = Object.entries(reading.tenGodMeaning).map(([k, v]) => `<span><b style="font-family: 'DotGothic16', sans-serif; font-weight: 400">${k}</b> ${esc(v.en)}: ${esc(v.meaning)}</span>`).join('');
  } else $('rd-career-wrap').hidden = true;

  // The Zodiac Collection
  const signup = $('rd-signup');
  signup.elements.animal.value = chart.animal;
  signup.elements.dayMaster.value = chart.dayMaster.stem;
  renderCollection(collection, chart, signup);

  $('rd-result').hidden = false;
  $('rd-spacer').hidden = true;
}

function fmtOffset(min) {
  const s = min < 0 ? '−' : '+';
  const a = Math.abs(min);
  return `${s}${Math.floor(a / 60)}${a % 60 ? `:${String(a % 60).padStart(2, '0')}` : ''}`;
}

// ---- The Zodiac Collection -------------------------------------------------------

// Garment-dyed tee, drawn flat-lay with fabric shading so the print reads as printed.
const TEE = {
  ivory: { body: '#EEE8DA', shade: 'rgba(84,66,40,.34)', light: 'rgba(255,255,255,.55)', inside: '#D9D1BF', grain: 0.09, print: 0.93 },
  black: { body: '#232323', shade: 'rgba(0,0,0,.55)', light: 'rgba(255,255,255,.07)', inside: '#141414', grain: 0.16, print: 0.9 },
};
// Front print area on the drawing: 15 x 17 in on a 22 in wide body, 0.8817 like Printify's.
const TEE_AREA = { x: 312, y: 196, w: 376, h: 426 };
const TEE_BODY = 'M392 74 C430 132 570 132 608 74 L742 108 C812 128 860 168 893 236 L962 392 L820 444 L788 400 L796 1052 Q500 1074 204 1052 L212 400 L180 444 L38 392 L107 236 C140 168 188 128 258 108 Z';

// Printify's own photos of the blank tee (1200 x 1200), flat and worn. h maps a point of the
// print canvas (3745 x 4248 px) to the photo: a homography measured from a calibration print
// with coloured squares in each corner of the print area.
const TEE_SHOTS = [
  { cam: 'front', h: [0.121861,0.00142105,370.529,0.000118503,0.124603,336.659,2.47709e-07,1.44487e-06,1.0] },
  { cam: 'person-4-front', h: [0.110145,0.0253832,419.22,0.00750331,0.142852,453.224,1.38126e-05,4.3309e-05,1.0] },
  { cam: 'person-2', h: [0.0909913,-0.000900357,430.336,0.000616464,0.102095,461.161,-3.58141e-06,2.99394e-06,1.0] },
  { cam: 'person-3-front', h: [0.0683163,-0.00218272,416.206,-0.023968,0.0877741,484.451,-3.35841e-05,-4.94695e-06,1.0] },
  { cam: 'person-1-front', h: [0.112289,0.017211,407.754,0.0154039,0.148758,492.051,3.06819e-05,5.25617e-05,1.0] },
];
const SHOT_PX = 1200;
const DESIGN_BASE = 600; // the design is laid out at this width, then warped onto the shirt
const DESIGN_K = 3745 / DESIGN_BASE;

function shotMatrix(h) {
  const [a, b, c, d, e, f, g, hh, i] = h;
  const k = DESIGN_K;
  return `matrix3d(${a * k},${d * k},0,${g * k},${b * k},${e * k},0,${hh * k},0,0,1,0,${c},${f},0,${i})`;
}

function teeGallery(colour, href, alt) {
  const slides = TEE_SHOTS.map((s, n) => `<div class="zc-shot" role="group" aria-roledescription="slide" aria-label="${n + 1} of ${TEE_SHOTS.length}">
<div class="zc-shot-inner">
<img class="zc-shot-photo" src="/api/mockup/tee/${colour}/${s.cam}.jpg" alt="" width="${SHOT_PX}" height="${SHOT_PX}"${n ? ' loading="lazy"' : ''}>
<img class="zc-shot-print" src="${href}" alt="" style="width:${DESIGN_BASE}px;height:${(DESIGN_BASE * 4248 / 3745).toFixed(1)}px;transform:${shotMatrix(s.h)}">
</div></div>`).join('');
  return `<div class="zc-gallery zc-gallery-${colour}" role="region" aria-roledescription="carousel" aria-label="${esc(alt)}">
<div class="zc-track" tabindex="0">${slides}</div>
<button type="button" class="zc-nav zc-prev" aria-label="Previous photo">‹</button>
<button type="button" class="zc-nav zc-next" aria-label="Next photo">›</button>
<div class="zc-dots">${TEE_SHOTS.map((_, n) => `<button type="button" class="zc-dot" data-shot="${n}" aria-label="Photo ${n + 1}"${n ? '' : ' aria-current="true"'}></button>`).join('')}</div>
</div>`;
}

// Size the 1200 px shots to the stage, and keep the dots in step with swiping.
function wireGallery(root, onEmpty) {
  const g = root.querySelector('.zc-gallery');
  if (!g) return;
  const track = g.querySelector('.zc-track');
  const fit = () => g.style.setProperty('--zc-s', String(track.clientWidth / SHOT_PX));
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(track);
  const at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const go = (n) => {
    const count = track.children.length;
    track.scrollTo({ left: ((n + count) % count) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const sync = () => {
    const n = at();
    g.querySelectorAll('.zc-dot').forEach((d, i) => d.toggleAttribute('aria-current', i === n));
  };
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  g.querySelector('.zc-prev').addEventListener('click', () => go(at() - 1));
  g.querySelector('.zc-next').addEventListener('click', () => go(at() + 1));
  g.querySelector('.zc-dots').addEventListener('click', (ev) => { const d = ev.target.closest('[data-shot]'); if (d) go(Number(d.dataset.shot)); });
  track.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); go(at() + 1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(at() - 1); }
  });
  // A photo that can't load drops out; with none left, the drawn tee takes over.
  g.addEventListener('error', (ev) => {
    if (!ev.target.classList || !ev.target.classList.contains('zc-shot-photo')) return;
    const slide = ev.target.closest('.zc-shot');
    const i = [...track.children].indexOf(slide);
    slide.remove();
    g.querySelectorAll('.zc-dot')[i]?.remove();
    g.querySelectorAll('.zc-dot').forEach((d, n) => { d.dataset.shot = String(n); d.setAttribute('aria-label', `Photo ${n + 1}`); });
    if (!track.children.length) onEmpty();
    else sync();
  }, true);
}

function teeSvg(colour, href, alt) {
  const t = TEE[colour];
  return `<svg class="zc-tee" viewBox="0 0 1000 1120" role="img" aria-label="${esc(alt)}">
<defs>
<clipPath id="zt-clip"><path d="${TEE_BODY}"/></clipPath>
<filter id="zt-shadow" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur in="SourceAlpha" stdDeviation="14"/><feOffset dy="16"/><feComponentTransfer><feFuncA type="linear" slope=".22"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="zt-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
<filter id="zt-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".95 .7" numOctaves="2" seed="7"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 ${t.grain}"/></feComponentTransfer></filter>
<radialGradient id="zt-chest" cx=".5" cy=".36" r=".5"><stop offset="0" stop-color="${t.light}"/><stop offset="1" stop-color="${t.light}" stop-opacity="0"/></radialGradient>
</defs>
<g filter="url(#zt-shadow)"><path d="${TEE_BODY}" fill="${t.body}"/></g>
<g clip-path="url(#zt-clip)">
<rect width="1000" height="1120" fill="url(#zt-chest)"/>
<g filter="url(#zt-soft)" fill="${t.shade}" opacity=".7"><path d="M150 400 L240 410 L250 1080 L150 1080 Z"/><path d="M850 400 L760 410 L750 1080 L850 1080 Z"/><path d="M20 400 L60 380 L70 430 Z M980 400 L940 380 L930 430 Z"/></g>
<g filter="url(#zt-soft)" fill="${t.shade}" opacity=".55">
<path d="M214 420 C300 520 280 700 236 860 L214 860 Z"/><path d="M786 420 C700 540 730 720 770 900 L786 900 Z"/>
<path d="M150 240 C200 300 220 360 212 410 L180 440 Z"/><path d="M850 240 C800 300 780 360 788 410 L820 440 Z"/>
<path d="M330 1000 C420 960 520 990 640 950 L700 1060 L300 1060 Z" opacity=".5"/>
</g>
<path d="M38 392 L180 444 L188 426 L52 376 Z M962 392 L820 444 L812 426 L948 376 Z" fill="${t.shade}" opacity=".35"/>
<path d="M204 1052 Q500 1074 796 1052 L796 1026 Q500 1048 204 1026 Z" fill="${t.shade}" opacity=".3"/>
<path d="M206 1030 Q500 1052 794 1030" fill="none" stroke="${t.shade}" stroke-width="2" stroke-dasharray="7 6" opacity=".7"/>
<path d="M58 372 L188 420 M942 372 L812 420" stroke="${t.shade}" stroke-width="2" stroke-dasharray="7 6" opacity=".6"/>
<image href="${href}" x="${TEE_AREA.x}" y="${TEE_AREA.y}" width="${TEE_AREA.w}" height="${TEE_AREA.h}" opacity="${t.print}"/>
<rect width="1000" height="1120" filter="url(#zt-grain)"/>
</g>
<path d="M392 74 C440 96 560 96 608 74 C570 132 430 132 392 74 Z" fill="${t.inside}"/>
<path d="M392 74 C430 132 570 132 608 74 L622 80 C580 152 420 152 378 80 Z" fill="${t.body}"/>
<path d="M378 80 C420 152 580 152 622 80 L622 80 C580 152 420 152 378 80" fill="none"/>
<path d="M378 80 C420 152 580 152 622 80" fill="none" stroke="${t.shade}" stroke-width="2.5" opacity=".9"/>
<path d="M392 74 C430 132 570 132 608 74" fill="none" stroke="${t.shade}" stroke-width="1.5" opacity=".7"/>
<path d="M384 86 C424 146 576 146 616 86" fill="none" stroke="${t.shade}" stroke-width="1.5" stroke-dasharray="6 5" opacity=".6"/>
</svg>`;
}
const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

function renderCollection(col, chart, signup) {
  const state = { product: 'tee', colour: 'ivory', size: 'M' };
  const ids = Object.keys(col.products);
  $('zc-tabs').innerHTML = ids.map((id) => `<button type="button" role="tab" class="zc-tab" data-product="${id}">${esc(col.products[id].name)}</button>`).join('');
  const preview = () => `/api/design/preview.svg?${new URLSearchParams({ code: col.code, product: state.product, colour: state.colour, size: state.size, v: col.v })}`;

  function draw() {
    const p = col.products[state.product];
    for (const t of $('zc-tabs').children) t.setAttribute('aria-selected', String(t.dataset.product === state.product));
    $('zc-desc').textContent = p.description;
    $('zc-colours').innerHTML = p.colours.map((c) => `<button type="button" class="zc-choice" data-colour="${c.id}" aria-pressed="${c.id === state.colour}"><span class="zc-swatch" style="background: ${c.swatch}"></span>${esc(c.label)}</button>`).join('');
    $('zc-sizes').innerHTML = p.sizes.map((s) => `<button type="button" class="zc-choice" data-size="${s.id}" aria-pressed="${s.id === state.size}">${esc(s.label)}</button>`).join('');
    const size = p.sizes.find((s) => s.id === state.size);
    $('zc-price').textContent = money(size.price);
    $('zc-order').textContent = col.open ? 'ORDER' : 'NOTIFY ME';
    const alt = `${cap(chart.animal)} with your four pillars`;
    const oldTrack = $('zc-stage').querySelector('.zc-track');
    const shot = oldTrack ? Math.round(oldTrack.scrollLeft / Math.max(1, oldTrack.clientWidth)) : 0;
    $('zc-stage').classList.toggle('zc-stage-photo', state.product === 'tee');
    $('zc-stage').innerHTML = state.product === 'tee'
      ? teeGallery(state.colour, preview(), `${alt} on a ${state.colour} tee`)
      : `<div class="zc-paper" style="width: ${state.size === '16x20' ? 62 : 54}%"><img src="${preview()}" alt="${esc(alt)}, art print" style="aspect-ratio: ${state.size === '16x20' ? '4 / 5' : '3 / 4'}"></div>`;
    if (state.product === 'tee') {
      wireGallery($('zc-stage'), () => {
        $('zc-stage').classList.remove('zc-stage-photo');
        $('zc-stage').innerHTML = teeSvg(state.colour, preview(), `${alt} on a ${state.colour} tee`);
      });
      const track = $('zc-stage').querySelector('.zc-track');
      if (track && shot) track.scrollLeft = shot * track.clientWidth;
    }
  }

  function pick(product) {
    const p = col.products[product];
    state.product = product;
    if (!p.colours.some((c) => c.id === state.colour)) state.colour = p.colours[0].id;
    if (!p.sizes.some((s) => s.id === state.size)) state.size = p.sizes[Math.min(1, p.sizes.length - 1)].id;
    if (product === 'print') state.size = p.sizes[0].id;
    draw();
  }

  $('zc-tabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-product]'); if (b) pick(b.dataset.product); });
  $('zc-colours').addEventListener('click', (ev) => { const b = ev.target.closest('[data-colour]'); if (b) { state.colour = b.dataset.colour; draw(); } });
  $('zc-sizes').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (b) { state.size = b.dataset.size; draw(); } });
  $('zc-order').addEventListener('click', async () => {
    const btn = $('zc-order');
    $('zc-error').hidden = true;
    if (!col.open) {
      // Shop not switched on yet: count interest and offer the letter.
      const productId = `zodiac-${state.product}`;
      signup.elements.productId.value = productId;
      fetch('/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, animal: chart.animal, dayMaster: chart.dayMaster.stem }) }).catch(() => {});
      $('waitlist').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      signup.querySelector('input[type=email]').focus({ preventScroll: true });
      return;
    }
    btn.disabled = true;
    btn.textContent = 'ONE MOMENT';
    addEventListener('pageshow', () => { btn.disabled = false; btn.textContent = 'ORDER'; }, { once: true });
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: col.code, ...state }) });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Something went wrong. Please try again.');
      location.href = data.url;
    } catch (err) {
      $('zc-error').textContent = err.message;
      $('zc-error').hidden = false;
      btn.disabled = false;
      btn.textContent = 'ORDER';
    }
  });
  pick('tee');
}
