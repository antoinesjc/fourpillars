// Fixed merch on the homepage: the same pieces for everyone, not made from a chart.
//   twelve         all twelve animals, each with its character
//   animal-<name>  one animal with its character (under it; beside it on the mug)
//   motif-<name>   one of Antoine's pixel motifs on its own, no character, on a few pieces
//   paper-<name>, paperanimal-<animal>   the paper-cut line, in colour (PAPER below)
// Print files are pre-drawn by scripts/build-fixed-merch.py (paper-cut: tools/papercut/merch.mjs) and served from
// /merch/print/v1/<design>/<product>-<colour>[-<size>].png, so ordering only needs the
// Printify blueprint, provider and variant. Tee, print and mug reuse the Zodiac
// Collection's catalog entries and prices (US / other countries); the tote is only here.

import { PRODUCTS, resolveItem, TEE_COUNTRIES } from './catalog.js';
import { MADE, PRINTIFY_PRODUCTS, MADE_COUNTRIES, madeKey, coloursOf } from './made.js';

export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const ZH = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
export const PRINT_VERSION = 1;
// Motif designs (scripts/build-motif-merch.py): label, zh for the order name, products sold.
export const MOTIFS = {
  cloud: { label: 'The Cloud', zh: '祥雲', products: ['tee', 'tote'] },
  gate: { label: 'The Gate', zh: '牌坊', products: ['tee', 'hoodie'] },
  lionhead: { label: 'The Lion Head', zh: '醒獅', products: ['tee', 'hoodie'] },
};

// The paper-cut line, in the website's own style: a version of every pixel piece, on the same
// blanks at the same prices. paper-<name> for the pieces below, paperanimal-<animal> for one animal.
export const PAPER = {
  dragon: { label: 'Paper-cut Dragon', zh: '龍', products: ['tee', 'hoodie', 'print', 'mug'] },
  twelve: { label: 'Paper-cut Twelve', zh: '十二', products: ['tee', 'tote', 'print', 'sticker'] },
  cloud: { label: 'Paper-cut Cloud', zh: '祥雲', products: ['tee', 'tote'] },
  gate: { label: 'Paper-cut Gate', zh: '牌坊', products: ['tee', 'hoodie'] },
  lionhead: { label: 'Paper-cut Lion Head', zh: '醒獅', products: ['tee', 'hoodie'] },
  newyear: { label: 'Lunar New Year', zh: '丁未', products: ['tee', 'hoodie', 'mug', 'sticker', 'door', 'deck', 'runner', 'wrap', 'fivecards', 'kids', 'baby', 'pillow', 'candle'] },
};
export const PAPER_ANIMAL = ['tee', 'tote', 'print', 'mug', 'cap', 'crew', 'phone', 'socks', 'card']; // cards: the goat only (made.js)

// Cotton Canvas Tote (Liberty Bags OAD113), Printify Choice. 12 Dec 2026: $9.67 + shipping
// $4.19-4.95 US, up to $12.99 abroad (Australia). At $24 / $32 each order keeps at least
// about $8 after Printify and Stripe fees.
export const TOTE = {
  name: 'Canvas tote',
  tab: 'Tote',
  description: 'Heavy 12 oz cotton canvas, natural, 15 × 16 in with long canvas handles. Printed on the front.',
  blueprintId: 1313,
  printProviderId: 99,
  position: 'front',
  countries: TEE_COUNTRIES,
  options: { colour: { natural: { label: 'Natural', swatch: '#E9DFCF' } }, size: ['one'] },
  sizeLabels: { one: '15 × 16 in' },
  price: { default: 2400 },
  priceIntl: { default: 3200 },
  variants: { natural: { one: 101409 } },
};

const PRINTED = ['tote', 'tee', 'print', 'mug'];
const SHOP = [...PRINTED, ...Object.keys(MADE)];
const DESC = {
  twelve: {
    tote: 'All twelve animals with their characters. Heavy 12 oz cotton canvas, natural, 15 × 16 in.',
    tee: 'All twelve animals on the chest. Comfort Colors 1717, heavyweight garment-dyed cotton.',
    print: 'All twelve animals, centred with generous white space. Thick matte paper, unframed.',
  },
  animal: {
    tote: 'Your animal with its character under it. Heavy 12 oz cotton canvas, natural, 15 × 16 in.',
    tee: 'Your animal and its character on the chest. Comfort Colors 1717, heavyweight garment-dyed cotton.',
    print: 'Your animal and its character, with generous white space. Thick matte paper, unframed.',
    mug: 'Your animal with its character under it, on both sides. White ceramic, 11 oz.',
    card: 'Year of the Goat, 丁未. A red card with the goat in cream and 新年快樂 inside, for Lunar New Year 2027. Ten 5 × 7 in cards with envelopes.',
    cap: 'Your animal, embroidered on the front. Ink thread on stone and white, cream thread on black.',
    crew: 'Your animal, embroidered small on the left chest. Gildan heavy blend fleece. Ink thread on sand and white, cream thread on black.',
    phone: 'Your animal and its character on rice-paper white, with a small Four Pillars mark. Tough two-layer case, glossy finish.',
    socks: 'Red socks with your animal and its character on each leg, and three small animals below.',
  },
};
// Motif descriptions by product; {m} is the motif's name ('cloud', 'temple gate', ...).
DESC.motif = {
  tee: 'A pixel {m} on the chest, no words. Comfort Colors 1717, heavyweight garment-dyed cotton.',
  tote: 'A pixel {m}, no words. Heavy 12 oz cotton canvas, natural, 15 × 16 in.',
  hoodie: 'A pixel {m} on the front, no words. Gildan heavy blend hoodie, cream ink on black, ink on sand.',
};
// Paper-cut descriptions, by design; the animals share one set.
const CC = 'Comfort Colors 1717, heavyweight garment-dyed cotton.';
const CANVAS = 'Heavy 12 oz cotton canvas, natural, 15 × 16 in.';
const FLEECE = 'Gildan heavy blend hoodie.';
DESC['paper-dragon'] = {
  tee: `A paper-cut dragon curled round a pale sun, in full colour on the chest. ${CC}`,
  hoodie: `A paper-cut dragon curled round a pale sun, in full colour on the front. ${FLEECE}`,
  print: 'A paper-cut dragon over grey hills with a pale sun and 龍, the character for dragon. Thick matte paper, unframed.',
  mug: 'A paper-cut dragon on both sides, over grey hills that run all the way round. White ceramic, 11 oz.',
};
DESC['paper-twelve'] = {
  tee: `All twelve animals in paper-cut greys with touches of their element's colour, on the chest. ${CC}`,
  tote: `All twelve animals in paper-cut greys, with their characters. ${CANVAS}`,
  print: 'All twelve paper-cut animals on black, white and grey tiles, with their characters. Thick matte paper, unframed.',
  sticker: 'All twelve paper-cut animals, each on the colour of its element, as twelve stickers on one sheet.',
};
DESC['paper-cloud'] = {
  tee: `A paper-cut cloud drifting past a pale sun, no words. ${CC}`,
  tote: `A paper-cut cloud drifting past a pale sun, no words. ${CANVAS}`,
};
DESC['paper-gate'] = {
  tee: `A red paper-cut temple gate in front of a pale sun, no words. ${CC}`,
  hoodie: `A red paper-cut temple gate in front of a pale sun, no words. ${FLEECE}`,
};
DESC['paper-lionhead'] = {
  tee: `A paper-cut lion-dance head in full colour, no words. ${CC}`,
  hoodie: `A paper-cut lion-dance head in full colour, no words. ${FLEECE}`,
};
// The Lunar New Year 2027 collection: three goats (三羊開泰), 福, mandarins and lanterns on red.
DESC['paper-newyear'] = {
  tee: `Three paper-cut goats circling a golden sun: 三羊開泰, the old wish for a lucky new year. ${CC}`,
  hoodie: `A paper-cut goat with a mane of fire, for 丁未, the Fire Goat year. ${FLEECE}`,
  mug: 'Three paper-cut goats and a golden sun on both sides, on red all the way round. White ceramic, 11 oz.',
  sticker: 'Goats, 福, a mandarin, a lantern, a coin, a flame and a plum blossom, as twelve stickers on one sheet.',
  door: '福, good fortune, with two goats on red. Hang it on a door or wall indoors as a diamond, upright or upside down: 福 turned over (倒) sounds like 福 has arrived (到). Satin paper, unframed.',
  deck: 'A full deck for the New Year table: two leaping goats, mandarins and a lucky coin on the back, classic faces with jokers.',
  runner: 'Three goats under a golden sun at each end, with lanterns, mandarins and blossoms between them. 16 × 72 in polyester.',
  fivecards: 'Five folded cards, each with its own design: three goats, 福, mandarins with 大吉 (great luck), the Fire Goat and the goat ring. 新年快樂, Happy Lunar New Year, inside. White envelopes included.',
  kids: 'Three paper-cut goats in a ring, 三羊開泰: the old wish for a lucky new year. A 100% cotton tee for kids.',
  baby: 'A little goat balancing on a mandarin, with 小羊, little goat, underneath. Soft 100% cotton with snaps, for babies of the Goat year.',
  pillow: '福, good fortune, on the front and three leaping goats on the back. 18 × 18 in, with the insert.',
  candle: '大吉, great luck, on a red label. Cinnamon Chai scent, with orange peel, black tea and vanilla. 9 oz in clear glass with a gold lid.',
  wrap: 'Leaping goats, mandarins, coins and blossoms on red. One matte sheet, 29 × 20 in.',
};
DESC.paperanimal = {
  tee: `Your animal in paper-cut greys, with its character in the colour of its element. ${CC}`,
  tote: `Your animal in paper-cut greys, with its character in the colour of its element. ${CANVAS}`,
  print: 'Your paper-cut animal and its character on a sheet in the colour of its element. Thick matte paper, unframed.',
  mug: 'Your paper-cut animal and its character on both sides, over grey hills that run all the way round. White ceramic, 11 oz.',
  card: 'Year of the Goat, 丁未. A red card with a paper-cut goat, and 新年快樂 inside, for Lunar New Year 2027. Ten 5 × 7 in cards with envelopes.',
  cap: 'Your paper-cut animal, embroidered in colour on the front.',
  crew: 'Your paper-cut animal, embroidered small and in colour on the left chest. Gildan heavy blend fleece.',
  phone: 'Your paper-cut animal on a disc in the colour of its element, with its character. Tough two-layer case, glossy finish.',
  socks: 'Red socks with your paper-cut animal and its character on each leg, and three small animals below.',
};
const MOTIF_NAME = { cloud: 'cloud', gate: 'temple gate', lionhead: 'lion-dance head' };
const describe = (d, product) => (d.kind === 'motif' ? DESC.motif[product].replace('{m}', MOTIF_NAME[d.motif] || d.motif) : (DESC[d.id] || DESC[d.kind])[product]);
DESC.twelve.sticker = 'All twelve animals with their characters, as twelve stickers on one sheet.';

const productDef = (id) => (id === 'tote' ? TOTE : MADE[id] ? { ...MADE[id], options: { colour: MADE[id].colour, size: MADE[id].size } } : PRINTED.includes(id) ? PRODUCTS[id] : null);
const madeFile = (product, d, colour) => `/merch/print/v${PRINT_VERSION}/more/${MADE[product].art(d.made || d.animal || d.motif || d.kind, colour)}`;

export function parseFixed(design) {
  if (design === 'twelve') return { id: 'twelve', kind: 'twelve', label: 'The Twelve', zh: '十二' };
  const mo = /^motif-(\w+)$/.exec(String(design || ''));
  if (mo) return Object.hasOwn(MOTIFS, mo[1]) ? { id: design, kind: 'motif', motif: mo[1], label: MOTIFS[mo[1]].label, zh: MOTIFS[mo[1]].zh } : null;
  const pc = /^paper-(\w+)$/.exec(String(design || ''));
  if (pc) return Object.hasOwn(PAPER, pc[1]) ? { id: design, kind: 'paper', piece: pc[1], made: `paper${pc[1]}`, label: PAPER[pc[1]].label, zh: PAPER[pc[1]].zh } : null;
  const m = /^(paper)?animal-(\w+)$/.exec(String(design || ''));
  const i = m ? ANIMALS.indexOf(m[2]) : -1;
  if (i < 0) return null;
  const name = `${ANIMALS[i][0].toUpperCase()}${ANIMALS[i].slice(1)}`;
  return { id: design, kind: m[1] ? 'paperanimal' : 'animal', animal: ANIMALS[i], ...(m[1] && { made: `paper${ANIMALS[i]}` }), label: `${m[1] ? 'Paper-cut' : 'The'} ${name}`, zh: ZH[i] };
}

export function fixedFile(design, product, colour, size) {
  return `/merch/print/v${PRINT_VERSION}/${design}/${product}-${colour}${product === 'print' ? `-${size}` : ''}.png`;
}

// Everything needed to sell and order one fixed piece, or null.
export function resolveFixed({ design, product, colour, size, region = 'us' }) {
  const d = parseFixed(design);
  if (!d || !SHOP.includes(product)) return null;
  if (d.kind === 'twelve' && product === 'mug') return null; // mugs come with one animal only
  if (d.kind === 'motif' && !MOTIFS[d.motif].products.includes(product)) return null;
  if (d.kind === 'paper' && !PAPER[d.piece].products.includes(product)) return null;
  if (d.kind === 'paperanimal' && !PAPER_ANIMAL.includes(product)) return null;
  const intl = region === 'intl';
  let item;
  if (MADE[product]) {
    const p = MADE[product];
    if (p.designs ? !p.designs.includes(d.id) : d.kind === 'twelve') return null;
    const name = d.kind === 'twelve' ? 'twelve' : d.made || d.animal || d.motif;
    const c = coloursOf(p, name).includes(colour) ? p.colour[colour] : null;
    const variantId = p.variants[colour]?.[size];
    const productId = PRINTIFY_PRODUCTS[product][name];
    const table = intl ? p.priceIntl : p.price;
    if (!c || !variantId || !productId || !table) return null;
    const label = p.sizeLabels[size] && p.size.length > 1 ? `, ${p.sizeLabels[size]}` : p.size.length > 1 ? `, ${size}` : '';
    item = {
      product, colour, size, variantId, productId,
      price: table[size] ?? table.default,
      title: `${p.name}${coloursOf(p, name).length > 1 ? `, ${c.label.toLowerCase()}` : ''}${label}`,
      countries: intl ? MADE_COUNTRIES.filter((x) => x !== 'US') : ['US'],
      region: intl ? 'intl' : 'us',
    };
    return { ...item, design: d.id, designLabel: d.label, designZh: d.zh, description: describe(d, product), file: madeFile(product, d, colour), key: madeKey(product, d.id) };
  }
  if (product === 'tote') {
    const c = TOTE.options.colour[colour];
    const variantId = TOTE.variants[colour]?.[size];
    if (!c || !variantId) return null;
    item = {
      product, colour, size, variantId,
      price: (intl ? TOTE.priceIntl : TOTE.price).default,
      title: `${TOTE.name}, ${c.label.toLowerCase()}`,
      blueprintId: TOTE.blueprintId, printProviderId: TOTE.printProviderId, position: TOTE.position,
      countries: intl ? TOTE.countries.filter((x) => x !== 'US') : ['US'],
      region: intl ? 'intl' : 'us',
    };
  } else {
    item = resolveItem({ product, colour, size, region });
    if (!item) return null;
  }
  return { ...item, design: d.id, designLabel: d.label, designZh: d.zh, description: describe(d, product), file: fixedFile(d.id, product, colour, size) };
}

// What the homepage shop needs to draw its picker.
export function fixedCatalog() {
  const products = Object.fromEntries(SHOP.map((id) => {
    const p = productDef(id);
    const priceOf = (s, intl) => { const t = intl ? (MADE[id] ? p.priceIntl : p.priceIntl || p.price) : p.price; return t ? (t[s] ?? t.default) : null; };
    return [id, {
      name: p.name,
      tab: p.tab || p.name,
      kind: p.kind || null,
      made: Boolean(MADE[id]),
      sizeName: p.sizeName || 'SIZE',
      defaultSize: p.defaultSize || null,
      art: MADE[id] ? Object.fromEntries(Object.keys(p.colour).map((c) => [c, p.art('{a}', c)])) : null, // fallback picture, {a} = animal
      artPaper: MADE[id] ? Object.fromEntries(Object.keys(p.colour).map((c) => [c, p.art('paper{a}', c)])) : null, // the same in paper-cut
      colours: Object.entries(p.options.colour).map(([k, c]) => ({ id: k, label: c.label, swatch: c.swatch })),
      sizes: p.options.size.map((s) => ({ id: s, label: p.sizeLabels?.[s] || s, price: priceOf(s, false), priceIntl: priceOf(s, true) })),
      coloursBy: MADE[id]?.coloursBy || null, // colours by design, where they differ
      sizesBy: MADE[id] ? Object.fromEntries(Object.entries(p.variants).filter(([, v]) => Object.keys(v).length < p.options.size.length).map(([c, v]) => [c, Object.keys(v)])) : null, // sizes by colour, where a colour lacks some
      designs: MADE[id]?.designs || null,
    }];
  }));
  return { products, descriptions: DESC, motifNames: MOTIF_NAME, animals: ANIMALS.map((a, i) => ({ id: a, zh: ZH[i] })), motifs: MOTIFS, v: PRINT_VERSION };
}
