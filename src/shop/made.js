// Shop pieces that exist as real products in the Printify API shop (30106505), one per
// animal, titled "Four Pillars: <Animal> <product> (site product, do not delete)". The art
// and thread colours are set inside each Printify product, so an order only names the
// product and a variant. Print files: scripts/build-more-merch.py (paper-cut pieces:
// tools/papercut/merch.mjs) -> public/merch/print/v1/more/.
//
// Prices are US cents with free shipping: `price` for US addresses, `priceIntl` for the rest
// (null: US only). Costs on 12 Dec 2026 (product + worst standard shipping, US / abroad):
//   sticker sheet $5.14 + $4.59 / $10.99      10 cards $15.32 + $6.99 (US and Canada only)
//   cap $21.36 + $5.09 / $12.99               crewneck $26.74-31.19 + $8.79 / $22.79
//   hoodie $21.58-25.34 + $9.19 / $22.79
//   Lunar New Year pieces (29 Dec 2026, US from live quotes): door print $12.64 + $7.39 / $12.19, playing cards
//   $13.93 + $7.49 / $12.49, table runner $21.02 + $8.99 / $22.19, wrapping paper $5.47 + $13.89 / $19.79
//   Greeting cards $15.98 + $9.39 / $15.19, kids' tee $7.13 + $5.35 / $12.99, bodysuit $10.77 + $5.35 / $12.99,
//   18 in pillow $20.35 + $12.49 / $17.39, 9 oz candle $14.58 + $9.59 / $21.39 (all live quotes)
//   phone case $11.22 ($12.83 Galaxy S26) + $4.99 / $15.99      socks $7.44 + $5.29 / $14.49
// Each keeps at least about $8 after Printify and Stripe (see test/fixed.test.js).

import { TEE_COUNTRIES } from './catalog.js';

const one = (label) => ({ size: ['one'], sizeLabels: { one: label } });

const PHONES = [
  ['iphone-18-pro-max', 'iPhone 18 Pro Max', 423468], ['iphone-18-pro', 'iPhone 18 Pro', 423467],
  ['iphone-17-pro-max', 'iPhone 17 Pro Max', 130117], ['iphone-17-pro', 'iPhone 17 Pro', 130116], ['iphone-17', 'iPhone 17', 130115],
  ['iphone-16-pro-max', 'iPhone 16 Pro Max', 112813], ['iphone-16-pro', 'iPhone 16 Pro', 112812], ['iphone-16-plus', 'iPhone 16 Plus', 112815], ['iphone-16', 'iPhone 16', 112814],
  ['iphone-15-pro-max', 'iPhone 15 Pro Max', 103564], ['iphone-15-pro', 'iPhone 15 Pro', 103562], ['iphone-15-plus', 'iPhone 15 Plus', 103563], ['iphone-15', 'iPhone 15', 103561],
  ['iphone-14-pro-max', 'iPhone 14 Pro Max', 93907], ['iphone-14-pro', 'iPhone 14 Pro', 93906], ['iphone-14-plus', 'iPhone 14 Plus', 93908], ['iphone-14', 'iPhone 14', 93905],
  ['iphone-13-pro-max', 'iPhone 13 Pro Max', 76614], ['iphone-13-pro', 'iPhone 13 Pro', 76613], ['iphone-13', 'iPhone 13', 76611], ['iphone-13-mini', 'iPhone 13 Mini', 76612],
  ['iphone-12-pro-max', 'iPhone 12 Pro Max', 70874], ['iphone-12-mini', 'iPhone 12 Mini', 70872],
  ['iphone-11-pro-max', 'iPhone 11 Pro Max', 62584], ['iphone-11-pro', 'iPhone 11 Pro', 62583], ['iphone-11', 'iPhone 11', 62582],
  ['galaxy-s26', 'Galaxy S26', 254190], ['galaxy-s25', 'Galaxy S25', 125531], ['galaxy-s24', 'Galaxy S24', 105527],
  ['galaxy-s23', 'Galaxy S23', 105528], ['galaxy-s22', 'Galaxy S22', 105529], ['galaxy-s21', 'Galaxy S21', 105530],
];

const KIDS_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const BABY_SIZES = ['NB', '6M', '12M', '18M', '24M'];
const sizes = (names, ids) => Object.fromEntries(names.map((s, i) => [s, ids[i]]));
const CREW_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
// Gildan 18500 hoodie, Printify Choice (bp 77). 15 Dec 2026: $21.58 S-XL, $23.89 2XL, $25.34 3XL
// + standard shipping up to $9.19 US / $22.79 abroad.
const HOODIE = { red: [33385, 33386, 33387, 33388, 33389, 33390], black: [32918, 32919, 32920, 32921, 32922, 32923], sand: [42164, 42165, 42166, 42167, 42168, 42169] };
const CREW = { sand: [25394, 25425, 25456, 25487, 25518, 25549], white: [25396, 25427, 25458, 25489, 25520, 25551], black: [25397, 25428, 25459, 25490, 25521, 25552] };

export const MADE = {
  sticker: {
    name: 'Sticker sheet', tab: 'Stickers', kind: 'Stickers', designs: ['twelve', 'paper-twelve', 'paper-newyear'],
    colour: { white: { label: 'White', swatch: '#FFFFFF' } }, ...one('12 stickers on one sheet'),
    variants: { white: { one: 244806 } },
    price: { default: 1900 }, priceIntl: { default: 2600 },
    photos: { white: 244806 }, cams: { front: 153196 },
    art: (a) => (a === 'papernewyear' ? 'sticker-sheet-papernewyear.png' : a.startsWith('paper') ? 'sticker-sheet-paper.png' : 'sticker-sheet.png'),
  },
  card: {
    name: 'New Year cards', tab: 'Cards', kind: 'Cards', designs: ['animal-goat', 'paperanimal-goat'],
    colour: { red: { label: 'Red', swatch: '#A8322A' } }, ...one('10 cards with envelopes'),
    variants: { red: { one: 81859 } },
    price: { default: 3200 }, priceIntl: null, // Printify ships these to the US and Canada only, and Canada costs $33.69
    photos: { red: 81859 }, cams: { front: 66200, 'open-cover': 66261, 'inside-open': 66269, set: 57263, back: 66223, envelopes: 69612 },
    art: (a) => (a.startsWith('paper') ? 'card-papergoat-outside.png' : 'card-outside.png'),
  },
  cap: {
    name: 'Embroidered cap', tab: 'Cap', kind: 'Caps',
    colour: { stone: { label: 'Stone', swatch: '#D9D2C3' }, white: { label: 'White', swatch: '#F4F2EC' }, black: { label: 'Black', swatch: '#1E1E1E' } },
    ...one('One size'),
    variants: { stone: { one: 105380 }, white: { one: 105381 }, black: { one: 105372 } },
    price: { default: 3600 }, priceIntl: { default: 4400 },
    photos: { stone: 105380, white: 105381, black: 105372 },
    cams: { front: 102307, 'person-1-front': 102740, 'person-2-front': 102744, left: 112104, back: 102724 },
    art: (a, c) => `emb-${a}-${c === 'black' ? 'cream' : 'ink'}.png`,
  },
  crew: {
    name: 'Embroidered crewneck', tab: 'Crewneck', kind: 'Crewnecks',
    colour: { sand: { label: 'Sand', swatch: '#DCD2BE' }, white: { label: 'White', swatch: '#F7F7F4' }, black: { label: 'Black', swatch: '#1E1E1E' } },
    size: CREW_SIZES, sizeLabels: {},
    variants: Object.fromEntries(Object.entries(CREW).map(([c, ids]) => [c, Object.fromEntries(CREW_SIZES.map((s, i) => [s, ids[i]]))])),
    price: { default: 4600, '2XL': 4800, '3XL': 5000 }, priceIntl: { default: 6000, '2XL': 6200, '3XL': 6500 },
    photos: { sand: 25456, white: 25458, black: 25459 },
    cams: { front: 98502, 'person-1': 98504, 'person-2': 98505, 'person-3': 105618, folded: 100648, lifestyle: 98508 },
    art: (a, c) => `emb-${a}-${c === 'black' ? 'cream' : 'ink'}.png`,
  },
  hoodie: {
    name: 'Hoodie', tab: 'Hoodie', kind: 'Hoodies', designs: ['motif-gate', 'motif-lionhead', 'paper-dragon', 'paper-gate', 'paper-lionhead', 'paper-newyear'],
    colour: { black: { label: 'Black', swatch: '#1E1E1E' }, sand: { label: 'Sand', swatch: '#DCD2BE' }, red: { label: 'Red', swatch: '#C62A32' } },
    coloursBy: { default: ['black', 'sand'], papernewyear: ['red', 'black'] },
    size: CREW_SIZES, sizeLabels: {},
    variants: Object.fromEntries(Object.entries(HOODIE).map(([c, ids]) => [c, Object.fromEntries(CREW_SIZES.map((s, i) => [s, ids[i]]))])),
    price: { default: 5800, '2XL': 6100, '3XL': 6200 }, priceIntl: { default: 7200, '2XL': 7500, '3XL': 7600 }, // about $25 margin (Antoine, 15 Dec)
    photos: { black: 32920, sand: 42166, red: 33387 },
    cams: { front: 98424, 'person-1': 98427, 'person-2': 98428, folded: 98432, lifestyle: 102766 },
    art: (a, c) => `hoodie-${a}-${c}.png`,
  },
  phone: {
    name: 'Phone case', tab: 'Phone case', kind: 'Phone cases', sizeName: 'MODEL',
    colour: { glossy: { label: 'Glossy', swatch: '#F7F5F0' } },
    size: PHONES.map((p) => p[0]), sizeLabels: Object.fromEntries(PHONES.map((p) => [p[0], p[1]])),
    variants: { glossy: Object.fromEntries(PHONES.map((p) => [p[0], p[2]])) },
    price: { default: 2600, 'galaxy-s26': 2800 }, priceIntl: { default: 3700, 'galaxy-s26': 3900 },
    defaultSize: 'iphone-17-pro',
    photos: { glossy: 103561 }, cams: { front: 101039, 'close-up': 101043, 'close-up-2': 101059, 'context-1': 101055, layers: 101063 },
    art: (a) => `phone-${a}.png`,
  },
  socks: {
    name: 'Red socks', tab: 'Socks', kind: 'Socks',
    colour: { red: { label: 'Red', swatch: '#A8322A' } }, ...one('One size'),
    variants: { red: { one: 104469 } },
    price: { default: 2200 }, priceIntl: { default: 3200 },
    photos: { red: 104469 }, cams: { front: 101489, 'woman-right': 102244, 'man-left': 102246, 'context-1': 101981, 'context-2': 102248, back: 101490 },
    art: (a) => `sock-${a}.png`,
  },
  // The Lunar New Year collection (tools/papercut/lny.mjs).
  door: {
    name: 'Door print', tab: 'Door print', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('14 × 14 in'),
    variants: { red: { one: 113155 } },
    price: { default: 3000 }, priceIntl: { default: 3500 },
    photos: { red: 113155 }, cams: { front: 106846 },
    art: (a) => `door-${a}.png`,
  },
  deck: {
    name: 'Playing cards', tab: 'Playing cards', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('One deck'),
    variants: { red: { one: 72763 } },
    price: { default: 3200 }, priceIntl: { default: 3700 },
    photos: { red: 72763 }, cams: { front: 16404, 'front-2': 16651, 'context-1': 16653, 'context-2': 16751, 'context-3': 16828 },
    art: (a) => `deck-${a}.png`,
  },
  runner: {
    name: 'Table runner', tab: 'Table runner', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('16 × 72 in'),
    variants: { red: { one: 79531 } }, // polyester: the cotton twill washes the red out
    price: { default: 4000 }, priceIntl: { default: 5400 },
    photos: { red: 79531 }, cams: { front: 45139, rolled: 45144, closeup: 45148, 'context-1': 45152, 'context-2': 45167 },
    art: (a) => `runner-${a}.png`,
  },
  wrap: {
    name: 'Wrapping paper', tab: 'Wrapping paper', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('29 × 20 in sheet'),
    variants: { red: { one: 147685 } },
    price: { default: 2900 }, priceIntl: { default: 3500 },
    photos: { red: 147685 }, cams: { front: 111686, 'context-1': 111693, 'context-2': 111699 },
    art: (a) => `wrap-${a}.png`,
  },
  fivecards: {
    name: 'Greeting cards', tab: 'Greeting cards', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('Five cards'),
    variants: { red: { one: 93763 } },
    price: { default: 3500 }, priceIntl: { default: 4100 },
    photos: { red: 93763 }, cams: { front: 74727, 'context-2': 74730, 'context-1': 74729, cover: 74732, inside: 74735 },
    art: (a) => `fivecards-${a}-goats.png`,
  },
  kids: {
    name: "Kids' tee", tab: "Kids' tee", kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C62A32' }, white: { label: 'White', swatch: '#FFFFFF' } },
    size: KIDS_SIZES, sizeLabels: {},
    variants: { red: sizes(KIDS_SIZES, [38505, 38506, 38507, 38508, 38509]), white: sizes(KIDS_SIZES, [42516, 42517, 42518, 42519, 42520]) },
    price: { default: 2400 }, priceIntl: { default: 3000 },
    photos: { red: 38508, white: 42519 }, cams: { front: 105377 },
    art: (a, c) => `kids-${a}-${c}.png`,
  },
  baby: {
    name: 'Baby bodysuit', tab: 'Baby bodysuit', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#D2272B' }, white: { label: 'White', swatch: '#FFFFFF' } },
    size: BABY_SIZES, sizeLabels: { NB: '0-3 months', '6M': '6 months', '12M': '12 months', '18M': '18 months', '24M': '24 months' }, defaultSize: '12M',
    variants: { red: sizes(BABY_SIZES.slice(2), [31432, 31504, 31540]), white: sizes(BABY_SIZES, [62371, 31472, 31436, 31508, 31544]) }, // Printify has no red below 12 months
    price: { default: 2600 }, priceIntl: { default: 3300 },
    photos: { red: 31432, white: 31436 }, cams: { front: 67 },
    art: (a, c) => `baby-${a}-${c}.png`,
  },
  pillow: {
    name: 'Pillow', tab: 'Pillow', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('18 × 18 in'),
    variants: { red: { one: 41527 } },
    price: { default: 4300 }, priceIntl: { default: 4800 },
    photos: { red: 41527 }, cams: { front: 47615, back: 47619 },
    art: (a) => `pillow-${a}.png`,
  },
  candle: {
    name: 'Scented candle', tab: 'Candle', kind: 'Lunar New Year', designs: ['paper-newyear'],
    colour: { red: { label: 'Red', swatch: '#C9321F' } }, ...one('9 oz'),
    variants: { red: { one: 107598 } }, // clear jar, Cinnamon Chai
    price: { default: 3400 }, priceIntl: { default: 4600 },
    photos: { red: 107598 }, cams: { front: 104340, open: 104381, 'context-1': 104417, 'context-2': 104452 },
    art: (a) => `candle-${a}.png`,
  },
};

// Printify product id for each piece and animal ('twelve' for the sticker sheet, motif names
// such as 'cloud' for the motif designs in fixed.js). 'paper' in front: the paper-cut line, whose
// products are titled "Four Pillars: Paper <Animal> <product> (site product, do not delete)".
export const PRINTIFY_PRODUCTS = {
  sticker: { twelve: '6b1ccc5ccf8c3ed42d00ee66', papertwelve: '6b2d4ca2dee4526b870e14e5', papernewyear: '6b33c46444f0c6eeb602b30c' },
  card: { goat: '6b1ccc5d7771576db509b2b9', papergoat: '6b2d4ca3dee4526b870e14e6' },
  cap: {
    rat: '6b1cce1e106e39543402d49c', ox: '6b1cce3432f8c4fad2023213', tiger: '6b1cce36f675756e7d07de3e', rabbit: '6b1cce377771576db509b4f8',
    dragon: '6b1cce388827d9c11300aeda', snake: '6b1cce39f675756e7d07de42', horse: '6b1cce3a8827d9c11300aedc', goat: '6b1cce4e9b4f81664e0cebc7',
    monkey: '6b1cce4f7ee43857f0013709', rooster: '6b1cce50f675756e7d07de6e', dog: '6b1cce519b4f81664e0cebcb', pig: '6b1cce5232f8c4fad2023242',
    paperrat: '6b2d4d6e168cb4c2df0834dd', paperox: '6b2d4dc13f838ad544090522', papertiger: '6b2d4dc276c910e07b019f8e', paperrabbit: '6b2d4d6f9cc42d2764006e4e',
    paperdragon: '6b2d4d6d9cc42d2764006e4c', papersnake: '6b2d4dc3100185e3a109d46f', paperhorse: '6b2d4dc4168cb4c2df08351f', papergoat: '6b2d4dc5168cb4c2df083520',
    papermonkey: '6b2d4d7073217c979708284c', paperrooster: '6b2d4dc6100185e3a109d475', paperdog: '6b2d4dc7956bac66e505aa12', paperpig: '6b2d4dc93f838ad544090529',
  },
  crew: {
    rat: '6b1cce60e340341f46062887', ox: '6b1cce7bed8d7d245209d34e', tiger: '6b1cce7ec4eb5e354901f28d', rabbit: '6b1cce7fe5091360bb0d52fb',
    dragon: '6b1cce81106e39543402d512', snake: '6b1cced08827d9c11300afbf', horse: '6b1ccef7f675756e7d07df6e', goat: '6b1ccefa8827d9c11300b007',
    monkey: '6b1ccefb8827d9c11300b00a', rooster: '6b1ccefd7af0efc5df022000', dog: '6b1cceff7ee43857f00137db', pig: '6b1ccf007af0efc5df022010',
    paperrat: '6b2d4e1d9cc42d2764006ed5', paperox: '6b2d4e1e100185e3a109d4a8', papertiger: '6b2d4e2073217c97970828ff', paperrabbit: '6b2d4e225a1b2f2c32088914',
    paperdragon: '6b2d4e2443e6cb4e530029c6', papersnake: '6b2d4e259cc42d2764006ee3', paperhorse: '6b2d4e2743e6cb4e530029cf', papergoat: '6b2d4e2943e6cb4e530029d1',
    papermonkey: '6b2d4e2b43e6cb4e530029d5', paperrooster: '6b2d4e2d43e6cb4e530029d8', paperdog: '6b2d4e2f43e6cb4e530029db', paperpig: '6b2d4e30168cb4c2df083575',
  },
  hoodie: { gate: '6b20a031a9fae8508c0e85da', lionhead: '6b20a033f78814ddfa0d3e95', paperdragon: '6b2d41563f838ad54408fccc',
    papergate: '6b2d4ca4956bac66e505a905', paperlionhead: '6b2d4ca6956bac66e505a907', papernewyear: '6b33c461847914cdff072db0' },
  phone: {
    rat: '6b1ccf0e7771576db509b618', ox: '6b1ccf42106e39543402d658', tiger: '6b1ccf448827d9c11300b093', rabbit: '6b1ccf457af0efc5df02206c',
    dragon: '6b1ccf47106e39543402d65f', snake: '6b1ccf49106e39543402d661', horse: '6b1ccf4b106e39543402d665', goat: '6b1ccf77b0f79b8c1a0a4182',
    monkey: '6b1ccf79106e39543402d69f', rooster: '6b1ccf7b106e39543402d6a7', dog: '6b1ccf7d106e39543402d6ac', pig: '6b1ccf7f8827d9c11300b0e5',
    paperrat: '6b2d4eb59cc42d2764006f46', paperox: '6b2d4eb73f838ad5440905d7', papertiger: '6b2d4ca0100185e3a109d3a0', paperrabbit: '6b2d4eb9d4de587385002a58',
    paperdragon: '6b2d4ebadee4526b870e1650', papersnake: '6b2d4ebc100185e3a109d4fa', paperhorse: '6b2d4ebe73217c97970829c1', papergoat: '6b2d4ebf168cb4c2df0835b9',
    papermonkey: '6b2d4ec1d4de587385002a62', paperrooster: '6b2d4ec2956bac66e505aa98', paperdog: '6b2d4ec45a1b2f2c32088976', paperpig: '6b2d4ec65a1b2f2c32088977',
  },
  socks: {
    rat: '6b1ccf868827d9c11300b100', ox: '6b1ccf9e9b4f81664e0cedd4', tiger: '6b1ccfa0106e39543402d70a', rabbit: '6b1ccfa18827d9c11300b129',
    dragon: '6b1ccfa2b0f79b8c1a0a41e6', snake: '6b1ccfa39b4f81664e0cedd8', horse: '6b1ccfa5b0f79b8c1a0a41ea', goat: '6b1ccfbbfe65ec61e60fc2a2',
    monkey: '6b1ccfbcb0f79b8c1a0a4217', rooster: '6b1ccfbe8827d9c11300b15e', dog: '6b1ccfbffe65ec61e60fc2a7', pig: '6b1ccfc0fe65ec61e60fc2ab',
    paperrat: '6b2d4dca3f838ad54409052b', paperox: '6b2d4dcb5a1b2f2c320888c8', papertiger: '6b2d4dcc100185e3a109d479', paperrabbit: '6b2d4dce3f838ad54409052e',
    paperdragon: '6b2d4dcfd4de5873850029c4', papersnake: '6b2d4dd0075c93d28b10094e', paperhorse: '6b2d4dd1100185e3a109d47d', papergoat: '6b2d4c9edee4526b870e14e3',
    papermonkey: '6b2d4dd23f838ad544090532', paperrooster: '6b2d4dd3956bac66e505aa1d', paperdog: '6b2d4dd5956bac66e505aa1f', paperpig: '6b2d4dd6d4de5873850029ca',
  },
  door: { papernewyear: '6b33c469847914cdff072dc1' },
  deck: { papernewyear: '6b33c4635ff52eabb10ce16a' },
  runner: { papernewyear: '6b33c4677dfe5e70100bfad0' },
  wrap: { papernewyear: '6b33c465847914cdff072dba' },
  fivecards: { papernewyear: '6b33d0a093b54782fa04230e' },
  kids: { papernewyear: '6b33d0a1ba36db27b209ec66' },
  baby: { papernewyear: '6b33d0a393b54782fa042310' },
  pillow: { papernewyear: '6b33d0a493b54782fa042314' },
  candle: { papernewyear: '6b33d0a6bceb356227086db5' },
};

export const MADE_COUNTRIES = TEE_COUNTRIES;

// The key a piece's photos and Printify product go by: 'cap-dragon', 'sticker-twelve', 'cap-cloud'.
export const madeKey = (product, design) => `${product}-${design === 'twelve' ? 'twelve' : design.replace(/^(animal|motif)-/, '').replace(/^paper(animal)?-/, 'paper')}`;

// The colours a piece comes in; a few designs have their own (the New Year hoodie is red or black).
export const coloursOf = (p, name) => p.coloursBy?.[name] || p.coloursBy?.default || Object.keys(p.colour);

// Photos of one made piece for the mockup proxy: { colours: { colour: [productId, variantId] }, cameras }.
export function madeMockup(key) {
  const m = /^(\w+)-(\w+)$/.exec(key);
  const p = m && MADE[m[1]];
  const productId = p && PRINTIFY_PRODUCTS[m[1]][m[2]];
  if (!productId) return null;
  return { colours: Object.fromEntries(coloursOf(p, m[2]).map((c) => [c, [productId, p.photos[c]]])), cameras: p.cams };
}
