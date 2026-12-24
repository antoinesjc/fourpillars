// Writes the paper-cut pictures of the sayings pages to public/img/sayings/ (drawings: scenes.mjs).
// Run: node tools/sayings/art.mjs
import fs from 'node:fs';
import { SCENES, svg } from './scenes.mjs';

const OUT = new URL('../../public/img/sayings/', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });
for (const name of Object.keys(SCENES)) fs.writeFileSync(`${OUT}${name}.svg`, svg(name));
console.log(`${Object.keys(SCENES).length} pictures in ${OUT}`);
