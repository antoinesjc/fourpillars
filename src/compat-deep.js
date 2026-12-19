// Relationship deep dive (free on every account): the whole chart of one person against the whole chart of
// another, not just the year animals.
//   - links: every stem and branch of one chart against every one of the other (合, 沖, 刑, 害...);
//   - roles: what each Day Master is for the other (one of the Ten Gods);
//   - five areas scored 1-5: attraction, understanding, daily life, balance, timing;
//   - elements of both charts side by side, and both luck-pillar timelines on one axis.

import { BRANCHES, STEM_INFO, BRANCH_INFO, tenGod } from './bazi.js';
import { favourable, EL_NAME } from './lucky.js';
import { branchRelations, compareCharts } from './compat.js';
import { luckPillars } from './luck.js';

const KEYS = ['hour', 'day', 'month', 'year'];
const STEM_COMBO = ['甲己', '乙庚', '丙辛', '丁壬', '戊癸'];
const STEM_CLASH = ['甲庚', '乙辛', '丙壬', '丁癸'];
const pairIn = (list, a, b) => list.includes(a + b) || list.includes(b + a);
const clamp = (n) => Math.max(1, Math.min(5, Math.round(n)));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const AREA = { year: 'family', month: 'work and ambitions', day: 'the private self', hour: 'hopes and children' };
const LINK = {
  stemCombo: { cjk: '合', label: 'combine', good: true },
  six: { cjk: '六合', label: 'secret friends', good: true },
  trine: { cjk: '三合', label: 'harmony', good: true },
  stemClash: { cjk: '沖', label: 'clash', good: false },
  clash: { cjk: '沖', label: 'clash', good: false },
  punish: { cjk: '刑', label: 'punishment', good: false },
  harm: { cjk: '害', label: 'harm', good: false },
};

// What B's Day Master is for A (the Ten God of B's day stem, seen from A's).
const ROLE = {
  比肩: ['A mirror', (A, B) => `${B} is your equal (比肩). You understand each other fast and back each other up; you can also want the same things at once.`],
  劫財: ['A partner in crime', (A, B) => `${B} pushes you (劫財): bold plans together, and a competitive streak. Keep money matters clear.`],
  食神: ['Your muse', (A, B) => `${B} brings out your easy, creative side (食神). You relax, eat well and laugh more around ${B}.`],
  傷官: ['Your spark', (A, B) => `${B} brings out your bold, outspoken side (傷官). Exciting and fun; it can get sharp when you're tired.`],
  偏財: ['An adventure', (A, B) => `${B} feels like opportunity to you (偏財): fun, new places, new people. Keep it fresh and it stays magnetic.`],
  正財: ['Someone to build with', (A, B) => `${B} is steady ground for you (正財): someone to build a home, savings and plans with.`],
  七殺: ['A magnetic challenge', (A, B) => `${B} challenges you (七殺): intense, motivating, never boring. Let it make you stronger, not defensive.`],
  正官: ['An anchor', (A, B) => `${B} gives you structure and respect (正官). You want to be your best self around ${B}.`],
  偏印: ['A deep thinker', (A, B) => `${B} gets your inner world (偏印): unusual ideas, long talks, quiet understanding.`],
  正印: ['A safe place', (A, B) => `${B} looks after you (正印): care, advice and the feeling of being backed.`],
};

/** Every meaningful link between the eight characters of two charts. */
export function chartLinks(a, b) {
  const out = [];
  for (const ka of KEYS) {
    const pa = a.pillars[ka];
    if (!pa) continue;
    for (const kb of KEYS) {
      const pb = b.pillars[kb];
      if (!pb) continue;
      if (pairIn(STEM_COMBO, pa.stem, pb.stem)) out.push({ a: ka, b: kb, part: 'stem', kind: 'stemCombo', chars: `${pa.stem} ${pb.stem}` });
      else if (pairIn(STEM_CLASH, pa.stem, pb.stem)) out.push({ a: ka, b: kb, part: 'stem', kind: 'stemClash', chars: `${pa.stem} ${pb.stem}` });
      const rel = branchRelations(BRANCHES.indexOf(pa.branch), BRANCHES.indexOf(pb.branch));
      const kind = ['six', 'trine', 'clash', 'punish', 'harm'].find((k) => rel.includes(k));
      if (kind) out.push({ a: ka, b: kb, part: 'branch', kind, chars: `${pa.branch} ${pb.branch}` });
    }
  }
  return out.map((l) => ({ ...l, ...LINK[l.kind] }));
}

/**
 * The deep dive. `a` and `b` are { name, chart, sex? } (sex 'm' or 'f', needed for timing only).
 */
export function deepDive(a, b, now = new Date()) {
  const [A, B] = [a.name, b.name];
  const base = compareCharts(a, b);
  const links = chartLinks(a.chart, b.chart);
  const da = a.chart.dayMaster;
  const db = b.chart.dayMaster;
  const godAB = tenGod(da.stem, db.stem); // B for A
  const godBA = tenGod(db.stem, da.stem); // A for B

  const good = links.filter((l) => l.good).length;
  const bad = links.filter((l) => !l.good).length;
  const dmCombo = pairIn(STEM_COMBO, da.stem, db.stem);
  const pull = ['偏財', '正財', '七殺', '正官'];
  const attraction = clamp(2 + (dmCombo ? 2 : 0) + links.filter((l) => l.kind === 'stemCombo' || l.kind === 'six').length * 0.7 + (pull.includes(godAB) ? 0.5 : 0) + (pull.includes(godBA) ? 0.5 : 0));
  const understanding = clamp(da.element === db.element ? 4 : base.dayMasters.title.includes('feeds') || dmCombo ? 4.5 : 2.5);
  const dayRel = branchRelations(BRANCHES.indexOf(a.chart.pillars.day.branch), BRANCHES.indexOf(b.chart.pillars.day.branch));
  const daily = clamp(3 + (dayRel.includes('six') || dayRel.includes('trine') ? 1.5 : 0) - (dayRel.includes('clash') ? 2 : 0) - (dayRel.includes('harm') || dayRel.includes('punish') ? 1 : 0) + (good - bad) * 0.25);
  const fa = favourable(a.chart);
  const fb = favourable(b.chart);
  const share = (f, c) => (c.elements.counts[f.primary] + c.elements.counts[f.secondary]) / c.elements.total;
  const balance = clamp(1 + (share(fa, b.chart) + share(fb, a.chart)) * 4);

  let timing = null;
  if (a.sex && b.sex) {
    const la = luckPillars(a.chart, a.sex, now);
    const lb = luckPillars(b.chart, b.sex, now);
    const ta = la.current?.tone ?? 2;
    const tb = lb.current?.tone ?? 2;
    timing = {
      score: clamp((ta + tb) / 1.6),
      a: la.decades.map(({ pillar, from, to, title, tone, now: n }) => ({ pillar, from, to, title, tone, now: n })),
      b: lb.decades.map(({ pillar, from, to, title, tone, now: n }) => ({ pillar, from, to, title, tone, now: n })),
      text: ta >= 3 && tb >= 3
        ? `You are both in supportive decades right now (${A}: ${la.current.title.toLowerCase()}; ${B}: ${lb.current.title.toLowerCase()}). A good stretch for shared plans.`
        : ta >= 3 || tb >= 3
          ? `${ta >= 3 ? A : B} is in a supportive decade, ${ta >= 3 ? B : A} in a more demanding one. The stronger side carries a bit more for now.`
          : 'You are both in demanding decades. Be patient with each other: it is the decade, not the relationship.',
    };
  }

  const areas = [
    { key: 'attraction', label: 'ATTRACTION', score: attraction, text: dmCombo ? `Your Day Masters ${da.stem} and ${db.stem} combine (合): the classic sign of a strong pull.` : `${good} links of harmony between your two charts${pull.includes(godAB) || pull.includes(godBA) ? ', and a Day Master that reads as a partner star (財 or 官) for the other' : ''}.` },
    { key: 'understanding', label: 'UNDERSTANDING', score: understanding, text: base.dayMasters.text },
    { key: 'daily', label: 'DAILY LIFE', score: daily, text: base.note },
    { key: 'balance', label: 'BALANCE', score: balance, text: base.elements.text },
    ...(timing ? [{ key: 'timing', label: 'TIMING', score: timing.score, text: timing.text }] : []),
  ];

  const linkText = (l) => ({
    who: `${A}'s ${l.a} · ${B}'s ${l.b}`,
    text: `${l.good ? 'Ease' : 'Friction'} around ${l.a === l.b ? AREA[l.a] : `${AREA[l.a]} (${A}) and ${AREA[l.b]} (${B})`}.`,
  });

  return {
    ...base,
    roles: {
      ab: { tenGod: godAB, title: ROLE[godAB][0], text: ROLE[godAB][1](A, B) },
      ba: { tenGod: godBA, title: ROLE[godBA][0], text: ROLE[godBA][1](B, A) },
    },
    areas,
    links: links.map((l) => ({ ...l, ...linkText(l) })),
    pillarsA: Object.fromEntries(KEYS.map((k) => [k, a.chart.pillars[k]?.ganZhi || null])),
    pillarsB: Object.fromEntries(KEYS.map((k) => [k, b.chart.pillars[k]?.ganZhi || null])),
    elementsA: a.chart.elements.counts,
    elementsB: b.chart.elements.counts,
    favA: fa.primary,
    favB: fb.primary,
    palace: `${A}'s day branch ${a.chart.pillars.day.branch} (${cap(BRANCH_INFO[a.chart.pillars.day.branch].animal)}) and ${B}'s ${b.chart.pillars.day.branch} (${cap(BRANCH_INFO[b.chart.pillars.day.branch].animal)}) sit in each chart's "partner palace" (夫妻宮), the seat of your closest relationship, whoever it is with. ${base.note}`,
    timing,
    elNames: EL_NAME,
  };
}
