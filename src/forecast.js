// The weekly forecast: each day of the coming week has its own pillar (a stem and a branch).
// We compare it with the person's chart:
//   - the day's stem against their Day Master gives the theme of the day (one of the Ten Gods);
//   - the day's branch against the four branches of the chart: clash (沖), harm (害),
//     six combination (六合) and the three-harmony triangles (三合);
//   - the day's elements against the chart's balance (what they lack, what they have plenty of).
// The result is a score from 1 to 4 per day plus short, plain sentences. For reflection, not prediction.

import lunar from 'lunar-javascript';
import { STEM_INFO, BRANCH_INFO, tenGod } from './bazi.js';

const { Solar } = lunar;

const PILLAR_KEYS = ['hour', 'day', 'month', 'year'];
const PILLAR_AREA = {
  year: 'family, roots and the bigger picture',
  month: 'work, career and parents',
  day: 'you, your partner and your plans',
  hour: 'projects, children and late evenings',
};
const PILLAR_SHORT = { year: 'family', month: 'work', day: 'close relationships', hour: 'projects' };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const animal = (b) => cap(BRANCH_INFO[b].animal);

const CLASH = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HARM = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
const COMBINE = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const TRIOS = [
  { chars: '申子辰', element: 'water' }, { chars: '亥卯未', element: 'wood' },
  { chars: '寅午戌', element: 'fire' }, { chars: '巳酉丑', element: 'metal' },
];
const pairIn = (list, a, b) => list.includes(a + b) || list.includes(b + a);
// Stems that combine with each other (合) and stems that clash (沖).
const STEM_COMBINE = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
const STEM_CLASH = ['甲庚', '乙辛', '丙壬', '丁癸'];

const PRODUCES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const CONTROLS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };

// What an element is for the Day Master's element, in a few words.
export function elementRole(el, dm) {
  if (el === dm) return 'strength';
  if (PRODUCES[el] === dm) return 'support';
  if (PRODUCES[dm] === el) return 'expression';
  if (CONTROLS[dm] === el) return 'wealth';
  return 'pressure';
}
const ROLE_LINE = {
  strength: (el, dm) => `${cap(el)} is your own element: more strength and confidence, more stubbornness too.`,
  support: (el, dm) => `${cap(el)} feeds ${dm}: help arrives, and learning comes easily.`,
  expression: (el, dm) => `${cap(dm)} makes ${el}: ideas, words and creative work flow out of you.`,
  wealth: (el, dm) => `${cap(dm)} shapes ${el}: a week for money, deals and getting things done.`,
  pressure: (el, dm) => `${cap(el)} tests ${dm}: deadlines and demands, and the chance to rise to them.`,
};

export const THEMES = {
  比肩: { title: 'Your own pace', text: 'A day for your own projects and for people on your level.', score: 0 },
  劫財: { title: 'Competition', text: 'Others want what you want. Watch spending and shared money.', score: -1 },
  食神: { title: 'Create & enjoy', text: 'Make something, cook something, enjoy it. Ease comes naturally.', score: 1 },
  傷官: { title: 'Speak up, gently', text: 'Bold ideas and sharp words. Good for creative work, careful with bosses.', score: 0 },
  偏財: { title: 'Windfall', text: 'Opportunities, side deals and good company. Say yes to the invitation.', score: 1 },
  正財: { title: 'Steady gains', text: 'Patient work pays. A good day for budgets, invoices and routines.', score: 1 },
  七殺: { title: 'Pressure', text: 'Demands come at you fast. Act decisively, and avoid picking fights.', score: -1 },
  正官: { title: 'Structure', text: 'Rules, responsibility and recognition. Show up on time and it gets noticed.', score: 0 },
  偏印: { title: 'Intuition', text: 'Insight, study and some time alone. Trust your gut, skip the crowd.', score: 0 },
  正印: { title: 'Support', text: 'Help from mentors, family or a good book. Rest counts as progress today.', score: 1 },
};

export const ELEMENT_COLOUR = { wood: 'green', fire: 'red', earth: 'yellow and brown', metal: 'white and gold', water: 'black and deep blue' };
export const EN_DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Day pillar (干支) of a calendar date, e.g. dayPillar('2026-12-18') === '丙寅'. */
export function dayPillar(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi();
}

const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** Monday (YYYY-MM-DD) of the week that contains the date. */
export function mondayOf(iso) {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, dow === 0 ? -6 : 1 - dow);
}
export const nextMonday = (iso) => addDays(mondayOf(iso), 7);
export const fmtDay = (iso) => `${Number(iso.slice(8))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export function fmtWeek(monday) {
  const sun = addDays(monday, 6);
  return monday.slice(5, 7) === sun.slice(5, 7)
    ? `${Number(monday.slice(8))}–${fmtDay(sun)}`
    : `${fmtDay(monday)}–${fmtDay(sun)}`;
}

/** How one day's pillar meets a chart. */
export function readDay(chart, iso) {
  const gz = dayPillar(iso);
  const stem = gz[0];
  const branch = gz[1];
  const dm = chart.dayMaster.stem;
  const dmEl = STEM_INFO[dm].element;
  const god = tenGod(dm, stem);
  const theme = THEMES[god];
  let score = 1.5 + theme.score;
  const notes = [];
  const tags = [];

  const branches = PILLAR_KEYS.filter((k) => chart.pillars[k]).map((k) => ({ key: k, b: chart.pillars[k].branch }));

  // Three-harmony triangles: the day's branch plus two different branches of the chart.
  for (const trio of TRIOS) {
    if (!trio.chars.includes(branch)) continue;
    const others = [...new Set(branches.map((x) => x.b).filter((b) => b !== branch && trio.chars.includes(b)))];
    if (others.length === 2) {
      const role = elementRole(trio.element, dmEl);
      score += role === 'pressure' ? 0 : 1.5;
      tags.push('三合');
      notes.push(`The ${animal(branch)} joins your ${animal(others[0])} and ${animal(others[1])}: the ${trio.element} triangle ${trio.chars} is complete. ${ROLE_LINE[role](trio.element, dmEl)}`);
    }
  }
  for (const { key, b } of branches) {
    if (pairIn(CLASH, branch, b)) {
      score -= key === 'day' ? 2 : 1.5;
      tags.push('沖');
      notes.push(`The ${animal(branch)} clashes with the ${animal(b)} of your ${key} pillar (${branch}${b}沖): ${PILLAR_AREA[key]} get shaken up. Don't sign or argue today if you can wait.`);
    } else if (pairIn(COMBINE, branch, b)) {
      score += 1;
      tags.push('六合');
      notes.push(`The ${animal(branch)} pairs with the ${animal(b)} of your ${key} pillar (${branch}${b}合): ${PILLAR_AREA[key]} go smoothly. Good for one-on-ones and agreements.`);
    } else if (pairIn(HARM, branch, b)) {
      score -= 0.5;
      tags.push('害');
      notes.push(`The ${animal(branch)} rubs the ${animal(b)} of your ${key} pillar (${branch}${b}害): small misunderstandings around ${PILLAR_SHORT[key]}. Double-check details.`);
    } else if (branch === b && key === 'day') {
      notes.push(`Your own day branch returns (${b}): you feel more like yourself, for better and worse.`);
    }
  }

  // The day's stem with the Day Master itself.
  if (pairIn(STEM_COMBINE, stem, dm)) { score += 0.5; tags.push('合'); notes.push(`${stem} combines with your Day Master ${dm}: people are drawn to you today.`); }
  if (pairIn(STEM_CLASH, stem, dm)) { score -= 0.5; notes.push(`${stem} clashes with your Day Master ${dm}: keep your temper short and your plans flexible.`); }

  // Element balance: what the day brings against what the chart has.
  const { weakest, dominant, missing } = chart.elements;
  const el = STEM_INFO[stem].element;
  if (missing.includes(el) || (weakest.includes(el) && !dominant.includes(el))) score += 0.5;
  else if (dominant.includes(el) && !weakest.includes(el)) score -= 0.5;

  const rating = score <= 0.5 ? 1 : score <= 1.75 ? 2 : score <= 3.25 ? 3 : 4;
  return { date: iso, pillar: gz, stem, branch, tenGod: god, title: theme.title, text: theme.text, notes, tags, score, rating };
}

/** The forecast for the week starting on `monday` (YYYY-MM-DD). */
export function weekForecast(chart, monday) {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const iso = addDays(monday, i);
    const d = readDay(chart, iso);
    d.dow = EN_DAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()];
    days.push(d);
  }
  const best = days.reduce((a, b) => (b.score > a.score ? b : a));
  const worst = days.reduce((a, b) => (b.score < a.score ? b : a));
  const dmEl = chart.dayMaster.element;

  // Which elements lead the week (by the days' stems), and what that means for the Day Master.
  const counts = {};
  for (const d of days) counts[STEM_INFO[d.stem].element] = (counts[STEM_INFO[d.stem].element] || 0) + 1;
  const lead = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([e]) => e);
  const { weakest } = chart.elements;
  const colourEl = weakest.includes(lead[0]) ? lead[0] : (weakest.find((e) => e !== dmEl) || weakest[0]);

  const dmName = `${chart.dayMaster.stem} ${cap(chart.dayMaster.polarity)} ${cap(dmEl)}`;
  const intro = `You are ${dmName}. This week leans ${lead[0]}${lead[1] ? ` and ${lead[1]}` : ''}. ${ROLE_LINE[elementRole(lead[0], dmEl)](lead[0], dmEl)}`;
  return {
    monday,
    label: fmtWeek(monday),
    days,
    best: { date: best.date, dow: best.dow, pillar: best.pillar, title: best.title },
    easy: worst.score < best.score ? { date: worst.date, dow: worst.dow, pillar: worst.pillar, title: worst.title } : null,
    colour: { element: colourEl, name: ELEMENT_COLOUR[colourEl] },
    intro,
  };
}

/** A free account sees only the headline of the week. */
export function teaser(forecast) {
  return {
    monday: forecast.monday, label: forecast.label, best: forecast.best, easy: forecast.easy,
    days: forecast.days.map((d) => ({ date: d.date, dow: d.dow, pillar: d.pillar })),
  };
}

/**
 * What a signed-out visitor sees of their week on the free reading: the opening lines and one day
 * in full (today, or Monday when the week shown is the next one). The other days carry only their
 * pillar, and nothing here says which day is the best or the go-easy one: that comes with the account.
 */
export function previewWeek(forecast, today) {
  const open = forecast.days.find((d) => d.date === today) || forecast.days[0];
  return {
    label: forecast.label,
    intro: forecast.intro,
    open: { date: open.date, dow: open.dow, day: fmtDay(open.date), pillar: open.pillar, title: open.title, text: open.text, note: open.notes[0] || null, today: open.date === today },
    days: forecast.days.map((d) => ({ date: d.date, dow: d.dow, pillar: d.pillar })),
  };
}
