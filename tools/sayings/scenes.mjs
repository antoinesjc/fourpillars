// The paper-cut pictures on /chinese-sayings, redrawn from Antoine's own pixel illustrations.
// Each is a small SVG that moves by itself (CSS inside the file). Built by tools/sayings/art.mjs.
import { at, cut, part, reseed, round, strip } from './cut.mjs';

const INK = '#17191C', COAL = '#2A2C30', DARK = '#5B5F65', GREY = '#8C8F92', MIST = '#B4B5B6', PALE = '#D3D2CE', SKY = '#E4E3DF', SAND = '#F3F2EE', WHITE = '#FFFFFF';
const SKIN = '#FBEBD8', RED = '#CF3F27', RUST = '#9C2818', GOLD = '#F0B53A', AMBER = '#D98E2B', CREAM = '#F8D987', GREEN = '#2F8F5B', PINE = '#1C5E3B', BLUE = '#2F6FB0', FOAM = '#C3DAEE';

export const STYLE = `@media (prefers-reduced-motion:no-preference){
.sway{animation:sway var(--t,3s) ease-in-out var(--d,0s) infinite alternate}
.drift{animation:drift var(--t,9s) ease-in-out var(--d,0s) infinite alternate}
.bob{animation:bob var(--t,2.4s) ease-in-out var(--d,0s) infinite alternate}
.glow{animation:glow var(--t,1.1s) ease-in-out var(--d,0s) infinite alternate}
.flick{animation:flick var(--t,.6s) ease-in-out var(--d,0s) infinite alternate}
.flap{animation:flap var(--t,1.1s) ease-in-out var(--d,0s) infinite alternate}
.turn{animation:turn var(--t,60s) linear var(--d,0s) infinite}
.go{animation:var(--n) var(--t,12s) linear var(--d,0s) infinite}
.step{animation:bob .45s ease-in-out infinite alternate;--a:-3px}
}
@keyframes sway{from{transform:rotate(calc(-1*var(--a,2deg)))}to{transform:rotate(var(--a,2deg))}}
@keyframes drift{from{transform:translateX(calc(-1*var(--a,14px)))}to{transform:translateX(var(--a,14px))}}
@keyframes bob{to{transform:translateY(var(--a,6px))}}
@keyframes glow{from{opacity:.55}to{opacity:1}}
@keyframes flick{from{transform:scale(1.08,.9)}to{transform:scale(.94,1.12)}}
@keyframes flap{from{transform:rotate(var(--a,10deg))}to{transform:rotate(calc(-1*var(--a,10deg))) scaleY(.86)}}
@keyframes turn{to{transform:rotate(360deg)}}
`;

const CURL = { gap: 5, by: 0.6 };
const cloud = (body, curl) => cut('12,128 4,100 30,74 54,78 62,44 104,34 130,50 156,18 210,28 222,66 262,54 300,82 300,106 316,124 300,134!', body)
  + strip('50,116 46,96 62,86 74,98 66,110', curl, [7, 8, 3], CURL) + strip('132,98 122,72 146,52 172,66 166,92 146,94 144,78', curl, [8, 9, 7, 3], CURL) + strip('224,114 218,90 240,78 260,92 250,110 238,102', curl, [7, 8, 3], CURL);
const flower = (x, y, k, a = RED) => at(x, y, k, [0, 72, 144, 216, 288].map((r) => `<g transform="rotate(${r})">${round(0, -12, 9, a, 11)}</g>`).join('') + round(0, 0, 5.5, GOLD));
const ripple = (x, y, w, c = GREY, h = 5) => strip(`${x - w / 2},${y} ${x - w / 6},${y - h} ${x + w / 6},${y + h * 0.6} ${x + w / 2},${y}`, c, [1, 5, 4, 1]);

// The paper lantern, standing on 0,0.
const lantern = (seedAt = 0) => part('glow', round(0, -56, 96, '#F0B53A2B', 90), { t: 1.7, d: -seedAt })
  + cut('-58,-14! 0,-30! 60,-14! 4,8!', INK) + cut('-58,-14! 4,8! 4,20! -58,-2!', '#000') + cut('4,8! 60,-14! 60,-2! 4,20!', COAL)
  + cut('-42,-112! 6,-98! 6,-2! -42,-16!', GOLD) + cut('6,-98! 46,-114! 46,-18! 6,-2!', AMBER) + cut('-42,-112! 4,-126! 46,-114! 6,-98!', CREAM)
  + strip('-42,-113 6,-98 46,-114', INK, 6) + strip('-42,-16 6,-2 46,-18', INK, 6) + strip('-42,-112 -42,-16', INK, 6) + strip('6,-98 6,-2', INK, 6) + strip('46,-114 46,-18', INK, 6)
  + part('flick', cut('-18,-66! -4,-42 -8,-26 -18,-22 -29,-28 -30,-44', RED), { x: -18, y: -22 }) + cut('-18,-46! -12,-34 -18,-25 -24,-34', CREAM);

// 1. The woman lets her lantern go.
function letting() {
  const farLight = (x, y, k, d) => at(x, y, k, part('bob', lantern(d), { a: '5px', d }));
  const woman = cut('300,165 245,190 195,240 160,310 118,400 100,478 40,512 0,545 30,572 120,597 240,609 380,600 466,582 462,548 420,520 400,470 420,400 398,330 385,270 368,205 330,186', WHITE)
    + strip('180,330 160,420 178,520 205,585', PALE, [2, 9, 10, 3]) + strip('130,440 128,500 100,570', PALE, [2, 9, 2]) + strip('250,440 232,520 270,598', PALE, [2, 10, 3]) + strip('360,500 320,560 280,600', PALE, [3, 10, 3]) + strip('404,508 380,560 340,598', PALE, [3, 9, 3])
    + cut('372,212 398,292 414,342 462,382 498,402! 470,452! 404,436 340,396 300,340 340,260', PALE)
    + cut('474,408! 505,402 540,408 556,424 548,434 526,430 566,456 560,474 530,478 498,462 470,446!', SKIN)
    + cut('398,470! 440,478 484,488 482,502 446,512 414,508 392,494!', SKIN)
    + cut('262,206 226,270 214,350 236,430 300,482 372,506 410,512! 424,462! 372,432 336,392 322,340 330,250 300,190', SKY)
    + strip('240,290 244,360 290,430 370,478', MIST, [2, 8, 8, 2]) + strip('290,330 312,390 360,436', MIST, [2, 7, 2])
    + cut('318,170 352,172 350,214 322,250', SKIN)
    + strip('352,196 350,270 306,346', DARK, [12, 14, 14]) + strip('296,176 306,250 344,330', DARK, [14, 15, 12])
    + cut('250,352 300,338 350,338 372,352! 368,384! 310,384 254,390', RED) + strip('256,370 310,360 370,366', RUST, [3, 5, 3])
    // head: hair behind, face, hair in front
    + cut('300,80 270,130 220,190 172,240 146,300 150,340! 178,300 214,238 270,206 316,172 330,120', INK)
    + cut('322,110 400,84 424,104 420,136 416,150 424,164! 412,168 408,184 392,202 360,206 336,196 318,160', SKIN)
    + cut('326,10 372,2 392,24 386,44 412,46 436,74 438,112 426,128! 416,96 398,92 372,112 344,132 336,160 312,176 290,150 284,96 296,58 318,42', INK)
    + strip('312,50 352,34 388,40', RED, [6, 8, 5]) + strip('262,46 296,54', GOLD, [9, 5]) + strip('264,72 298,62', GOLD, [9, 5])
    + strip('372,134 384,130 396,134', INK, [2, 5, 2]) + strip('374,146 386,153 396,149', INK, [2, 5, 2]) + round(368, 172, 9, '#F0A98F', 6) + strip('398,180 407,178', RED, [6, 3]);
  const willow = (x, len, d) => part('sway', strip(`${x},-10 ${x + 8},${len * 0.45} ${x - 6},${len}`, DARK, [5, 4, 2])
    + Array.from({ length: Math.floor(len / 24) }, (_, i) => at(x + 5 - i * 0.6, 14 + i * 23, 1, cut('0,0! 14,8 20,26! 6,18', i % 2 ? GREY : DARK), i % 2 ? 60 : -8)).join(''), { x, y: -10, t: 3.4, d, a: '3deg' });
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', COAL),
    round(640, 92, 44, SAND), part('drift', at(470, 34, 0.62, cloud('#44474D', DARK)), { t: 11 }),
    cut('-10,250! 60,190 150,150 250,196 330,160 430,96 520,150 600,200 690,160 810,210! 810,330! -10,330!', DARK),
    cut('-10,280! 120,240 260,258 420,214 560,262 700,234 810,262! 810,340! -10,340!', GREY),
    cut('-10,300! 200,292 420,306 640,290 810,300! 810,570! -10,570!', '#3D4B5C'),
    ripple(560, 326, 150, GREY), ripple(720, 352, 120, GREY), part('drift', ripple(640, 408, 170, MIST) + ripple(470, 366, 110, GREY) + ripple(745, 470, 120, MIST), { t: 4 }), part('drift', ripple(600, 530, 200, GREY) + ripple(740, 414, 90, GREY), { t: 5, d: -2 }),
    part('go', farLight(0, 0, 0.3, 0.3), { t: 34, d: -3, more: '--n:far' }), part('go', farLight(0, 0, 0.3, 0.9), { t: 34, d: -20, more: '--n:far' }),
    cut('-10,470! 90,452 220,470 330,486 420,512 470,570! -10,570!', INK), strip('20,520 160,508 300,528 400,556', DARK, [2, 6, 6, 2]),
    [[40, 462, -14], [52, 462, 4], [64, 462, 20]].map(([x, y, r]) => at(x, y, 1, cut('-4,0! -3,-34 2,-56! 5,-30 5,0!', GREY), r)).join(''),
    part('go', part('drift', strip('-90,16 -20,30 90,14', MIST, [2, 6, 2]) + strip('-60,34 10,44 70,32', GREY, [2, 5, 2]), { t: 2.6, a: '6px' }) + part('bob', lantern(0.5), { a: '5px' }), { t: 20, more: '--n:let' }),
    at(34, 62, 0.72, woman),
    willow(28, 190, 0), willow(74, 130, -1), willow(122, 168, -2), willow(166, 84, -0.6),
  ].join('') + '<style>@keyframes let{0%,18%{transform:translate(516px,444px);opacity:1}55%{transform:translate(680px,410px) scale(.86);opacity:1}72%{transform:translate(850px,384px) scale(.76);opacity:1}73%{transform:translate(850px,384px);opacity:0}74%{transform:translate(516px,444px);opacity:0}84%,100%{transform:translate(516px,444px);opacity:1}}@keyframes far{0%{transform:translate(830px,366px)}100%{transform:translate(380px,308px) scale(.4)}}.go{transform:translate(516px,444px)}.go[style*=far]{transform:translate(690px,350px)}.go[style*="-20s"]{transform:translate(500px,322px) scale(.6)}</style>';
}

// A crane flying right, its shoulder at 0,0. Wings are a white arm with long dark feathers.
const wing = (arm, feather, vein) => [[-64, -150, -118, -196], [-44, -166, -84, -222], [-20, -174, -46, -238], [6, -172, -4, -240], [30, -160, 36, -228]].map(([x, y, a, b]) => strip(`${x + (30 - x) * 0.3},${y + 40} ${x},${y} ${a},${b}`, feather, [22, 22, 15, 3])).join('')
  + cut('-34,6! -40,-40 -66,-96 -80,-150! -50,-166 -20,-176 14,-172 42,-158! 44,-110 46,-50 44,4!', arm)
  + strip('-14,-14 -26,-70 -44,-134', vein, [2, 6, 2]) + strip('8,-14 4,-74 -6,-146', vein, [2, 6, 2]) + strip('28,-14 28,-70 24,-138', vein, [2, 6, 2]);
const crane = (d = 0) => part('flap', at(18, -4, [0.86, 0.8], wing(PALE, DARK, MIST), 34), { x: 18, y: -4, t: 1.3, d, a: '7deg' })
  + strip('-84,14 -150,30 -214,38', INK, [8, 6, 4]) + strip('-84,22 -150,44 -206,58', INK, [8, 6, 4])
  + cut('-108,4 -60,-20 0,-26 44,-16 62,-6 40,18 -10,34 -66,30', WHITE) + cut('-60,-8 -110,-10 -142,4! -122,10 -138,22! -104,24 -66,28 -40,10', INK)
  + strip('40,-4 84,-14 112,-44 146,-60', WHITE, [36, 22, 16, 15]) + strip('60,2 92,-10 118,-38 140,-50', INK, [2, 10, 9, 3]) + round(150, -62, 14, WHITE, 11)
  + cut('160,-68! 204,-56! 160,-54!', AMBER) + cut('140,-74 154,-78 164,-70 150,-67', RED) + round(155, -63, 2.6, INK, 2.6, { by: 0 })
  + part('flap', at(-4, 4, 0.95, wing(WHITE, INK, PALE), -14), { x: 0, y: 2, t: 1.3, d: d - 0.12 });

// 2. Two cranes call to each other across one moon.
function missing() {
  const star = (x, y, r, d) => part('glow', cut(`${x},${y - r * 2}! ${x + r * 0.5},${y - r * 0.5}! ${x + r * 2},${y}! ${x + r * 0.5},${y + r * 0.5}! ${x},${y + r * 2}! ${x - r * 0.5},${y + r * 0.5}! ${x - r * 2},${y}! ${x - r * 0.5},${y - r * 0.5}!`, PALE, { by: 0.4 }), { t: 1.8, d });
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', COAL),
    star(90, 330, 6, 0), star(690, 70, 7, -1), star(560, 40, 4, -0.5), star(150, 60, 5, -1.4), star(744, 210, 4, -0.8), star(44, 190, 4, -0.2), star(270, 36, 4, -1.1),
    part('drift', at(548, 96, 0.72, cloud('#44474D', DARK)), { t: 12 }),
    round(400, 268, 176, GOLD, 176, { by: 4 }),
    cut('300,200 350,170 392,182 380,212 330,226', CREAM) + cut('430,300 490,280 520,310 480,344 436,334', CREAM) + round(332, 330, 24, CREAM, 18) + round(470, 178, 15, CREAM, 11),
    part('drift', at(20, 356, 0.86, cloud(DARK, GREY)), { t: 9, d: -4 }),
    cut('-10,512! 90,470 200,500 330,452 450,498 560,462 690,500 810,470! 810,570! -10,570!', DARK), cut('-10,540! 160,512 330,536 520,508 700,538 810,520! 810,570! -10,570!', INK),
    part('bob', at(236, 238, 0.84, crane(0), -8), { t: 2.8, a: '14px' }),
    part('bob', at(582, 424, [-0.84, 0.84], crane(-0.6), 8), { t: 3.2, d: -1, a: '-14px' }),
  ].join('');
}

// One bamboo stalk from its foot at x,y.
const stalk = (x, y, h, w, c, node) => {
  const seg = Math.max(2, Math.round(h / 74)), s = h / seg;
  return Array.from({ length: seg }, (_, i) => cut(`${x - w / 2},${y - i * s}! ${x - w / 2 + 2},${y - i * s - s / 2} ${x - w / 2 - 1},${y - (i + 1) * s + 5}! ${x + w / 2 + 1},${y - (i + 1) * s + 5}! ${x + w / 2 - 2},${y - i * s - s / 2} ${x + w / 2},${y - i * s}!`, c) + (i ? strip(`${x - w / 2 - 2},${y - i * s + 2} ${x + w / 2 + 2},${y - i * s + 2}`, node, 5) : '')).join('');
};
const leaves = (x, y, c, k = 1, flip = 1) => at(x, y, [k * flip, k], cut('0,0! 26,-16 60,-14 86,2! 56,10 24,10', c) + cut('0,0! 22,8 44,30 52,58! 28,46 8,24', c) + cut('0,0! 10,-26 36,-46 62,-50! 50,-26 26,-6', c));

// 3. She plays; the bamboo listens.
function patience() {
  const grove = (list, c, leaf, d) => list.map(([x, h, w], i) => part('sway', stalk(x, 500, h, w, c, leaf) + leaves(x, 500 - h + 10, leaf, 1, i % 2 ? 1 : -1) + leaves(x, 500 - h * 0.72, leaf, 0.9, i % 2 ? -1 : 1) + leaves(x, 500 - h * 0.42, leaf, 0.7, i % 2 ? 1 : -1), { x, y: 500, t: 3 + (i % 3) * 0.6, d: d - i * 0.7, a: '1.5deg' })).join('');
  const player = cut('78,100 118,96 168,112 214,162 240,204 330,226! 326,250! 250,262 300,330 292,372 240,386 120,384 40,382 0,376 4,362 44,338 58,280 64,210', WHITE)
    + strip('84,190 78,270 60,340 20,372', PALE, [2, 9, 9, 2]) + strip('150,262 170,330 230,376', PALE, [2, 9, 2]) + strip('116,270 112,330 130,380', PALE, [2, 9, 3])
    + cut('92,214 150,206 212,214! 214,246! 150,250 94,246', RED) + strip('96,232 150,226 212,232', RUST, [3, 5, 3])
    + cut('136,96! 178,98! 184,134 164,170! 142,140', SKIN) + strip('184,128 172,166 128,210', DARK, [11, 12, 10]) + strip('134,104 146,146 184,204', DARK, [11, 12, 10])
    + cut('60,150 40,220 54,262 120,276 196,270! 204,240! 150,226 118,190 104,140', SKY) + strip('76,180 80,228 150,256', MIST, [2, 8, 2])
    + cut('300,220! 326,222 352,236 346,248 318,250 298,246!', SKIN) + cut('194,244! 222,246 242,256 232,268 208,270 192,266!', SKIN)
    + cut('124,60 200,50 212,64 210,88 218,100! 207,104 204,120 190,130 160,132 140,118', SKIN)
    + cut('130,4 172,0 178,26 206,38 222,62 216,86! 206,62 186,64 160,84 150,96 142,118 134,140! 110,140 120,96 118,50 128,30', INK)
    + strip('100,46 126,40', GOLD, [9, 5]) + strip('128,30 158,22 180,28', RED, [5, 7, 4]) + strip('182,86 194,90 203,87', INK, [2, 5, 2]) + round(180, 104, 8, '#F0A98F', 5) + strip('196,113 204,112', RED, [5, 3]);
  const zither = cut('78,282! 380,238! 404,250! 404,262! 98,312! 80,300!', AMBER) + cut('98,312! 404,262! 404,276! 100,328!', '#8F5712') + cut('78,282! 98,300! 100,328! 80,306!', '#8F5712')
    + [0, 1, 2, 3].map((i) => part('flick', strip(`${94 + i * 5},${286 + i * 5} ${384 + i * 5},${243 + i * 4}`, SAND, 1.8, { by: 0 }), { x: 240, y: 266, t: 0.16, d: -i * 0.05 })).join('')
    + [0, 1, 2, 3, 4].map((i) => cut(`${150 + i * 44},${288 - i * 6.4}! ${157 + i * 44},${270 - i * 6.4}! ${164 + i * 44},${286 - i * 6.4}!`, INK)).join('')
    + cut('108,326! 126,323! 126,410! 108,410!', INK) + cut('368,280! 386,278! 386,390! 368,390!', INK);
  const note = (x, d, k) => part('go', at(x, 0, k, strip('0,0 0,-52', RED, 6) + round(-10, 2, 13, RED, 9) + strip('0,-50 14,-40 20,-22', RED, [8, 8, 2])), { t: 6, d, more: '--n:note' });
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', SKY), round(150, 120, 64, WHITE),
    cut('-10,330! 80,250 180,210 290,280 400,190 520,250 640,180 810,280! 810,520! -10,520!', PALE), cut('-10,400! 130,346 280,384 440,330 600,372 810,330! 810,520! -10,520!', MIST),
    part('drift', at(236, 40, 0.6, cloud(WHITE, MIST)), { t: 10 }),
    grove([[520, 400, 20], [600, 450, 22], [690, 420, 20], [772, 460, 22]], '#7FB48F', '#5E9E74', 0),
    grove([[560, 340, 26], [646, 390, 28], [738, 350, 26]], GREEN, PINE, -1.3),
    cut('-10,492! 200,480 420,494 620,478 810,490! 810,570! -10,570!', INK), strip('60,530 240,520 420,536', DARK, [2, 6, 2]) + strip('480,520 620,512 760,524', DARK, [2, 6, 2]),
    cut('60,478! 480,470! 520,506! 30,514!', DARK),
    at(66, 100, 1, player + zither),
    `<g transform="translate(410 330)">${note(0, 0, 0.8)}${note(20, -2, 1)}${note(-14, -4, 0.7)}</g>`,
    [0, 1, 2].map((i) => `<g transform="translate(${560 + i * 90} 100)">${part('go', cut('0,0! 12,-6 28,0! 12,6', GREEN), { t: 8, d: -i * 2.7, more: '--n:leaf' })}</g>`).join(''),
  ].join('') + '<style>@keyframes note{0%{transform:translate(0,0);opacity:0}12%{opacity:1}50%{transform:translate(46px,-120px) rotate(10deg)}80%{opacity:1}100%{transform:translate(34px,-250px) rotate(-8deg);opacity:0}}@keyframes leaf{0%{transform:translate(0,0);opacity:0}10%{opacity:1}30%{transform:translate(-50px,110px) rotate(60deg)}60%{transform:translate(-20px,240px) rotate(-30deg)}90%{opacity:1}100%{transform:translate(-90px,390px) rotate(40deg);opacity:0}}.go{transform:translate(20px,-70px)}</style>';
}

// 4. The stream falls, the robe becomes a mountain, and the sun and moon take turns.
function change() {
  // lady: feet at the bottom, drawn on Antoine's figure (355 wide, 592 high)
  const lady = cut('250,140 280,170 300,230 304,310 360,330 440,360 500,430 520,500 470,560! 420,548 360,586 290,560 240,592 180,570 100,556 130,500 140,410 160,280 158,200 200,140', WHITE)
    + strip('176,280 170,400 140,550', PALE, [3, 11, 4]) + strip('200,280 206,420 200,572', PALE, [3, 11, 4]) + strip('224,290 250,430 300,556', DARK, [3, 14, 4]) + strip('250,300 300,420 380,560', PALE, [3, 12, 4]) + strip('280,320 350,410 450,540', DARK, [3, 15, 4]) + strip('310,330 390,390 494,470', PALE, [3, 11, 3])
    + cut('176,176 150,196 116,238 78,262! 84,300 98,350 96,424! 118,420 146,400 160,330 176,262', WHITE) + strip('116,256 124,320 112,404', MIST, [2, 9, 3]) + strip('150,220 146,300 134,372', PALE, [2, 9, 3])
    + cut('86,264! 62,270 34,284 32,298 56,300 90,292!', SKIN)
    + cut('262,170 298,230 308,300 296,350! 262,310 240,240', PALE) + strip('268,210 280,260 284,312', MIST, [2, 7, 2])
    + cut('186,116! 236,116! 240,150 206,200! 190,160', SKIN) + strip('244,128 226,176 176,228', DARK, [12, 13, 11]) + strip('190,134 194,180 210,226', DARK, [12, 13, 9])
    + cut('160,228 210,222 254,228! 256,262! 208,266 160,262', RED) + strip('164,246 210,240 254,246', RUST, [3, 5, 3]) + strip('200,262 196,330 206,390', RED, [12, 9, 12]) + strip('212,262 222,320 218,360', RUST, [10, 8, 10])
    + cut('176,34 232,60 236,110 206,128 180,124 170,108! 166,96 160,92! 168,78 168,50', SKIN)
    + cut('166,46 188,24 214,22 222,4 250,-2 268,14 264,36 250,50 268,66 266,96 244,108 222,100 214,74 190,58 172,60', INK)
    + strip('256,44 286,42', GOLD, [5, 9]) + strip('214,24 236,40 256,40', RED, [5, 7, 4]) + strip('172,80 182,84 192,80', INK, [2, 5, 2]) + round(188, 98, 8, '#F0A98F', 5) + strip('168,105 176,106', RED, [3, 5]);
  const peak = (points, c, snow) => cut(points, c) + snow;
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', SKY),
    part('go', round(0, 0, 46, RED), { t: 28, d: -4, more: '--n:arc' }), part('go', cut('10,-46 -34,-32 -46,8 -20,42 22,42 42,22! 6,22 -14,-6 -4,-34', GOLD), { t: 28, d: -18, more: '--n:arc' }),
    part('drift', at(40, 60, 0.6, cloud(WHITE, MIST)), { t: 11 }),
    cut('430,570! 470,330 540,220 590,150 640,200 690,170 740,260 810,300! 810,570!', PALE),
    cut('440,570! 500,360 560,270 604,196! 648,262 690,330 760,360 810,420! 810,570!', GREY) + cut('604,196! 648,262 660,300! 632,284 616,312! 596,280 572,300! 566,262', WHITE),
    cut('600,570! 660,430 710,350! 760,410 810,450! 810,570!', DARK),
    // the stream: over the ledge and down to the pool
    cut('-10,330! 60,318 140,336 200,350! 210,400 190,470 200,570! -10,570!', DARK),
    cut('30,322! 130,330 236,344 250,400 262,470 300,520! 40,530! 66,460 60,380', BLUE),
    [70, 104, 138, 172, 206].map((x, i) => part('go', strip(`${x},348 ${x + 10},410 ${x + 12},470`, FOAM, [2, 7, 3]), { t: 1.6, d: -i * 0.37, more: '--n:fall' })).join(''),
    cut('-10,500! 80,478 180,496 300,476 420,500 420,570! -10,570!', BLUE),
    part('drift', strip('10,520 90,508 170,522', FOAM, [2, 7, 2]) + strip('200,540 280,526 360,540', FOAM, [2, 7, 2]) + round(110, 494, 26, WHITE, 9) + round(180, 498, 22, FOAM, 8), { t: 2.2, a: '8px' }),
    cut('240,570! 300,524 400,506 520,500 660,514 810,494! 810,570!', INK),
    at(206, 14, 0.9, part('sway', cut('290,290 370,326 450,330 520,372 580,376 650,340! 640,400 590,432 510,430 430,410 340,380', WHITE) + strip('330,336 430,364 520,404 600,400', MIST, [2, 9, 9, 2]), { x: 300, y: 310, t: 2.8, a: '3deg' }) + lady),
  ].join('') + '<style>@keyframes arc{0%{transform:translate(60px,360px)}12%{transform:translate(120px,190px)}25%{transform:translate(300px,84px)}38%{transform:translate(500px,110px)}50%,100%{transform:translate(620px,300px)}}@keyframes fall{from{transform:translateY(-26px);opacity:0}40%{opacity:1}to{transform:translateY(46px);opacity:0}}.go[style*=arc]{transform:translate(120px,190px)}.go[style*="-18s"]{opacity:0}</style>';
}

// 5. "Sit and watch the clouds rise."
function uncertainty() {
  const rise = (x, k, d, c, curl) => `<g transform="translate(${x} 0)">${part('go', at(0, 0, k, cloud(c, curl)), { t: 26, d, more: '--n:rise' })}</g>`;
  const pavilion = cut('-30,0! 30,0! 30,-44! -30,-44!', SAND) + part('glow', cut('-12,0! 12,0! 12,-30! -12,-30!', GOLD), { t: 1.6 }) + strip('-30,0 -30,-46', RUST, 7) + strip('30,0 30,-46', RUST, 7) + strip('-14,0 -14,-44', RUST, 4) + strip('14,0 14,-44', RUST, 4)
    + cut('-58,-52! -40,-46 40,-46 58,-52! 46,-62 26,-70 16,-84! -16,-84! -26,-70 -46,-62', RED) + cut('-34,-92! -20,-84 20,-84 34,-92! 18,-100 6,-112 0,-126! -6,-112 -18,-100', RED) + strip('-42,3 42,3', INK, 8);
  const pine = (d) => part('sway', strip('0,0 -8,-40 -34,-74 -30,-112', INK, [14, 11, 8, 4]) + strip('-14,-54 20,-76 44,-80', INK, [7, 5, 3]) + cut('-92,-100 -60,-122 -20,-116 6,-98 -10,-90 -50,-88', PINE) + cut('-66,-132 -36,-154 0,-140 14,-126 -20,-118 -50,-120', GREEN) + cut('10,-80 40,-98 78,-88 86,-74 54,-68 24,-70', GREEN), { x: 0, y: 0, t: 2.6, d, a: '2.5deg' });
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', SKY), round(170, 130, 56, WHITE),
    cut('-10,430! 70,330 140,290 230,370 290,340 380,440! 380,540! -10,540!', PALE), cut('520,540! 600,360 680,290 740,340 810,310! 810,540!', PALE),
    rise(20, 0.8, -12, WHITE, MIST), rise(530, 0.9, -5, WHITE, MIST),
    cut('150,540! 210,440 268,392 300,300 350,200 400,120 436,78! 476,140 510,200 548,236 590,340 636,430 690,540!', MIST) + cut('436,78! 470,130 440,176! 424,150 404,196! 396,160 366,184! 400,120', WHITE),
    cut('436,78! 476,140 510,200 548,236 590,340 636,430 690,540! 560,540! 530,440 486,380 470,290 440,220 452,150', INK),
    cut('510,216 548,250 580,330 600,400! 556,360 530,300', DARK),
    cut('404,200 420,250 398,300 420,350 392,420! 370,350 378,290 376,240', GREY), cut('326,270 344,330 316,400 330,450! 292,420 296,350', PALE), strip('250,430 300,460 370,446 440,470', GREY, [2, 9, 9, 2]) + strip('220,490 320,506 420,494', GREY, [2, 9, 2]),
    cut('360,470 420,440 500,444 540,470 500,486 400,488', GREY), at(450, 446, 1.05, pavilion), at(276, 388, 0.95, pine(0)), at(596, 404, [-0.6, 0.6], pine(-1)),
    // stone steps up to the pavilion
    [0, 1, 2, 3, 4].map((i) => cut(`${436 - i * 14 - i * 3},${462 + i * 15}! ${470 - i * 14 + i * 3},${462 + i * 15}! ${472 - i * 14 + i * 3},${470 + i * 15}! ${434 - i * 14 - i * 3},${470 + i * 15}!`, SAND)).join(''),
    rise(70, 0.6, -21, SAND, GREY),
    part('drift', at(-40, 440, 0.9, cloud(WHITE, MIST)) + at(596, 452, 0.8, cloud(WHITE, MIST)), { t: 8 }),
    part('drift', cut('-60,540! 60,506 200,520 330,506 480,524 620,504 760,520 880,510! 880,580! -60,580!', WHITE), { t: 6, d: -2, a: '18px' }),
  ].join('') + '<style>@keyframes rise{0%{transform:translate(0,430px);opacity:0}15%{opacity:1}50%{transform:translate(34px,170px)}80%{opacity:1}100%{transform:translate(-10px,-90px);opacity:0}}.go{transform:translate(10px,150px)}</style>';
}

const bird = (d = 0) => cut('-64,-10! -34,-10 0,-18 34,-20 52,-10 62,-2! 48,4 20,16 -16,14 -40,2 -70,8!', INK) + cut('58,-6! 78,0! 56,4!', AMBER) + round(46, -7, 3, WHITE, 3, { by: 0 }) + cut('10,12 34,4 46,2 20,16', PALE)
  + part('flap', cut('-14,-8 -34,-46 -62,-70! -30,-68 4,-48 22,-10', DARK), { x: 4, y: -8, t: 0.5, d, a: '26deg' });

// 6. He climbs at his own pace; the slow bird is already on its way.
function behind() {
  const man = strip('74,34 80,170', INK, 5) // staff
    + part('sway', cut('14,96! 40,96! 40,140 34,170! 12,170! 14,140', COAL) + cut('8,166! 40,166! 42,178! 6,178!', INK), { x: 28, y: 98, t: 0.55, a: '13deg' })
    + part('sway', cut('24,96! 52,96! 54,136 50,170! 30,170! 28,140', DARK) + cut('26,166! 56,166! 58,178! 26,178!', INK), { x: 38, y: 98, t: 0.55, d: -0.55, a: '13deg' })
    + cut('18,44 48,42 60,62 58,104! 10,108! 12,70', WHITE) + strip('34,46 28,76 34,106', PALE, [2, 7, 2]) + cut('12,92! 60,90! 60,100! 11,102!', RED)
    + cut('-10,46 14,42 18,60 16,92 -8,94 -14,70', AMBER) + strip('-12,60 16,58', '#8F5712', 5) + strip('-12,78 16,76', '#8F5712', 5) + cut('-12,32 14,30 16,44 -12,46', RUST)
    + strip('40,58 60,76 76,70', WHITE, [16, 14, 11]) + round(77, 70, 7, SKIN)
    + round(38, 28, 15, SKIN, 16) + cut('24,28 30,40 26,46! 18,34', INK)
    + cut('-6,24! 14,14 34,-6! 56,10 78,22! 36,30', GOLD) + strip('4,22 36,24 68,20', AMBER, [2, 4, 2]);
  return [
    cut('-10,-10! 810,-10! 810,570! -10,570!', SKY),
    cut('-10,360! 60,300 140,320 230,260 330,330! 330,570! -10,570!', PALE),
    part('drift', at(40, 40, 0.62, cloud(WHITE, MIST)), { t: 10 }),
    cut('250,460! 330,330 370,210 420,170 470,70 512,28! 560,70 600,170 660,220 700,300 810,350! 810,570! 250,570!', MIST),
    cut('512,28! 560,70 600,170 660,220 700,300 810,350! 810,570! 640,570! 640,400 590,300 560,230 540,130', GREY),
    cut('470,70 512,28! 560,70 582,124! 552,104 540,146! 516,108 494,150! 484,108 450,112!', WHITE),
    strip('420,190 400,270 350,360', PALE, [2, 11, 2]) + strip('470,170 456,270 410,370', PALE, [2, 11, 2]) + strip('580,220 620,300 640,380', DARK, [2, 12, 2]),
    part('go', at(0, 0, 0.62, bird()), { t: 13, d: -5, more: '--n:fly' }),
    // the path runs up the ridge
    cut('200,570! 330,470 450,420 560,350 640,270 720,210 810,170! 810,570!', DARK),
    cut('60,560! 220,500 360,440 470,396 570,330 640,256 716,196 810,152! 810,190! 730,236 668,300 600,376 490,440 380,490 260,546 220,580! 60,580!', WHITE),
    [[268, 492, 46], [350, 456, 42], [430, 422, 38], [508, 384, 34], [574, 338, 32], [628, 284, 30], [682, 236, 28], [744, 194, 26]].map(([x, y, h], i) => strip(`${x - 8},${y - h * 0.32} ${x + h * 0.5},${y + h * 0.52}`, i % 2 ? PALE : MIST, [5, 5])).join(''),
    strip('520,470 560,520 570,570', GREY, [2, 9, 3]) + strip('620,410 670,480 690,560', GREY, [2, 9, 3]) + strip('720,320 760,410 780,520', GREY, [2, 9, 3]),
    cut('-10,470! 60,462 130,486 190,530 210,570! -10,570!', INK),
    part('go', part('step', at(-36, -176, 1, man)), { t: 26, d: -7, more: '--n:walk' }),
    // the plum tree
    part('sway', strip('70,500 92,420 62,350 84,280 70,210 92,140', INK, [44, 32, 26, 20, 13, 4]) + strip('74,330 130,300 180,310 236,280 286,284', INK, [22, 15, 11, 7, 3]) + strip('160,308 190,340 222,346', INK, [9, 6, 3]) + strip('78,270 40,220 34,160 14,120', INK, [16, 11, 8, 3]) + strip('78,230 130,190 150,140 188,110', INK, [14, 10, 7, 3]) + strip('136,180 180,190 214,180', INK, [8, 6, 2]) + strip('206,292 226,250 254,236', INK, [7, 5, 2]) + strip('36,190 6,190', INK, [7, 3])
      + [[92, 136, 1], [188, 106, 1.15], [152, 146, 0.85], [216, 178, 1], [14, 116, 1], [36, 164, 0.8], [252, 232, 1.05], [288, 282, 1.1], [224, 346, 0.9], [184, 306, 0.95], [128, 194, 0.95], [70, 218, 1.05], [8, 192, 0.85], [118, 304, 0.8], [232, 284, 0.75]].map(([x, y, k], i) => flower(x, y, k, i % 4 === 3 ? '#E58F7B' : RED)).join(''), { x: 70, y: 500, t: 4, a: '.8deg' }),
    [0, 1, 2, 3].map((i) => `<g transform="translate(${80 + i * 56} ${180 + (i % 2) * 60})">${part('go', round(0, 0, 7, RED, 5), { t: 9, d: -i * 2.3, more: '--n:petal' })}</g>`).join(''),
  ].join('') + '<style>@keyframes fly{0%{transform:translate(250px,170px);opacity:0}10%{opacity:1}50%{transform:translate(520px,96px)}100%{transform:translate(850px,20px);opacity:1}}@keyframes walk{0%{transform:translate(206px,530px);opacity:0}5%{opacity:1}30%{transform:translate(366px,462px) scale(.88)}55%{transform:translate(506px,398px) scale(.74)}78%{transform:translate(622px,300px) scale(.58);opacity:1}92%{transform:translate(720px,216px) scale(.44);opacity:1}100%{transform:translate(780px,186px) scale(.38);opacity:0}}@keyframes petal{0%{transform:translate(0,0);opacity:0}10%{opacity:1}35%{transform:translate(60px,90px) rotate(90deg)}65%{transform:translate(70px,190px) rotate(10deg)}90%{opacity:1}100%{transform:translate(150px,300px) rotate(120deg);opacity:0}}.go[style*=walk]{transform:translate(366px,462px) scale(.88)}.go[style*=fly]{transform:translate(330px,120px)}.go[style*=petal]{transform:translate(40px,150px)}</style>';
}

/* one small picture per saying: `i` 0 to 4 moves the story on */
const steps = {
  // The lantern drifts further away.
  letting: [420, 150, (i) => {
    const x = 62 + i * 74;
    return part('drift', [40, 150, 260, 370].map((rx, j) => ripple(rx, 122 + (j % 2) * 14, 110, j % 2 ? MIST : GREY)).join(''), { t: 3, a: '7px' })
      + part('bob', at(x, 122, 0.84 - i * 0.07, lantern(i * 0.3)), { a: '4px' }) + part('drift', ripple(x, 132, 120, DARK), { t: 2.2, a: '5px' });
  }],
  // The moon fills up.
  missing: [220, 170, (i) => {
    const star = (x, y, d) => part('glow', cut(`${x},${y - 8}! ${x + 2},${y - 2}! ${x + 8},${y}! ${x + 2},${y + 2}! ${x},${y + 8}! ${x - 2},${y + 2}! ${x - 8},${y}! ${x - 2},${y - 2}!`, GREY, { by: 0.2 }), { t: 1.7, d });
    const R = 68, k = [0.72, 0.34, 0, -0.55, -1][i], pts = [];
    for (let a = -90; a <= 90; a += 12) pts.push([110 + Math.cos((a * Math.PI) / 180) * R, 84 + Math.sin((a * Math.PI) / 180) * R, Math.abs(a) === 90]);
    for (let a = 78; a > -90; a -= 12) pts.push([110 + Math.cos((a * Math.PI) / 180) * R * k, 84 + Math.sin((a * Math.PI) / 180) * R]);
    return round(110, 84, 74, COAL) + cut(pts.map(([x, y, h]) => `${x.toFixed(1)},${y.toFixed(1)}${h && i < 4 ? '!' : ''}`).join(' '), GOLD, { by: 1.2 })
      + (i === 4 ? round(88, 62, 15, CREAM, 11) + round(132, 100, 19, CREAM, 14) + round(130, 48, 8, CREAM, 6) : '') + star(16, 34, 0) + star(204, 58, -0.8) + star(26, 142, -1.3) + star(196, 146, -0.4);
  }],
  // The bamboo grows.
  patience: [200, 250, (i) => {
    const h = [44, 92, 138, 180, 216][i], small = [0, 0, 62, 104, 140][i];
    const cane = (x, tall, w, c, leaf, d) => part('sway', stalk(x, 238, tall, w, c, leaf) + leaves(x, 242 - tall, leaf, 0.36, 1) + leaves(x, 246 - tall, leaf, 0.3, -1)
      + (tall > 85 ? leaves(x + w / 2, 238 - tall * 0.6, leaf, 0.42, 1) : '') + (tall > 130 ? leaves(x - w / 2, 238 - tall * 0.36, leaf, 0.38, -1) : ''), { x, y: 238, t: 2.6, d, a: '2deg' });
    return (small ? cane(140, small, 11, '#7FB48F', '#5E9E74', -1) : '') + cane(92, h, 15, GREEN, PINE, 0) + cut('20,240 60,230 110,233 150,230 182,240 150,247 60,247', INK);
  }],
  // Yin and yang turn.
  change: [180, 180, (i) => part('turn', round(90, 90, 84, INK) + cut('90,12! 48,26 18,58 12,90 18,122 48,154 90,168! 116,160 129,130 116,100 90,90 64,80 51,50 64,20', WHITE, { by: 1 }) + round(90, 51, 12, WHITE) + round(90, 129, 12, INK), { x: 90, y: 90, t: 24, d: -i * 4.8 })],
  // The slow bird gets there.
  behind: [420, 150, (i) => {
    const x = 60 + i * 72, y = 116 - i * 17;
    return Array.from({ length: i * 3 }, (_, j) => round(26 + j * 24, 132 - j * 5.6, 3.4, MIST)).join('') + part('bob', at(x, y, 0.72, bird(-i * 0.2), -8), { t: 1.3, a: '8px' });
  }],
  // The boat reaches the bridge and goes through.
  uncertainty: [450, 160, (i) => {
    const x = [44, 100, 154, 292, 408][i];
    const bridge = cut('196,140! 214,104 252,76 292,68 332,76 370,104 388,140! 352,140! 340,112 316,96 292,94 268,96 244,112 232,140!', GREY) + strip('204,112 244,72 292,58 340,72 380,112', DARK, 7) + [[222, 94], [256, 70], [292, 60], [328, 70], [362, 94]].map(([a, b]) => strip(`${a},${b + 8} ${a},${b - 14}`, DARK, 6)).join('');
    const boat = part('bob', at(x, 138, 0.62, strip('0,-14 0,-96', INK, 5) + cut('-6,-92! -34,-64 -46,-28! -6,-28!', WHITE) + cut('6,-92! 38,-64 50,-28! 6,-28!', RED) + cut('-66,-20! 66,-20! 50,4 28,10 -28,10 -50,4', INK) + strip('-54,-10 54,-10', GOLD, 4)), { a: '4px' });
    return bridge + boat + part('drift', [50, 160, 280, 390].map((rx, j) => ripple(rx, 142 + (j % 2) * 9, 110, j % 2 ? MIST : GREY)).join(''), { t: 3, a: '7px' });
  }],
};

export const SCENES = { letting: [800, 560, letting], missing: [800, 560, missing], patience: [800, 560, patience], behind: [800, 560, behind], change: [800, 560, change], uncertainty: [800, 560, uncertainty] };
for (const [name, [w, h, draw]] of Object.entries(steps)) for (let i = 0; i < 5; i++) SCENES[`${name}-${i + 1}`] = [w, h, () => draw(i)];
export const svg = (name) => {
  const [w, h, draw] = SCENES[name];
  reseed(name.length * 97 + 11);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><style>${STYLE}</style>${draw()}</svg>\n`;
};
