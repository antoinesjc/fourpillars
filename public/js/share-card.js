// Share or download a story card (/api/card/...). On phones the share sheet offers Instagram
// Stories, WhatsApp and the rest; where sharing files is not supported, the card downloads.
import { track } from '/js/hit.js';

// Same as CARD_VERSION in src/card/cards.js (a test checks): a new value makes browsers fetch the new card.
export const CARD_V = 3;

async function cardFile(url, filename) {
  const res = await fetch(url, { credentials: 'same-origin' });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Could not load the card.');
  return new File([await res.blob()], filename, { type: 'image/png' });
}

function download(url) {
  const a = document.createElement('a');
  a.href = `${url}${url.includes('?') ? '&' : '?'}download=1`;
  a.download = '';
  document.body.append(a);
  a.click();
  a.remove();
}

/** Buttons for one card. opts: { url, filename, text, label } */
export function cardButtons({ url, filename, text, label }) {
  const wrap = document.createElement('div');
  wrap.className = 'sc-btns';
  const share = document.createElement('button');
  share.type = 'button';
  share.className = 'rd-btn';
  share.textContent = '↗ SHARE TO STORIES';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'rd-btn is-light';
  save.textContent = '↓ DOWNLOAD';
  const note = document.createElement('p');
  note.className = 'rd-small sc-note';
  note.hidden = true;
  wrap.append(share, save, note);

  // Fetch the image early, so the share sheet can open straight from the tap.
  let file = null;
  cardFile(url, filename).then((f) => { file = f; }).catch(() => {});

  share.addEventListener('click', async () => {
    track('card', `share-${label}`);
    try {
      const f = file || await cardFile(url, filename);
      if (navigator.canShare?.({ files: [f] })) {
        await navigator.share({ files: [f], text });
        return;
      }
    } catch (e) {
      if (e.name === 'AbortError') return; // closed the share sheet
    }
    download(url);
    note.textContent = 'Saved to your downloads. Open Instagram, add a story and pick it from your photos.';
    note.hidden = false;
  });
  save.addEventListener('click', () => { track('card', `download-${label}`); download(url); });
  return wrap;
}

// Every design comes in two looks. The chosen one is remembered on this device.
const LOOKS = [['paper', 'Paper-cut'], ['pixel', 'Pixel']];
export const savedLook = () => { try { return localStorage.getItem('fp_look') === 'pixel' ? 'pixel' : 'paper'; } catch { return 'paper'; } };
export const saveLook = (look) => { try { localStorage.setItem('fp_look', look); } catch { /* private window */ } };

/** The address, file name and click label of one card. */
export function cardInfo(code, style, look, dmName) {
  const paper = look === 'paper';
  return {
    url: `/api/card/dm/${code}.png?style=${style}&look=${look}&v=${CARD_V}`,
    filename: `four-pillars-${dmName.toLowerCase().replace(' ', '-')}-${paper ? 'paper-cut-' : ''}${style}.png`,
    label: `dm-${paper ? 'paper-' : ''}${style}`,
  };
}

/**
 * Cards that swipe between the two looks. All cards of one group turn together, by swiping any
 * of them or with the switch.
 *   const looks = cardLooks((look) => ...);   called at once, and after each change
 *   looks.element                             the "Paper-cut | Pixel" switch
 *   looks.card((look) => src, alt)            one swipeable card
 */
export function cardLooks(onChange) {
  let current = savedLook();
  const cards = new Set();
  const element = document.createElement('div');
  element.className = 'zc-choices sc-looks';
  element.setAttribute('role', 'group');
  element.setAttribute('aria-label', 'Card style');
  element.innerHTML = LOOKS.map(([l, t]) => `<button type="button" class="zc-choice" data-look="${l}">${t}</button>`).join('');
  const index = () => LOOKS.findIndex(([l]) => l === current);
  const mark = () => {
    for (const b of element.children) b.setAttribute('aria-pressed', String(b.dataset.look === current));
    for (const c of cards) c.dataset.look = current;
  };
  const align = (card, behavior) => { const t = card.firstElementChild; t.scrollTo({ left: index() * t.clientWidth, behavior }); };
  const set = (look, from) => {
    if (look === current) return;
    current = look;
    saveLook(look);
    const behavior = matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth';
    for (const c of cards) if (c !== from) align(c, behavior);
    mark();
    onChange(look);
  };
  element.addEventListener('click', (e) => { const b = e.target.closest('[data-look]'); if (b) set(b.dataset.look); });

  const card = (src, alt) => {
    const box = document.createElement('div');
    box.className = 'sc-swipe';
    box.innerHTML = `<div class="sc-track">${LOOKS.map(([l]) => `<img class="sc-img" data-look="${l}" width="540" height="960" loading="lazy">`).join('')}</div><span class="sc-dots" aria-hidden="true"><i></i><i></i></span>`;
    const track = box.firstElementChild;
    const imgs = [...track.children];
    const draw = (nextSrc, nextAlt) => {
      for (const [i, img] of imgs.entries()) { img.alt = `${nextAlt}, ${LOOKS[i][1].toLowerCase()} style`; img.src = nextSrc(LOOKS[i][0]); }
    };
    draw(src, alt);
    // Once one look is there, get the other, so a swipe never shows an empty card.
    for (const img of imgs) img.addEventListener('load', () => { for (const other of imgs) other.loading = 'eager'; }, { once: true });
    let timer;
    track.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (track.clientWidth) set(LOOKS[Math.round(track.scrollLeft / track.clientWidth)]?.[0] || current, box);
      }, 120);
    }, { passive: true });
    // Hidden tabs and turned phones: back to the current look at the new width.
    new ResizeObserver(() => { if (track.clientWidth) align(box, 'instant'); }).observe(track);
    cards.add(box);
    box.dataset.look = current;
    box.draw = draw;
    return box;
  };
  mark();
  onChange(current);
  return { element, card, get look() { return current; } };
}
