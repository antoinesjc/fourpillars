// Favourable element and the lucky colours, numbers and directions that go with it.
//
// A simplified, explainable version of the classical method (扶抑):
//   1. How strong is the Day Master? Count the visible characters that support it (its own
//      element and the element that produces it). The month branch counts double: the season
//      you are born in matters most.
//   2. A weak Day Master is helped by its resource element (first) and its own element (second);
//      the element that controls it is the one to go easy on.
//   3. A strong Day Master is helped by what drains it: its output and its wealth element, the
//      scarcer of the two first; its resource element is the one to go easy on.
// Colours, numbers (河圖 He Tu) and directions follow the favourable elements.



export const PRODUCES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
export const CONTROLS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };
const PRODUCED_BY = Object.fromEntries(Object.entries(PRODUCES).map(([a, b]) => [b, a]));
const CONTROLLED_BY = Object.fromEntries(Object.entries(CONTROLS).map(([a, b]) => [b, a]));

export const EL_NAME = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' };
export const EL_CHAR = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };

export const LUCKY = {
  wood: { colours: [['Green', '#5E8A5C'], ['Jade', '#7FA88A'], ['Teal', '#3F7F7A']], numbers: [3, 8], directions: ['E', 'SE'], dirWords: 'east and southeast' },
  fire: { colours: [['Red', '#A33A2C'], ['Pink', '#D98C8C'], ['Purple', '#6E4A7E']], numbers: [2, 7], directions: ['S'], dirWords: 'south' },
  earth: { colours: [['Yellow', '#D9B45A'], ['Ochre', '#B98B5A'], ['Beige', '#E7DCC5']], numbers: [5, 0], directions: ['NE', 'SW', 'C'], dirWords: 'northeast, southwest and the centre' },
  metal: { colours: [['White', '#FFFFFF'], ['Gold', '#C8A24A'], ['Silver', '#BFC2C4']], numbers: [4, 9], directions: ['W', 'NW'], dirWords: 'west and northwest' },
  water: { colours: [['Black', '#22211F'], ['Navy', '#2E3F5C'], ['Blue', '#3B5B7A']], numbers: [1, 6], directions: ['N'], dirWords: 'north' },
};

const SEASON = { 寅: 'spring', 卯: 'spring', 辰: 'late spring', 巳: 'summer', 午: 'the height of summer', 未: 'late summer', 申: 'autumn', 酉: 'autumn', 戌: 'late autumn', 亥: 'winter', 子: 'the depth of winter', 丑: 'late winter' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const an = (w) => (/^[aeiou]/i.test(w) ? `an ${w}` : `a ${w}`);

/** Day Master strength: { support, total, strong } from the visible characters (month branch x2). */
export function strength(chart) {
  const dm = chart.dayMaster.element;
  const helps = (e) => e === dm || e === PRODUCED_BY[dm];
  let support = 0;
  let total = 0;
  for (const [key, p] of Object.entries(chart.pillars)) {
    if (!p) continue;
    const w = key === 'month' ? 2 : 1;
    support += helps(p.stemInfo.element) ? 1 : 0;
    support += helps(p.branchInfo.element) ? w : 0;
    total += 1 + w;
  }
  return { support, total, strong: support * 2 >= total };
}

/** The favourable elements of a chart, what to go easy on, and the lucky things that follow. */
export function favourable(chart) {
  const dm = chart.dayMaster.element;
  const counts = chart.elements.counts;
  const s = strength(chart);
  let primary;
  let secondary;
  let avoid;
  if (s.strong) {
    const out = PRODUCES[dm];
    const wealth = CONTROLS[dm];
    [primary, secondary] = counts[wealth] < counts[out] ? [wealth, out] : [out, wealth];
    avoid = PRODUCED_BY[dm];
  } else {
    primary = PRODUCED_BY[dm];
    secondary = dm;
    avoid = CONTROLLED_BY[dm];
  }
  const month = chart.pillars.month;
  const name = `${cap(chart.dayMaster.polarity)} ${EL_NAME[dm]}`;
  const season = SEASON[month.branch];
  const monthEl = month.branchInfo.element;
  let why;
  if (s.strong) {
    why = `You are ${name}, born in ${an(cap(month.branchInfo.animal))} month (${season}), and your chart has plenty of ${EL_NAME[dm]} and its support. A strong Day Master does best with an outlet: ${EL_NAME[primary]} and ${EL_NAME[secondary]} give your energy somewhere to go.`;
  } else {
    const drain = monthEl === avoid ? `${EL_NAME[avoid]} rules that season and presses on ${EL_NAME[dm]}, so` : 'your chart has more around you than behind you, so';
    why = `You are ${name}, born in ${an(cap(month.branchInfo.animal))} month (${season}). ${cap(drain)} you shine when you are fed by ${EL_NAME[primary]}, which makes ${EL_NAME[dm]}, and kept company by more ${EL_NAME[secondary]}.`;
  }
  const L = LUCKY;
  return {
    strong: s.strong,
    support: s.support,
    total: s.total,
    primary,
    secondary,
    avoid,
    why,
    colours: [...L[primary].colours, ...L[secondary].colours].map(([n, hex], i) => ({ name: n, hex, element: i < 3 ? primary : secondary })),
    numbers: [...L[primary].numbers.map((n) => ({ n, element: primary })), ...L[secondary].numbers.map((n) => ({ n, element: secondary }))],
    directions: { [primary]: L[primary].directions, [secondary]: L[secondary].directions },
    directionText: `${cap(L[primary].dirWords)} for ${EL_NAME[primary]}; ${L[secondary].dirWords} for ${EL_NAME[secondary]}.`,
    avoidColours: L[avoid].colours.map(([n]) => n.toLowerCase()),
    avoidNumbers: L[avoid].numbers,
  };
}

