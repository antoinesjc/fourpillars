// Draws the paper-cut art (art.mjs) in the five element colours and saves WebP files to public/img/papercut/.
// Run: node tools/papercut/build.mjs   (needs Playwright's Chromium; the site itself does not)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { make } from './art.mjs';

const { chromium } = createRequire('/')('playwright');
const OUT = new URL('../../public/img/papercut/', import.meta.url).pathname;

const base = { K: '#17191C', C: '#FFF8EA' };
const EL = {
  wood: { ...base, R: '#2F8F5B', D: '#1C5E3B', G: '#F0B53A' },
  fire: { ...base, R: '#DB472E', D: '#9C2818', G: '#F0B53A' },
  earth: { ...base, R: '#D98E2B', D: '#8F5712', G: '#F8D987' },
  metal: { ...base, R: '#8A959E', D: '#59646D', G: '#F0B53A' },
  water: { ...base, R: '#2F6FB0', D: '#1B4575', G: '#F0B53A' },
};
const gold = { ...EL.earth, R: '#F0B53A', D: '#B87A1B', G: '#D98E2B' };

// file name: [drawing, colours, width in px (about twice the size it shows at)]
const FILES = {
  tiger: ['tiger', EL.wood, 1240],
  hills: ['hills', EL.water, 2400],
  'pillar-earth': ['pillar', gold, 280],
  'pillar-fire': ['pillar', EL.fire, 280],
  'pillar-water': ['pillar', EL.water, 280],
  lantern: ['lantern', EL.fire, 200],
  coin: ['coin', EL.fire, 200],
  mandarin: ['mandarin', EL.fire, 200],
  cloud: ['cloud', EL.water, 540],
  carp: ['carp', { ...EL.water, R: '#DB472E' }, 760],
  wood: ['wood', EL.wood, 340],
  fire: ['fire', EL.fire, 340],
  earth: ['earth', EL.earth, 340],
  metal: ['metal', { ...EL.metal, R: '#59646D', G: '#A9B3BA' }, 340],
  water: ['water', { ...EL.water, G: '#BFD9EE' }, 340],
  rat: ['z-rat', { ...EL.water, K: '#1B4575' }, 400],
  ox: ['z-ox', EL.earth, 400],
  'tiger-head': ['z-tiger', EL.wood, 400],
  rabbit: ['z-rabbit', { ...EL.wood, R: '#E58F7B', C: '#FFFFFF' }, 400],
  dragon: ['z-dragon', EL.earth, 400],
  snake: ['z-snake', EL.fire, 400],
  horse: ['z-horse', EL.fire, 400],
  goat: ['z-goat', { ...EL.earth, G: '#D98E2B', D: '#8F5712' }, 400],
  monkey: ['z-monkey', EL.metal, 400],
  rooster: ['z-rooster', { ...EL.metal, R: '#DB472E', C: '#FFFFFF' }, 400],
  dog: ['z-dog', { ...EL.earth, R: '#DB472E', G: '#D98E2B' }, 400],
  pig: ['z-pig', EL.water, 400],
};

const browser = await chromium.launch();
const page = await browser.newPage();
fs.mkdirSync(OUT, { recursive: true });
for (const [file, [drawing, colours, width]] of Object.entries(FILES)) {
  const [w, h, shapes, rough] = make(colours)[drawing];
  const wide = drawing === 'hills';
  const m = wide ? 0 : 12; // room for the rough edges
  const W = w + 2 * m, H = h + 2 * m, height = Math.round((width * H) / W);
  // The hills run past the picture on every side, so their own edges never show.
  const body = wide ? `<g transform="translate(-40,0) scale(1.05,1.06)">${shapes}</g>` : shapes;
  await page.setViewportSize({ width, height });
  await page.setContent(`<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" style="display:block" width="${width}" height="${height}" viewBox="${-m} ${-m} ${W} ${H}">
<filter id="cut" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="${rough >= 5 ? 0.035 : 0.06}" numOctaves="2" seed="${drawing.length + 3}"/><feDisplacementMap in="SourceGraphic" scale="${rough * 1.6}" xChannelSelector="R" yChannelSelector="G"/></filter>
<g filter="url(#cut)">${body}</g></svg>`);
  const png = (await page.screenshot({ omitBackground: true })).toString('base64');
  const webp = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/webp', 0.88).split(',')[1];
  }, png);
  fs.writeFileSync(`${OUT}${file}.webp`, Buffer.from(webp, 'base64'));
  console.log(file, width, height);
}
await browser.close();
