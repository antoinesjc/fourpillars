// Four Pillars (BaZi) chart maths.
//
// Pillars come from lunar-javascript (MIT, 6tail), which computes solar terms
// astronomically. Two details matter for accuracy outside China:
//   1. Year and month pillars change at exact solar-term moments (立春, 惊蛰 ...).
//      lunar-javascript gives those moments in China Standard Time (UTC+8), so
//      we convert the birth instant to UTC+8 before asking for those pillars.
//   2. Day and hour pillars follow the birthplace's own clock (or, optionally,
//      its true solar time), so we use local wall time for those.
// When no birthplace is given we fall back to the clock time as entered, which
// is what most online calculators do, and we flag births near a term boundary.

import lunar from 'lunar-javascript';
const { Solar } = lunar;

export const STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
export const BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

export const STEM_INFO = {
  甲: { pinyin: 'jiǎ', element: 'wood', polarity: 'yang' },
  乙: { pinyin: 'yǐ', element: 'wood', polarity: 'yin' },
  丙: { pinyin: 'bǐng', element: 'fire', polarity: 'yang' },
  丁: { pinyin: 'dīng', element: 'fire', polarity: 'yin' },
  戊: { pinyin: 'wù', element: 'earth', polarity: 'yang' },
  己: { pinyin: 'jǐ', element: 'earth', polarity: 'yin' },
  庚: { pinyin: 'gēng', element: 'metal', polarity: 'yang' },
  辛: { pinyin: 'xīn', element: 'metal', polarity: 'yin' },
  壬: { pinyin: 'rén', element: 'water', polarity: 'yang' },
  癸: { pinyin: 'guǐ', element: 'water', polarity: 'yin' },
};

export const BRANCH_INFO = {
  子: { pinyin: 'zǐ', animal: 'rat', element: 'water', polarity: 'yang', hours: '23:00–00:59' },
  丑: { pinyin: 'chǒu', animal: 'ox', element: 'earth', polarity: 'yin', hours: '01:00–02:59' },
  寅: { pinyin: 'yín', animal: 'tiger', element: 'wood', polarity: 'yang', hours: '03:00–04:59' },
  卯: { pinyin: 'mǎo', animal: 'rabbit', element: 'wood', polarity: 'yin', hours: '05:00–06:59' },
  辰: { pinyin: 'chén', animal: 'dragon', element: 'earth', polarity: 'yang', hours: '07:00–08:59' },
  巳: { pinyin: 'sì', animal: 'snake', element: 'fire', polarity: 'yin', hours: '09:00–10:59' },
  午: { pinyin: 'wǔ', animal: 'horse', element: 'fire', polarity: 'yang', hours: '11:00–12:59' },
  未: { pinyin: 'wèi', animal: 'goat', element: 'earth', polarity: 'yin', hours: '13:00–14:59' },
  申: { pinyin: 'shēn', animal: 'monkey', element: 'metal', polarity: 'yang', hours: '15:00–16:59' },
  酉: { pinyin: 'yǒu', animal: 'rooster', element: 'metal', polarity: 'yin', hours: '17:00–18:59' },
  戌: { pinyin: 'xū', animal: 'dog', element: 'earth', polarity: 'yang', hours: '19:00–20:59' },
  亥: { pinyin: 'hài', animal: 'pig', element: 'water', polarity: 'yin', hours: '21:00–22:59' },
};

export const ELEMENTS = ['wood', 'fire', 'earth', 'metal', 'water'];

// Ten Gods, keyed by lunar-javascript's Chinese names.
export const TEN_GODS = {
  比肩: { en: 'Friend', pinyin: 'bǐ jiān' },
  劫财: { en: 'Rob Wealth', pinyin: 'jié cái' },
  食神: { en: 'Eating God', pinyin: 'shí shén' },
  伤官: { en: 'Hurting Officer', pinyin: 'shāng guān' },
  偏财: { en: 'Indirect Wealth', pinyin: 'piān cái' },
  正财: { en: 'Direct Wealth', pinyin: 'zhèng cái' },
  七杀: { en: 'Seven Killings', pinyin: 'qī shā' },
  正官: { en: 'Direct Officer', pinyin: 'zhèng guān' },
  偏印: { en: 'Indirect Resource', pinyin: 'piān yìn' },
  正印: { en: 'Direct Resource', pinyin: 'zhèng yìn' },
};

const pad = (n) => String(n).padStart(2, '0');

/** Minutes east of UTC for an IANA zone at a given UTC instant (uses historical tzdata). */
export function tzOffsetMinutes(timeZone, utcMs) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(dtf.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60000);
}

/** UTC milliseconds for a wall-clock time in an IANA zone. */
export function localToUtc({ y, m, d, h, mi }, timeZone) {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const off1 = tzOffsetMinutes(timeZone, guess);
  let utc = guess - off1 * 60000;
  const off2 = tzOffsetMinutes(timeZone, utc);
  if (off2 !== off1) utc = guess - off2 * 60000;
  return utc;
}

/** Equation of time in minutes (apparent minus mean solar time), good to about a minute. */
export function equationOfTime(utcMs) {
  const start = Date.UTC(new Date(utcMs).getUTCFullYear(), 0, 0);
  const n = (utcMs - start) / 86400000;
  const b = ((2 * Math.PI) / 365) * (n - 81);
  return 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
}

function wall(ms) {
  const t = new Date(ms);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() };
}

function eightCharAt({ y, m, d, h, mi }) {
  return Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar();
}

function pillar(ganZhi, extra = {}) {
  const stem = ganZhi[0];
  const branch = ganZhi[1];
  return {
    ganZhi, stem, branch,
    stemInfo: STEM_INFO[stem],
    branchInfo: BRANCH_INFO[branch],
    ...extra,
  };
}

export class ChartInputError extends Error {}

/**
 * Compute a Four Pillars chart.
 * @param {object} input
 * @param {string} input.date  YYYY-MM-DD
 * @param {string} [input.time] HH:MM, 24h. Omit if unknown.
 * @param {string} [input.timeZone] IANA zone of the birthplace.
 * @param {number} [input.longitude] Birthplace longitude, east positive. Needed for true solar time.
 * @param {boolean} [input.trueSolarTime] Use apparent solar time for the day and hour pillars.
 */
export function computeChart(input) {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(input.date || '');
  if (!dm) throw new ChartInputError('Birth date must look like 1994-03-12.');
  const [y, m, d] = [+dm[1], +dm[2], +dm[3]];
  if (y < 1900 || y > 2100) throw new ChartInputError('Birth year must be between 1900 and 2100.');
  const probe = new Date(Date.UTC(y, m - 1, d));
  if (probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) throw new ChartInputError('That date does not exist.');

  let hasTime = false;
  let h = 12;
  let mi = 0;
  if (input.time) {
    const tm = /^(\d{1,2}):(\d{2})$/.exec(input.time);
    if (!tm || +tm[1] > 23 || +tm[2] > 59) throw new ChartInputError('Birth time must look like 07:45 (24-hour clock).');
    [h, mi] = [+tm[1], +tm[2]];
    hasTime = true;
  }

  const timeZone = input.timeZone || null;
  if (timeZone) {
    try { new Intl.DateTimeFormat('en-US', { timeZone }); } catch { throw new ChartInputError('Unknown time zone.'); }
  }
  const longitude = Number.isFinite(input.longitude) ? input.longitude : null;
  const local = { y, m, d, h, mi };
  const notes = [];

  let yearMonthEc;
  let dayTimeWall = local;
  let utcMs = null;
  let utcOffsetMinutes = null;
  let solarTime = null;

  if (timeZone) {
    utcMs = localToUtc(local, timeZone);
    utcOffsetMinutes = tzOffsetMinutes(timeZone, utcMs);
    // Year and month pillars: compare the absolute birth moment with solar terms (computed in UTC+8).
    yearMonthEc = eightCharAt(wall(utcMs + 8 * 3600000));
    if (input.trueSolarTime && hasTime && longitude !== null) {
      const solarMs = utcMs + longitude * 4 * 60000 + equationOfTime(utcMs) * 60000;
      dayTimeWall = wall(solarMs);
      solarTime = `${dayTimeWall.y}-${pad(dayTimeWall.m)}-${pad(dayTimeWall.d)} ${pad(dayTimeWall.h)}:${pad(dayTimeWall.mi)}`;
    }
  } else {
    yearMonthEc = eightCharAt(local);
  }
  const dayTimeEc = eightCharAt(dayTimeWall);

  // Flag births close enough to a solar-term change that an unknown time or place could flip a pillar.
  const span = hasTime ? (timeZone ? 0 : 14) : 24; // hours of uncertainty either side
  if (span) {
    const base = timeZone ? utcMs + 8 * 3600000 : Date.UTC(y, m - 1, d, h, mi);
    const before = eightCharAt(wall(base - span * 3600000));
    const after = eightCharAt(wall(base + span * 3600000));
    if (before.getMonth() !== after.getMonth()) {
      notes.push(hasTime
        ? 'You were born close to a solar-term change, when the month pillar switches. Add your birthplace so the exact moment can be checked.'
        : 'You were born on the day a solar term changes, so your month (and maybe year) pillar depends on the hour. Add your birth time to be sure.');
    }
  }

  const pillars = {
    year: pillar(yearMonthEc.getYear()),
    month: pillar(yearMonthEc.getMonth()),
    day: pillar(dayTimeEc.getDay()),
    hour: hasTime ? pillar(dayTimeEc.getTime()) : null,
  };

  // Ten Gods relative to the Day Master, computed directly so the mixed-source pillars stay consistent.
  const dmStem = pillars.day.stem;
  for (const key of ['year', 'month', 'day', 'hour']) {
    const p = pillars[key];
    if (!p) continue;
    p.hiddenStems = hiddenStems(p.branch).map((s) => ({ stem: s, element: STEM_INFO[s].element, tenGod: tenGod(dmStem, s) }));
    p.stemTenGod = key === 'day' ? null : tenGod(dmStem, p.stem);
  }

  // Element balance across the visible eight (or six) characters.
  const counts = Object.fromEntries(ELEMENTS.map((e) => [e, 0]));
  let yang = 0;
  let total = 0;
  for (const p of Object.values(pillars)) {
    if (!p) continue;
    counts[p.stemInfo.element] += 1;
    counts[p.branchInfo.element] += 1;
    yang += (p.stemInfo.polarity === 'yang') + (p.branchInfo.polarity === 'yang');
    total += 2;
  }
  const max = Math.max(...Object.values(counts));
  const min = Math.min(...Object.values(counts));
  const dominant = ELEMENTS.filter((e) => counts[e] === max);
  const weakest = ELEMENTS.filter((e) => counts[e] === min);

  const dmInfo = STEM_INFO[dmStem];
  return {
    input: {
      date: input.date, time: hasTime ? `${pad(h)}:${pad(mi)}` : null, timeZone, longitude,
      trueSolarTime: Boolean(solarTime), solarTime, utcOffsetMinutes,
      utc: utcMs !== null ? new Date(utcMs).toISOString() : null,
    },
    pillars,
    dayMaster: { stem: dmStem, ...dmInfo },
    animal: BRANCH_INFO[pillars.year.branch].animal,
    yearElement: STEM_INFO[pillars.year.stem].element,
    elements: { counts, total, dominant, weakest, missing: ELEMENTS.filter((e) => counts[e] === 0) },
    yinYang: { yang, yin: total - yang },
    notes,
  };
}

// Hidden stems (藏干), main qi first.
const HIDDEN = {
  子: ['癸'], 丑: ['己', '癸', '辛'], 寅: ['甲', '丙', '戊'], 卯: ['乙'], 辰: ['戊', '乙', '癸'], 巳: ['丙', '戊', '庚'],
  午: ['丁', '己'], 未: ['己', '丁', '乙'], 申: ['庚', '壬', '戊'], 酉: ['辛'], 戌: ['戊', '辛', '丁'], 亥: ['壬', '甲'],
};
export const hiddenStems = (branch) => HIDDEN[branch];

// Production cycle: wood→fire→earth→metal→water→wood. Control: wood→earth→water→fire→metal→wood.
const PRODUCES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const CONTROLS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };

export function tenGod(dayStem, otherStem) {
  const a = STEM_INFO[dayStem];
  const b = STEM_INFO[otherStem];
  const same = a.polarity === b.polarity;
  if (a.element === b.element) return same ? '比肩' : '劫财';
  if (PRODUCES[a.element] === b.element) return same ? '食神' : '伤官';
  if (CONTROLS[a.element] === b.element) return same ? '偏财' : '正财';
  if (CONTROLS[b.element] === a.element) return same ? '七杀' : '正官';
  if (PRODUCES[b.element] === a.element) return same ? '偏印' : '正印';
  throw new Error('unreachable');
}
