// Every piece in the shop, one per page (/shop/<slug>). Plain data: the shop's script (shop.js) draws from it
// and the Worker (src/shop/page.js) writes each page's title, description and share picture from it.
// A new listing also goes in public/sitemap.xml (a test checks).

// Each listing: a design (all twelve, one animal the buyer picks, one of the motifs, or the
// paper-cut line: 'paper' is one of its pieces, named in art, and 'paperanimal' an animal the buyer
// picks) on a product.
// demo/colour/cam choose the card photo.
export const LISTINGS = [
  { slug: 'paper-new-year-hoodie', design: 'paper', art: 'newyear', product: 'hoodie', zh: '丁未', title: 'Fire Goat hoodie', sub: 'Lunar New Year 2027, a goat of fire', colour: 'red' },
  { slug: 'paper-new-year-tee', design: 'paper', art: 'newyear', product: 'tee', zh: '三羊', title: 'Three Goats tee', sub: 'Lunar New Year 2027, 三羊開泰', colour: 'ivory' },
  { slug: 'paper-new-year-door-print', design: 'paper', art: 'newyear', product: 'door', zh: '福', title: 'Good Fortune door print', sub: '福, to hang either way up' },
  { slug: 'paper-new-year-mug', design: 'paper', art: 'newyear', product: 'mug', zh: '三羊', title: 'Three Goats mug', sub: 'Goats on both sides, on red' },
  { slug: 'paper-new-year-greeting-cards', design: 'paper', art: 'newyear', product: 'fivecards', zh: '賀年', title: 'New Year greeting cards', sub: 'Five designs, with envelopes' },
  { slug: 'paper-new-year-kids-tee', design: 'paper', art: 'newyear', product: 'kids', zh: '三羊', title: "Kids' Three Goats tee", sub: '三羊開泰, in red or white' },
  { slug: 'paper-new-year-baby-bodysuit', design: 'paper', art: 'newyear', product: 'baby', zh: '小羊', title: 'Little Goat baby bodysuit', sub: 'For babies of the Goat year' },
  { slug: 'paper-new-year-pillow', design: 'paper', art: 'newyear', product: 'pillow', zh: '福', title: 'Good Fortune pillow', sub: '福 in front, three goats behind' },
  { slug: 'paper-new-year-candle', design: 'paper', art: 'newyear', product: 'candle', zh: '大吉', title: 'Great Luck candle', sub: 'Cinnamon chai and orange peel' },
  { slug: 'paper-new-year-playing-cards', design: 'paper', art: 'newyear', product: 'deck', zh: '大吉', title: 'New Year playing cards', sub: 'A full deck, goats on the back' },
  { slug: 'paper-new-year-table-runner', design: 'paper', art: 'newyear', product: 'runner', zh: '三羊', title: 'New Year table runner', sub: 'Goats, lanterns and mandarins' },
  { slug: 'paper-new-year-stickers', design: 'paper', art: 'newyear', product: 'sticker', zh: '福', title: 'New Year sticker sheet', sub: 'Goats, 福, mandarins and lanterns' },
  { slug: 'paper-new-year-wrapping-paper', design: 'paper', art: 'newyear', product: 'wrap', zh: '大吉', title: 'New Year wrapping paper', sub: 'Leaping goats and mandarins' },
  { slug: 'paper-dragon-hoodie', design: 'paper', art: 'dragon', product: 'hoodie', zh: '龍', title: 'Paper-cut dragon hoodie', sub: 'Dragon and pale sun, in full colour', colour: 'black' },
  { slug: 'paper-animal-tee', design: 'paperanimal', product: 'tee', zh: '生肖', title: 'Paper-cut animal tee', sub: 'Choose your animal', demo: 'goat', colour: 'black' },
  { slug: 'paper-dragon-tee', design: 'paper', art: 'dragon', product: 'tee', zh: '龍', title: 'Paper-cut dragon tee', sub: 'Dragon and pale sun, in full colour', colour: 'ivory' },
  { slug: 'paper-dragon-print', design: 'paper', art: 'dragon', product: 'print', zh: '龍', title: 'Paper-cut dragon print', sub: 'Dragon over the hills' },
  { slug: 'paper-dragon-mug', design: 'paper', art: 'dragon', product: 'mug', zh: '龍', title: 'Paper-cut dragon mug', sub: 'A dragon on both sides' },
  { slug: 'paper-animal-tote', design: 'paperanimal', product: 'tote', zh: '生肖', title: 'Paper-cut animal tote', sub: 'Choose your animal', demo: 'tiger' },
  { slug: 'paper-animal-print', design: 'paperanimal', product: 'print', zh: '生肖', title: 'Paper-cut animal print', sub: 'Choose your animal', demo: 'horse' },
  { slug: 'paper-animal-mug', design: 'paperanimal', product: 'mug', zh: '生肖', title: 'Paper-cut animal mug', sub: 'Choose your animal', demo: 'rabbit' },
  { slug: 'paper-animal-crewneck', design: 'paperanimal', product: 'crew', zh: '生肖', title: 'Paper-cut animal crewneck', sub: 'Embroidered, choose your animal', demo: 'monkey', colour: 'sand' },
  { slug: 'paper-animal-cap', design: 'paperanimal', product: 'cap', zh: '生肖', title: 'Paper-cut animal cap', sub: 'Embroidered, choose your animal', demo: 'dragon', colour: 'black' },
  { slug: 'paper-animal-phone-case', design: 'paperanimal', product: 'phone', zh: '生肖', title: 'Paper-cut phone case', sub: 'Choose your animal', demo: 'tiger' },
  { slug: 'paper-animal-socks', design: 'paperanimal', product: 'socks', zh: '生肖', title: 'Paper-cut red socks', sub: 'Choose your animal', demo: 'goat' },
  { slug: 'paper-twelve-tee', design: 'paper', art: 'twelve', product: 'tee', zh: '十二', title: 'Paper-cut Twelve tee', sub: 'All twelve animals', colour: 'black' },
  { slug: 'paper-twelve-tote', design: 'paper', art: 'twelve', product: 'tote', zh: '十二', title: 'Paper-cut Twelve tote', sub: 'All twelve animals' },
  { slug: 'paper-twelve-print', design: 'paper', art: 'twelve', product: 'print', zh: '十二', title: 'Paper-cut Twelve print', sub: 'All twelve animals' },
  { slug: 'paper-twelve-stickers', design: 'paper', art: 'twelve', product: 'sticker', zh: '十二', title: 'Paper-cut sticker sheet', sub: 'All twelve animals' },
  { slug: 'paper-cloud-tee', design: 'paper', art: 'cloud', product: 'tee', zh: '祥雲', title: 'Paper-cut cloud tee', sub: 'Cloud and pale sun, no words', colour: 'black' },
  { slug: 'paper-cloud-tote', design: 'paper', art: 'cloud', product: 'tote', zh: '祥雲', title: 'Paper-cut cloud tote', sub: 'Cloud and pale sun, no words' },
  { slug: 'paper-gate-tee', design: 'paper', art: 'gate', product: 'tee', zh: '牌坊', title: 'Paper-cut gate tee', sub: 'Red temple gate, no words', colour: 'ivory' },
  { slug: 'paper-gate-hoodie', design: 'paper', art: 'gate', product: 'hoodie', zh: '牌坊', title: 'Paper-cut gate hoodie', sub: 'Red temple gate, no words', colour: 'black' },
  { slug: 'paper-lion-head-tee', design: 'paper', art: 'lionhead', product: 'tee', zh: '醒獅', title: 'Paper-cut lion head tee', sub: 'Lion-dance head, no words', colour: 'black' },
  { slug: 'paper-lion-head-hoodie', design: 'paper', art: 'lionhead', product: 'hoodie', zh: '醒獅', title: 'Paper-cut lion head hoodie', sub: 'Lion-dance head, no words', colour: 'sand' },
  { slug: 'paper-goat-new-year-cards', design: 'paperanimal', fixed: 'goat', product: 'card', zh: '丁未', title: 'Paper-cut Year of the Goat cards', sub: 'Ten cards for Lunar New Year 2027' },
  { slug: 'twelve-tote', design: 'twelve', product: 'tote', zh: '十二', title: 'The Twelve tote', sub: 'All twelve animals', cam: 'context-front' },
  { slug: 'zodiac-tote', design: 'animal', product: 'tote', zh: '生肖', title: 'Zodiac animal tote', sub: 'Choose your animal', demo: 'tiger', cam: 'lifestyle-front' },
  { slug: 'twelve-tee', design: 'twelve', product: 'tee', zh: '十二', title: 'The Twelve tee', sub: 'All twelve animals', cam: 'person-4-front' },
  { slug: 'zodiac-tee', design: 'animal', product: 'tee', zh: '生肖', title: 'Zodiac animal tee', sub: 'Choose your animal', demo: 'goat', colour: 'black', cam: 'front' },
  { slug: 'twelve-print', design: 'twelve', product: 'print', zh: '十二', title: 'The Twelve print', sub: 'All twelve animals', cam: 'context-5' },
  { slug: 'zodiac-print', design: 'animal', product: 'print', zh: '生肖', title: 'Zodiac animal print', sub: 'Choose your animal', demo: 'horse', cam: 'context-5' },
  { slug: 'zodiac-mug', design: 'animal', product: 'mug', zh: '生肖', title: 'Zodiac animal mug', sub: 'Choose your animal', demo: 'dragon', cam: 'right' },
  { slug: 'zodiac-crewneck', design: 'animal', product: 'crew', zh: '生肖', title: 'Embroidered crewneck', sub: 'Choose your animal', demo: 'rabbit', colour: 'sand', cam: 'person-1' },
  { slug: 'zodiac-cap', design: 'animal', product: 'cap', zh: '生肖', title: 'Embroidered cap', sub: 'Choose your animal', demo: 'dragon', colour: 'black', cam: 'person-1-front' },
  { slug: 'zodiac-phone-case', design: 'animal', product: 'phone', zh: '生肖', title: 'Zodiac phone case', sub: 'Choose your animal', demo: 'tiger', cam: 'context-1' },
  { slug: 'zodiac-socks', design: 'animal', product: 'socks', zh: '生肖', title: 'Red zodiac socks', sub: 'Choose your animal', demo: 'goat', cam: 'woman-right' },
  { slug: 'twelve-stickers', design: 'twelve', product: 'sticker', zh: '十二', title: 'The Twelve sticker sheet', sub: 'All twelve animals', cam: 'front' },
  { slug: 'cloud-tee', design: 'motif', motif: 'cloud', product: 'tee', zh: '祥雲', title: 'Pixel cloud tee', sub: 'Auspicious cloud, no words', colour: 'black' },
  { slug: 'cloud-tote', design: 'motif', motif: 'cloud', product: 'tote', zh: '祥雲', title: 'Pixel cloud tote', sub: 'Auspicious cloud, no words' },
  { slug: 'gate-tee', design: 'motif', motif: 'gate', product: 'tee', zh: '牌坊', title: 'Temple gate tee', sub: 'Pixel temple gate, no words', colour: 'black' },
  { slug: 'gate-hoodie', design: 'motif', motif: 'gate', product: 'hoodie', zh: '牌坊', title: 'Temple gate hoodie', sub: 'Pixel temple gate, no words', colour: 'black' },
  { slug: 'lion-head-tee', design: 'motif', motif: 'lionhead', product: 'tee', zh: '醒獅', title: 'Lion head tee', sub: 'Pixel lion-dance head, no words', colour: 'black' },
  { slug: 'lion-head-hoodie', design: 'motif', motif: 'lionhead', product: 'hoodie', zh: '醒獅', title: 'Lion head hoodie', sub: 'Pixel lion-dance head, no words', colour: 'black' },
  { slug: 'goat-new-year-cards', design: 'animal', fixed: 'goat', product: 'card', zh: '丁未', title: 'Year of the Goat cards', sub: 'Ten cards for Lunar New Year 2027', cam: 'set' },
];

// The browser-tab and search title. Animal pieces say "Chinese zodiac", the 2027 ones the festival.
export const pageTitle = (l) => {
  const words = l.art === 'newyear' ? 'Lunar New Year 2027' : /animal|twelve/.test(`${l.design} ${l.art}`) && l.product !== 'card' && !/zodiac/i.test(l.title) ? 'Chinese zodiac' : '';
  return `${l.title}${words && !l.title.includes(words) ? `, ${words}` : ''} · Four Pillars`;
};
export const picks = (l) => (l.design === 'animal' || l.design === 'paperanimal') && !l.fixed; // the buyer chooses the animal
export const designId = (l, animal) => (l.design === 'twelve' ? 'twelve' : l.design === 'paper' ? `paper-${l.art}` : l.design === 'paperanimal' ? `paperanimal-${l.fixed || animal || l.demo}` : l.design === 'motif' ? `motif-${l.motif}` : `animal-${l.fixed || animal || l.demo}`);
// Branded rice-paper photo of each piece in each colour (scripts/shop-scenes/build.py).
const SCENE_VERSION = 1;
export const scenePhoto = (design, product, colour) => `/merch/scene/v${SCENE_VERSION}/${design}/${product}-${colour}.jpg`;
