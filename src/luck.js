// Ten-year luck pillars (大運), free on every account.
//
// Each decade of life has its own pillar, a stem and a branch, counted forward or backward from
// the month pillar. The direction depends on sex at birth and the year stem (yang man / yin woman:
// forward; yin man / yang woman: backward), and the first pillar starts at an age set by the
// days between birth and the next (or previous) solar term. lunar-javascript does that maths.
//
// We read each decade the way the weekly forecast reads a day, at a larger scale:
//   - its stem against the Day Master gives the theme (one of the Ten Gods, grouped in five);
//   - its stem and branch elements against the chart's favourable elements give the tone (1-4);
//   - its branch against the four natal branches gives the big moves (clashes and combinations).
// The ten years inside the current decade get the same treatment from their year pillar.

import lunar from 'lunar-javascript';
import { STEMS, BRANCHES, STEM_INFO, BRANCH_INFO, tenGod } from './bazi.js';
import { favourable, EL_NAME, EL_CHAR } from './lucky.js';

const { Solar } = lunar;
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const CLASH = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
const HARM = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
const COMBINE = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
const TRIOS = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];
const pairIn = (list, a, b) => list.includes(a + b) || list.includes(b + a);

// The five families of the Ten Gods, read as a decade.
export const ERAS = {
  比肩: { family: 'self', title: 'Standing on your own', text: 'A decade of independence: your own name, your own projects, people who meet you as equals. Confidence grows; so does the urge to do everything yourself.' },
  劫財: { family: 'self', title: 'Allies and rivals', text: 'Friends, partners and competitors all get louder. Good for teams and bold moves; keep shared money and promises on paper.' },
  食神: { family: 'output', title: 'Create and enjoy', text: 'A generous, creative decade. Skills turn into something people want, life gets more pleasant, and you are easier to be around.' },
  傷官: { family: 'output', title: 'Breaking the mould', text: 'Talent, opinions and a low tolerance for rules. Great for going your own way or starting something; harder with bosses and contracts.' },
  偏財: { family: 'wealth', title: 'Opportunity', text: 'Money comes in waves: deals, side projects, travel and people. A decade to take chances, and to bank some of what you win.' },
  正財: { family: 'wealth', title: 'Building wealth', text: 'Steady income, property, savings and commitments. What you build now is solid, if not fast.' },
  七殺: { family: 'power', title: 'Pressure and ambition', text: 'High stakes and high drive. Challenges arrive that make you stronger, if you pace yourself and pick your fights.' },
  正官: { family: 'power', title: 'Status and responsibility', text: 'Titles, recognition and duties. Others start counting on you; a good decade for career ladders and settling down.' },
  偏印: { family: 'resource', title: 'The inner path', text: 'Unusual studies, spirituality, research and time alone. You see what others miss; protect yourself from overthinking.' },
  正印: { family: 'resource', title: 'Learning and support', text: 'Teachers, mentors, diplomas and a safety net. Help arrives, and it is a good decade to learn and to look after your health.' },
};
export const FAMILY = {
  self: { label: 'SELF', cjk: '比劫' }, output: { label: 'CREATIVITY', cjk: '食傷' }, wealth: { label: 'WEALTH', cjk: '財' },
  power: { label: 'CAREER', cjk: '官殺' }, resource: { label: 'LEARNING', cjk: '印' },
};
// Life stages: the same decade pillar reads differently at 5, 30 and 76. The Ten God sets the
// theme; the stage sets what it touches (school at 8, career at 35, health and family at 76).
// Ages are the age at the start of the decade.
export const stageOf = (age) => (age < 13 ? 'child' : age < 23 ? 'youth' : age < 40 ? 'adult' : age < 60 ? 'mid' : age < 75 ? 'later' : 'elder');

// The four natal pillars stand for different parts of life at each stage.
const PILLAR_AREA = {
  child: { year: 'grandparents and the wider family', month: 'parents and home', day: 'their own character', hour: 'play, dreams and friends' },
  youth: { year: 'family and roots', month: 'studies and parents', day: 'first relationships', hour: 'hopes and plans' },
  adult: { year: 'family and roots', month: 'work and career', day: 'home and partner', hour: 'children and projects' },
  mid: { year: 'family and roots', month: 'work and career', day: 'home and partner', hour: 'children and projects' },
  later: { year: 'family and roots', month: 'daily life and activities', day: 'home and partner', hour: 'children and grandchildren' },
  elder: { year: 'family and roots', month: 'daily routine and health', day: 'home and partner', hour: 'children and grandchildren' },
};

// Theme of a decade by family of the Ten Gods and life stage. Adult decades (23-39) use the
// Ten God's own text in ERAS; youth and mid-life keep its title with a stage text.
const STAGE_ERA = {
  self: {
    child: ['A strong will', 'A child who wants to do things their own way, with friends, siblings and cousins mattering a lot.'],
    youth: [null, 'Friends, teams and peers shape these years. Independence comes early; so do rivalries.'],
    mid: [null, 'Standing on your own feet: running your own thing, or being the one others lean on. Keep shared money and partnerships clear.'],
    later: ['Your own circle', 'Independence on your own terms: your own projects and your own people. Friends matter more than titles now.'],
    elder: ['Independent days', 'Staying in charge of your own days. Old friends and siblings come back into the picture.'],
  },
  output: {
    child: ['Play and expression', 'A playful, expressive childhood: drawing, music, talking, making things. Room to create helps most.'],
    youth: [null, 'Talent shows: art, ideas and a strong voice. Good for creative studies; harder with strict teachers.'],
    mid: [null, 'Your know-how finds its outlet: teaching, creating, building something of your own, enjoying the results.'],
    later: ['Enjoying life', 'A decade to enjoy: hobbies, good food, travel, and passing what you know on to younger people.'],
    elder: ['Comforts and stories', 'Simple pleasures, good food and hobbies, and the stories and skills you pass on.'],
  },
  wealth: {
    child: ['Curious and practical', 'A practical, curious child who likes to collect, trade and explore. The family\'s means shape these years.'],
    youth: [null, 'First jobs, first money, first big trips: learning what money and freedom feel like.'],
    mid: [null, 'Money, property and commitments take centre stage. What you build or invest now carries you for decades.'],
    later: ['What you have built', 'Assets, home and inheritance come into focus: enjoying what you have built and deciding how to pass it on.'],
    elder: ['Home and legacy', 'Looking after what you have: comfort at home, family, and what you leave behind.'],
  },
  power: {
    child: ['Rules and structure', 'School, rules and expectations. A child who rises to a challenge, as long as they are not pushed too hard.'],
    youth: [null, 'Exams, competition and first responsibilities. Pressure builds character; pace yourself.'],
    mid: [null, 'Peak responsibility: leading, being counted on, carrying weight at work and at home.'],
    later: ['A respected voice', 'Respect and standing: your word counts. Your duties now are to family and community.'],
    elder: ['Care and routine', 'The body asks for discipline: routines, rest and care with health. Let others carry the heavy loads.'],
  },
  resource: {
    child: ['Looked after', 'Well cared for by parents and teachers, with a love of learning. A good decade for school.'],
    youth: [null, 'Studies, diplomas and mentors. Help arrives when you need it.'],
    mid: [null, 'Learning again: new skills, inner or spiritual work, and support from the people around you.'],
    later: ['Wisdom and rest', 'Reading, reflection and care from family. A calmer pace; look after your health.'],
    elder: ['Calm and cared for', 'Being looked after, with a calm and reflective mind. Family and quiet routines bring comfort.'],
  },
};

// One line that tells the two Ten Gods of a family apart, at any age.
const FLAVOUR = {
  比肩: 'People meet you as an equal.', 劫財: 'Keep an eye on money lent or shared.',
  食神: 'Ease and good humour come naturally.', 傷官: 'You say what you think, and it shows.',
  偏財: 'Windfalls and surprises come and go.', 正財: 'Steady, careful habits pay off.',
  七殺: 'Challenges come sharply: meet them one at a time.', 正官: 'Order and a good name help you most.',
  偏印: 'Solitude and unusual interests appeal.', 正印: 'Help from others comes easily.',
};

/** Title and text of a decade (or year) for a Ten God at a given age. */
export function eraFor(god, age) {
  const era = ERAS[god];
  const stage = stageOf(age);
  if (stage === 'adult') return { stage, title: era.title, text: era.text };
  const [title, text] = STAGE_ERA[era.family][stage];
  return { stage, title: title || era.title, text: stage === 'child' ? text : `${text} ${FLAVOUR[god]}` };
}

/** Year pillar of a Gregorian year (from Li Chun, early February). */
export const yearPillar = (y) => STEMS[(((y - 4) % 10) + 10) % 10] + BRANCHES[(((y - 4) % 12) + 12) % 12];

// Tone of a pillar for this chart: favourable elements up, the element to go easy on down. 1-4.
function tone(fav, stem, branch) {
  const v = (el, w) => (el === fav.primary ? 2 * w : el === fav.secondary ? w : el === fav.avoid ? -2 * w : 0);
  // The branch carries more of a decade than the stem.
  const s = v(STEM_INFO[stem].element, 1) + v(BRANCH_INFO[branch].element, 1.5);
  return s >= 3 ? 4 : s >= 1 ? 3 : s > -2 ? 2 : 1;
}

// What the pillar's branch does to the four natal branches.
function moves(chart, branch, age = 30) {
  const AREA = PILLAR_AREA[stageOf(age)];
  const out = [];
  for (const k of ['day', 'month', 'year', 'hour']) {
    const p = chart.pillars[k];
    if (!p) continue;
    const b = p.branch;
    const an = cap(BRANCH_INFO[b].animal);
    if (pairIn(CLASH, b, branch)) out.push({ kind: 'clash', pillar: k, text: `Clashes your ${k} branch ${b} (${an}): change in ${AREA[k]}. Moves, new starts, endings.` });
    else if (pairIn(COMBINE, b, branch)) out.push({ kind: 'combine', pillar: k, text: `Combines with your ${k} branch ${b} (${an}): new ties in ${AREA[k]}.` });
    else if (TRIOS.some((t) => t.includes(b) && t.includes(branch) && b !== branch)) out.push({ kind: 'trine', pillar: k, text: `Harmonises with your ${k} branch ${b} (${an}): harmony in ${AREA[k]}.` });
    else if (pairIn(HARM, b, branch)) out.push({ kind: 'harm', pillar: k, text: `Harms your ${k} branch ${b} (${an}): small frictions in ${AREA[k]}.` });
  }
  return out.slice(0, 2);
}

// lunar-javascript counts luck from the year/month moment, which our charts take in UTC+8.
function eightChar(chart) {
  const i = chart.input;
  let y; let m; let d; let h = 12; let mi = 0;
  if (i.utc) {
    const t = new Date(Date.parse(i.utc) + 8 * 3600000);
    [y, m, d, h, mi] = [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes()];
  } else {
    [y, m, d] = i.date.split('-').map(Number);
    if (i.time) [h, mi] = i.time.split(':').map(Number);
  }
  return Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar();
}

/**
 * The luck pillars of a chart. `sex` is 'm' or 'f' (sex at birth, sets the direction).
 * Returns the start age, direction, nine decades, the current one and its ten years.
 */
export function luckPillars(chart, sex, now = new Date()) {
  const ec = eightChar(chart);
  const yun = ec.getYun(sex === 'f' ? 0 : 1);
  const dm = chart.dayMaster.stem;
  const fav = favourable(chart);
  const birthYear = Number(chart.input.date.slice(0, 4));
  const thisYear = now.getUTCFullYear();
  const decades = yun.getDaYun(10).slice(1).map((dy) => {
    const gz = dy.getGanZhi();
    const [stem, branch] = [gz[0], gz[1]];
    const god = tenGod(dm, stem);
    const age = dy.getStartYear() - birthYear;
    const era = eraFor(god, age);
    return {
      pillar: gz,
      stem, branch,
      from: dy.getStartYear(), to: dy.getEndYear(),
      age,
      stage: era.stage,
      tenGod: god,
      family: ERAS[god].family,
      title: era.title,
      text: era.text,
      elements: `${EL_NAME[STEM_INFO[stem].element]} ${EL_CHAR[STEM_INFO[stem].element]} over ${EL_NAME[BRANCH_INFO[branch].element]} ${EL_CHAR[BRANCH_INFO[branch].element]} · ${cap(BRANCH_INFO[branch].animal)}`,
      tone: tone(fav, stem, branch),
      moves: moves(chart, branch, age),
      now: dy.getStartYear() <= thisYear && thisYear <= dy.getEndYear(),
    };
  });
  const cur = decades.find((x) => x.now) || null;
  const years = cur ? Array.from({ length: 10 }, (_, i) => {
    const y = cur.from + i;
    const p = yearPillar(y);
    return { year: y, pillar: p, theme: eraFor(tenGod(dm, p[0]), y - birthYear).title, tone: tone(fav, p[0], p[1]), now: y === thisYear, clash: moves(chart, p[1]).some((mv) => mv.kind === 'clash') };
  }) : [];
  const forward = (STEM_INFO[chart.pillars.year.stem].polarity === 'yang') === (sex !== 'f');
  return {
    sex,
    forward,
    startAge: yun.getStartYear() + (yun.getStartMonth() >= 6 ? 1 : 0),
    startNote: `Your first luck pillar starts at about ${yun.getStartYear()} years${yun.getStartMonth() ? ` and ${yun.getStartMonth()} months` : ''}; the pillars run ${forward ? 'forward' : 'backward'} from your month pillar ${chart.pillars.month.ganZhi}.`,
    favourable: { primary: fav.primary, secondary: fav.secondary, avoid: fav.avoid },
    decades,
    current: cur,
    next: cur ? decades[decades.indexOf(cur) + 1] || null : decades[0],
    years,
  };
}

/** What a free account sees: the decades' pillars and years, and the name of the current one. */
export function luckPreview(chart, sex, now = new Date()) {
  const L = luckPillars(chart, sex, now);
  const slim = ({ pillar, stem, branch, from, to, age, now: n }) => ({ pillar, stem, branch, from, to, age, now: n });
  return { sex, preview: true, decades: L.decades.map(slim), current: L.current ? { ...slim(L.current), title: L.current.title } : null };
}
