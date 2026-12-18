// Swipeable galleries of Printify's own product photos with a print warped onto them.
// Shared by the homepage shop. (The reading page keeps its own copy for now.)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Printify's own photos of each blank product (1200 x 1200 px), flat, worn and in rooms.
// h maps a point of the print canvas, as fractions (0..1) of its width and height, to the
// photo: a homography measured from calibration prints with coloured squares in the corners.
// clip keeps only the part of the print on the side of the object facing the camera.
export const CLIP = { L: 'inset(0 50% 0 0)', R: 'inset(0 0 0 50%)', J: 'inset(6% 4% 6% 50%)' };
export const SHOTS = {
  tee: { aspect: 1.134312, shots: [
    { cam: 'front', h: [456.37,6.03661,370.529,0.443796,529.314,336.659,0.000927671,0.00613779,1.0] },
    { cam: 'person-4-front', h: [412.493,107.828,419.22,28.0999,606.833,453.224,0.0517281,0.183977,1.0] },
    { cam: 'person-2', h: [340.763,-3.82471,430.336,2.30866,433.701,461.161,-0.0134124,0.0127182,1.0] },
    { cam: 'person-3-front', h: [255.844,-9.27221,416.206,-89.7603,372.865,484.451,-0.125773,-0.0210146,1.0] },
    { cam: 'person-1-front', h: [420.521,73.1124,407.754,57.6875,631.923,492.051,0.114904,0.223282,1.0] },
  ] },
  print: { aspect: 1.333333, shots: [
    { cam: 'context-5', h: [369.444,-1.33016,414.692,-0.277618,492.064,264.691,-0.000228849,-0.00213112,1.0] },
    { cam: 'front', h: [738.118,0.155948,230.396,1.76112e-11,983.93,107.804,1.20671e-13,0.00061156,1.0] },
    { cam: 'context-2', h: [454.83,-9.84858,391.244,55.2466,606.598,243.115,0.0611672,-0.0166101,1.0] },
    { cam: 'context-3', h: [389.313,-3.29546,437.656,25.1215,507.005,222.877,0.0408418,-0.00545931,1.0] },
    { cam: 'context-4', h: [368.176,-0.105334,361.722,-0.306332,491.462,121.721,-0.000687973,-1.96426e-07,1.0] },
  ] },
  mug: { aspect: 0.466667, shots: [
    { cam: 'right', h: [1213.95,28.3236,-482.942,35.1402,700.925,217.888,-0.11236,0.0537397,1.0], clip: CLIP.R },
    { cam: 'context-1', h: [966.454,43.8315,-161.596,88.7315,559.982,201.531,-0.100408,0.0703776,1.0], clip: CLIP.R },
    { cam: 'context-4', h: [1114.33,5.26306,-336.481,-3.39841,617.389,350.836,-0.078062,0.0151892,1.0], clip: CLIP.R },
    { cam: 'context-6', h: [1149.73,32.0451,-284.788,-33.3537,599.055,487.351,-0.0720524,0.0531065,1.0], clip: CLIP.R },
    { cam: 'context-8', h: [1110.77,10.2296,488.318,33.2801,540.628,279.207,0.0627604,0.0133498,1.0], clip: CLIP.L },
    { cam: 'context-7', h: [824.57,6.6366,356.964,-40.8444,468.001,303.235,-0.0815453,0.00334621,1.0], clip: CLIP.L },
  ] },
  journal: { aspect: 0.701107, shots: [
    { cam: 'front', h: [1571.35,-1.79372,-545.076,0.792873,1098.93,48.3829,0.000809054,-0.0028316,1.0], clip: CLIP.J },
    { cam: 'context', h: [860.157,-588.828,154.218,373.238,371.276,-63.6231,-0.183917,-0.182979,1.0], clip: CLIP.J },
    { cam: 'opened', h: [1676.44,49.4758,-630.454,-8.86707,1125.58,140.374,0.00163567,0.0794737,1.0], clip: CLIP.J },
    { cam: 'cover', h: [1152.51,-97.5607,16.5625,74.2094,577.219,210.39,0.0329787,-0.162458,1.0], clip: CLIP.J },
  ] },
  tote: { aspect: 1.2, shots: [
    { cam: 'context-front', h: [373.783,-49.0297,470.634,16.679,420.925,551.611,0.0182361,-0.0583772,1.0] },
    { cam: 'front', h: [349.627,2.65439,425.036,0.957602,421.666,574.049,0.00122448,0.00465412,1.0] },
    { cam: 'person-4-front', h: [247.053,1.21493,427.704,1.35302,300.501,456.587,-0.00102582,0.0065275,1.0] },
    { cam: 'person-front', h: [227.079,-21.6775,480.69,8.40507,334.006,571.839,-0.0295631,0.0190532,1.0] },
    { cam: 'person-2-front', h: [233.877,-37.5607,345.707,27.433,246.125,601.723,0.0132508,-0.0293542,1.0] },
    { cam: 'lifestyle-front', h: [306.291,-1.83942,466.483,-15.1869,403.049,501.969,-0.0498759,0.00171459,1.0] },
  ] },
  // The tarot Day Master card as a print (src/card/print.js), on the blank drafts
  // "Site mockup: blank card poster 10x17" and "... framed card print 12x18".
  'card-poster': { aspect: 1.7, shots: [
    { cam: 'front-2', h: [579.382,0.00713739,310.325,0.0286182,983.296,108.363,3.78415e-05,2.14015e-05,1.0] },
    { cam: 'front', h: [579.382,0.00713739,310.325,0.0286182,983.296,108.363,3.78415e-05,2.14015e-05,1.0] },
    { cam: 'context-4', h: [307.732,0.0193383,392.693,-0.00458703,522.101,106.716,0.000144799,4.77489e-05,1.0] },
    { cam: 'context-5', h: [308.002,0.0141377,445.663,-0.270524,524.229,249.666,-0.000949346,4.74116e-05,1.0] },
    { cam: 'context-2', h: [377.413,-9.67437,427.336,45.4022,642.346,228.061,0.0502665,-0.0160526,1.0] },
  ] },
  'card-framed': { aspect: 1.5, shots: [
    { cam: 'front', h: [583.095,0.0563212,308.174,-0.0827432,874.677,162.728,-8.16008e-05,8.13763e-05,1.0] },
    { cam: 'side', h: [549.978,0.474516,372.925,54.9127,879.751,161.986,0.0917197,0.00121101,1.0] },
    { cam: 'context-2', h: [252.088,-14.6752,475.747,0.588354,355.987,561.729,0.00119176,-0.0240687,1.0] },
    { cam: 'context-1', h: [185.397,0.154885,502.57,-0.82063,278.461,395.599,-0.000688602,0.000303696,1.0] },
  ] },
};
// Pieces that exist as real Printify products (cap, crewneck, ...): their photos already
// show the art, so these shots have no homography and nothing is drawn over them.
const PHOTOS = {
  sticker: ['front'],
  card: ['front', 'open-cover', 'inside-open', 'set', 'back', 'envelopes'],
  cap: ['front', 'person-1-front', 'person-2-front', 'left', 'back'],
  crew: ['front', 'person-1', 'person-2', 'person-3', 'folded', 'lifestyle'],
  hoodie: ['front', 'person-1', 'person-2', 'folded', 'lifestyle'],
  phone: ['front', 'close-up', 'close-up-2', 'context-1', 'layers'],
  socks: ['front', 'woman-right', 'man-left', 'context-1', 'context-2', 'back'],
};
for (const [k, cams] of Object.entries(PHOTOS)) SHOTS[k] = { aspect: 1, shots: cams.map((cam) => ({ cam })) };
const SHOT_PX = 1200;
const DESIGN_BASE = 600; // the design is laid out at this width, then warped onto the photo

function shotMatrix(h, w, ht) {
  const [a, b, c, d, e, f, g, hh, i] = h;
  return `matrix3d(${a / w},${d / w},0,${g / w},${b / ht},${e / ht},0,${hh / ht},0,0,1,0,${c},${f},0,${i})`;
}

const printImg = (s, href, w, ht, lazy) => (s.h ? `<img class="zc-shot-print" src="${href}" alt=""${lazy ? ' loading="lazy"' : ''} style="width:${w}px;height:${ht}px;transform:${shotMatrix(s.h, w, ht)}${s.clip ? `;clip-path:${s.clip}` : ''}">` : '');

// key: the photo set in /api/mockup/<key>/..., the product itself unless it is a made piece
// such as cap-dragon. scene: an optional branded photo shown first (rice-paper scene with the
// print already on it, from scripts/shop-scenes/build.py).
export function gallery(product, colour, href, alt, key = product, scene = null) {
  const { aspect, shots } = SHOTS[product];
  const w = DESIGN_BASE;
  const ht = Math.round(DESIGN_BASE * aspect * 10) / 10;
  const all = scene ? [{ scene }, ...shots] : shots;
  const slides = all.map((s, n) => `<div class="zc-shot" role="group" aria-roledescription="slide" aria-label="${n + 1} of ${all.length}">
<div class="zc-shot-inner${s.scene ? ' zc-shot-scene' : ''}">
<img class="zc-shot-photo" src="${s.scene || `/api/mockup/${key}/${colour}/${s.cam}.jpg`}" alt="" width="${SHOT_PX}" height="${SHOT_PX}"${n ? ' loading="lazy"' : ''}>
${s.scene ? '' : printImg(s, href, w, ht, false)}
</div></div>`).join('');
  return `<div class="zc-gallery zc-gallery-${colour}" role="region" aria-roledescription="carousel" aria-label="${esc(alt)}">
<div class="zc-track" tabindex="0">${slides}</div>
<button type="button" class="zc-nav zc-prev" aria-label="Previous photo">‹</button>
<button type="button" class="zc-nav zc-next" aria-label="Next photo">›</button>
<div class="zc-dots">${all.map((_, n) => `<button type="button" class="zc-dot" data-shot="${n}" aria-label="Photo ${n + 1}"${n ? '' : ' aria-current="true"'}></button>`).join('')}</div>
</div>`;
}

// Size the 1200 px shots to the stage, and keep the dots in step with swiping.
export function wireGallery(root, onEmpty) {
  const g = root.querySelector('.zc-gallery');
  if (!g) return;
  const track = g.querySelector('.zc-track');
  const fit = () => g.style.setProperty('--zc-s', String(track.clientWidth / SHOT_PX));
  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(track);
  const at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const go = (n) => {
    const count = track.children.length;
    track.scrollTo({ left: ((n + count) % count) * track.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const sync = () => {
    const n = at();
    g.querySelectorAll('.zc-dot').forEach((d, i) => d.toggleAttribute('aria-current', i === n));
  };
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  g.querySelector('.zc-prev').addEventListener('click', () => go(at() - 1));
  g.querySelector('.zc-next').addEventListener('click', () => go(at() + 1));
  g.querySelector('.zc-dots').addEventListener('click', (ev) => { const d = ev.target.closest('[data-shot]'); if (d) go(Number(d.dataset.shot)); });
  track.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight') { ev.preventDefault(); go(at() + 1); }
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(at() - 1); }
  });
  // A photo that can't load drops out; with none left, the drawn tee takes over.
  g.addEventListener('error', (ev) => {
    if (!ev.target.classList || !ev.target.classList.contains('zc-shot-photo')) return;
    const slide = ev.target.closest('.zc-shot');
    const i = [...track.children].indexOf(slide);
    slide.remove();
    g.querySelectorAll('.zc-dot')[i]?.remove();
    g.querySelectorAll('.zc-dot').forEach((d, n) => { d.dataset.shot = String(n); d.setAttribute('aria-label', `Photo ${n + 1}`); });
    if (!track.children.length) onEmpty();
    else sync();
  }, true);
}


// One photo with the print on it, scaled to its box: for product cards.
export function still(product, colour, href, cam, alt, key = product) {
  const { aspect, shots } = SHOTS[product];
  const s = shots.find((x) => x.cam === cam) || shots[0];
  const w = DESIGN_BASE;
  const ht = Math.round(DESIGN_BASE * aspect * 10) / 10;
  return `<div class="zc-still zc-gallery-${colour}" role="img" aria-label="${esc(alt)}"><div class="zc-shot-inner">
<img class="zc-shot-photo" src="/api/mockup/${key}/${colour}/${s.cam}.jpg" alt="" width="${SHOT_PX}" height="${SHOT_PX}" loading="lazy">
${printImg(s, href, w, ht, true)}
</div></div>`;
}

// A branded rice-paper photo (print already on it) as a product card image.
export function sceneStill(src, alt) {
  return `<div class="zc-still zc-still-scene" role="img" aria-label="${esc(alt)}"><img src="${src}" alt="" width="${SHOT_PX}" height="${SHOT_PX}" loading="lazy"></div>`;
}

// Keep every .zc-still inside root scaled to its width.
export function fitStills(root) {
  const fit = (el) => el.style.setProperty('--zc-s', String(el.clientWidth / SHOT_PX));
  const ro = window.ResizeObserver ? new ResizeObserver((es) => es.forEach((e) => fit(e.target))) : null;
  root.querySelectorAll('.zc-still').forEach((el) => { fit(el); ro?.observe(el); });
}
