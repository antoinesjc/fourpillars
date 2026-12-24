// The tarot Day Master card as a print (poster or framed print), ordered for this
// chart through the same Stripe popup and Printify flow as the rest of the shop.
//
//   import { printOffer } from '/js/card-prints.js';
//   el.append(await printOffer({ code, from: 'reading' | 'account' }));
//
// The offer comes folded inside a closed <details> toggle ("+ Order your tarot card as a print")
// so it never pulls attention from the reading or the cards around it.

import { pay } from '/js/pay.js';
import { track } from '/js/hit.js';
import { CARD_V, savedLook, saveLook } from '/js/share-card.js';
import { gallery, wireGallery } from '/js/gallery.js';

const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ESC[c]);
// Prices differ for US and other addresses; guess from the time zone, the buyer can switch.
const usZone = /^America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Yakutat|Metlakatla|Menominee)|^Pacific\/Honolulu/;

let prints = null;
function load() {
  prints ||= fetch('/api/card/prints').then((r) => r.json()).then((d) => d.prints || []).catch(() => { prints = null; return []; });
  return prints;
}

export async function printOffer(opts) {
  const fold = document.createElement('details');
  fold.className = 'cp-fold';
  const sum = document.createElement('summary');
  sum.textContent = 'Order your tarot card as a print';
  const box = await printBox(opts);
  if (!box.childElementCount) return box; // no prints on sale: no toggle either
  fold.append(sum, box);
  return fold;
}

async function printBox({ code, from = 'reading' }) {
  const list = await load();
  const box = document.createElement('div');
  box.className = 'cp-box';
  if (!list.length) return box;
  const state = { print: list[0].id, region: usZone.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'us' : 'intl', look: savedLook() };
  const img = (id) => `/api/card/print/v${CARD_V}/${id}/${state.look === 'paper' ? 'p' : ''}${code}.png?preview=1`;
  box.innerHTML = `<div class="cp-show"></div>
<div class="cp-copy">
<span class="rd-label" style="color:#CF3F27">YOUR CARD AS A PRINT · 印</span>
<h3 class="cp-title">Hang your Day Master on the wall.</h3>
<p class="rd-small cp-desc" style="margin:0"></p>
<div class="zc-choices cp-looks" role="group" aria-label="Style">${[['paper', 'Paper-cut'], ['pixel', 'Pixel']].map(([id, label]) => `<button type="button" class="zc-choice" data-look="${id}">${label}</button>`).join('')}</div>
<div class="zc-choices cp-prints" role="group" aria-label="Print">${list.map((p) => `<button type="button" class="zc-choice" data-print="${p.id}">${esc(p.name)} · ${esc(p.size)}</button>`).join('')}</div>
<div class="zc-choices cp-ship" role="group" aria-label="Shipping to">${[['us', 'United States'], ['intl', 'Other countries']].map(([id, label]) => `<button type="button" class="zc-choice" data-region="${id}">${label}</button>`).join('')}</div>
<div class="sc-btns"><span class="zc-price cp-price"></span><span class="rd-small">free shipping</span></div>
<div class="sc-btns"><button type="button" class="rd-btn cp-buy">Buy this print</button></div>
<p class="rd-small cp-err" style="margin:0;color:#CF3F27" hidden></p>
</div>`;
  const draw = () => {
    const p = list.find((x) => x.id === state.print);
    // Printify's own photos of the blank print, on rice paper, with this chart's card warped on.
    const show = box.querySelector('.cp-show');
    if (show.dataset.print !== p.id + state.look) {
      show.dataset.print = p.id + state.look;
      show.innerHTML = gallery(`card-${p.id}`, 'card', img(p.id), `${p.name}, ${p.size}: your Day Master card`, `card-${p.id}`, null, state.look === 'paper' ? 'paper' : '');
      wireGallery(show, () => { show.innerHTML = `<img class="cp-img" src="${img(p.id)}" alt="">`; });
    }
    box.querySelector('.cp-desc').textContent = p.description;
    box.querySelector('.cp-price').textContent = money(state.region === 'intl' ? p.priceIntl : p.price);
    for (const b of box.querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === state.look));
    for (const b of box.querySelectorAll('button[data-print]')) b.setAttribute('aria-pressed', String(b.dataset.print === state.print));
    for (const b of box.querySelectorAll('[data-region]')) b.setAttribute('aria-pressed', String(b.dataset.region === state.region));
  };
  box.querySelector('.cp-looks').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-look]');
    if (b) { state.look = b.dataset.look; saveLook(state.look); draw(); track('pick', `look-${state.look}`); }
  });
  box.querySelector('.cp-prints').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-print]');
    if (b) { state.print = b.dataset.print; draw(); track('pick', `card-${state.print}`); }
  });
  box.querySelector('.cp-ship').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-region]');
    if (b) { state.region = b.dataset.region; draw(); }
  });
  const buy = box.querySelector('.cp-buy');
  const err = box.querySelector('.cp-err');
  buy.addEventListener('click', async () => {
    buy.disabled = true; err.hidden = true;
    track('buy', `card-${state.print}`);
    try {
      await pay('/api/checkout', { cardPrint: state.print, code, look: state.look, region: state.region, from });
    } catch (e) {
      err.textContent = e.message; err.hidden = false;
    }
    buy.disabled = false;
  });
  draw();
  return box;
}
