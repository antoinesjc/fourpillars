// The Zodiac Collection: what can be bought, at what price, and how each item maps to
// a Printify catalog product. Orders are created on the fly through the Printify API
// (no per-person products), so only the blueprint, print provider and variant ids are
// needed here. Ids checked against the Printify catalog on 11 Dec 2026.
//
// Prices are in US cents and include shipping. Change them here.

const EU = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE'];
// Comfort Colors via Printify Choice ships worldwide for about $4-13.
const TEE_COUNTRIES = ['US', 'CA', 'GB', 'AU', 'NZ', ...EU, 'CH', 'NO', 'IS', 'TW', 'HK', 'SG', 'JP', 'KR', 'MY', 'TH', 'PH', 'ID', 'VN', 'AE', 'IL', 'MX', 'BR', 'ZA'];
// Framed prints only go where the frame ships for under ~$30 (US, CA, UK, EU, AU, CH/NO).
const PRINT_COUNTRIES = ['US', 'CA', 'GB', 'AU', ...EU, 'CH', 'NO', 'IS', 'LI'];

export const PRODUCTS = {
  tee: {
    name: 'Heavyweight tee',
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
        ivory: { label: 'Ivory', ink: '#1A1A18', labelAlpha: 1, swatch: '#EFE9DC' },
        black: { label: 'Black', ink: '#ECE7DC', labelAlpha: 1, swatch: '#1E1E1E' },
      },
      size: ['S', 'M', 'L', 'XL', '2XL', '3XL'],
    },
    price: { default: 4800, '2XL': 5200, '3XL': 5400 },
    variants: {
      ivory: { S: 78991, M: 78992, L: 78993, XL: 78994, '2XL': 78995, '3XL': 79142 },
      black: { S: 73196, M: 73200, L: 73204, XL: 73208, '2XL': 73212, '3XL': 79114 },
    },
  },
  print: {
    name: 'Framed print',
    description: 'Fine art paper in a black wooden frame. Your animal and four pillars, centred with generous white space.',
    blueprintId: 1236, // Framed Paper Posters
    printProviderId: 99, // Printify Choice
    position: 'front',
    canvasBySize: {
      '16x20': { width: 4800, height: 6000, cell: 90, centerY: 0.46, dpi: 300 },
      '18x24': { width: 5400, height: 7200, cell: 90, centerY: 0.46, dpi: 300 },
    },
    countries: PRINT_COUNTRIES,
    options: {
      colour: { paper: { label: 'Black frame', ink: '#1A1A18', labelAlpha: 0.62, swatch: '#161616' } },
      size: ['16x20', '18x24'],
    },
    sizeLabels: { '16x20': '16 × 20 in', '18x24': '18 × 24 in' },
    price: { '16x20': 13800, '18x24': 16800 },
    variants: { paper: { '16x20': 93820, '18x24': 93822 } }, // Black Frame / Fine Art, vertical
  },
};

// Resolve a buyer's choice to everything needed to render and order it, or null.
export function resolveItem({ product, colour, size }) {
  const p = PRODUCTS[product];
  if (!p) return null;
  const c = p.options.colour[colour];
  const variantId = p.variants[colour]?.[size];
  if (!c || !variantId) return null;
  const canvas = p.canvas || p.canvasBySize[size];
  const price = p.price[size] ?? p.price.default;
  return {
    product, colour, size, variantId, price, canvas,
    ink: c.ink, labelAlpha: c.labelAlpha,
    title: `${p.name}, ${c.label.toLowerCase()}, ${p.sizeLabels?.[size] || size}`,
    blueprintId: p.blueprintId, printProviderId: p.printProviderId, position: p.position,
    countries: p.countries, description: p.description,
  };
}

// What the reading page needs to draw the picker.
export function publicCatalog() {
  return Object.fromEntries(Object.entries(PRODUCTS).map(([id, p]) => [id, {
    name: p.name,
    description: p.description,
    colours: Object.entries(p.options.colour).map(([k, c]) => ({ id: k, label: c.label, swatch: c.swatch, ink: c.ink })),
    sizes: p.options.size.map((s) => ({ id: s, label: p.sizeLabels?.[s] || s, price: p.price[s] ?? p.price.default })),
  }]));
}
