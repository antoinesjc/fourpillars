// Merch recommendations from a chart.
//
// Each product line below is a template; the chart fills in the animal, Day Master
// or element. `url` stays null until the real Printify product exists and is
// published to a storefront. While it is null the card shows "Notify me", which
// records interest in D1 so we can see which designs to make first.
//
// To go live with a product, set its url (it can use {animal}, {stem}, {element}
// placeholders) and optionally a price. Nothing here talks to Printify yet.

import { ANIMALS, DAY_MASTERS, ELEMENT_INFO, branchRelation, YEAR_AHEAD } from './content.js';

export const ELEMENT_HEX = { wood: '#2F6B45', fire: '#A33A2C', earth: '#9A7A3C', metal: '#6F6C68', water: '#22324A' };

export const PRODUCT_LINES = {
  'animal-tee': { kind: 'T-shirt', url: null, price: null },
  'daymaster-print': { kind: 'Art print', url: null, price: null },
  'chart-poster': { kind: 'Personalised poster', url: null, price: null },
  'element-mug': { kind: 'Mug', url: null, price: null },
  'benming-socks': { kind: 'Red socks', url: null, price: null },
  'firegoat-tote': { kind: 'Tote bag', url: null, price: null },
};

function fill(url, vars) {
  return url ? url.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(vars[k] ?? '')) : null;
}

export function recommendMerch(chart, lines = PRODUCT_LINES) {
  const animal = ANIMALS[chart.animal];
  const dm = DAY_MASTERS[chart.dayMaster.stem];
  const dmEl = ELEMENT_INFO[chart.dayMaster.element];
  const weak = chart.elements.weakest[0];
  const weakEl = ELEMENT_INFO[weak];
  const rel = branchRelation(chart.pillars.year.branch, '未');
  const vars = { animal: chart.animal, stem: chart.dayMaster.stem, element: chart.dayMaster.element, weak };

  const items = [
    {
      id: `animal-tee-${chart.animal}`, line: 'animal-tee',
      title: `Year of the ${animal.name} pixel tee`,
      why: `Your year pillar ${chart.pillars.year.ganZhi} makes you a ${capital(chart.yearElement)} ${animal.name}.`,
      art: { glyph: animal.char, caption: animal.name.toUpperCase(), colour: ELEMENT_HEX[chart.yearElement] },
    },
    {
      id: `daymaster-print-${chart.dayMaster.stem}`, line: 'daymaster-print',
      title: `${dm.image[0].toUpperCase()}${dm.image.slice(1)}: ${dm.name} art print`,
      why: `Your Day Master is ${chart.dayMaster.stem}, ${dm.name}. This is the character at the centre of your chart.`,
      art: { glyph: chart.dayMaster.stem, caption: dm.name.toUpperCase(), colour: ELEMENT_HEX[chart.dayMaster.element] },
    },
    {
      id: 'chart-poster', line: 'chart-poster', personalised: true,
      title: 'Your four pillars, as a pixel poster',
      why: 'Your exact eight characters, printed. No two charts are alike.',
      art: { glyph: [chart.pillars.year, chart.pillars.month, chart.pillars.day, chart.pillars.hour].filter(Boolean).map((p) => p.ganZhi).join(' ').replace(/^(\S+ \S+) /, '$1\n'), caption: 'YOUR CHART', colour: '#22211F', small: true },
    },
    {
      id: `element-mug-${weak}`, line: 'element-mug',
      title: `${weakEl.name} ${weakEl.char} mug`,
      why: `${weakEl.name} is the quietest element in your chart. A small daily dose of ${weakEl.colour}.`,
      art: { glyph: weakEl.char, caption: weakEl.name.toUpperCase(), colour: ELEMENT_HEX[weak] },
    },
  ];

  if (rel === 'same' || rel === 'clash') {
    items.push({
      id: 'benming-socks', line: 'benming-socks',
      title: '2027 Fire Goat red socks',
      why: rel === 'same'
        ? 'It is your 本命年 (own year) in 2027. Red is worn for luck and protection.'
        : 'The Goat clashes with your sign in 2027. Tradition answers with a little red.',
      art: { glyph: '紅', caption: 'BEN MING NIAN', colour: '#A33A2C' },
    });
  } else {
    items.push({
      id: 'firegoat-tote', line: 'firegoat-tote',
      title: `${YEAR_AHEAD.year} Fire Goat tote`,
      why: `The ${YEAR_AHEAD.name} year begins ${YEAR_AHEAD.starts.split(' (')[0]}.`,
      art: { glyph: '丁未', caption: 'FIRE GOAT 2027', colour: '#A33A2C' },
    });
  }

  return items.map((it) => {
    const line = lines[it.line] || {};
    return { ...it, kind: line.kind, price: line.price ?? null, url: fill(line.url, vars), available: Boolean(line.url) };
  });
}

const capital = (s) => s[0].toUpperCase() + s.slice(1);
