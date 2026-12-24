// The paper-cut merch's shared drawing helpers: colours, animals in ink greys, hand-cut edges.
// Used by merch.mjs (shop print files) and chart-assets.mjs (pieces made from a chart).
import { make } from './art.mjs';

export const INK = '#17191C', PAPER = '#F3F2EE', WHITE = '#FFFFFF', SUN = '#F6BFA6';
export const ELEMENT = { wood: '#2F8F5B', fire: '#DB472E', earth: '#E39A2D', metal: '#8A959E', water: '#2F6FB0' };
export const ANIMALS = { rat: ['鼠', 'water'], ox: ['牛', 'earth'], tiger: ['虎', 'wood'], rabbit: ['兔', 'wood'], dragon: ['龍', 'earth'], snake: ['蛇', 'fire'], horse: ['馬', 'fire'], goat: ['羊', 'earth'], monkey: ['猴', 'metal'], rooster: ['雞', 'metal'], dog: ['狗', 'earth'], pig: ['豬', 'water'] };

export const base = { K: INK, C: WHITE };
export const ink = { ...base, R: '#8C8F92', D: '#55595F' };
export const colours = Object.fromEntries(Object.entries(ANIMALS).map(([a, [, el]]) => [a, { ...ink, G: el === 'metal' ? '#F0B53A' : ELEMENT[el] }]));
Object.assign(colours.rat, { K: '#3A3D42' });
Object.assign(colours.rabbit, { R: '#A9ACAE' });
Object.assign(colours.snake, { R: ELEMENT.fire, G: '#8C8F92', C: ELEMENT.fire });
Object.assign(colours.goat, { R: ELEMENT.earth, G: '#8C8F92' });
Object.assign(colours.rooster, { R: ELEMENT.fire, G: '#8C8F92' });
Object.assign(colours.dog, { R: ELEMENT.earth, G: '#A9ACAE' });
// On black cloth, big ink shapes (manes, ears, a muzzle) would disappear: they turn dark grey.
// Small ones (stripes, pupils) stay ink, so the cloth shows through them.
export const ON_BLACK = { rat: '#6A6E74', ox: '#4B4F55', dragon: '#4B4F55', horse: '#4B4F55', dog: '#4B4F55' };
export const BIG = { ox: ['M100 128C130'], dragon: ['M58 70C30'], horse: ['M92 14C122', 'M76 42C70'], dog: ['M74 38C44'] };

let n = 0;
export const roughen = (inner, x, y, w, h, amount, freq, seed) => {
  const id = `f${++n}`;
  return `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${amount}" xChannelSelector="R" yChannelSelector="G"/></filter><g filter="url(#${id})">${inner}</g>`;
};
// One drawing from art.mjs, centred on cx,cy at width w.
export const art = (name, palette, cx, cy, w, edit = (s) => s) => {
  const [aw, ah, shapes, rough] = make(palette)[name];
  return `<g transform="translate(${cx} ${cy}) scale(${w / aw}) translate(${-aw / 2} ${-ah / 2})">${roughen(edit(shapes), -40, -40, aw + 80, ah + 80, rough * 1.6, rough >= 5 ? 0.035 : 0.06, name.length + 3)}</g>`;
};
export const zh = (c, cx, cy, em, fill) => roughen(`<text x="${cx}" y="${cy + em * 0.36}" font-family="Dela" font-size="${em}" text-anchor="middle" fill="${fill}">${c}</text>`, cx - em, cy - em, em * 2, em * 2, em * 0.015, 8 / em, 5);
export const cloud = (cx, cy, w, G = '#DDDCD8', D = '#B4B5B4') => art('cloud', { ...base, G, D }, cx, cy, w);
export const sun = (cx, cy, w) => art('sun', { ...base, G: SUN }, cx, cy, w);
export const hills = (W, H, h) => {
  const layer = (name, palette, lh, dy) => `<g transform="translate(${-W * 0.03} ${H - lh + dy}) scale(${(W * 1.06) / 1600} ${(lh * 1.06) / 300})">${make({ ...base, ...palette })[name][2]}</g>`;
  return roughen(`${layer('hills-back', { D: '#C9C9C6' }, h, -h * 0.22)}<rect x="${-W * 0.03}" y="${H - h * 0.25}" width="${W * 1.06}" height="${h * 0.4}" fill="#C9C9C6"/>${layer('hills-front', { R: '#8C8F92', G: '#D9D8D4' }, h * 0.8, 0)}`, -60, H - h * 1.6, W + 120, h * 1.7 + 60, h * 0.03, 14 / h, 4);
};
// The Four Pillars mark, all in one colour, as in the site header.
export const mark = (cx, y, h, fill) => {
  const k = h / 86, text = h * 6.9, x = cx - (79 * k + h * 0.4 + text) / 2;
  const bars = [[0, 25, 61], [22, 1, 85], [44, 44, 42], [66, 13, 73]];
  return `<g transform="translate(${x} ${y}) scale(${k})">${bars.map(([bx, by, bh]) => `<rect x="${bx}" y="${by}" width="13" height="${bh}" fill="${fill}"/>`).join('')}</g><text x="${x + 79 * k + h * 0.4}" y="${y + h * 0.79}" font-family="Archivo" font-weight="800" font-stretch="125%" font-size="${h * 0.8}" textLength="${text}" fill="${fill}">FOUR PILLARS</text>`;
};
// An animal in its merch greys; on black cloth its big ink shapes turn dark grey.
export const animalArt = (a, cx, cy, w, black = false) => {
  const palette = { ...colours[a] };
  if (black && a === 'rat') palette.K = ON_BLACK.rat;
  const edit = black ? (s) => (BIG[a] || []).reduce((t, d) => t.replaceAll(new RegExp(`(d="${d}[^"]*" fill=")${INK}`, 'g'), `$1${ON_BLACK[a]}`), s) : undefined;
  return art(`z-${a}`, palette, cx, cy, w, edit);
};
