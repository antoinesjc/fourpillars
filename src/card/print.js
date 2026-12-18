// The tarot Day Master card sold as a print, one person's chart per order. Like the Zodiac
// Collection (src/shop/catalog.js) there are no per-person Printify products: each order is made
// on the fly from the blueprint, print provider, variant and our print file
// (/api/card/print/v<CARD_VERSION>/<print>/<design code>.png).
//
// Prices are US cents, shipping included; `priceIntl` for every other country. Printify costs
// checked 18 Dec 2026 (product + first-item shipping):
//   poster 10x17 matte  $9.34 + US $7.39, abroad about $12
//   framed 12x18 fine art, black frame  $63.72 + US $14.59, CA $22.29, GB $15.49, EU $14.79, AU $25.99
//   greeting card 4x6 folded, envelope  $2.97 + US $16.79, CA $8.49, EU $12.19, elsewhere $9.09
// Each keeps at least about $8 after Printify and Stripe.

import { TEE_COUNTRIES, EU } from '../shop/catalog.js';

export const CARD_PRINTS = {
  poster: {
    name: 'Card poster',
    size: '10 × 17 in',
    description: 'Your Day Master card on thick matte poster paper, 10 × 17 in, unframed.',
    blueprintId: 282, // Matte Vertical Posters
    printProviderId: 99, // Printify Choice
    variantId: 101123, // 10" x 17" / Matte (3000 x 5100)
    position: 'front',
    page: { w: 1000, h: 1700, k: 3 },
    price: 2800,
    priceIntl: 3300,
    countries: TEE_COUNTRIES,
  },
  framed: {
    name: 'Framed card print',
    size: '12 × 18 in',
    description: 'Your Day Master card on fine art paper in a black frame, 12 × 18 in, ready to hang.',
    blueprintId: 1236, // Framed Paper Posters
    printProviderId: 99, // Printify Choice
    variantId: 93818, // 12" x 18" (Vertical) / Black Frame / Fine Art (3600 x 5400)
    position: 'front',
    page: { w: 1200, h: 1800, k: 3 },
    price: 9900,
    priceIntl: 10900,
    countries: ['US', 'CA', 'GB', 'AU', ...EU],
  },
  card: {
    name: 'Greeting card',
    size: '4 × 6 in',
    description: 'Your Day Master card as a folded 4 × 6 in greeting card, blank inside, with an envelope.',
    blueprintId: 785, // Greeting Cards (1 or 10-pcs)
    printProviderId: 41, // Duplium
    variantId: 74934, // 1 pc (1860 x 2460)
    position: 'front',
    page: { w: 1240, h: 1640, k: 3, smooth: true },
    price: 2900,
    priceIntl: 2500,
    countries: TEE_COUNTRIES,
  },
};

/** Everything checkout and fulfilment need for one print, or null. region: 'us' | 'intl'. */
export function resolveCardPrint(print, region = 'us') {
  const p = CARD_PRINTS[print];
  if (!p) return null;
  const intl = region === 'intl';
  return {
    product: `tarot-${print}`, print, colour: 'card', size: p.size.replace(/\s/g, ''),
    title: `${p.name}, ${p.size}`, description: p.description,
    blueprintId: p.blueprintId, printProviderId: p.printProviderId, variantId: p.variantId, position: p.position,
    price: intl ? p.priceIntl : p.price,
    countries: intl ? p.countries.filter((c) => c !== 'US') : ['US'],
    region: intl ? 'intl' : 'us',
    page: p.page,
  };
}

/** What the pages need to offer the prints. */
export const publicCardPrints = () => Object.entries(CARD_PRINTS).map(([id, p]) => ({
  id, name: p.name, size: p.size, description: p.description, price: p.price, priceIntl: p.priceIntl,
}));
