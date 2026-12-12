// Homepage shop: fixed Zodiac Collection pieces (all twelve animals, or one), on Printify's
// own product photos. Prices depend on where it ships; the checkout is the same Stripe one.
import { gallery, wireGallery } from '/js/gallery.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const ORDER = ['tote', 'tee', 'print', 'mug'];
const US_ZONE = /^America\/(New_York|Chicago|Denver|Phoenix|Los_Angeles|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Yakutat|Metlakatla|Menominee)|^Pacific\/Honolulu/;

export async function initShop() {
  const root = $('shop');
  if (!root) return;
  let cat;
  try {
    const res = await fetch('/api/shop');
    if (!res.ok) throw new Error(String(res.status));
    cat = await res.json();
  } catch { return; } // without the shop, the animal grid still shows
  const region = US_ZONE.test(Intl.DateTimeFormat().resolvedOptions().timeZone || '') ? 'us' : 'intl';
  const state = { design: 'twelve', product: 'tote', colour: 'natural', size: 'one', region };
  const zh = Object.fromEntries(cat.animals.map((a) => [a.id, a.zh]));
  root.classList.add('sp-ready');

  $('sp-tabs').innerHTML = ORDER.map((id) => `<button type="button" role="tab" class="zc-tab" data-product="${id}">${esc(cat.products[id].tab)}</button>`).join('');
  const file = (over = {}) => {
    const s = { ...state, ...over };
    return `/merch/print/v${cat.v}/${s.design}/${s.product}-${s.colour}${s.product === 'print' ? `-${s.size}` : ''}.png`;
  };

  function draw() {
    const p = cat.products[state.product];
    const animal = state.design.startsWith('animal-') ? state.design.slice(7) : null;
    for (const b of root.querySelectorAll('.sp-pick')) b.setAttribute('aria-pressed', String(b.dataset.design === state.design));
    for (const t of $('sp-tabs').children) t.setAttribute('aria-selected', String(t.dataset.product === state.product));
    $('sp-name').innerHTML = animal
      ? `<span class="sp-name-zh">${esc(zh[animal])}</span> The ${esc(animal[0].toUpperCase() + animal.slice(1))}`
      : '<span class="sp-name-zh">十二</span> The Twelve';
    $('sp-desc').textContent = cat.descriptions[animal ? 'animal' : 'twelve'][state.product];
    $('sp-colour-opt').hidden = p.colours.length < 2;
    $('sp-size-opt').hidden = p.sizes.length < 2;
    $('sp-colours').innerHTML = p.colours.map((c) => `<button type="button" class="zc-choice" data-colour="${c.id}" aria-pressed="${c.id === state.colour}"><span class="zc-swatch" style="background: ${c.swatch}"></span>${esc(c.label)}</button>`).join('');
    $('sp-sizes').innerHTML = p.sizes.map((s) => `<button type="button" class="zc-choice" data-size="${s.id}" aria-pressed="${s.id === state.size}">${esc(s.label)}</button>`).join('');
    $('sp-ship').innerHTML = [['us', 'United States'], ['intl', 'Other countries']].map(([id, label]) => `<button type="button" class="zc-choice" data-region="${id}" aria-pressed="${id === state.region}">${label}</button>`).join('');
    const size = p.sizes.find((s) => s.id === state.size);
    $('sp-price').textContent = money(state.region === 'intl' ? size.priceIntl : size.price);
    $('sp-order').textContent = cat.open ? 'ORDER' : 'NOTIFY ME';

    // Keep the photo the buyer was looking at when only the design or colour changes.
    const oldTrack = $('sp-stage').querySelector('.zc-track');
    const shot = oldTrack && state.shown === state.product ? Math.round(oldTrack.scrollLeft / Math.max(1, oldTrack.clientWidth)) : 0;
    state.shown = state.product;
    const alt = `${animal ? `The ${animal}` : 'All twelve animals'}, ${p.name.toLowerCase()}`;
    // The print photos are of the 12 x 16 poster, so show that layout on them.
    const art = file(state.product === 'print' ? { size: '12x16' } : {});
    $('sp-stage').classList.add('zc-stage-photo');
    $('sp-stage').innerHTML = gallery(state.product, state.colour, art, alt);
    wireGallery($('sp-stage'), () => {
      $('sp-stage').classList.remove('zc-stage-photo');
      $('sp-stage').innerHTML = `<div class="zc-paper" style="width: 62%"><img src="${file()}" alt="${esc(alt)}"></div>`;
    });
    const track = $('sp-stage').querySelector('.zc-track');
    if (track && shot) track.scrollLeft = Math.min(shot, track.children.length - 1) * track.clientWidth;
  }

  function pick(product) {
    const p = cat.products[product];
    state.product = product;
    if (!p.colours.some((c) => c.id === state.colour)) state.colour = p.colours[0].id;
    if (!p.sizes.some((s) => s.id === state.size)) state.size = p.sizes[product === 'tee' ? 1 : 0].id;
    draw();
  }

  root.querySelector('.sp-picks').addEventListener('click', (ev) => { const b = ev.target.closest('[data-design]'); if (b) { state.design = b.dataset.design; draw(); } });
  $('sp-tabs').addEventListener('click', (ev) => { const b = ev.target.closest('[data-product]'); if (b) pick(b.dataset.product); });
  $('sp-colours').addEventListener('click', (ev) => { const b = ev.target.closest('[data-colour]'); if (b) { state.colour = b.dataset.colour; draw(); } });
  $('sp-sizes').addEventListener('click', (ev) => { const b = ev.target.closest('[data-size]'); if (b) { state.size = b.dataset.size; draw(); } });
  $('sp-ship').addEventListener('click', (ev) => { const b = ev.target.closest('[data-region]'); if (b) { state.region = b.dataset.region; draw(); } });
  $('sp-order').addEventListener('click', async () => {
    const btn = $('sp-order');
    $('sp-error').hidden = true;
    if (!cat.open) {
      // Shop not switched on yet: count interest and point to the letter.
      fetch('/api/interest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId: `fixed-${state.design}-${state.product}` }) }).catch(() => {});
      $('waitlist')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    btn.disabled = true;
    btn.textContent = 'ONE MOMENT';
    addEventListener('pageshow', () => { btn.disabled = false; btn.textContent = 'ORDER'; }, { once: true });
    try {
      const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ design: state.design, product: state.product, colour: state.colour, size: state.size, region: state.region }) });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Something went wrong. Please try again.');
      location.href = data.url;
    } catch (err) {
      $('sp-error').textContent = err.message;
      $('sp-error').hidden = false;
      btn.disabled = false;
      btn.textContent = 'ORDER';
    }
  });
  pick('tote');
}
