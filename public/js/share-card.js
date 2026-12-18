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
