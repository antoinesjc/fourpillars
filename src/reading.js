// Assemble the free reading from the chart and the static content blocks.
import { ANIMALS, DAY_MASTERS, ELEMENT_INFO, TEN_GOD_MEANING, PILLAR_MEANING, YEAR_AHEAD, branchRelation, bestMatches } from './content.js';
import { TEN_GODS, BRANCH_INFO, ELEMENTS } from './bazi.js';
import { lifeAreas, PLAIN_GOD } from './life.js';

export function buildReading(chart) {
  const dm = DAY_MASTERS[chart.dayMaster.stem];
  const animal = ANIMALS[chart.animal];
  const yb = chart.pillars.year.branch;
  const matches = bestMatches(yb);
  const animalOf = (b) => ANIMALS[BRANCH_INFO[b].animal].name;
  const rel = branchRelation(yb, '未');
  const { counts, dominant, weakest, total } = chart.elements;

  const balanced = Math.max(...Object.values(counts)) - Math.min(...Object.values(counts)) <= 1;
  const monthGod = chart.pillars.month.stemTenGod;

  return {
    dayMaster: {
      heading: `${chart.dayMaster.stem} ${dm.name}: ${dm.image}`,
      ...dm,
    },
    animal: {
      heading: `${capital(chart.yearElement)} ${animal.name} ${animal.char}`,
      text: `You were born in a ${capital(chart.yearElement)} ${animal.name} year (${chart.pillars.year.ganZhi}), so you are ${animal.traits}. Your animal is the side of you other people see first. Your Day Master, above, is who you are inside.`,
      harmony: animalOf(matches.harmony),
      trine: matches.trine.map(animalOf),
      clash: animalOf(matches.clash),
    },
    elements: {
      heading: balanced ? 'A fairly even mix' : `Mostly ${dominant.map((e) => ELEMENT_INFO[e].name).join(' and ')}`,
      counts, total,
      rows: ELEMENTS.map((e) => ({ element: e, ...ELEMENT_INFO[e], count: counts[e] })),
      strong: balanced ? null : dominant.map((e) => ELEMENT_INFO[e].strong),
      weak: weakest.map((e) => ELEMENT_INFO[e].weak),
      yinYang: chart.yinYang,
    },
    monthStar: monthGod ? {
      god: monthGod, en: TEN_GODS[monthGod].en, pinyin: TEN_GODS[monthGod].pinyin,
      text: `The top of your month column is ${PLAIN_GOD[monthGod].name} energy (${monthGod}). BaZi links this column to your working life: ${PLAIN_GOD[monthGod].work}`,
    } : null,
    pillarMeaning: PILLAR_MEANING,
    tenGodMeaning: Object.fromEntries(Object.entries(TEN_GODS).map(([k, v]) => [k, { ...v, plain: PLAIN_GOD[k].name, meaning: TEN_GOD_MEANING[k] }])),
    lifeAreas: lifeAreas(chart),
    yearAhead: {
      heading: `${animal.name} in the ${YEAR_AHEAD.year} ${YEAR_AHEAD.name} year`,
      relation: rel,
      text: YEAR_AHEAD.text[rel],
      starts: YEAR_AHEAD.starts,
    },
  };
}

const capital = (s) => s[0].toUpperCase() + s.slice(1);
