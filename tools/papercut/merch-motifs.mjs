// The temple gate and the lion-dance head as paper cuts, for the shop's motif pieces (merch.mjs).
// Each is 400 wide, symmetric, and drawn at cx,cy at width w. `black` swaps the ink parts that
// would vanish on black cloth for greys.
import { INK, PAPER, WHITE, SUN, ELEMENT, roughen } from './merch-art.mjs';
import { cut, strip, round, reseed } from '../sayings/cut.mjs';

const GOLD = '#F0B53A', RED = '#DB472E', DEEP = '#9C2818';
const both = (s) => `${s}<g transform="translate(400 0) scale(-1 1)">${s}</g>`;
const box = (x, y, w, h, fill) => cut(`${x},${y}! ${x + w},${y}! ${x + w},${y + h}! ${x},${y + h}!`, fill, { gap: 14, by: 1.6 });
const place = (shapes, h, cx, cy, w) => `<g transform="translate(${cx} ${cy}) scale(${w / 400}) translate(-200 ${-h / 2})">${roughen(shapes, -20, -20, 440, h + 40, 3, 0.05, 6)}</g>`;

export function gate(cx, cy, w, black = false) {
  reseed(11);
  const roof = black ? '#8C8F92' : INK, tile = black ? '#55595F' : '#8C8F92', stone = black ? '#B4B5B4' : '#A5A8AB', dark = '#55595F';
  const s = round(200, 158, 158, SUN)
    // steps
    + box(6, 338, 388, 16, dark) + box(26, 322, 348, 18, stone)
    // side bays, then the middle
    + both(box(46, 176, 20, 148, RED) + box(36, 300, 40, 26, dark) + box(40, 188, 100, 16, DEEP) + box(50, 214, 90, 10, GOLD)
      + [58, 84, 110].map((x) => box(x, 164, 14, 14, GOLD)).join('')
      + cut('2,122! 14,140 34,142 56,128! 66,118! 142,118! 142,166! 40,166 18,162 6,148', roof)
      + strip('72,122 142,122', stone, [9, 9])
      + [66, 86, 106, 126].map((x) => strip(`${x + 6},128 ${x},160`, tile, [5, 6])).join(''))
    + both(box(122, 122, 24, 202, RED) + box(110, 294, 48, 32, dark) + box(122, 280, 24, 10, GOLD)
      + round(134, 310, 9, stone))
    + box(114, 140, 172, 20, DEEP) + box(140, 172, 120, 11, GOLD)
    + both(cut('146,184! 172,184! 160,196 154,210 146,222!', DEEP)) // brackets under the beam
    + [150, 175, 200, 225, 250].map((x) => round(x, 150, 5, GOLD)).join('')
    + box(156, 92, 88, 42, GOLD) + box(164, 99, 72, 28, INK) // the name board, left blank
    + both(box(118, 96, 16, 18, GOLD) + box(138, 98, 12, 16, GOLD) + box(106, 112, 48, 10, DEEP))
    + cut('70,46! 82,68 104,70 128,50 146,30! 254,30! 272,50 296,70 318,68 330,46! 332,76 312,96 290,98! 110,98! 88,96 68,76', roof)
    + [128, 146, 164, 182, 200, 218, 236, 254, 272].map((x) => strip(`${200 + (x - 200) * 0.72},42 ${x},90`, tile, [5, 7])).join('')
    + strip('138,30 200,27 262,30', stone, [11, 11, 11])
    + both(cut('150,34! 140,30 128,18 132,4 144,2 142,14 152,20 158,32!', GOLD))
    + round(200, 18, 9, GOLD) + round(200, 5, 5, GOLD)
    // a lantern in the opening
    + strip('200,182 200,204', roof, [4, 4]) + box(187, 203, 26, 8, GOLD) + round(200, 229, 25, RED, 20) + strip('190,212 186,229 190,246', DEEP, [3, 3, 3]) + strip('210,212 214,229 210,246', DEEP, [3, 3, 3])
    + box(187, 247, 26, 8, GOLD) + strip('194,255 193,276', RED, [4, 4]) + strip('200,255 200,280', RED, [4, 4]) + strip('206,255 207,276', RED, [4, 4]);
  return place(s, 360, cx, cy, w);
}

export function lionHead(cx, cy, w, black = false) {
  reseed(23);
  const fur = WHITE, furShade = '#C9C9C6', line = black ? '#3A3D42' : INK;
  const tuft = (points, by = 0) => cut(points, by ? furShade : fur);
  const s = ''
    // fur behind the head
    + both(tuft('200,60! 160,52 120,58! 126,74! 88,76 58,100! 74,110! 40,132 24,170! 44,170! 24,204 26,244! 44,232! 40,272 60,306! 72,288! 88,326 120,346! 124,326! 160,350 200,352!', 1))
    // ears
    + both(cut('86,118! 58,84 22,78 4,96 14,128 48,146 78,144!', RED) + cut('76,120! 54,98 30,94 18,102 28,122 52,134 74,134!', fur) + cut('70,122! 54,108 36,106 44,120 56,128 70,130!', '#F6BFA6'))
    // beard
    + tuft('112,300! 100,330 112,366! 128,346! 138,384 156,396! 166,372! 182,398 200,408! 218,398 234,372! 244,396 262,384 272,346! 288,366 300,330 288,300!')
    + [150, 176, 200, 224, 250].map((x) => strip(`${x},330 ${200 + (x - 200) * 1.06},${372 - Math.abs(x - 200) * 0.3}`, furShade, [2, 6, 2])).join('')
    // the head
    + cut('200,56 252,60 298,88 322,134 324,186 336,226 320,268 280,292 200,300 120,292 80,268 64,226 76,186 78,134 102,88 148,60', RED)
    // mouth: dark inside, tongue, teeth, then the lip fur
    + cut('96,250! 130,244 200,240 270,244 304,250! 298,292 268,322 200,332 132,322 102,292', black ? '#55170D' : INK)
    + cut('150,306 170,284 200,290 230,284 250,306 234,324 200,328 166,324', '#E9705A') + strip('200,294 200,320', DEEP, [3, 3])
    + both(cut('118,254! 134,254! 132,276 122,270', WHITE) + box(150, 250, 20, 15, WHITE) + box(175, 250, 20, 16, WHITE))
    + both(tuft('200,226! 160,222 116,218 84,236 72,262! 92,256! 88,276! 108,264! 112,278! 128,262! 140,270! 152,258! 170,266! 180,256! 200,262!'))
    + both(strip('184,240 148,236 108,240', furShade, [2, 5, 2]))
    // cheeks
    + both(round(98, 206, 20, GOLD) + round(98, 206, 12, RED) + round(98, 206, 5, GOLD))
    // eyes
    + both(round(142, 162, 37, GOLD) + round(142, 163, 30, WHITE) + round(146, 167, 18, INK) + round(152, 160, 6, WHITE)
      + cut('106,150! 118,128 142,120 166,128 178,152! 160,142 142,138 124,142', ELEMENT.wood) + strip('110,146 126,132 142,128 158,132 174,146', '#1C5E3B', [2, 4, 4, 4, 2]))
    // brows
    + both(tuft('184,128! 172,108 146,98 116,104! 122,110! 100,112 86,130! 98,130! 90,146 96,156! 110,136 142,118 170,126'))
    // nose
    + cut('200,176 218,182 226,200 246,206 250,222 234,234 200,236 166,234 150,222 154,206 174,200 182,182', ELEMENT.wood)
    + both(round(174, 220, 8, INK)) + strip('184,194 200,190 216,194', GOLD, [3, 6, 3])
    // forehead: mirror, flames, horn
    + both(cut('176,104! 160,92 154,74! 168,78 182,88!', GOLD) + cut('150,86! 134,82 120,70! 140,68 154,76!', GOLD))
    + cut('176,72! 180,44 192,22 202,2! 210,24 220,44 224,72! 200,80', ELEMENT.wood) + strip('186,60 200,55 214,60', GOLD, [5, 6, 5]) + strip('190,42 201,38 212,42', GOLD, [4, 5, 4])
    + round(200, 100, 27, GOLD) + round(200, 100, 19, '#E4E6E8') + cut('188,96 200,86 208,88 196,96 190,106', WHITE)
    // pompoms
    + both(strip('112,84 100,58 104,40', line === INK ? '#55595F' : '#8C8F92', [4, 4, 4]) + round(105, 34, 14, SUN) + round(102, 31, 7, '#FBE3D8'));
  return place(s, 410, cx, cy, w);
}
