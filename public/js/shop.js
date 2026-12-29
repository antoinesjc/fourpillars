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
// Products made only for the Lunar New Year have no filter of their own, just the collection's.
const NEW_YEAR = 'newyear';
const FILTERS = [['all', 'All'], [NEW_YEAR, 'Lunar New Year'], ...Object.entries(KIND)];
const inKind = (l, kind) => kind === 'all' || l.product === kind || (kind === NEW_YEAR && (l.art === 'newyear' || l.product === 'card'));

// Each listing: a design (all twelve, one animal the buyer picks, one of the motifs, or the
// paper-cut line: 'paper' is one of its pieces, named in art, and 'paperanimal' an animal the buyer
// picks) on a product.
// demo/colour/cam choose the card photo.
export const LISTINGS = [
  { slug: 'paper-new-year-hoodie', design: 'paper', art: 'newyear', product: 'hoodie', zh: '丁未', title: 'Fire Goat hoodie', sub: 'Lunar New Year 2027, a goat of fire', colour: 'red' },
  { slug: 'paper-new-year-tee', design: 'paper', art: 'newyear', product: 'tee', zh: '三羊', title: 'Three Goats tee', sub: 'Lunar New Year 2027, 三羊開泰', colour: 'ivory' },
  { slug: 'paper-new-year-door-print', design: 'paper', art: 'newyear', product: 'door', zh: '福', title: 'Good Fortune door print', sub: '福, to hang either way up' },
  { slug: 'paper-new-year-mug', design: 'paper', art: 'newyear', product: 'mug', zh: '三羊', title: 'Three Goats mug', sub: 'Goats on both sides, on red' },
  { slug: 'paper-new-year-greeting-cards', design: 'paper', art: 'newyear', product: 'fivecards', zh: '賀年', title: 'New Year greeting cards', sub: 'Five designs, with envelopes' },
  { slug: 'paper-new-year-kids-tee', design: 'paper', art: 'newyear', product: 'kids', zh: '三羊', title: "Kids' Three Goats tee", sub: '三羊開泰, in red or white' },
  { slug: 'paper-new-year-baby-bodysuit', design: 'paper', art: 'newyear', product: 'baby', zh: '小羊', title: 'Little Goat baby bodysuit', sub: 'For babies of the Goat year' },
  { slug: 'paper-new-year-pillow', design: 'paper', art: 'newyear', product: 'pillow', zh: '福', title: 'Good Fortune pillow', sub: '福 in front, three goats behind' },
  { slug: 'paper-new-year-candle', design: 'paper', art: 'newyear', product: 'candle', zh: '大吉', title: 'Great Luck candle', sub: 'Cinnamon chai and orange peel' },
  { slug: 'paper-new-year-playing-cards', design: 'paper', art: 'newyear', product: 'deck', zh: '大吉', title: 'New Year playing cards', sub: 'A full deck, goats on the back' },
  { slug: 'paper-new-year-table-runner', design: 'paper', art: 'newyear', product: 'runner', zh: '三羊', title: 'New Year table runner', sub: 'Goats, lanterns and mandarins' },
  { slug: 'paper-new-year-stickers', design: 'paper', art: 'newyear', product: 'sticker', zh: '福', title: 'New Year sticker sheet', sub: 'Goats, 福, mandarins and lanterns' },
  { slug: 'paper-new-year-wrapping-paper', design: 'paper', art: 'newyear', product: 'wrap', zh: '大吉', title: 'New Year wrapping paper', sub: 'Leaping goats and mandarins' },
  { slug: 'paper-dragon-hoodie', design: 'paper', art: 'dragon', product: 'hoodie', zh: '龍', title: 'Paper-cut dragon hoodie', sub: 'Dragon and pale sun, in full colour', colour: 'black' },
  { slug: 'paper-animal-tee', design: 'paperanimal', product: 'tee', zh: '生肖', title: 'Paper-cut animal tee', sub: 'Choose your animal', demo: 'goat', colour: 'black' },
  { slug: 'paper-dragon-tee', design: 'paper', art: 'dragon', product: 'tee', zh: '龍', title: 'Paper-cut dragon tee', sub: 'Dragon and pale sun, in full colour', colour: 'ivory' },
  { slug: 'paper-dragon-print', design: 'paper', art: 'dragon', product: 'print', zh: '龍', title: 'Paper-cut dragon print', sub: 'Dragon over the hills' },
  { slug: 'paper-dragon-mug', design: 'paper', art: 'dragon', product: 'mug', zh: '龍', title: 'Paper-cut dragon mug', sub: 'A dragon on both sides' },
  { slug: 'paper-animal-tote', design: 'paperanimal', product: 'tote', zh: '生肖', title: 'Paper-cut animal tote', sub: 'Choose your animal', demo: 'tiger' },
  { slug: 'paper-animal-print', design: 'paperanimal', product: 'print', zh: '生肖', title: 'Paper-cut animal print', sub: 'Choose your animal', demo: 'horse' },
  { slug: 'paper-animal-mug', design: 'paperanimal', product: 'mug', zh: '生肖', title: 'Paper-cut animal mug', sub: 'Choose your animal', demo: 'rabbit' },
  { slug: 'paper-animal-crewneck', design: 'paperanimal', product: 'crew', zh: '生肖', title: 'Paper-cut animal crewneck', sub: 'Embroidered, choose your animal', demo: 'monkey', colour: 'sand' },
  { slug: 'paper-animal-cap', design: 'paperanimal', product: 'cap', zh: '生肖', title: 'Paper-cut animal cap', sub: 'Embroidered, choose your animal', demo: 'dragon', colour: 'black' },
  { slug: 'paper-animal-phone-case', design: 'paperanimal', product: 'phone', zh: '生肖', title: 'Paper-cut phone case', sub: 'Choose your animal', demo: 'tiger' },
  { slug: 'paper-animal-socks', design: 'paperanimal', product: 'socks', zh: '生肖', title: 'Paper-cut red socks', sub: 'Choose your animal', demo: 'goat' },
  { slug: 'paper-twelve-tee', design: 'paper', art: 'twelve', product: 'tee', zh: '十二', title: 'Paper-cut Twelve tee', sub: 'All twelve animals', colour: 'black' },
  { slug: 'paper-twelve-tote', design: 'paper', art: 'twelve', product: 'tote', zh: '十二', title: 'Paper-cut Twelve tote', sub: 'All twelve animals' },
  { slug: 'paper-twelve-print', design: 'paper', art: 'twelve', product: 'print', zh: '十二', title: 'Paper-cut Twelve print', sub: 'All twelve animals' },
  { slug: 'paper-twelve-stickers', design: 'paper', art: 'twelve', product: 'sticker', zh: '十二', title: 'Paper-cut sticker sheet', sub: 'All twelve animals' },
  { slug: 'paper-cloud-tee', design: 'paper', art: 'cloud', product: 'tee', zh: '祥雲', title: 'Paper-cut cloud tee', sub: 'Cloud and pale sun, no words', colour: 'black' },
  { slug: 'paper-cloud-tote', design: 'paper', art: 'cloud', product: 'tote', zh: '祥雲', title: 'Paper-cut cloud tote', sub: 'Cloud and pale sun, no words' },
  { slug: 'paper-gate-tee', design: 'paper', art: 'gate', product: 'tee', zh: '牌坊', title: 'Paper-cut gate tee', sub: 'Red temple gate, no words', colour: 'ivory' },
  { slug: 'paper-gate-hoodie', design: 'paper', art: 'gate', product: 'hoodie', zh: '牌坊', title: 'Paper-cut gate hoodie', sub: 'Red temple gate, no words', colour: 'black' },
  { slug: 'paper-lion-head-tee', design: 'paper', art: 'lionhead', product: 'tee', zh: '醒獅', title: 'Paper-cut lion head tee', sub: 'Lion-dance head, no words', colour: 'black' },
  { slug: 'paper-lion-head-hoodie', design: 'paper', art: 'lionhead', product: 'hoodie', zh: '醒獅', title: 'Paper-cut lion head hoodie', sub: 'Lion-dance head, no words', colour: 'sand' },
  { slug: 'paper-goat-new-year-cards', design: 'paperanimal', fixed: 'goat', product: 'card', zh: '丁未', title: 'Paper-cut Year of the Goat cards', sub: 'Ten cards for Lunar New Year 2027' },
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
// The same piece in the other style: the paper-cut Twelve tote for the pixel one, and back.
const piece = (l) => `${l.design === 'paper' ? l.art : l.design === 'paperanimal' ? 'animal' : l.motif || l.design} ${l.product}`;
const otherStyle = (l) => LISTINGS.find((x) => isPaper(x) !== isPaper(l) && piece(x) === piece(l));
const picks = (l) => (l.design === 'animal' || l.design === 'paperanimal') && !l.fixed; // the buyer chooses the animal
const designId = (l, animal) => (l.design === 'twelve' ? 'twelve' : l.design === 'paper' ? `paper-${l.art}` : l.design === 'paperanimal' ? `paperanimal-${l.fixed || animal || l.demo}` : l.design === 'motif' ? `motif-${l.motif}` : `animal-${l.fixed || animal || l.demo}`);
const bare = (design) => design.replace(/^(animal|motif)-/, '').replace(/^paper(animal)?-/, 'paper');
const OWN_MUGS = ['paper-dragon', 'paper-newyear']; // full-wrap mugs, with Printify photos of their own
// Made pieces (cap, crewneck, ...) are Printify products of their own, one per animal.
const photoKey = (cat, product, design) => (cat.products[product].made || OWN_MUGS.includes(design) && product === 'mug' ? `${product}-${bare(design)}` : product);
const printFile = (cat, design, product, colour, size) => (cat.products[product].made
  ? `/merch/print/v${cat.v}/more/${design.startsWith('paper') ? cat.products[product].artPaper[colour].replace('{a}', bare(design).slice(5)) : cat.products[product].art[colour].replace('{a}', bare(design))}`
  : `/merch/print/v${cat.v}/${design}/${product}-${colour}${product === 'print' ? `-${size}` : ''}.png`);
// Branded rice-paper photo of each piece in each colour (scripts/shop-scenes/build.py).
const SCENE_VERSION = 1;
const scenePhoto = (design, product, colour) => `/merch/scene/v${SCENE_VERSION}/${design}/${product}-${colour}.jpg`;
const coloursOf = (p, design) => { const only = p.coloursBy?.[bare(design)] || p.coloursBy?.default; return only ? only.map((id) => p.colours.find((c) => c.id === id)) : p.colours; };
const sizesOf = (p, colour) => { const only = p.sizesBy?.[colour]; return only ? p.sizes.filter((s) => only.includes(s.id)) : p.sizes; };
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
  let kind = FILTERS.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : 'all';
  let style = 'all';
  const inStyle = (l) => style === 'all' || isPaper(l) === (style === 'paper');
  const draw = () => {
    $('shop-style').innerHTML = `<span>STYLE</span>${[['all', 'All'], ['paper', 'Paper-cut'], ['pixel', 'Pixel']].map(([id, label]) => `<button type="button" class="zc-choice" data-style="${id}" aria-pressed="${id === style}">${label}</button>`).join('')}`;
    $('shop-filters').innerHTML = FILTERS.map(([id, label]) => `<button type="button" class="shop-filter" data-kind="${id}" aria-pressed="${id === kind}">${label}</button>`).join('');
    $('shop-region').innerHTML = regionSwitch();
    const own = `<a class="shop-card shop-card-own" href="/#chart" data-kind="tee"><span class="shop-card-zh" style="font-size: 30px">年 月 日 時</span><span style="font-size: 18px; letter-spacing: .03em">Your own four pillars</span><span style="font-size: 14px; color: #CFCFCB">Enter your birth date for a free reading, then put your animal and your eight characters on a tee, print, mug or journal.</span><span style="font-size: 12px; letter-spacing: .03em">GET MY READING ›</span></a>`;
    $('shop-grid').innerHTML = LISTINGS.filter((l) => inKind(l, kind) && inStyle(l)).map((l) => card(cat, l)).join('') + (kind === 'all' ? own : '');
    fitStills($('shop-grid'));
  };
  $('shop-filters').addEventListener('click', (ev) => { const b = ev.target.closest('[data-kind]'); if (b) { kind = b.dataset.kind; history.replaceState(null, '', kind === 'all' ? '/shop' : `/shop#${kind}`); draw(); } });
  $('shop-style').addEventListener('click', (ev) => { const b = ev.target.closest('[data-style]'); if (b) { style = b.dataset.style; draw(); } });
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
  door: [['PAPER', 'Satin poster paper, low glare, unframed'], ['SIZE', '14 × 14 in, hung on its corner'], ['HANGING', 'For indoors. Use removable tape or tacks']],
  deck: [['FORMAT', '52 cards and 2 jokers, 2.5 × 3.5 in'], ['PRINT', 'Our art on the backs, classic faces'], ['BOX', 'Clear acrylic box']],
  runner: [['MATERIAL', '100% polyester'], ['SIZE', '16 × 72 in'], ['PRINT', 'One side, hemmed edges'], ['CARE', 'Machine wash cold, line dry']],
  wrap: [['PAPER', 'Matte wrapping paper'], ['SIZE', 'One sheet, 29 × 20 in']],
  fivecards: [['FORMAT', 'Folded cards, 4.25 × 5.5 in'], ['PACK', 'Five cards, five designs, white envelopes'], ['INSIDE', '新年快樂, Happy Lunar New Year, with room to write']],
  kids: [['MATERIAL', '100% cotton, medium weight'], ['SIZES', 'US kids: XS 4, S 6-8, M 10-12, L 14-16, XL 18-20'], ['CHEST', 'Laid flat: XS 16 in, S 17, M 18, L 19, XL 20'], ['CARE', 'Machine wash warm, tumble dry medium']],
  baby: [['MATERIAL', '100% cotton, light and soft'], ['SIZES', 'White from newborn, red from 12 months'], ['CARE', 'Machine wash cold, tumble dry low, do not iron']],
  pillow: [['SIZE', '18 × 18 in, insert included'], ['MATERIAL', 'Polyester cover with a hidden zip'], ['PRINT', 'Both sides'], ['CARE', 'Machine wash the cover, tumble dry low']],
  candle: [['SCENT', 'Cinnamon Chai: orange peel, black tea, vanilla'], ['WAX', 'Coconut apricot wax, cotton wick'], ['SIZE', '9 oz, burns up to 50 hours']],
  card: [['FORMAT', '5 × 7 in cards, printed on both sides'], ['PACK', 'Ten cards with envelopes'], ['INSIDE', '新年快樂, Happy New Year']],
};

const NEW_YEAR_DETAILS = {
  sticker: [['FORMAT', 'Twelve stickers on one sheet'], ['ART', 'Four goats, the three-goat ring and seven lucky things']],
};

export async function initProduct() {
  const slug = location.pathname.split('/').filter(Boolean)[1] || '';
  const l = LISTINGS.find((x) => x.slug === slug);
  if (!l) { location.replace('/shop'); return; }
  const cat = await catalog();
  const p = cat.products[l.product];
  const colours = coloursOf(p, designId(l));
  const q = new URLSearchParams(location.search);
  const zh = Object.fromEntries(cat.animals.map((a) => [a.id, a.zh]));
  const state = {
    animal: l.design === 'animal' || l.design === 'paperanimal' ? (zh[q.get('animal')] ? q.get('animal') : l.demo) : null,
    colour: colours.some((c) => c.id === q.get('colour')) ? q.get('colour') : (l.colour || colours[0].id),
    size: p.sizes.some((s) => s.id === q.get('size')) ? q.get('size') : p.defaultSize || p.sizes[l.product === 'tee' ? 1 : 0].id,
  };
  const reg = () => (usOnly(p) ? 'us' : region);
  document.title = `${l.title} · Four Pillars`;
  $('pd-kind').textContent = KIND[l.product] || 'Lunar New Year';
  $('pd-size-opt').querySelector('.zc-optlabel').textContent = p.sizeName || 'SIZE';
  $('pd-kind').href = `/shop#${KIND[l.product] ? l.product : NEW_YEAR}`;
  $('pd-details').innerHTML = (l.art === 'newyear' && NEW_YEAR_DETAILS[l.product] || DETAILS[l.product]).concat([['SHIPPING', 'Free. Printed to order and shipped in 1 to 3 weeks']]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
  $('pd-more').innerHTML = LISTINGS.filter((x) => x.design === l.design && x.motif === l.motif && x.art === l.art && x.slug !== l.slug).map((x) => card(cat, x)).join('');
  fitStills($('pd-more'));
  const other = otherStyle(l);
  $('pd-style-opt').hidden = !other;
  if (other) {
    $('pd-styles').innerHTML = [['Paper-cut', true], ['Pixel', false]].map(([label, paper]) => (paper === isPaper(l)
      ? `<button type="button" class="zc-choice" aria-pressed="true">${label}</button>`
      : `<a class="zc-choice" href="/shop/${other.slug}">${label}</a>`)).join('');
    // Keep the animal, colour and size when changing style.
    $('pd-styles').addEventListener('click', (ev) => {
      const a = ev.target.closest('a');
      if (a) a.search = new URLSearchParams({ ...(picks(l) && { animal: state.animal }), colour: state.colour, size: state.size }).toString();
    });
  }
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
    $('pd-desc').textContent = (cat.descriptions[design()] || cat.descriptions[l.design])[l.product].replace('{m}', cat.motifNames?.[l.motif] || '');
    for (const b of $('pd-animals').children) b.setAttribute('aria-pressed', String(b.dataset.animal === state.animal));
    $('pd-colour-opt').hidden = colours.length < 2;
    const sizes = sizesOf(p, state.colour);
    if (!sizes.some((s) => s.id === state.size)) state.size = sizes[0].id;
    $('pd-size-opt').hidden = p.sizes.length < 2;
    $('pd-colours').innerHTML = colours.map((c) => `<button type="button" class="zc-choice" data-colour="${c.id}" aria-pressed="${c.id === state.colour}"><span class="zc-swatch" style="background: ${c.swatch}"></span>${esc(c.label)}</button>`).join('');
    $('pd-sizes').innerHTML = p.sizes.length > 8
      ? `<select class="pd-select" data-select="size" aria-label="${esc(p.sizeName || 'Size')}">${p.sizes.map((s) => `<option value="${s.id}"${s.id === state.size ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}</select>`
      : sizes.map((s) => `<button type="button" class="zc-choice" data-size="${s.id}" aria-pressed="${s.id === state.size}">${esc(s.label)}</button>`).join('');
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
    const art = OWN_MUGS.includes(design()) && l.product === 'mug' ? null : printFile(cat, design(), l.product, state.colour, l.product === 'print' ? '12x16' : state.size);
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
