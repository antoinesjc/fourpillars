// The Zodiac Collection: what can be bought, at what price, and how each item maps to
// a Printify catalog product. Orders are created on the fly through the Printify API
// (no per-person products), so only the blueprint, print provider and variant ids are
// needed here. Ids checked against the Printify catalog on 11 Dec 2026.
//
// Prices are in US cents and include shipping. Change them here. `price` is for US
// addresses; `priceIntl` (when set) for every other country, so each order keeps at least
// about $8 after Printify (product + standard shipping) and Stripe fees.
// Costs on 11 Dec 2026 (product + US shipping): tee $12.65 + $5.35 (2XL $13.89, 3XL $16.03);
// poster 12x16 $9.97 + $7.39, 16x20 $10.77 + $7.39. Shipping abroad is about $10-12.
// Costs on 12 Dec 2026 (Printify quotes): mug 11oz $5.03 + $7.69 US ($22.09 abroad);
// hardcover journal $10.59 + $6.59 US ($17.49 EU, $14.59 elsewhere); poster abroad $12.19;
// tee abroad up to $12.99 (Australia), already covered by the tee's price.

export const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
// Tee and poster (Printify Choice) both ship worldwide for about $5-13.
export const TEE_COUNTRIES = ['US', 'CA', 'GB', 'AU', 'NZ', ...EU, 'CH', 'NO', 'IS', 'TW', 'HK', 'SG', 'JP', 'KR', 'MY', 'TH', 'PH', 'ID', 'VN', 'AE', 'IL', 'MX', 'BR', 'ZA'];

export const PRODUCTS = {
  tee: {
    name: 'Heavyweight tee',
    tab: 'Tee',
    description: 'Comfort Colors 1717, 100% ring-spun cotton, garment-dyed. Your animal and four pillars, printed on the chest.',
    blueprintId: 706, // Unisex Garment-Dyed T-shirt (Comfort Colors 1717)
    printProviderId: 99, // Printify Choice
    position: 'front',
    // All sizes share one print-area shape (0.8817), so one canvas fits every size and
    // Printify scales it to each size's area. The canvas is the L-4XL area (15 x 17 in)
    // at 250 dpi, so on a size L the animal prints about 5.8 in wide, as in the mockup.
    canvas: { width: 3745, height: 4248, cell: 90, top: 260, dpi: 250 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        ivory: { label: 'Ivory', ink: '#1A1A18', labelAlpha: 1, swatch: '#EFE4C8' },
        black: { label: 'Black', ink: '#ECE7DC', labelAlpha: 1, swatch: '#1E1E1E' },
      },
      size: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    },
    price: { default: 3800, '2XL': 4000, '3XL': 4200 },
    variants: {
      ivory: { S: 78991, M: 78992, L: 78993, XL: 78994, '2XL': 78995, '3XL': 79142 },
      black: { S: 73196, M: 73200, L: 73204, XL: 73208, '2XL': 73212, '3XL': 79114 },
    },
  },
  print: {
    name: 'Art print',
    tab: 'Print',
    description: 'Unframed poster on thick matte paper. Your animal and four pillars, centred with generous white space.',
    blueprintId: 282, // Matte Vertical Posters
    printProviderId: 99, // Printify Choice
    position: 'front',
    canvasBySize: {
      // 12x16 is drawn at 360 dpi so the design keeps the same share of the page as 16x20.
      '12x16': { width: 4320, height: 5760, cell: 90, centerY: 0.46, dpi: 360 },
      '16x20': { width: 4800, height: 6000, cell: 90, centerY: 0.46, dpi: 300 },
    },
    countries: TEE_COUNTRIES,
    options: {
      colour: { paper: { label: 'Matte white', ink: '#1A1A18', labelAlpha: 0.62, swatch: '#FFFFFF' } },
      size: ['12x16', '16x20'],
    },
    sizeLabels: { '12x16': '12 × 16 in', '16x20': '16 × 20 in' },
    price: { '12x16': 2800, '16x20': 3400 },
    priceIntl: { '12x16': 3300, '16x20': 3400 },
    variants: { paper: { '12x16': 101110, '16x20': 43141 } },
  },
  mug: {
    name: 'Mug',
    description: 'White ceramic mug, 11 oz, glossy. Your animal and four pillars on both sides.',
    blueprintId: 478, // Ceramic Mug (11oz, 15oz)
    printProviderId: 99, // Printify Choice
    position: 'front',
    // The 11 oz wrap area (2475 x 1155) at 3x, so the design stays at the renderer's cell
    // size; Printify scales it down. One copy on each face.
    canvas: { width: 7425, height: 3465, cell: 90, centerY: 0.5, centers: [0.21, 0.79], dpi: 900 },
    countries: TEE_COUNTRIES,
    options: {
      colour: { white: { label: 'White', ink: '#1A1A18', labelAlpha: 1, swatch: '#FFFFFF' } },
      size: ['11oz'],
    },
    sizeLabels: { '11oz': '11 oz' },
    price: { default: 2200 },
    priceIntl: { default: 3800 },
    variants: { white: { '11oz': 65216 } },
  },
  journal: {
    name: 'Journal',
    description: 'Hardcover journal, matte cover, 150 lined pages. Your animal and four pillars on the front.',
    blueprintId: 485, // Hardcover Journal Matte (Lined)
    printProviderId: 28, // District Photo
    position: 'front',
    // The wrap-around cover (back, spine, front: 4065 x 2850) at 2x. The front cover's
    // centre is at 73% of the width.
    canvas: { width: 8130, height: 5700, cell: 90, centerY: 0.5, centers: [0.73], dpi: 600 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        cream: { label: 'Cream', ink: '#1A1A18', paper: '#EFE9DD', labelAlpha: 1, swatch: '#EFE9DD' },
        black: { label: 'Black', ink: '#ECE7DC', paper: '#1E1E1E', labelAlpha: 1, swatch: '#1E1E1E' },
      },
      size: ['A5'],
    },
    sizeLabels: { A5: '5.75 × 8 in' },
    price: { default: 2900 },
    priceIntl: { default: 3900 },
    variants: { cream: { A5: 65223 }, black: { A5: 65223 } },
  },
  // Engraved jewellery. Laser engraving takes one colour, so the print file is the design in
  // black on transparent and the metal is the colour. `shown` is the colour the engraving
  // takes on that metal in Printify's photos, for the on-screen preview.
  // Costs on 18 Dec 2026 (product + standard shipping US / worst abroad):
  //   pendant $13.98 steel, $19.74 gold + $5.89 / $12.89     dog tag $16.28 / $19.24 + same
  //   bar necklace and bar bracelet $20.72 / $19.74 + $5.89 / $13.49 Photograve (436) and Fulfill Engine
  // (217) both ship from the US.
  pendant: {
    name: 'Round pendant',
    tab: 'Pendant',
    description: 'Engraved round pendant, 1 in, on an 18 in cable chain. Your animal and the eight characters of your four pillars, laser engraved. Comes in a gift box.',
    blueprintId: 5374, // Round Border Photo Pendant
    printProviderId: 436, // Photograve
    position: 'front',
    // The 1 x 1 in area, drawn large so the cell size stays 90 px; the whole design sits
    // inside the round border.
    canvas: { width: 2800, height: 2800, cell: 90, centerY: 0.5, bold: true, labels: false, dpi: 2800 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        steel: { label: 'Stainless steel', ink: '#1A1A18', shown: '#F6F6F6', labelAlpha: 1, swatch: '#C9CCCF' },
        gold: { label: 'Gold plated', ink: '#1A1A18', shown: '#F7F6F6', labelAlpha: 1, swatch: '#D8B45A' },
      },
      size: ['one'],
    },
    sizeLabels: { one: '1 in pendant, 18 in chain' },
    price: { default: 5900 },
    priceIntl: { default: 6600 },
    variants: { steel: { one: 244819 }, gold: { one: 253876 } },
  },
  dogtag: {
    name: 'Dog tag',
    tab: 'Dog tag',
    description: 'Engraved stainless steel dog tag, 1.25 × 2 in, on a 24 in chain. Your animal and the eight characters of your four pillars, laser engraved. Comes in a gift box.',
    blueprintId: 5657, // Dog Tag with Chain
    printProviderId: 436, // Photograve
    position: 'front',
    // 1356 x 2272 area (0.597); the design sits a little low, clear of the chain hole.
    canvas: { width: 2000, height: 3351, cell: 90, centerY: 0.55, bold: true, labels: false, dpi: 1676 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        steel: { label: 'Stainless steel', ink: '#1A1A18', shown: '#F6F6F6', labelAlpha: 1, swatch: '#C9CCCF' },
        gold: { label: 'Gold plated', ink: '#1A1A18', shown: '#F7F6F6', labelAlpha: 1, swatch: '#D8B45A' },
      },
      size: ['one'],
    },
    sizeLabels: { one: '1.25 × 2 in tag, 24 in chain' },
    price: { default: 5800 },
    priceIntl: { default: 6600 },
    variants: { steel: { one: 253889 }, gold: { one: 253890 } },
  },
  bracelet: {
    name: 'Bar bracelet',
    tab: 'Bracelet',
    description: 'Flat bar bracelet in stainless steel on an adjustable chain. The eight characters of your four pillars engraved in one line. Comes in a gift box.',
    blueprintId: 2957, // Adjustable Flat Bar Bracelet (Engraving)
    printProviderId: 217, // Fulfill Engine
    position: 'front',
    // 1620 x 240 area (6.75 : 1), drawn at a larger scale so the cell size stays 90 px.
    canvas: { width: 2860, height: 424, cell: 90, centerY: 0.5, layout: 'row', bold: true, dpi: 1900 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        steel: { label: 'Stainless steel', ink: '#1A1A18', shown: '#7A7A7A', labelAlpha: 1, swatch: '#C9CCCF' },
        gold: { label: '18K gold', ink: '#1A1A18', shown: '#82755E', labelAlpha: 1, swatch: '#D8B45A' },
        rose: { label: 'Rose gold', ink: '#1A1A18', shown: '#847261', labelAlpha: 1, swatch: '#D9A28E' },
      },
      size: ['one'],
    },
    sizeLabels: { one: 'Adjustable' },
    price: { default: 5900 },
    priceIntl: { default: 6700 },
    variants: { steel: { one: 164456 }, gold: { one: 164454 }, rose: { one: 164455 } },
  },
  bar: {
    name: 'Bar necklace',
    tab: 'Bar necklace',
    description: 'Slim vertical bar necklace in stainless steel. The eight characters of your four pillars engraved top to bottom, as Chinese is written. Comes on an 18 in chain.',
    blueprintId: 2656, // Vertical Bar Necklace (Engraving)
    printProviderId: 217, // Fulfill Engine
    position: 'front',
    // 204 x 1380 area (0.1478), drawn at a larger scale so the cell size stays 90 px.
    canvas: { width: 423, height: 2860, cell: 90, centerY: 0.5, layout: 'column', bold: true, dpi: 1900 },
    countries: TEE_COUNTRIES,
    options: {
      colour: {
        steel: { label: 'Stainless steel', ink: '#1A1A18', shown: '#787878', labelAlpha: 1, swatch: '#C9CCCF' },
        gold: { label: '18K gold', ink: '#1A1A18', shown: '#7D7767', labelAlpha: 1, swatch: '#D8B45A' },
        rose: { label: 'Rose gold', ink: '#1A1A18', shown: '#7F7668', labelAlpha: 1, swatch: '#D9A28E' },
        black: { label: 'Black', ink: '#1A1A18', shown: '#6A6A6C', labelAlpha: 1, swatch: '#1E1E1E' },
      },
      size: ['one'],
    },
    sizeLabels: { one: '18 in chain' },
    price: { default: 6000 },
    priceIntl: { default: 6800 },
    variants: { steel: { one: 147726 }, gold: { one: 147723 }, rose: { one: 147725 }, black: { one: 147722 } },
  },
};

const priceOf = (p, size, region) => {
  const table = region === 'intl' && p.priceIntl ? p.priceIntl : p.price;
  return table[size] ?? table.default;
};

// Resolve a buyer's choice to everything needed to render and order it, or null.
// region: 'us' (default) or 'intl'; it sets the price and the countries Stripe accepts.
export function resolveItem({ product, colour, size, region = 'us' }) {
  const p = PRODUCTS[product];
  if (!p) return null;
  const c = p.options.colour[colour];
  const variantId = p.variants[colour]?.[size];
  if (!c || !variantId) return null;
  const canvas = p.canvas || p.canvasBySize[size];
  const price = priceOf(p, size, region === 'intl' ? 'intl' : 'us');
  const countries = region === 'intl' ? p.countries.filter((c) => c !== 'US') : ['US'];
  return {
    product, colour, size, variantId, price, canvas,
    ink: c.ink, shown: c.shown || null, paper: c.paper || null, labelAlpha: c.labelAlpha,
    title: `${p.name}, ${c.label.toLowerCase()}, ${p.sizeLabels?.[size] || size}`,
    blueprintId: p.blueprintId, printProviderId: p.printProviderId, position: p.position,
    countries, region: region === 'intl' ? 'intl' : 'us', description: p.description,
  };
}

// The same tee, bar necklace and bar bracelet with the buyer's personal saying (src/saying.js)
// in place of the pillars: same blanks, prices and Printify variants, another drawing.
export const SEAL_INK = '#B23A2A';
const SAYING_PIECES = {
  tee: {
    description: 'Comfort Colors 1717, 100% ring-spun cotton, garment-dyed. Your saying in brush characters down the chest, read top to bottom and right to left, with a red seal of your Day Master.',
    // Same 15 x 17 in canvas at 250 dpi: characters up to 1.8 in, the whole block up to 9.6 in tall.
    paperDescription: 'Comfort Colors 1717, 100% ring-spun cotton, garment-dyed. Your saying in heavy cut-paper characters down the chest, read top to bottom and right to left, with the picture of your Day Master under it.',
    canvas: { width: 3745, height: 4248, layout: 'columns', maxEm: 450, maxHeight: 2400, top: 240, dpi: 250 },
  },
  bar: {
    description: 'Slim vertical bar necklace in stainless steel. Your saying engraved top to bottom in brush characters, as Chinese is written. Comes on an 18 in chain.',
    paperDescription: 'Slim vertical bar necklace in stainless steel. Your saying engraved top to bottom in clean, even strokes, as Chinese is written. Comes on an 18 in chain.',
    canvas: { width: 423, height: 2860, layout: 'column', maxEm: 290, fill: 0.88, dpi: 1900 },
  },
  bracelet: {
    description: 'Flat bar bracelet in stainless steel on an adjustable chain. Your saying engraved in one line of brush characters. Comes in a gift box.',
    paperDescription: 'Flat bar bracelet in stainless steel on an adjustable chain. Your saying engraved in one line of clean, even strokes. Comes in a gift box.',
    canvas: { width: 2860, height: 424, layout: 'row', maxEm: 290, fill: 0.88, dpi: 1900 },
  },
};

// There are only 20 sayings, so their print files are ready-made: scripts/build-saying-merch.mjs
// writes them to public/merch/saying/. Bump the version when the drawing changes.
export const SAYING_VERSION = 2;
export const SAYING_PRODUCTS = Object.keys(SAYING_PIECES);

// resolveItem for a personal saying (code: src/design/saying.js): only the pieces above.
export function resolveSayingItem(code, choice) {
  const piece = Object.hasOwn(SAYING_PIECES, choice.product) ? SAYING_PIECES[choice.product] : null;
  const item = piece && resolveItem(choice);
  // Engraving is the same black file for every metal; the tee's ink follows the cloth.
  const file = `/merch/saying/v${SAYING_VERSION}/${code}/${choice.product}${choice.product === 'tee' ? `-${choice.colour}` : ''}.png`;
  return item ? { ...item, ...piece, sealInk: SEAL_INK, file } : null;
}

export function sayingCatalog() {
  const all = publicCatalog();
  return Object.fromEntries(Object.entries(SAYING_PIECES).map(([id, p]) => [id, { ...all[id], description: p.description, paperDescription: p.paperDescription }]));
}

// What the reading page needs to draw the picker.
export function publicCatalog() {
  return Object.fromEntries(Object.entries(PRODUCTS).map(([id, p]) => [id, {
    name: p.name,
    tab: p.tab || p.name,
    description: p.description,
    colours: Object.entries(p.options.colour).map(([k, c]) => ({ id: k, label: c.label, swatch: c.swatch, ink: c.ink })),
    sizes: p.options.size.map((s) => ({ id: s, label: p.sizeLabels?.[s] || s, price: priceOf(p, s, 'us'), priceIntl: priceOf(p, s, 'intl') })),
  }]));
}
