// Draws the moving picture at the top of the Christmas email (public/email/christmas-papercut.gif):
// the 2027 goat in a Santa hat, in the snow at night. Uses the site's own paper-cut goat, lantern, clouds and hills.
// Run: node tools/papercut/christmas.mjs [folder for the frames]   (needs Playwright's Chromium and ffmpeg)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { make } from './art.mjs';
import { base, roughen } from './merch-art.mjs';

const { chromium } = createRequire('/')('playwright');
const dir = process.argv[2] || '/tmp/christmas-frames';
const OUT = new URL('../../public/email/christmas-papercut.gif', import.meta.url).pathname;
const W = 1200, H = 600, FRAMES = 30, FPS = 10;
const INK = '#17191C', SNOW = '#FFFFFF', RED = '#CF3F27', RUST = '#9C2818', GOLD = '#F0B53A', GREEN = '#257A4C', PINE = '#1C5E3B';

const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const wave = (t, turns = 1, shift = 0) => Math.sin((t * turns + shift) * Math.PI * 2);
const rough = (s, amount = 5, seed = 4) => roughen(s, -60, -60, 1720, 760, amount, 0.045, seed);

const goat = make({ ...base, R: '#D98E2B', D: '#8F5712', G: '#D98E2B', C: '#FFF8EA' })['z-goat'][2];
const lantern = make({ ...base, K: '#5B5F65', R: '#DB472E', D: RUST, G: GOLD }).lantern[2];
const cloud = make({ ...base, G: '#2F3237', D: '#5B5F65' }).cloud[2];

// The goat's ears, eyes and beard move on their own.
const goatAt = (t) => goat.replace(/<!--part (\S+) (\S+) (\S+)-->([\s\S]*?)<!--\/-->/g, (_, name, x, y, s) => {
  let move = '';
  if (name === 'ear-l' || name === 'ear-r') move = `rotate(${(name === 'ear-l' ? 1 : -1) * Math.max(0, wave(t, 2)) * 9} ${x} ${y})`;
  if (name === 'beard') move = `rotate(${wave(t) * 5} ${x} ${y})`;
  if (name === 'eyes' && t > 0.62 && t < 0.7) move = `translate(0 ${y}) scale(1 .12) translate(0 ${-y})`;
  return `<g transform="${move}">${s}</g>`;
});
const hat = (t) => `<g transform="rotate(${wave(t, 1, 0.2) * 1.5} 100 44)">`
  + path('M66 42C68 10 88 -18 118 -22C146 -24 160 -4 164 18C150 8 142 6 134 10C138 20 138 30 136 42Z', RED)
  + `<path d="M112 -6C122 -4 130 2 134 10" fill="none" stroke="${RUST}" stroke-width="4" stroke-linecap="round"/>`
  + path('M60 36C72 28 128 28 140 36C146 42 146 52 138 56C124 50 78 50 62 56C54 52 54 42 60 36Z', SNOW)
  + `<g transform="rotate(${wave(t) * 7} 156 8)"><circle cx="163" cy="24" r="12" fill="${SNOW}"/></g></g>`;

const pine = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">`
  + path('M-8 -20L8 -20L9 20L-9 20Z', '#5B5F65')
  + path('M0 -170L34 -112L20 -114L50 -62L32 -64L64 -10L-64 -10L-32 -64L-50 -62L-20 -114L-34 -112Z', GREEN)
  + path('M0 -170L34 -112C20 -122 12 -106 2 -116C-10 -104 -20 -122 -34 -112Z', SNOW)
  + path('M26 -104L50 -62C36 -72 20 -56 4 -66C-12 -54 -32 -72 -50 -62L-26 -104C-8 -96 10 -96 26 -104Z', PINE)
  + path('M50 -62C36 -74 18 -62 2 -72C-14 -62 -34 -74 -50 -62C-34 -58 -16 -50 0 -58C16 -50 36 -58 50 -62Z', SNOW) + '</g>';

// Snow: three flakes to a column, a third of the way apart, so the loop has no seam.
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const flakes = Array.from({ length: 26 }, (_, i) => ({ x: (i + rnd() * 0.8) * (W / 26), y: rnd() * H, r: 3 + rnd() * 5, s: rnd(), front: i % 3 === 0 }));
const snow = (t, front) => flakes.filter((f) => f.front === front).map((f) => [0, 1, 2].map((k) => {
  const y = (f.y + ((k + t) * (H + 40)) / 3) % (H + 40) - 20;
  return `<circle cx="${(f.x + k * 17 + wave(t, 1, f.s) * 9).toFixed(1)}" cy="${y.toFixed(1)}" r="${(f.r * (front ? 1.25 : 1)).toFixed(1)}" fill="${front ? SNOW : '#C9C9C6'}"/>`;
}).join('')).join('');

const swing = (x, k, t, shift) => `<g transform="translate(${x} -40) rotate(${wave(t, 1, shift) * 4}) scale(${k}) translate(-90 0)">${rough(lantern, 4)}</g>`;
const drift = (x, y, k, t, shift) => `<g transform="translate(${x + wave(t, 1, shift) * 8} ${y}) scale(${k})">${rough(cloud, 4)}</g>`;

const scene = (t) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block">
<rect width="${W}" height="${H}" fill="${INK}"/>
${rough('<circle cx="880" cy="150" r="66" fill="#F3F2EE"/>', 8)}
${drift(860, 150, 0.72, t, 0)}${drift(250, 70, 0.66, t, 0.4)}
${rough(path('M-20 420C90 320 190 310 300 400C380 300 520 280 640 410C740 320 850 330 930 410C1030 310 1130 310 1230 400L1230 620L-20 620Z', '#5B5F65')
    + path('M96 344C150 318 210 330 256 366C226 356 214 372 188 356C164 372 130 346 96 344ZM1034 344C1080 322 1140 322 1186 362C1160 352 1144 368 1120 352C1094 366 1068 344 1034 344Z', SNOW), 7)}
${rough(pine(150, 500, 1.05) + pine(262, 520, 0.72) + pine(1050, 500, 1.1) + pine(938, 524, 0.74), 4)}
${snow(t, false)}
<g transform="translate(600 ${(330 + wave(t) * 4).toFixed(1)}) scale(2.05) translate(-100 -92)">${roughen(goatAt(t) + hat(t), -30, -50, 260, 280, 4, 0.06, 7)}</g>
${rough(path('M-20 500C120 450 300 462 430 500C520 476 690 474 780 502C920 454 1090 452 1230 496L1230 620L-20 620Z', SNOW)
    + '<path d="M120 530C190 508 270 512 326 536M850 534C930 508 1010 510 1072 532M520 548C570 536 630 536 676 550" fill="none" stroke="#DDDCD8" stroke-width="8" stroke-linecap="round"/>', 7)}
${swing(96, 0.62, t, 0)}${swing(1112, 0.74, t, 0.3)}
${snow(t, true)}</svg>`;

fs.mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
for (let i = 0; i < FRAMES; i++) {
  await page.setContent(`<body style="margin:0">${scene(i / FRAMES)}`);
  await page.screenshot({ path: `${dir}/${String(i).padStart(2, '0')}.png` });
}
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%02d.png`, '-filter_complex',
  'split[a][b];[a]palettegen=max_colors=40:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle', '-loop', '0', OUT]);
console.log(OUT, fs.statSync(OUT).size);
