// Fixed merch on the homepage: the same pieces for everyone, not made from a chart.
//   twelve         all twelve animals, each with its character
//   animal-<name>  one animal with its character (under it; beside it on the mug)
// Print files are pre-drawn by scripts/build-fixed-merch.py and served from
// /merch/print/v1/<design>/<product>-<colour>[-<size>].png, so ordering only needs the
// Printify blueprint, provider and variant. Tee, print and mug reuse the Zodiac
// Collection's catalog entries and prices (US / other countries); the tote is only here.

import { PRODUCTS, resolveItem, TEE_COUNTRIES } from './catalog.js';

export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const ZH = '鼠牛虎兔龍蛇馬羊猴雞狗豬';
export const PRINT_VERSION = 1;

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

const SHOP = ['tote', 'tee', 'print', 'mug'];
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
  },
};

const productDef = (id) => (id === 'tote' ? TOTE : SHOP.includes(id) ? PRODUCTS[id] : null);

export function parseFixed(design) {
  if (design === 'twelve') return { id: 'twelve', kind: 'twelve', label: 'The Twelve', zh: '十二' };
  const m = /^animal-(\w+)$/.exec(String(design || ''));
  const i = m ? ANIMALS.indexOf(m[1]) : -1;
  if (i < 0) return null;
  return { id: design, kind: 'animal', animal: ANIMALS[i], label: `The ${ANIMALS[i][0].toUpperCase()}${ANIMALS[i].slice(1)}`, zh: ZH[i] };
}

export function fixedFile(design, product, colour, size) {
  return `/merch/print/v${PRINT_VERSION}/${design}/${product}-${colour}${product === 'print' ? `-${size}` : ''}.png`;
}

// Everything needed to sell and order one fixed piece, or null.
export function resolveFixed({ design, product, colour, size, region = 'us' }) {
  const d = parseFixed(design);
  if (!d || !SHOP.includes(product)) return null;
  if (d.kind === 'twelve' && product === 'mug') return null; // mugs come with one animal only
  const intl = region === 'intl';
  let item;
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
  return { ...item, design: d.id, designLabel: d.label, designZh: d.zh, description: DESC[d.kind][product], file: fixedFile(d.id, product, colour, size) };
}

// What the homepage shop needs to draw its picker.
export function fixedCatalog() {
  const products = Object.fromEntries(SHOP.map((id) => {
    const p = productDef(id);
    const priceOf = (s, intl) => { const t = intl && p.priceIntl ? p.priceIntl : p.price; return t[s] ?? t.default; };
    return [id, {
      name: p.name,
      tab: p.tab || p.name,
      colours: Object.entries(p.options.colour).map(([k, c]) => ({ id: k, label: c.label, swatch: c.swatch })),
      sizes: p.options.size.map((s) => ({ id: s, label: p.sizeLabels?.[s] || s, price: priceOf(s, false), priceIntl: priceOf(s, true) })),
    }];
  }));
  return { products, descriptions: DESC, animals: ANIMALS.map((a, i) => ({ id: a, zh: ZH[i] })), v: PRINT_VERSION };
}
