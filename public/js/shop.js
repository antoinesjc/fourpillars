// The shop: a grid of fixed Zodiac Collection pieces (/shop) and a page for each
// (/shop/<slug>), shown on Printify's own product photos. Prices depend on where it
// ships (US or elsewhere); the buyer's choice is remembered between pages.
import { gallery, wireGallery, sceneStill, fitStills } from '/js/gallery.js';
import { track } from '/js/hit.js';
import { pay } from '/js/pay.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const US_ZONE = /^America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Yakutat|Metlakatla|Menominee)|^Pacific\/Honolulu/;
const KIND = { tote: 'Totes', tee: 'Tees', hoodie: 'Hoodies', crew: 'Crewnecks', cap: 'Caps', print: 'Prints', mug: 'Mugs', phone: 'Phone cases', socks: 'Socks', sticker: 'Stickers', card: 'Cards' };

// Each listing: a design (all twelve, one animal the buyer picks, one of the motifs, or the
// paper-cut line: 'paper' is the dragon, 'paperanimal' an animal the buyer picks) on a product.
// demo/colour/cam choose the card photo.
export const LISTINGS = [
  { slug: 'paper-dragon-hoodie', design: 'paper', product: 'hoodie', zh: '龍', title: 'Paper-cut dragon hoodie', sub: 'Dragon and pale sun, in full colour', colour: 'black' },
  { slug: 'paper-animal-tee', design: 'paperanimal', product: 'tee', zh: '生肖', title: 'Paper-cut animal tee', sub: 'Choose your animal', demo: 'goat', colour: 'black' },
  { slug: 'paper-dragon-tee', design: 'paper', product: 'tee', zh: '龍', title: 'Paper-cut dragon tee', sub: 'Dragon and pale sun, in full colour', colour: 'ivory' },
  { slug: 'paper-dragon-print', design: 'paper', product: 'print', zh: '龍', title: 'Paper-cut dragon print', sub: 'Dragon over the hills' },
  { slug: 'paper-dragon-mug', design: 'paper', product: 'mug', zh: '龍', title: 'Paper-cut dragon mug', sub: 'A dragon on both sides' },
  { slug: 'twelve-tote', design: 'twelve', product: 'tote', zh: '十二', title: 'The Twelve tote', sub: 'All twelve animals', cam: 'context-front' },
  { slug: 'zodiac-tote', design: 'animal', product: 'tote', zh: '生肖', title: 'Zodiac animal tote', sub: 'Choose your animal', demo: 'tiger', cam: 'lifestyle-front' },
  { slug: 'twelve-tee', design: 'twelve', product: 'tee', zh: '十二', title: 'The Twelve tee', sub: 'All twelve animals', cam: 'person-4-front' },
  { slug: 'zodiac-tee', design: 'animal', product: 'tee', zh: '生肖', title: 'Zodiac animal tee', sub: 'Choose your animal', demo: 'goat', colour: 'black', cam: 'front' },
  { slug: 'twelve-print', design: 'twelve', product: 'print', zh: '十二', title: 'The Twelve print', sub: 'All twelve animals', cam: 'context-5' },
  { slug: 'zodiac-print', design: 'animal', product: 'print', zh: '生肖', title: 'Zodiac animal print', sub: 'Choose your animal', demo: 'horse', cam: 'context-5' },
  { slug: 'zodiac-mug', design: 'animal', product: 'mug', zh: '生肖', title: 'Zodiac animal mug', sub: 'Choose your animal', demo: 'dragon', cam: 'right' },
  { slug: 'zodiac-crewneck', design: 'animal', product: 'crew', zh: '生肖', title: 'Embroidered crewneck', sub: 'Choose your animal', demo: 'rabbit', colour: 'sand', cam: 'person-1' },
  { slug: 'zodiac-cap', design: 'animal', product: 'cap', zh: '生肖', title: 'Embroidered cap', sub: 'Choose your animal', demo: 'dragon', colour: 'black', cam: 'person-1-front' },
  { slug: 'zodiac-phone-case', design: 'animal', product: 'phone', zh: '生肖', title: 'Zodiac phone case', sub: 'Choose your animal', demo: 'tiger', cam: 'context-1' },
  { slug: 'zodiac-socks', design: 'animal', product: 'socks', zh: '生肖', title: 'Red zodiac socks', sub: 'Choose your animal', demo: 'goat', cam: 'woman-right' },
  { slug: 'twelve-stickers', design: 'twelve', product: 'sticker', zh: '十二', title: 'The Twelve sticker sheet', sub: 'All twelve animals', cam: 'front' },
  { slug: 'cloud-tee', design: 'motif', motif: 'cloud', product: 'tee', zh: '祥雲', title: 'Pixel cloud tee', sub: 'Auspicious cloud, no words', colour: 'black' },
  { slug: 'cloud-tote', design: 'motif', motif: 'cloud', product: 'tote', zh: '祥雲', title: 'Pixel cloud tote', sub: 'Auspicious cloud, no words' },
  { slug: 'gate-tee', design: 'motif', motif: 'gate', product: 'tee', zh: '牌坊', title: 'Temple gate tee', sub: 'Pixel temple gate, no words', colour: 'black' },
  { slug: 'gate-hoodie', design: 'motif', motif: 'gate', product: 'hoodie', zh: '牌坊', title: 'Temple gate hoodie', sub: 'Pixel temple gate, no words', colour: 'black' },
  { slug: 'lion-head-tee', design: 'motif', motif: 'lionhead', product: 'tee', zh: '醒獅', title: 'Lion head tee', sub: 'Pixel lion-dance head, no words', colour: 'black' },
  { slug: 'lion-head-hoodie', design: 'motif', motif: 'lionhead', product: 'hoodie', zh: '醒獅', title: 'Lion head hoodie', sub: 'Pixel lion-dance head, no words', colour: 'black' },
  { slug: 'goat-new-year-cards', design: 'animal', fixed: 'goat', product: 'card', zh: '丁未', title: 'Year of the Goat cards', sub: 'Ten cards for Lunar New Year 2027', cam: 'set' },
];

let region = null;
try { region = localStorage.getItem('fp-region'); } catch { /* private mode */ }
if (region !== 'us' && region !== 'intl') region = US_ZONE.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'us' : 'intl';
const setRegion = (r) => { region = r; try { localStorage.setItem('fp-region', r); } catch { /* ignore */ } };

async function catalog() {
  const res = await fetch('/api/shop');
  if (!res.ok) throw new Error(`shop ${res.status}`);
  return res.json();
}

const isPaper = (l) => l.design === 'paper' || l.design === 'paperanimal';
const picks = (l) => (l.design === 'animal' || l.design === 'paperanimal') && !l.fixed; // the buyer chooses the animal
const designId = (l, animal) => (l.design === 'twelve' ? 'twelve' : l.design === 'paper' ? 'paper-dragon' : l.design === 'paperanimal' ? `paperanimal-${animal || l.demo}` : l.design === 'motif' ? `motif-${l.motif}` : `animal-${l.fixed || animal || l.demo}`);
const bare = (design) => design.replace(/^(animal|motif)-/, '').replace(/^paper-/, 'paper');
// Made pieces (cap, crewneck, ...) are Printify products of their own, one per animal.
const photoKey = (cat, product, design) => (cat.products[product].made || (design === 'paper-dragon' && product === 'mug') ? `${product}-${bare(design)}` : product);
const printFile = (cat, design, product, colour, size) => (cat.products[product].made
  ? `/merch/print/v${cat.v}/more/${cat.products[product].art[colour].replace('{a}', bare(design))}`
  : `/merch/print/v${cat.v}/${design}/${product}-${colour}${product === 'print' ? `-${size}` : ''}.png`);
// Branded rice-paper photo of each piece in each colour (scripts/shop-scenes/build.py).
const SCENE_VERSION = 1;
const scenePhoto = (design, product, colour) => `/merch/scene/v${SCENE_VERSION}/${design}/${product}-${colour}.jpg`;
const usOnly = (p) => p.sizes.every((s) => s.priceIntl == null);
const fromPrice = (p) => Math.min(...p.sizes.map((s) => (region === 'intl' && !usOnly(p) ? s.priceIntl : s.price)));

function card(cat, l) {
  const p = cat.products[l.product];
  const colour = l.colour || p.colours[0].id;
  const many = new Set(p.sizes.map((s) => (region === 'intl' && !usOnly(p) ? s.priceIntl : s.price))).size > 1;
  return `<a class="shop-card" href="/shop/${l.slug}" data-kind="${l.product}">
${sceneStill(scenePhoto(designId(l), l.product, colour), l.title)}
<p class="shop-card-name"><span class="shop-card-zh">${esc(l.zh)}</span>${esc(l.title)}</p>
<p class="shop-card-sub">${esc(l.sub)}</p>
<p class="shop-card-price">${many ? 'from ' : ''}${money(fromPrice(p))}${usOnly(p) ? ' · ships to the US only' : ''}</p>
</a>`;
}

const regionSwitch = () => `<span>SHIP TO</span>${[['us', 'United States'], ['intl', 'Other countries']].map(([id, label]) => `<button type="button" class="zc-choice" data-region="${id}" aria-pressed="${id === region}">${label}</button>`).join('')}`;

// ---- /shop -------------------------------------------------------------------------

export async function initShopGrid() {
  const cat = await catalog();
  let kind = KIND[location.hash.slice(1)] ? location.hash.slice(1) : 'all';
  const draw = () => {
    $('shop-filters').innerHTML = [['all', 'All'], ...Object.entries(KIND)].map(([id, label]) => `<button type="button" class="shop-filter" data-kind="${id}" aria-pressed="${id === kind}">${label}</button>`).join('');
    $('shop-region').innerHTML = regionSwitch();
    const own = `<a class="shop-card shop-card-own" href="/#chart" data-kind="tee"><span class="shop-card-zh" style="font-size: 30px">年 月 日 時</span><span style="font-size: 18px; letter-spacing: .03em">Your own four pillars</span><span style="font-size: 14px; color: #CFCFCB">Enter your birth date for a free reading, then put your animal and your eight characters on a tee, print, mug or journal.</span><span style="font-size: 12px; letter-spacing: .03em">GET MY READING ›</span></a>`;
    $('shop-grid').innerHTML = LISTINGS.filter((l) => kind === 'all' || l.product === kind).map((l) => card(cat, l)).join('') + (kind === 'all' ? own : '');
    fitStills($('shop-grid'));
  };
  $('shop-filters').addEventListener('click', (ev) => { const b = ev.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; history.replaceState(null, '', kind === 'all' ? '/shop' : `/shop#${kind}`); draw(); } });
  $('shop-region').addEventListener('click', (ev) => { const b = ev.target.closest('[data-region]'); if (b) { setRegion(b.dataset.region); draw(); } });
  draw();
}

// ---- /shop/<slug> ------------------------------------------------------------------

const DETAILS = {
  tote: [['MATERIAL', '100% cotton canvas, heavy 12 oz, natural'], ['SIZE', '15 × 16 in, 20 in canvas handles'], ['PRINT', 'Front, direct-to-garment ink'], ['CARE', 'Spot clean, line dry']],
  tee: [['MATERIAL', 'Comfort Colors 1717, 100% ring-spun cotton, garment-dyed, 6.1 oz'], ['FIT', 'Relaxed unisex fit. Take your usual size'], ['PRINT', 'Chest, direct-to-garment ink'], ['CARE', 'Machine wash cold, inside out']],
  print: [['PAPER', 'Thick matte poster paper, unframed'], ['SIZE', '12 × 16 in or 16 × 20 in'], ['PRINT', 'Archival inks'], ['FRAME', 'Fits standard frames of the same size']],
  mug: [['MATERIAL', 'White ceramic, glossy, 11 oz'], ['PRINT', 'Both sides'], ['CARE', 'Dishwasher and microwave safe']],
  hoodie: [['MATERIAL', 'Gildan 18500 heavy blend fleece, 50% cotton, 50% polyester'], ['FIT', 'Classic unisex fit. Take your usual size'], ['PRINT', 'Front, direct-to-garment ink'], ['CARE', 'Machine wash cold, inside out']],
  crew: [['MATERIAL', 'Gildan 18000 heavy blend fleece, 50% cotton, 50% polyester'], ['FIT', 'Classic unisex fit. Take your usual size'], ['DECORATION', 'Embroidered on the left chest'], ['CARE', 'Machine wash cold, inside out']],
  cap: [['DECORATION', 'Embroidered on the front'], ['SIZE', 'One size']],
  phone: [['CASE', 'Tough two-layer case, glossy finish'], ['MODELS', 'Recent iPhone and Samsung Galaxy models']],
  socks: [['COLOUR', 'Red, printed edge to edge'], ['SIZE', 'One size']],
  sticker: [['FORMAT', 'Twelve stickers on one sheet'], ['ART', 'Each animal with its character']],
  card: [['FORMAT', '5 × 7 in cards, printed on both sides'], ['PACK', 'Ten cards with envelopes'], ['INSIDE', '新年快樂, Happy New Year']],
};

export async function initProduct() {
  const slug = location.pathname.split('/').filter(Boolean)[1] || '';
  const l = LISTINGS.find((x) => x.slug === slug);
  if (!l) { location.replace('/shop'); return; }
  const cat = await catalog();
  const p = cat.products[l.product];
  const q = new URLSearchParams(location.search);
  const zh = Object.fromEntries(cat.animals.map((a) => [a.id, a.zh]));
  const state = {
    animal: l.design === 'animal' || l.design === 'paperanimal' ? (zh[q.get('animal')] ? q.get('animal') : l.demo) : null,
    colour: p.colours.some((c) => c.id === q.get('colour')) ? q.get('colour') : (l.colour || p.colours[0].id),
    size: p.defaultSize || p.sizes[l.product === 'tee' ? 1 : 0].id,
  };
  const reg = () => (usOnly(p) ? 'us' : region);
  document.title = `${l.title} · Four Pillars`;
  $('pd-kind').textContent = KIND[l.product];
  $('pd-size-opt').querySelector('.zc-optlabel').textContent = p.sizeName || 'SIZE';
  $('pd-kind').href = `/shop#${l.product}`;
  $('pd-details').innerHTML = DETAILS[l.product].concat([['SHIPPING', 'Free. Printed to order and shipped in 1 to 3 weeks']]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  $('pd-more').innerHTML = LISTINGS.filter((x) => (isPaper(l) ? isPaper(x) : x.design === l.design && x.motif === l.motif) && x.slug !== l.slug).map((x) => card(cat, x)).join('');
  fitStills($('pd-more'));
  if (picks(l)) {
    const icon = (a) => (isPaper(l) ? `<img class="pc" src="/img/papercut/animals/${a}.webp" alt="" width="200" height="200">` : $('animal-svgs').querySelector(`[data-a=${a}]`).innerHTML);
    $('pd-animal-opt').hidden = false;
    $('pd-animals').innerHTML = cat.animals.map((a) => `<button type="button" class="sp-pick" data-animal="${a.id}" aria-pressed="false">${icon(a.id)}<span class="sp-zh">${esc(a.zh)}</span><span class="sp-en">${cap(a.id)}</span></button>`).join('');
  }

  const design = () => designId(l, state.animal);
  function draw() {
    const title = picks(l) ? `${isPaper(l) ? 'Paper-cut' : 'The'} ${isPaper(l) ? state.animal : cap(state.animal)} ${p.tab.toLowerCase()}` : l.title;
    $('pd-zh').textContent = picks(l) ? zh[state.animal] : l.zh;
    $('pd-title').textContent = title;
    $('pd-desc').textContent = cat.descriptions[l.design][l.product].replace('{m}', cat.motifNames?.[l.motif] || '');
    for (const b of $('pd-animals').children) b.setAttribute('aria-pressed', String(b.dataset.animal === state.animal));
    $('pd-colour-opt').hidden = p.colours.length < 2;
    $('pd-size-opt').hidden = p.sizes.length < 2;
    $('pd-colours').innerHTML = p.colours.map((c) => `<button type="button" class="zc-choice" data-colour="${c.id}" aria-pressed="${c.id === state.colour}"><span class="zc-swatch" style="background: ${c.swatch}"></span>${esc(c.label)}</button>`).join('');
    $('pd-sizes').innerHTML = p.sizes.length > 8
      ? `<select class="pd-select" data-select="size" aria-label="${esc(p.sizeName || 'Size')}">${p.sizes.map((s) => `<option value="${s.id}"${s.id === state.size ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select>`
      : p.sizes.map((s) => `<button type="button" class="zc-choice" data-size="${s.id}" aria-pressed="${s.id === state.size}">${esc(s.label)}</button>`).join('');
    $('pd-ship').innerHTML = usOnly(p)
      ? '<button type="button" class="zc-choice" aria-pressed="true">United States only</button>'
      : [['us', 'United States'], ['intl', 'Other countries']].map(([id, label]) => `<button type="button" class="zc-choice" data-region="${id}" aria-pressed="${id === region}">${label}</button>`).join('');
    const size = p.sizes.find((s) => s.id === state.size);
    $('pd-price').textContent = money(reg() === 'intl' ? size.priceIntl : size.price);
    $('pd-order').textContent = cat.open ? 'BUY NOW' : 'NOTIFY ME';
    // Keep the photo the buyer was looking at.
    const old = $('pd-media').querySelector('.zc-track');
    const shot = old ? Math.round(old.scrollLeft / Math.max(1, old.clientWidth)) : 0;
    // The paper-cut mug has its own Printify photos, so nothing is drawn over them.
    const art = l.design === 'paper' && l.product === 'mug' ? null : printFile(cat, design(), l.product, state.colour, l.product === 'print' ? '12x16' : state.size);
    $('pd-media').innerHTML = gallery(l.product, state.colour, art, title, photoKey(cat, l.product, design()), scenePhoto(design(), l.product, state.colour), isPaper(l) ? 'paper' : '');
    $('pd-media').classList.add('zc-stage-photo');
    wireGallery($('pd-media'), () => {
      $('pd-media').classList.remove('zc-stage-photo');
      $('pd-media').innerHTML = `<div class="zc-paper" style="width: 62%; margin: 10% auto"><img src="${printFile(cat, design(), l.product, state.colour, state.size)}" alt="${esc(title)}"></div>`;
    });
    const track = $('pd-media').querySelector('.zc-track');
    if (track && shot) track.scrollLeft = Math.min(shot, track.children.length - 1) * track.clientWidth;
    const u = new URL(location.href);
    if (state.animal) u.searchParams.set('animal', state.animal);
    history.replaceState(null, '', u);
  }

  $('pd-animals').addEventListener('click', (ev) => { const b = ev.target.closest('[data-animal]'); if (b) { state.animal = b.dataset.animal; draw(); } });
  $('pd-colours').addEventListener('click', (ev) => { const b = ev.target.closest('[data-colour]'); if (b) { state.colour = b.dataset.colour; draw(); } });
  $('pd-sizes').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (b) { state.size = b.dataset.size; draw(); } });
  $('pd-sizes').addEventListener('change', (ev) => { if (ev.target.dataset.select) { state.size = ev.target.value; draw(); } });
  $('pd-ship').addEventListener('click', (ev) => { const b = ev.target.closest('[data-region]'); if (b) { setRegion(b.dataset.region); draw(); } });
  $('pd-order').addEventListener('click', async () => {
    const btn = $('pd-order');
    const label = btn.textContent;
    $('pd-error').hidden = true;
    track('buy', l.slug);
    if (!cat.open) {
      fetch('/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId: `fixed-${design()}-${l.product}` }) }).catch(() => {});
      location.href = '/#waitlist';
      return;
    }
    btn.disabled = true;
    btn.textContent = 'ONE MOMENT';
    addEventListener('pageshow', () => { btn.disabled = false; btn.textContent = label; }, { once: true });
    try {
      await pay('/api/checkout', { design: design(), product: l.product, colour: state.colour, size: state.size, region: reg() });
      btn.disabled = false;
      btn.textContent = label;
    } catch (err) {
      $('pd-error').textContent = err.message;
      $('pd-error').hidden = false;
      btn.disabled = false;
      btn.textContent = label;
    }
  });
  draw();
}
