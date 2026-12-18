// Static interpretation text for the free reading.
// Written for Four Pillars from widely published, traditional BaZi associations
// (Day Master images, five-phase correspondences, branch harmonies and clashes).
// No AI and no per-user generation: every reading is assembled from these blocks.

export const DAY_MASTERS = {
  甲: {
    name: 'Yang Wood', image: 'The tall tree',
    essence: 'You grow straight toward the light. Like an old tree, you are steady, principled and quietly ambitious, and other people lean on you without always saying so.',
    strengths: ['Integrity that does not bend for convenience', 'Long-range vision and patience', 'A natural protector of people and projects'],
    watch: ['Stubbornness when a softer path would work', 'Carrying more than your share', 'Finding it hard to start over once rooted'],
    thrives: 'Room to grow, a clear direction, and work that will still matter in ten years.',
  },
  乙: {
    name: 'Yin Wood', image: 'The climbing vine',
    essence: 'You find a way. Like a vine or a flowering plant, you are adaptable, graceful and resourceful, and you reach your goals by weaving through obstacles rather than pushing them over.',
    strengths: ['Flexibility and social intelligence', 'A gift for networks and connection', 'Quiet persistence that outlasts force'],
    watch: ['Bending so far you lose your own shape', 'Depending on the right "trellis" to feel secure', 'Worry that hides behind charm'],
    thrives: 'Good people around you, beauty in your space, and freedom to take the winding route.',
  },
  丙: {
    name: 'Yang Fire', image: 'The sun',
    essence: 'You light up the room without trying. Like the sun, you are warm, generous and visible, and you shine on everyone more or less equally.',
    strengths: ['Optimism that lifts others', 'Openness, honesty and big-heartedness', 'Natural presence on a stage or in a team'],
    watch: ['Burning out by giving all day', 'Impatience with slow or quiet people', 'Promising more than one day can hold'],
    thrives: 'An audience, a cause, and enough rest to rise again tomorrow.',
  },
  丁: {
    name: 'Yin Fire', image: 'The candle flame',
    essence: 'You are the lamp in a dark room. Your light is focused rather than blazing: perceptive, thoughtful and quietly inspiring to the few who sit close to it.',
    strengths: ['Insight and emotional intelligence', 'Devotion to people and ideas you love', 'The ability to guide others one by one'],
    watch: ['Flickering moods when the wind changes', 'Overthinking in the small hours', 'Giving your warmth to people who do not tend it'],
    thrives: 'Calm surroundings, meaningful conversations, and something worth keeping alight.',
  },
  戊: {
    name: 'Yang Earth', image: 'The mountain',
    essence: 'You are the still point. Like a mountain, you are reliable, solid and slow to be moved, and people feel safe in your shadow.',
    strengths: ['Dependability and calm under pressure', 'Loyalty and a long memory for kindness', 'The capacity to hold a group together'],
    watch: ['Resisting change long after it is due', 'Keeping feelings behind a stone face', 'Inertia when you are unsure'],
    thrives: 'Stable ground, trusted people, and responsibilities you chose yourself.',
  },
  己: {
    name: 'Yin Earth', image: 'The garden soil',
    essence: 'You are fertile ground. Like cultivated soil, you are nurturing, practical and full of potential, and things grow when you tend them.',
    strengths: ['Care and patience with people and craft', 'Practical, detail-minded intelligence', 'Adaptability that keeps the peace'],
    watch: ['Absorbing everyone else’s worries', 'Overthinking small details', 'Saying yes when you need to rest'],
    thrives: 'Something to cultivate, appreciation for the quiet work, and a home that feels like yours.',
  },
  庚: {
    name: 'Yang Metal', image: 'The sword',
    essence: 'You cut through. Like raw ore or a forged blade, you are decisive, direct and strong-willed, and you are at your best when life tests you.',
    strengths: ['Courage and a sense of justice', 'Clear decisions in a crisis', 'Loyalty to people who earn it'],
    watch: ['Bluntness that wounds more than you mean', 'Seeing every problem as a fight', 'Refusing help until it is too late'],
    thrives: 'A worthy challenge, fair rules, and people who can take honesty.',
  },
  辛: {
    name: 'Yin Metal', image: 'The jewel',
    essence: 'You are refined. Like a gem or fine jewellery, you are precise, elegant and sensitive to quality, and you notice what others miss.',
    strengths: ['Taste, polish and high standards', 'Sharp perception and wit', 'Resilience: gems are made under pressure'],
    watch: ['Perfectionism and sensitivity to criticism', 'Needing to be seen and valued', 'Hiding hurt behind composure'],
    thrives: 'Beautiful work, recognition for your detail, and people who handle you with care.',
  },
  壬: {
    name: 'Yang Water', image: 'The great river',
    essence: 'You move and you carry. Like a great river or the open sea, you are curious, resourceful and restless, with a mind that never quite stops flowing.',
    strengths: ['Intelligence and quick adaptability', 'A love of ideas, travel and freedom', 'The power to carry others along'],
    watch: ['Restlessness that skips the deep work', 'Overwhelming people without noticing', 'Promising freedom and then needing it back'],
    thrives: 'Space to roam, new things to learn, and a few banks that give you shape.',
  },
  癸: {
    name: 'Yin Water', image: 'The rain',
    essence: 'You seep in. Like mist, dew or soft rain, you are intuitive, gentle and quietly persuasive, and you change things slowly from the inside.',
    strengths: ['Deep intuition and imagination', 'Empathy that reads a room', 'Patience that wears away stone'],
    watch: ['Absorbing other people’s moods', 'Retreating into your own inner world', 'Self-doubt dressed as modesty'],
    thrives: 'Quiet time, creative outlets, and people who listen as well as you do.',
  },
};

export const ANIMALS = {
  rat: { name: 'Rat', char: '鼠', branch: '子', traits: 'quick-witted, resourceful and charming, always the first to spot an opportunity' },
  ox: { name: 'Ox', char: '牛', branch: '丑', traits: 'patient, dependable and strong, building things that last one steady step at a time' },
  tiger: { name: 'Tiger', char: '虎', branch: '寅', traits: 'brave, magnetic and independent, happiest when there is something worth fighting for' },
  rabbit: { name: 'Rabbit', char: '兔', branch: '卯', traits: 'gentle, refined and diplomatic, with a quiet instinct for peace and beauty' },
  dragon: { name: 'Dragon', char: '龍', branch: '辰', traits: 'bold, visionary and full of life, the only legendary creature in the twelve' },
  snake: { name: 'Snake', char: '蛇', branch: '巳', traits: 'wise, intuitive and composed, seeing far more than you choose to say' },
  horse: { name: 'Horse', char: '馬', branch: '午', traits: 'free-spirited, energetic and warm, always moving toward the horizon' },
  goat: { name: 'Goat', char: '羊', branch: '未', traits: 'kind, artistic and calm, with a gift for making places feel like home' },
  monkey: { name: 'Monkey', char: '猴', branch: '申', traits: 'clever, playful and inventive, a problem-solver who keeps life interesting' },
  rooster: { name: 'Rooster', char: '雞', branch: '酉', traits: 'observant, hard-working and honest, with high standards and a sharp eye' },
  dog: { name: 'Dog', char: '狗', branch: '戌', traits: 'loyal, fair and protective, the friend who shows up when it counts' },
  pig: { name: 'Pig', char: '豬', branch: '亥', traits: 'generous, sincere and easy-going, with a big appetite for life’s pleasures' },
};

export const ELEMENT_INFO = {
  wood: {
    name: 'Wood', char: '木', season: 'spring', direction: 'east', colour: 'green',
    keywords: 'growth, vision, kindness',
    strong: 'Wood leads your chart: you are driven to grow, plan and build, and you feel most alive when something is unfolding. Watch for impatience and for taking on too many projects at once.',
    weak: 'Wood is the quietest element in your chart. Growth may feel like something you have to choose on purpose. Time outdoors, plants, mornings and new beginnings can feel especially good.',
  },
  fire: {
    name: 'Fire', char: '火', season: 'summer', direction: 'south', colour: 'red',
    keywords: 'warmth, expression, joy',
    strong: 'Fire leads your chart: you are expressive, passionate and visible, and you light up the people around you. Watch for burning hot then cold, and give yourself time to cool down.',
    weak: 'Fire is the quietest element in your chart. Joy and self-expression may need inviting in. Sunlight, warm colours, music and friends who make you laugh can feel especially good.',
  },
  earth: {
    name: 'Earth', char: '土', season: 'the turn of each season', direction: 'centre', colour: 'yellow and ochre',
    keywords: 'stability, care, trust',
    strong: 'Earth leads your chart: you are grounded, loyal and dependable, the centre others gather around. Watch for worry, heaviness and resisting change.',
    weak: 'Earth is the quietest element in your chart. Feeling settled may take conscious effort. Routines, home cooking, pottery, gardening and steady people can feel especially good.',
  },
  metal: {
    name: 'Metal', char: '金', season: 'autumn', direction: 'west', colour: 'white and silver',
    keywords: 'clarity, structure, courage',
    strong: 'Metal leads your chart: you are clear, disciplined and principled, with a sharp sense of right and wrong. Watch for rigidity and for being harder on yourself than anyone else is.',
    weak: 'Metal is the quietest element in your chart. Boundaries and structure may not come naturally. Decluttering, clear plans, crisp mornings and letting go can feel especially good.',
  },
  water: {
    name: 'Water', char: '水', season: 'winter', direction: 'north', colour: 'black and deep blue',
    keywords: 'wisdom, intuition, flow',
    strong: 'Water leads your chart: you are thoughtful, intuitive and adaptable, with a deep inner life. Watch for overthinking and for drifting without direction.',
    weak: 'Water is the quietest element in your chart. Stillness and reflection may need making room for. Rest, the sea, journaling and slow evenings can feel especially good.',
  },
};

export const TEN_GOD_MEANING = {
  比肩: 'independence, peers and self-reliance',
  劫財: 'competition, boldness and shared resources',
  食神: 'creativity, enjoyment and gentle self-expression',
  傷官: 'talent, rebellion and expression that breaks rules',
  偏財: 'opportunity, networks and windfall wealth',
  正財: 'steady income, diligence and responsibility',
  七殺: 'pressure, ambition and the drive to conquer',
  正官: 'status, discipline and doing things properly',
  偏印: 'unusual knowledge, intuition and solitude',
  正印: 'support, learning and being cared for',
};

export const PILLAR_MEANING = {
  year: 'Your roots: ancestry, early childhood and the world you arrived in.',
  month: 'Your season: upbringing, career environment and how you grow.',
  day: 'You and your closest partnership. The top character is your Day Master.',
  hour: 'Your inner world: hopes, children and later life.',
};

// Branch relationships used for the year-ahead note.
const SIX_HARMONY = { 子: '丑', 丑: '子', 寅: '亥', 亥: '寅', 卯: '戌', 戌: '卯', 辰: '酉', 酉: '辰', 巳: '申', 申: '巳', 午: '未', 未: '午' };
const TRINES = [['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑']];
const CLASH = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
const HARM = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };

export function branchRelation(a, b) {
  if (a === b) return 'same';
  if (SIX_HARMONY[a] === b) return 'harmony';
  if (TRINES.some((t) => t.includes(a) && t.includes(b))) return 'trine';
  if (CLASH[a] === b) return 'clash';
  if (HARM[a] === b) return 'harm';
  return 'neutral';
}

export function bestMatches(branch) {
  const trine = TRINES.find((t) => t.includes(branch)).filter((x) => x !== branch);
  return { harmony: SIX_HARMONY[branch], trine, clash: CLASH[branch] };
}

// 2027 is 丁未, the Yin Fire Goat year. It starts at 立春, 4 February 2027.
export const YEAR_AHEAD = {
  year: 2027, ganZhi: '丁未', name: 'Fire Goat', starts: '4 February 2027 (立春, start of spring)',
  text: {
    same: 'It is your own year (本命年). Tradition says to move carefully, finish what you start, and wear a little red for protection.',
    harmony: 'The Goat is your secret friend (六合). Expect quiet support, good partnerships and help arriving from unexpected places.',
    trine: 'The Goat belongs to your triangle of affinity (三合). It is a natural year to build momentum and join forces with others.',
    clash: 'The Goat sits opposite your sign (沖). Change and movement are likely: a good year to travel or renovate, and to pause before big decisions.',
    harm: 'The Goat and your sign rub a little (害). Small misunderstandings are possible, so say what you mean and keep promises light.',
    neutral: 'The Goat and your sign get along easily. A calm, steady year to focus on what you care about.',
  },
};
