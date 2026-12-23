// SVG of a placed design, for the on-screen preview. Same geometry as the PNG.

import { GLYPH_PATHS } from './glyphs.js';
import { markSvg } from './brush.js';

export function renderSvg(placed, { width, height, ink, paper = null, labelAlpha = 1, crop = false, sealInk = null }) {
  let rects = '';
  for (const r of placed.rows) for (const [a, b] of r.spans) rects += `M${a} ${r.y}h${b - a}v${r.h}h${a - b}z`;
  const glyph = (g) => `<path transform="translate(${g.x} ${g.y}) scale(${g.em / 1000})" d="${GLYPH_PATHS[g.key]}"${g.key.startsWith('L') && labelAlpha !== 1 ? ` fill-opacity="${labelAlpha}"` : ''}/>`;
  // crop: tight viewBox around the design (with a margin), for small previews.
  let vb = `0 0 ${width} ${height}`;
  if (crop) {
    const xs = placed.glyphs.map((g) => [g.x, g.x + g.em]).flat().concat(placed.rows.flatMap((r) => r.spans.flat()));
    const x0 = Math.min(...xs); const x1 = Math.max(...xs);
    const m = Math.round((x1 - x0) * 0.12);
    vb = `${x0 - m} ${placed.top - m} ${x1 - x0 + 2 * m} ${placed.height + 2 * m}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="${ink}">${paper && !crop ? `<rect width="${width}" height="${height}" fill="${paper}"/>` : ''}<path d="${rects}"/>${placed.glyphs.map(glyph).join('')}${(placed.marks || []).map((m) => markSvg(m, sealInk)).join('')}</svg>`;
}
