// The Chinese saying that represents a chart: account holders only (/account).
//
// Picked by rule, no AI: the ten Day Masters each have two sayings, one for a strong Day Master
// (plenty of support in the chart) and one for a gentle one. Strength is the same measure the lucky
// elements use (src/lucky.js). All are real, well-known sayings; `from` says where each comes from.
import { strength } from './lucky.js';

export const SAYINGS = {
  甲: {
    strong: {
      zh: ['頂天立地'], py: 'dǐng tiān lì dì', en: 'Head to the sky, feet on the ground',
      from: 'A set phrase for someone upright who answers to no one.',
      why: 'You are Yang Wood, the tall tree, and your chart gives you deep roots. You stand up straight when it would be easier to lean, and people feel steadier next to you.',
      carry: 'Say it when you are tempted to make yourself smaller.',
    },
    gentle: {
      zh: ['十年樹木', '百年樹人'], py: 'shí nián shù mù, bǎi nián shù rén', en: 'Ten years to grow a tree, a hundred to grow a person',
      from: 'From an idea in the Guanzi, an ancient book on government.',
      why: 'You are Yang Wood, the tall tree, in a chart that asks a lot of it. You grow slowly and for a long time. The years that felt like nothing was happening were putting down roots.',
      carry: 'Say it when you compare your year with someone else’s.',
    },
  },
  乙: {
    strong: {
      zh: ['野火燒不盡', '春風吹又生'], py: 'yě huǒ shāo bú jìn, chūn fēng chuī yòu shēng', en: 'Wildfire never burns it all; the spring wind brings it back',
      from: 'Bai Juyi, a Tang dynasty poet, writing about the grass on the plain.',
      why: 'You are Yin Wood, the vine and the grass, with plenty of life behind it. You can be cut right back and still return, often greener. People underestimate that about you.',
      carry: 'Say it in the first week after something ends.',
    },
    gentle: {
      zh: ['以柔克剛'], py: 'yǐ róu kè gāng', en: 'The soft overcomes the hard',
      from: 'A set phrase for a thought in the Daodejing.',
      why: 'You are Yin Wood, the climbing vine, with a light touch. You rarely win by pushing. You find the gap in the wall, and a season later the wall is yours.',
      carry: 'Say it before a conversation where everyone expects a fight.',
    },
  },
  丙: {
    strong: {
      zh: ['如日中天'], py: 'rú rì zhōng tiān', en: 'Like the sun at noon',
      from: 'A set phrase for someone at the height of their powers.',
      why: 'You are Yang Fire, the sun, and your chart feeds it well. When you walk in, the room gets warmer. You don’t have to try to be seen. What you choose to shine on matters more.',
      carry: 'Say it when you are about to apologise for taking up space.',
    },
    gentle: {
      zh: ['旭日東升'], py: 'xù rì dōng shēng', en: 'The morning sun rises in the east',
      from: 'A set phrase for new life and new energy.',
      why: 'You are Yang Fire, the sun, in its early light. Your warmth comes gradually, and it needs its nights. You start again better than almost anyone.',
      carry: 'Say it on the morning after a bad day.',
    },
  },
  丁: {
    strong: {
      zh: ['薪火相傳'], py: 'xīn huǒ xiāng chuán', en: 'The wood burns away, the flame is passed on',
      from: 'From an image in the Zhuangzi, a Daoist classic.',
      why: 'You are Yin Fire, the candle flame, with fuel to spare. What you know and love catches in other people. Long after the evening is over, they still carry something you lit.',
      carry: 'Say it when you wonder if what you do makes a difference.',
    },
    gentle: {
      zh: ['一燈能除', '千年暗'], py: 'yì dēng néng chú qiān nián àn', en: 'One lamp can end a thousand years of darkness',
      from: 'From the Platform Sutra, a classic of Chan (Zen) Buddhism.',
      why: 'You are Yin Fire, a small and steady flame. You don’t light up a stadium. You light the room one person is sitting in, and for them that is everything.',
      carry: 'Say it when your effort looks small next to the problem.',
    },
  },
  戊: {
    strong: {
      zh: ['穩如泰山'], py: 'wěn rú tài shān', en: 'Steady as Mount Tai',
      from: 'A set phrase. Mount Tai is the first of China’s five sacred mountains.',
      why: 'You are Yang Earth, the mountain, and your chart makes it a big one. Weather passes over you. People come to you to feel something that isn’t moving.',
      carry: 'Say it when everyone around you is in a hurry.',
    },
    gentle: {
      zh: ['積土成山'], py: 'jī tǔ chéng shān', en: 'Pile up earth, and it becomes a mountain',
      from: 'From the Xunzi, in a famous essay on learning.',
      why: 'You are Yang Earth, a mountain still being made. Your strength is in the adding up: one kept promise, one basket of earth, then another. Look back and there is a view.',
      carry: 'Say it when today’s part seems too small to bother with.',
    },
  },
  己: {
    strong: {
      zh: ['厚德載物'], py: 'hòu dé zài wù', en: 'Deep goodness can carry all things',
      from: 'From the Book of Changes, on the nature of earth.',
      why: 'You are Yin Earth, the fertile field, and yours is deep. You hold a lot for a lot of people, and things grow in your care. Remember that a field is allowed to rest.',
      carry: 'Say it when you are the one everyone leans on.',
    },
    gentle: {
      zh: ['一分耕耘', '一分收穫'], py: 'yì fēn gēng yún, yì fēn shōu huò', en: 'One part tilling, one part harvest',
      from: 'A farmers’ saying, heard in every Chinese classroom.',
      why: 'You are Yin Earth, the garden soil, best when it is tended. You don’t count on luck. What you have, you have because you turned up and worked the ground.',
      carry: 'Say it when someone calls you lucky.',
    },
  },
  庚: {
    strong: {
      zh: ['千錘百鍊'], py: 'qiān chuí bǎi liàn', en: 'A thousand hammer blows, a hundred firings',
      from: 'A set phrase from the forge, now used for skill and character.',
      why: 'You are Yang Metal, raw iron and the blade, with real weight to it. Pressure has never been wasted on you. It is how you got your shape.',
      carry: 'Say it in the middle of the hard part.',
    },
    gentle: {
      zh: ['寶劍鋒從', '磨礪出'], py: 'bǎo jiàn fēng cóng mó lì chū', en: 'A fine sword gets its edge from the whetstone',
      from: 'A proverb. Its other half: plum blossom gets its scent from the bitter cold.',
      why: 'You are Yang Metal, a blade that gets sharper with use. You may not feel strong. But look at what you can cut through now that you couldn’t five years ago.',
      carry: 'Say it when practice is boring.',
    },
  },
  辛: {
    strong: {
      zh: ['真金不怕火煉'], py: 'zhēn jīn bú pà huǒ liàn', en: 'Real gold isn’t afraid of the fire',
      from: 'A folk saying about being tested.',
      why: 'You are Yin Metal, the precious kind, and there is plenty of it. You look refined, and people miss how tough that is. Tests don’t change what you are. They show it.',
      carry: 'Say it when someone doubts you.',
    },
    gentle: {
      zh: ['玉不琢', '不成器'], py: 'yù bù zhuó, bù chéng qì', en: 'Jade that isn’t carved never becomes a vessel',
      from: 'From the Book of Rites, on education.',
      why: 'You are Yin Metal, the jewel, still being worked. You notice every flaw, your own first. This saying is kinder than you are: the cutting is not a punishment, it is how the shape comes out.',
      carry: 'Say it after criticism that stung because it was fair.',
    },
  },
  壬: {
    strong: {
      zh: ['海納百川'], py: 'hǎi nà bǎi chuān', en: 'The sea takes in a hundred rivers',
      from: 'A set phrase. Its partner line: having room is what makes it great.',
      why: 'You are Yang Water, the ocean, and yours is wide. You have room for people and ideas that don’t agree with each other. You are big enough to let them all arrive.',
      carry: 'Say it when somebody is hard to understand.',
    },
    gentle: {
      zh: ['細水長流'], py: 'xì shuǐ cháng liú', en: 'A thin stream flows a long way',
      from: 'A folk saying about making things last: money, energy, love.',
      why: 'You are Yang Water, a river more than a flood. You go further than the ones who rushed past you, because you never tried to give everything on the first day.',
      carry: 'Say it before you promise too much.',
    },
  },
  癸: {
    strong: {
      zh: ['上善若水'], py: 'shàng shàn ruò shuǐ', en: 'The highest good is like water',
      from: 'From the Daodejing, chapter 8.',
      why: 'You are Yin Water, the rain and the dew, with a deep supply. Water helps everything and competes with nothing, and it goes to the low places others avoid. That is your kind of strength.',
      carry: 'Say it when you could win, and it isn’t worth it.',
    },
    gentle: {
      zh: ['潤物細無聲'], py: 'rùn wù xì wú shēng', en: 'It waters all things, softly, without a sound',
      from: 'Du Fu, a Tang dynasty poet, on rain on a spring night.',
      why: 'You are Yin Water, the light rain. You do your good quietly, often at night, often unnoticed. In the morning everything is a little greener, and somebody wonders why.',
      carry: 'Say it when nobody thanked you.',
    },
  },
};

/** The saying for a chart: { zh, py, en, from, why, carry, stem, strong }. */
export function sayingFor(chart) {
  const { stem } = chart.dayMaster;
  const { strong } = strength(chart);
  return { ...SAYINGS[stem][strong ? 'strong' : 'gentle'], stem, strong };
}
