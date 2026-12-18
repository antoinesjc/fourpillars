// Chart-to-chart compatibility for "My people": the year animals (same score as the
// /compatibility pages, tools/compat/relations.py), the two Day Masters, whether each chart
// carries the other's favourable elements, and the day branches (the "spouse palace").

import { BRANCHES, BRANCH_INFO } from './bazi.js';
import { favourable, PRODUCES, CONTROLS, EL_NAME, EL_CHAR } from './lucky.js';

const SIX = new Map([[[0, 1], 'earth'], [[2, 11], 'wood'], [[3, 10], 'fire'], [[4, 9], 'metal'], [[5, 8], 'water'], [[6, 7], 'fire']].map(([p, e]) => [p.join(), e]));
const TRINES = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]];
const SEASONS = [[2, 3, 4], [5, 6, 7], [8, 9, 10], [11, 0, 1]];
const HARM = new Set([[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]].map((p) => p.sort((x, y) => x - y).join()));
const PUNISH = new Set([[2, 5], [5, 8], [2, 8], [1, 10], [7, 10], [1, 7], [0, 3]].map((p) => p.sort((x, y) => x - y).join()));
const SELF_PUNISH = new Set([4, 6, 9, 11]);
const BREAK = new Set([[0, 9], [3, 6], [5, 8], [2, 11], [1, 4], [7, 10]].map((p) => p.sort((x, y) => x - y).join()));
const BR_EL = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
const POINTS = { six: 30, trine: 25, season: 8, same: 12, clash: -30, punish: -14, selfpunish: -10, harm: -18, break: -6 };
const TIERS = [[85, 'Natural match'], [70, 'Good match'], [55, 'Easy company'], [40, 'Takes work'], [0, 'Challenging']];
export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const tierOf = (s) => TIERS.find(([t]) => s >= t)[1];
const cap = (s) => s[0].toUpperCase() + s.slice(1);

/** Relation keys between two branch indexes (zodiac order), strongest first. */
export function branchRelations(a, b) {
  [a, b] = [Math.min(a, b), Math.max(a, b)];
  if (a === b) return SELF_PUNISH.has(a) ? ['same', 'selfpunish'] : ['same'];
  const k = `${a},${b}`;
  const out = [];
  if (SIX.has(k)) out.push('six');
  if (TRINES.some((g) => g.includes(a) && g.includes(b))) out.push('trine');
  if (b - a === 6) out.push('clash');
  if (PUNISH.has(k)) out.push('punish');
  if (HARM.has(k)) out.push('harm');
  if (BREAK.has(k)) out.push('break');
  if (SEASONS.some((g) => g.includes(a) && g.includes(b))) out.push('season');
  return out.length ? out : ['neutral'];
}

/** The year-animal score of the /compatibility pages (25-98). */
export function animalScore(a, b) {
  [a, b] = [Math.min(a, b), Math.max(a, b)];
  let s = 60 + branchRelations(a, b).reduce((n, k) => n + (POINTS[k] || 0), 0);
  if (a !== b) {
    const [ea, eb] = [BR_EL[a], BR_EL[b]];
    s += ea === eb ? 3 : (PRODUCES[ea] === eb || PRODUCES[eb] === ea) ? 5 : -4;
  }
  return Math.max(25, Math.min(98, s));
}

const STEM_COMBO = new Set(['甲己', '乙庚', '丙辛', '丁壬', '戊癸']);
const ANIMAL_LINE = {
  six: 'secret friends (六合), the closest bond on the wheel',
  trine: 'two corners of one triangle of affinity (三合): natural allies',
  season: 'animals of the same season: the same rhythm and pace',
  same: 'the same animal: you recognise each other at once',
  clash: 'opposites on the wheel (沖): a strong pull, and friction, that needs space',
  punish: 'a punishment pair (刑): watch pride and crossed boundaries',
  harm: 'a harm pair (害): small misunderstandings, often through other people',
  break: 'a break pair (破): minor cracks, changed plans',
  neutral: 'not tied either way on the wheel, which makes for easy, low-drama company',
};

// How much of `fav`'s favourable elements the other chart carries, 0..1.
function supplies(fav, other) {
  const c = other.elements.counts;
  return (c[fav.primary] + c[fav.secondary]) / other.elements.total;
}

/**
 * Compare two people. `a` and `b` are { name, chart }. Returns a score out of 100, a tier and
 * three short reads (Day Masters, elements, animals), plus a note on the day branches.
 */
export function compareCharts(a, b) {
  const [A, B] = [a.name, b.name];
  const da = a.chart.dayMaster;
  const db = b.chart.dayMaster;
  const ya = BRANCHES.indexOf(a.chart.pillars.year.branch);
  const yb = BRANCHES.indexOf(b.chart.pillars.year.branch);
  const animal = animalScore(ya, yb);
  const animalRel = branchRelations(ya, yb)[0];

  // Day Masters
  let dmPts;
  let dmTitle;
  let dmText;
  const arrow = (x, y) => `${x.stem} → ${y.stem}`;
  let dmCjk = `${da.stem} · ${db.stem}`;
  if (STEM_COMBO.has(da.stem + db.stem) || STEM_COMBO.has(db.stem + da.stem)) {
    dmPts = 12;
    dmTitle = 'A stem combination';
    dmText = `${da.stem} and ${db.stem} are one of the five stem pairs that combine (合): a natural pull toward each other, and a pair that works well as a team.`;
    dmCjk = `${da.stem} 合 ${db.stem}`;
  } else if (da.element === db.element) {
    dmPts = 4;
    dmTitle = `Both ${EL_NAME[da.element]}`;
    dmText = `You see the world the same way and understand each other fast. The flip side: you can compete for the same things.`;
  } else if (PRODUCES[da.element] === db.element || PRODUCES[db.element] === da.element) {
    dmPts = 8;
    const [g, r, gd, rd] = PRODUCES[da.element] === db.element ? [A, B, da, db] : [B, A, db, da];
    dmTitle = `${g} feeds ${r}`;
    dmText = `${EL_NAME[gd.element]} makes ${EL_NAME[rd.element]}. ${g} gives support and ideas; ${r} grows with it. Make sure it flows back.`;
    dmCjk = arrow(gd, rd);
  } else {
    dmPts = -6;
    const [c, r, cd, rd] = CONTROLS[da.element] === db.element ? [A, B, da, db] : [B, A, db, da];
    dmTitle = `${c} shapes ${r}`;
    dmText = `${EL_NAME[cd.element]} controls ${EL_NAME[rd.element]}. ${c} tends to set the direction; good drive, but ${r} can feel pressed. Ask, don't steer.`;
    dmCjk = arrow(cd, rd);
  }

  // Elements: does each chart carry what the other needs?
  const fa = favourable(a.chart);
  const fb = favourable(b.chart);
  const sA = supplies(fa, b.chart); // what B gives A
  const sB = supplies(fb, a.chart); // what A gives B
  const elPts = Math.min(10, Math.round(sA * 20)) + Math.min(10, Math.round(sB * 20)) - 6;
  const has = (chart, el) => chart.elements.counts[el];
  const line = (giver, gChart, taker, f) => {
    const n = has(gChart, f.primary);
    return n ? `${giver}'s chart has ${n} ${EL_NAME[f.primary]}, ${taker}'s favourable element` : null;
  };
  const gives = [line(B, b.chart, A, fa), line(A, a.chart, B, fb)].filter(Boolean);
  let elTitle;
  if (sA >= 0.3 && sB >= 0.3) elTitle = 'You fill each other\'s gaps';
  else if (sA >= 0.3) elTitle = `${B} brings what ${A} needs`;
  else if (sB >= 0.3) elTitle = `${A} brings what ${B} needs`;
  else elTitle = 'Look elsewhere for balance';
  const elText = gives.length
    ? `${gives.join('; ')}.`
    : `Neither chart carries much of the other's favourable element (${EL_NAME[fa.primary]} for ${A}, ${EL_NAME[fb.primary]} for ${B}). Shared hobbies and places in those elements help.`;

  // Day branches (日支, the spouse palace)
  const dba = BRANCHES.indexOf(a.chart.pillars.day.branch);
  const dbb = BRANCHES.indexOf(b.chart.pillars.day.branch);
  const dayRel = branchRelations(dba, dbb);
  let dayPts = 0;
  let note;
  const pa = a.chart.pillars.day.ganZhi;
  const pb = b.chart.pillars.day.ganZhi;
  if (dayRel.includes('six') || dayRel.includes('trine')) { dayPts = 6; note = `Your day pillars ${pa} and ${pb} combine: day to day, you're easy to live with.`; }
  else if (dayRel.includes('clash')) { dayPts = -8; note = `Your day pillars ${pa} and ${pb} clash: day to day you want different things at the same time. Give each other room.`; }
  else note = `Your day pillars ${pa} and ${pb} don't clash: day to day, there is no built-in friction.`;

  const score = Math.max(25, Math.min(98, Math.round(animal * 0.5 + 30 + dmPts + elPts + dayPts)));
  return {
    a: A, b: B,
    score,
    tier: tierOf(score),
    subtitle: `${cap(da.polarity)} ${EL_NAME[da.element]} ${cap(a.chart.animal)} and ${cap(db.polarity)} ${EL_NAME[db.element]} ${cap(b.chart.animal)}`,
    dayMasters: { cjk: dmCjk, title: dmTitle, text: dmText },
    elements: { cjk: `${EL_CHAR[fa.primary]} ⇄ ${EL_CHAR[fb.primary]}`, title: elTitle, text: elText },
    animals: {
      cjk: `${a.chart.pillars.year.branch} · ${b.chart.pillars.year.branch}`,
      title: `${tierOf(animal)} · ${animal}`,
      text: `${cap(BRANCH_INFO[a.chart.pillars.year.branch].animal)} and ${cap(BRANCH_INFO[b.chart.pillars.year.branch].animal)} are ${ANIMAL_LINE[animalRel]}.`,
      slug: `${ANIMALS[Math.min(ya, yb)]}-${ANIMALS[Math.max(ya, yb)]}`,
      pair: `${cap(ANIMALS[Math.min(ya, yb)])} & ${cap(ANIMALS[Math.max(ya, yb)])}`,
    },
    note,
  };
}

