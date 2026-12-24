// The Zodiac Collection for one chart: tabs for each piece made from the chart (tee, print,
// mug, journal, engraved jewellery), colour, size, ship-to, Printify photo gallery with the
// chart's design warped on, and Stripe checkout. Used by the reading page and the account
// page; both carry the same zc-* markup (collectionMarkup() writes it).
//
//   renderCollection(collection, chart, { onNotify })   collection as /api/reading returns it
//
// On the account page the collection also carries `saying` (the personal Chinese saying on a tee,
// bar necklace or bracelet): a DESIGN switch then offers both. Every piece also comes in two looks,
// paper-cut and pixel (the saying: brush); the choice is shared with the share cards and remembered
// on the device. Returns { show(product, design) }.

import { track } from '/js/hit.js';
import { pay } from '/js/pay.js';
import { gallery, wireGallery, SHOTS } from '/js/gallery.js';
import { savedLook, saveLook } from '/js/share-card.js';

// Same as PAPER_VERSION in src/design/paper.js (a test checks): a new value makes browsers fetch the new drawing.
export const PAPER_V = 1;

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// The stage and panel, for pages that don't have them in their HTML.
export function collectionMarkup() {
  return `<div class="zc-body">
<div class="zc-stage" id="zc-stage" aria-live="polite"></div>
<div class="zc-panel">
<div class="zc-opt" id="zc-design" hidden><span class="zc-optlabel">DESIGN</span><div class="zc-choices" id="zc-designs"></div></div>
<div class="zc-tabs" role="tablist" id="zc-tabs"></div>
<p class="zc-desc" id="zc-desc"></p>
<div class="zc-opt"><span class="zc-optlabel">COLOUR</span><div class="zc-choices" id="zc-colours"></div></div>
<div class="zc-opt"><span class="zc-optlabel">SIZE</span><div class="zc-choices" id="zc-sizes"></div></div>
<div class="zc-opt"><span class="zc-optlabel">SHIP TO</span><div class="zc-choices" id="zc-ship"></div></div>
<div class="zc-buy">
<span class="zc-price" id="zc-price"></span>
<button type="button" class="zc-btn" id="zc-order">ORDER</button>
</div>
<p class="zc-fine" id="zc-fine">Free shipping. Made for you and shipped in 1 to 3 weeks. We keep only your eight characters for the piece, never your birth details.</p>
<p class="zc-error" id="zc-error" role="alert" hidden></p>
</div>
</div>`;
}
// Garment-dyed tee, drawn flat-lay with fabric shading so the print reads as printed.
const TEE = {
  ivory: { body: '#EEE8DA', shade: 'rgba(84,66,40,.34)', light: 'rgba(255,255,255,.55)', inside: '#D9D1BF', grain: 0.09, print: 0.93 },
  black: { body: '#232323', shade: 'rgba(0,0,0,.55)', light: 'rgba(255,255,255,.07)', inside: '#141414', grain: 0.16, print: 0.9 },
};
// Front print area on the drawing: 15 x 17 in on a 22 in wide body, 0.8817 like Printify's.
const TEE_AREA = { x: 312, y: 196, w: 376, h: 426 };
const TEE_BODY = 'M392 74 C430 132 570 132 608 74 L742 108 C812 128 860 168 893 236 L962 392 L820 444 L788 400 L796 1052 Q500 1074 204 1052 L212 400 L180 444 L38 392 L107 236 C140 168 188 128 258 108 Z';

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

export function renderCollection(base, chart, { onNotify, owner, product, design } = {}) {
  let col = base; // the pillars collection, or its saying version
  // owner: the name of the person a gift is for (their chart, not the buyer's).
  let tag = owner ? 'gift' : 'chart';
  const seg = { animal: chart?.animal, dm: chart?.dayMaster?.stem }; // which charts lead to merch (/stats)
  // Prices differ for US and other addresses; guess from the time zone, the buyer can switch.
  const usZone = /^America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Yakutat|Metlakatla|Menominee)|^Pacific\/Honolulu/;
  const region = usZone.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'us' : 'intl';
  const state = { product: 'tee', colour: 'ivory', size: 'M', region, look: savedLook() };
  const code = () => `${state.look === 'paper' ? 'p' : ''}${col.code}`;
  // The STYLE switch sits on top of the panel.
  const style = document.createElement('div');
  style.className = 'zc-opt';
  $('zc-tabs').parentElement.querySelector('#zc-style')?.remove();
  style.id = 'zc-style';
  $('zc-tabs').before(style);
  style.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-look]');
    if (!b || b.dataset.look === state.look) return;
    state.look = b.dataset.look;
    saveLook(state.look);
    draw();
    track('pick', `look-${state.look}`, seg);
  });
  function setDesign(name) {
    const saying = name === 'saying' && base.saying;
    col = saying ? { ...base, ...base.saying } : base;
    tag = saying ? 'saying' : owner ? 'gift' : 'chart';
    $('zc-tabs').innerHTML = Object.keys(col.products).map((id) => `<button type="button" role="tab" class="zc-tab" data-product="${id}">${esc(col.products[id].tab || col.products[id].name)}</button>`).join('');
    if (!base.saying || !$('zc-design')) return;
    $('zc-fine').textContent = `Free shipping. Made for you and shipped in 1 to 3 weeks. We keep only ${saying ? 'which saying it is' : 'your eight characters'} for the piece, never your birth details.`;
    $('zc-design').hidden = false;
    $('zc-designs').innerHTML = [['pillars', 'My four pillars'], ['saying', `My saying <span class="zc-zh" lang="zh-Hant">${esc(base.saying.zh)}</span>`]]
      .map(([id, label]) => `<button type="button" class="zc-choice" data-design="${id}" aria-pressed="${(id === 'saying') === Boolean(saying)}">${label}</button>`).join('');
  }
  const preview = (over = {}) => `/api/design/preview.svg?${new URLSearchParams({ code: code(), product: state.product, colour: state.colour, size: state.size, v: state.look === 'paper' ? PAPER_V : col.v, ...over })}`;

  function draw() {
    const p = col.products[state.product];
    for (const t of $('zc-tabs').children) t.setAttribute('aria-selected', String(t.dataset.product === state.product));
    const paper = state.look === 'paper';
    style.innerHTML = `<span class="zc-optlabel">STYLE</span><div class="zc-choices">${[['paper', 'Paper-cut'], ['pixel', tag === 'saying' ? 'Brush' : 'Pixel']].map(([id, label]) => `<button type="button" class="zc-choice" data-look="${id}" aria-pressed="${id === state.look}">${label}</button>`).join('')}</div>`;
    $('zc-desc').textContent = (paper && p.paperDescription) || p.description;
    $('zc-colours').innerHTML = p.colours.map((c) => `<button type="button" class="zc-choice" data-colour="${c.id}" aria-pressed="${c.id === state.colour}"><span class="zc-swatch" style="background: ${c.swatch}"></span>${esc(c.label)}</button>`).join('');
    $('zc-sizes').innerHTML = p.sizes.map((s) => `<button type="button" class="zc-choice" data-size="${s.id}" aria-pressed="${s.id === state.size}">${esc(s.label)}</button>`).join('');
    const size = p.sizes.find((s) => s.id === state.size);
    $('zc-ship').innerHTML = [['us', 'United States'], ['intl', 'Other countries']].map(([id, label]) => `<button type="button" class="zc-choice" data-region="${id}" aria-pressed="${id === state.region}">${label}</button>`).join('');
    $('zc-price').textContent = money(state.region === 'intl' ? size.priceIntl : size.price);
    $('zc-order').textContent = col.open ? 'ORDER' : 'NOTIFY ME';
    const alt = tag === 'saying' ? `Your Chinese saying ${base.saying.zh}` : `${cap(chart.animal)} with ${owner ? `${owner}'s` : 'your'} four pillars`;
    const oldTrack = $('zc-stage').querySelector('.zc-track');
    const shot = oldTrack && state.shown === state.product ? Math.round(oldTrack.scrollLeft / Math.max(1, oldTrack.clientWidth)) : 0;
    state.shown = state.product;
    const photos = Boolean(SHOTS[state.product]);
    const flat = () => `<div class="zc-paper" style="width: ${state.size === '16x20' ? 62 : 54}%"><img src="${preview()}" alt="${esc(alt)}, art print" style="aspect-ratio: ${state.size === '16x20' ? '4 / 5' : '3 / 4'}"></div>`;
    $('zc-stage').classList.toggle('zc-stage-photo', photos);
    if (!photos) { $('zc-stage').innerHTML = flat(); return; }
    // The gallery always shows the 12x16 layout of the print: the photos are of that size.
    const art = state.product === 'print' ? preview({ size: '12x16' }) : preview({ paper: '0' });
    $('zc-stage').innerHTML = gallery(state.product, state.colour, art, `${alt}, ${p.name.toLowerCase()} in ${state.colour}`, state.product, null, paper ? 'paper' : '');
    wireGallery($('zc-stage'), () => {
      $('zc-stage').classList.remove('zc-stage-photo');
      $('zc-stage').innerHTML = state.product === 'tee' ? teeSvg(state.colour, preview(), `${alt} on a ${state.colour} tee`)
        : `<div class="zc-paper" style="width: 70%"><img src="${preview()}" alt="${esc(alt)}"></div>`;
    });
    const track = $('zc-stage').querySelector('.zc-track');
    if (track && shot) track.scrollLeft = Math.min(shot, track.children.length - 1) * track.clientWidth;
  }

  function pick(product, keep) {
    const p = col.products[product];
    state.product = product;
    if (!p.colours.some((c) => c.id === state.colour)) state.colour = p.colours[0].id;
    if (!p.sizes.some((s) => s.id === state.size)) state.size = p.sizes[Math.min(1, p.sizes.length - 1)].id;
    if (product === 'print' && !keep) state.size = p.sizes[0].id;
    draw();
  }

  $('zc-tabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-product]'); if (b) { pick(b.dataset.product); track('pick', `${tag}-${b.dataset.product}`, seg); } });
  $('zc-designs')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-design]');
    if (!b) return;
    setDesign(b.dataset.design);
    pick(col.products[state.product] ? state.product : 'tee', true);
    track('pick', `${tag}-${state.product}`, seg);
  });
  $('zc-colours').addEventListener('click', (ev) => { const b = ev.target.closest('[data-colour]'); if (b) { state.colour = b.dataset.colour; draw(); } });
  $('zc-sizes').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (b) { state.size = b.dataset.size; draw(); } });
  $('zc-ship').addEventListener('click', (ev) => { const b = ev.target.closest('[data-region]'); if (b) { state.region = b.dataset.region; draw(); } });
  $('zc-order').addEventListener('click', async () => {
    const btn = $('zc-order');
    $('zc-error').hidden = true;
    track('buy', `${tag}-${state.product}`, seg);
    if (!col.open) {
      // Shop not switched on yet: count interest, and let the page offer the letter.
      const productId = `${tag === 'saying' ? 'saying' : 'zodiac'}-${state.product}`;
      fetch('/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, animal: chart.animal, dayMaster: chart.dayMaster.stem }) }).catch(() => {});
      onNotify?.(productId);
      return;
    }
    btn.disabled = true;
    btn.textContent = 'ONE MOMENT';
    addEventListener('pageshow', () => { btn.disabled = false; btn.textContent = 'ORDER'; }, { once: true });
    try {
      await pay('/api/checkout', { code: code(), product: state.product, colour: state.colour, size: state.size, region: state.region });
      btn.disabled = false;
      btn.textContent = 'ORDER';
    } catch (err) {
      $('zc-error').textContent = err.message;
      $('zc-error').hidden = false;
      btn.disabled = false;
      btn.textContent = 'ORDER';
    }
  });
  function show(id, name) {
    setDesign(name);
    pick(id && col.products[id] ? id : 'tee');
  }
  show(product, design);
  // /stats: the collection was seen (scrolled into view), once per render, with the product shown.
  const box = $('zc-tabs');
  if (window.IntersectionObserver && box) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      track('open', `${tag}-${state.product}`, seg);
    }, { threshold: 0.5 });
    io.observe(box);
  }
  return { show };
}
