// The hero dragon's fixed pieces (head, legs, tail), drawn around the point where each joins the body.
// Classes: b body, d shade, m mane, g belly, h horns, k ink, c paper, r red. Colours are in css/papercut.css.
import { frame } from '../../public/js/dragon.js';

const leg = (cls) => [
  ['M-26 -6C-10 -22 24 -18 30 6C34 34 14 52 4 70C10 84 6 96 -4 104L-26 96C-22 82 -26 70 -20 56C-14 40 -30 20 -26 -6Z', cls],
  ['M-24 90C-40 90 -58 98 -66 114C-52 112 -46 114 -42 118C-50 126 -52 134 -50 144C-40 134 -32 130 -24 130C-24 140 -18 148 -8 154C-8 140 -4 132 2 126C10 128 18 134 24 142C26 124 16 106 0 98Z', 'k'],
  ['M24 10C40 14 50 26 52 42C38 38 28 34 22 30Z', 'm'],
];
const HEAD = [
  // mane
  ['M10 -78C46 -96 80 -92 112 -112C104 -78 84 -62 62 -52C94 -54 116 -46 144 -54C124 -22 96 -12 66 -14C92 -4 108 12 132 16C104 38 76 36 50 24C64 40 70 56 86 70C52 72 22 58 2 34L-40 -20Z', 'm'],
  // horns
  ['M-34 -84C-28 -118 -4 -142 40 -152C34 -146 30 -140 28 -134C48 -138 64 -134 78 -122C54 -122 30 -118 14 -108C2 -100 -6 -88 -8 -74Z', 'h'],
  ['M2 -130C-2 -146 -12 -156 -24 -162C-8 -166 12 -158 18 -140Z', 'h'],
  // lower jaw, mouth, tongue
  ['M-176 26C-150 44 -112 40 -84 16L-30 24C-36 54 -86 74 -134 68C-162 64 -184 48 -176 26Z', 'b'],
  ['M-190 -10L-60 -4L-52 24C-92 44 -140 46 -172 30Z', 'k'],
  ['M-84 22C-112 30 -136 22 -156 6C-164 2 -174 4 -180 10C-172 24 -158 34 -140 36C-116 40 -98 36 -84 22Z', 'r'],
  // skull and snout
  ['M-214 -28C-222 -54 -202 -72 -180 -66C-168 -76 -150 -74 -142 -62C-126 -62 -112 -68 -100 -80C-76 -104 -30 -104 2 -78C34 -52 40 -4 22 30C4 52 -26 50 -46 34C-62 20 -78 8 -104 4C-140 6 -168 4 -190 -4C-204 -8 -212 -16 -214 -28Z', 'b'],
  ['M-196 -6L-178 0L-186 20Z', 'c'], ['M-158 2L-142 3L-150 20Z', 'c'], ['M-122 3L-108 3L-114 16Z', 'c'], ['M-148 38L-134 40L-142 22Z', 'c'],
  ['M-202 -44C-196 -54 -182 -54 -178 -44C-184 -38 -196 -36 -202 -44Z', 'k'],
  ['M-196 -22C-160 -10 -120 -16 -92 -10C-120 2 -166 4 -196 -10Z', 'g'],
  // cheek
  ['M-46 -8C-26 -20 4 -14 8 10C6 30 -16 38 -30 26C-14 22 -10 10 -18 4C-28 -2 -38 -2 -46 -8Z', 'g'],
  // eye and brow
  ['M-104 -42C-92 -62 -62 -62 -48 -44C-62 -28 -92 -26 -104 -42Z', 'c'],
  ['M-86 -56C-74 -58 -66 -50 -68 -40C-70 -32 -82 -30 -88 -38C-92 -44 -92 -52 -86 -56Z', 'k'],
  ['M-116 -52C-104 -82 -64 -92 -26 -78C-34 -74 -38 -70 -40 -64C-64 -72 -92 -68 -116 -52Z', 'k'],
  // beard
  ['M-140 64C-146 84 -140 100 -152 118C-130 112 -120 100 -116 88C-112 102 -114 112 -120 126C-98 116 -88 96 -88 64Z', 'm'],
];
const WHISKER = 'M-196 -34C-236 -30 -262 0 -250 34C-244 54 -222 56 -216 42C-222 46 -232 44 -236 32C-244 8 -224 -16 -190 -22Z';
const TAIL = [['M-14 -10C10 -26 34 -22 52 -52C58 -26 50 -10 40 0C60 -6 76 -4 94 -20C90 8 70 22 48 24C58 32 62 42 78 48C50 60 18 48 -10 12Z', 'm']];

// rough: turns a smooth path into the wobbly hand-cut outline (done in the browser by build.mjs)
// f: where the body and pieces go; the homepage pose unless another is passed (merch-dragon.mjs)
export function dragonMarkup(rough, f = frame(0.4)) {
  const draw = (list) => list.map(([d, c]) => `<path class="${c}" d="${rough(d)}"/>`).join('');
  const g = (name, inner) => `<g data-p="${name}" transform="${f[name]}">${inner}</g>`;
  const p = (name, cls) => `<path data-p="${name}" class="${cls}" d="${f[name]}"/>`;
  return g('leg2', draw(leg('d'))) + g('leg4', draw(leg('d'))) + g('tail', draw(TAIL)) + p('fins', 'm') + p('body', 'b') + p('belly', 'g')
    + p('ribs', 'line') + p('scales', 'k') + g('leg1', draw(leg('b'))) + g('leg3', draw(leg('b')))
    + g('head', `<g transform="scale(.95)">${draw(HEAD)}<path class="g whisker" d="${rough(WHISKER)}"/></g>`);
}
