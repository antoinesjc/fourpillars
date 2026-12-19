// Life-area cards for the free reading: work, money, love, friends, learning,
// creativity and energy. Each card is read from one "family" of characters in the
// chart, measured against the Day Master (the classical Ten God groups), and
// written in plain words first. The BaZi term is kept as a small label only.
// Static text, no AI and no per-user generation.
import { BRANCH_INFO } from './bazi.js';
import { ELEMENT_INFO, ANIMALS, branchRelation } from './content.js';

const PRODUCES = { wood: 'fire', fire: 'earth', earth: 'metal', metal: 'water', water: 'wood' };
const CONTROLS = { wood: 'earth', earth: 'water', water: 'fire', fire: 'metal', metal: 'wood' };
const producedBy = (e) => Object.keys(PRODUCES).find((k) => PRODUCES[k] === e);
const controlledBy = (e) => Object.keys(CONTROLS).find((k) => CONTROLS[k] === e);

// The five families, from the Day Master's element.
export function families(dmElement) {
  return {
    peer: dmElement,                 // 比劫: friends, peers, self
    output: PRODUCES[dmElement],     // 食傷: what you make and express
    wealth: CONTROLS[dmElement],     // 財: money, what you manage
    power: controlledBy(dmElement),  // 官殺: work, rules, status
    resource: producedBy(dmElement), // 印: learning, support
  };
}

// 0 = missing, 1-2 = present, 3+ = strong.
const level = (n) => (n <= 0 ? 'none' : n >= 3 ? 'lots' : 'some');

const TEXT = {
  career: {
    title: 'Work & career', icon: '⚒', term: '官殺 the Authority stars', group: 'power',
    none: {
      head: 'You work best as your own boss',
      body: 'Your chart has little of the element that stands for bosses, rules and job titles. You tend to do better with freedom than with a strict ladder to climb: freelance work, your own projects or a flexible team.',
      tip: 'Set your own deadlines and write them down. Structure helps you most when you choose it.',
    },
    some: {
      head: 'Ambition with a healthy balance',
      body: 'The element that stands for duty and status is there in your chart. You can work inside a system and take responsibility without letting it run your whole life.',
      tip: 'Aim for roles with a clear title and clear limits, so you know when the work day ends.',
    },
    lots: {
      head: 'Driven, and under pressure',
      body: 'Your chart is full of the element that stands for authority and pressure. You take work seriously, rise to challenges and are often given responsibility early. The flip side is stress and a hard inner critic.',
      tip: 'Pick one area of life where nothing is expected of you, and protect it.',
    },
  },
  money: {
    title: 'Money', icon: '◆', term: '財 the Wealth stars', group: 'wealth',
    none: {
      head: 'Money follows meaning, not the other way round',
      body: 'Your chart has little of your money element. That does not mean you will be poor. It means money is rarely what drives you, so it pays to make saving automatic instead of relying on willpower.',
      tip: 'Set up one automatic transfer to savings on payday, and forget about it.',
    },
    some: {
      head: 'A steady hand with money',
      body: 'Your money element is there in a balanced amount. You can earn, manage and spend with balance, and you tend to see practical opportunities when they come.',
      tip: 'Keep one long-term goal on paper. You are good at reaching targets you can see.',
    },
    lots: {
      head: 'You see opportunities everywhere',
      body: 'Your money element is strong in your chart. You notice deals, side projects and ways to earn, and you like to be in control of resources. Watch for spreading yourself thin or chasing too many at once.',
      tip: 'Finish one money project before you start the next.',
    },
  },
  friends: {
    title: 'Friends & social life', icon: '☺', term: '比劫 the Peer stars', group: 'peer',
    none: {
      head: 'Independent, with a small circle',
      body: 'Your chart has few characters of your own element, so you rely on yourself more than on a crowd. You may prefer a handful of close friends to a big group.',
      tip: 'Say yes to one group plan a month, even a small one. It refills you more than you expect.',
    },
    some: {
      head: 'Good with people, good on your own',
      body: 'You have some characters of your own element: friends, siblings and colleagues are a real support, and you are still happy to make your own decisions.',
      tip: 'Team up for big goals. You keep going longer with a partner in crime.',
    },
    lots: {
      head: 'Your people are everything',
      body: 'Your own element appears many times in your chart. You are loyal, sociable and competitive, and you thrive in teams. Watch for lending money or energy you cannot spare.',
      tip: 'It is fine to say no to a friend. A good one will still be there.',
    },
  },
  learning: {
    title: 'Learning & support', icon: '✎', term: '印 the Resource stars', group: 'resource',
    none: {
      head: 'Self-taught and self-made',
      body: 'Your chart has little of the element that stands for teachers, mentors and being looked after. You often learn by doing, and you may have had to figure things out alone.',
      tip: 'Find one mentor or course this year. Asking for help is a skill, and you can learn it too.',
    },
    some: {
      head: 'A natural student',
      body: 'The element that stands for learning and support is there in your chart. Books, teachers and older friends tend to help you, and you take in new ideas easily.',
      tip: 'Keep a small notebook of what you learn. It turns reading into real progress.',
    },
    lots: {
      head: 'Deep thinker, well supported',
      body: 'Your chart is rich in the element of knowledge and care. You love to learn and people tend to look after you. Watch for thinking about something for too long instead of starting it.',
      tip: 'When you catch yourself researching, set a date to begin.',
    },
  },
  creativity: {
    title: 'Creativity & expression', icon: '✦', term: '食傷 the Output stars', group: 'output',
    none: {
      head: 'Your talents are hiding in plain sight',
      body: 'Your chart has little of the element that stands for what you make and say. You may keep your ideas to yourself or hold back from showing your work.',
      tip: 'Share one small thing you made this month: a photo, a meal, a sketch, a post.',
    },
    some: {
      head: 'A creative streak you can use',
      body: 'The element of self-expression is there in your chart. You have ideas, a style of your own, and the ability to turn them into something real.',
      tip: 'Give your hobby a regular slot in the week. Talent grows with a routine.',
    },
    lots: {
      head: 'Born to make and to speak up',
      body: 'Your chart is full of the element of expression. You are inventive, outspoken and quick to notice what could be better. Watch for being too blunt, or starting more projects than you finish.',
      tip: 'Before you speak your mind, ask yourself if you want to be right or to be heard.',
    },
  },
};

// Love: the day branch, under the Day Master, is the "partner palace" (夫妻宮).
// Neutral for any couple: no spouse-star rules that assume a man and a woman.
const LOVE_BY_RELATION = {
  peer: { head: 'You love as equals', body: 'Your partner palace holds your own element. You look for a partner who is also a best friend: someone on the same level, who shares your goals.', tip: 'Keep some things that are only yours. Equals still need their own space.' },
  resource: { head: 'You look for someone who looks after you', body: 'Your partner palace holds the element that supports you. You feel loved when you are cared for, encouraged and understood.', tip: 'Tell your partner what support looks like to you. They cannot guess.' },
  output: { head: 'You love by doing', body: 'Your partner palace holds the element you give out. You show love with time, food, ideas and care, and you enjoy a relationship that is playful and creative.', tip: 'Let someone do something for you, too.' },
  wealth: { head: 'Steady, practical love', body: 'Your partner palace holds the element you manage. You show love by providing, planning and keeping your promises, and you like a relationship with a clear shape.', tip: 'Plan the fun too: a date night counts as much as the rent.' },
  power: { head: 'Drawn to strong characters', body: 'Your partner palace holds the element that challenges you. You are attracted to people with drive and standards, and a partner often pushes you to grow.', tip: 'Strong partners need a strong voice back. Say what you want early.' },
};

// Energy: classical five-phase body links, used gently (traditional ideas, not medical advice).
const BODY = {
  wood: { parts: 'liver, eyes and muscles', boost: 'morning walks, stretching and green food' },
  fire: { parts: 'heart, circulation and sleep', boost: 'sunlight, laughter and an early night' },
  earth: { parts: 'stomach and digestion', boost: 'regular warm meals and a daily routine' },
  metal: { parts: 'lungs, breathing and skin', boost: 'fresh air, deep breaths and a tidy space' },
  water: { parts: 'kidneys, bones and rest', boost: 'water, warmth and real rest' },
};

export function lifeAreas(chart) {
  const dmEl = chart.dayMaster.element;
  const fam = families(dmEl);
  const { counts } = chart.elements;
  const countOf = (group) => counts[fam[group]] - (group === 'peer' ? 1 : 0);
  const el = (e) => ELEMENT_INFO[e].name;
  const why = (group, n) => {
    const name = el(fam[group]);
    const what = n === 0 ? `no ${name}` : `${n} ${name}`;
    return group === 'peer'
      ? `Your chart has ${what} besides your Day Master. Your own element stands for friends and peers.`
      : `Your chart has ${what}. For a ${el(dmEl)} Day Master, ${name} stands for ${GROUP_MEANS[group]}.`;
  };

  const cards = [];
  for (const key of ['career', 'money']) {
    const t = TEXT[key];
    const n = countOf(t.group);
    const lv = TEXT[key][level(n)];
    cards.push({ key, title: t.title, icon: t.icon, term: t.term, element: fam[t.group], level: level(n), ...lv, why: why(t.group, n) });
  }
  // The month pillar adds a line to the career card.
  const mg = chart.pillars.month.stemTenGod;
  if (mg) cards[0].extra = `The top of your month column, which BaZi links to your working life, is ${PLAIN_GOD[mg].name} energy: ${PLAIN_GOD[mg].work}`;

  cards.push(love(chart, fam));

  for (const key of ['friends', 'learning', 'creativity']) {
    const t = TEXT[key];
    const n = countOf(t.group);
    cards.push({ key, title: t.title, icon: t.icon, term: t.term, element: fam[t.group], level: level(n), ...t[level(n)], why: why(t.group, n) });
  }
  const yb = chart.pillars.year.branch;
  const friends = cards.find((c) => c.key === 'friends');
  friends.extra = `As a ${ANIMALS[chart.animal].name}, you tend to click with ${listAnimals(allies(yb))} people.`;

  cards.push(energy(chart));
  return cards;
}

const GROUP_MEANS = {
  power: 'bosses, rules and status',
  wealth: 'money and what you manage',
  resource: 'learning, mentors and support',
  output: 'creativity and self-expression',
};

function love(chart, fam) {
  const day = chart.pillars.day;
  const pe = day.branchInfo.element;
  const rel = Object.keys(fam).find((g) => fam[g] === pe);
  const t = LOVE_BY_RELATION[rel];
  const others = ['year', 'month', 'hour'].map((k) => chart.pillars[k]).filter(Boolean);
  const clash = others.some((p) => branchRelation(day.branch, p.branch) === 'clash');
  const harmony = others.some((p) => branchRelation(day.branch, p.branch) === 'harmony');
  let extra = null;
  if (clash) extra = 'Another part of your chart pulls against your partner palace. Relationships may come with distance, travel or big changes, so talk things through before you decide.';
  else if (harmony) extra = 'Another part of your chart is a natural match for your partner palace: once you commit, you tend to commit for good.';
  return {
    key: 'love', title: 'Love & relationships', icon: '♥', term: '夫妻宮 the partner palace',
    element: pe, level: rel, ...t, extra,
    why: `The character under your Day Master is ${day.branch} (${cap(day.branchInfo.animal)}, ${ELEMENT_INFO[pe].name}). BaZi calls this spot your partner palace.`,
  };
}

function energy(chart) {
  const { dominant, weakest, counts } = chart.elements;
  const hi = dominant[0];
  const lo = weakest.find((e) => e !== hi) || weakest[0];
  const balanced = counts[hi] - counts[lo] <= 1;
  return {
    key: 'energy', title: 'Health & energy', icon: '☯', term: '五行 the five elements', element: lo,
    level: balanced ? 'even' : 'uneven',
    head: balanced ? 'An even spread of energy' : `Lots of ${ELEMENT_INFO[hi].name}, little ${ELEMENT_INFO[lo].name}`,
    body: balanced
      ? 'No element runs away with your chart, which traditional Chinese medicine reads as a steady constitution. Keep it that way with routine more than big changes.'
      : `Chinese tradition links ${ELEMENT_INFO[hi].name} with the ${BODY[hi].parts}, and ${ELEMENT_INFO[lo].name} with the ${BODY[lo].parts}. With a lot of one and little of the other, these are the areas to look after first.`,
    tip: `Things that feed ${ELEMENT_INFO[lo].name}: ${BODY[lo].boost}.`,
    why: 'Read from your element balance below. These are traditional ideas, not medical advice.',
  };
}

// Plain names for the Ten Gods, used on the pillars and in the career line.
export const PLAIN_GOD = {
  比肩: { name: 'Friend', role: 'friends and peers', work: 'you do well alongside equals and on your own terms.' },
  劫財: { name: 'Rival', role: 'competition and teamwork', work: 'you are spurred on by competition and shared goals.' },
  食神: { name: 'Creator', role: 'enjoyment and talent', work: 'you shine where you can make things and enjoy the craft.' },
  傷官: { name: 'Performer', role: 'expression and rebellion', work: 'you shine in creative or outspoken roles, less so under strict rules.' },
  偏財: { name: 'Opportunity', role: 'deals and windfalls', work: 'you are good at spotting deals, sales and side projects.' },
  正財: { name: 'Steady income', role: 'earned money and diligence', work: 'you build careers by steady, reliable effort.' },
  七殺: { name: 'Challenger', role: 'pressure and ambition', work: 'you thrive under pressure and in tough, competitive fields.' },
  正官: { name: 'Authority', role: 'status and doing things properly', work: 'you suit structured places with clear rules and a ladder to climb.' },
  偏印: { name: 'Intuition', role: 'unusual knowledge and solitude', work: 'you do well in niche, research or behind-the-scenes work.' },
  正印: { name: 'Support', role: 'learning and being cared for', work: 'you suit teaching, caring and learning-heavy work.' },
};

const TRINES = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const SIX_HARMONY = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
function allies(branch) {
  return [SIX_HARMONY[branch], ...TRINES.find((t) => t.includes(branch)).filter((x) => x !== branch)]
    .map((b) => ANIMALS[BRANCH_INFO[b].animal].name);
}
const listAnimals = (a) => `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
