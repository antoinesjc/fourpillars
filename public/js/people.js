// Account page: "My lucky elements", "My people" (saved charts for family and friends, compare
// any two, invite by email) and invites waiting for an answer. Talks to /api/account/* (src/people.js).
import { wirePlaceSearch } from '/js/signup.js';
import { renderCollection, collectionMarkup } from '/js/collection.js';
import { deepDiveMarkup } from '/js/luck.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const EL = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water' };
const EL_CHAR = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水' };
const EL_HEX = { wood: '#5E8A5C', fire: '#A33A2C', earth: '#5C3D24', metal: '#F2EEE6', water: '#3B5B7A' };
const COMPASS = ['NW', 'N', 'NE', 'W', 'C', 'E', 'SW', 'S', 'SE'];

async function api(path, body) {
  const res = await fetch(`/api/account/${path}`, body === undefined ? {} : {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

// --- lucky elements ------------------------------------------------------------------------

export function renderLucky(d) {
  const box = $('ac-lucky');
  const L = d.lucky;
  if (!L) { box.hidden = true; return; }
  const [p1, p2] = [L.primary, L.secondary];
  const dirCls = (c) => (L.directions[p1].includes(c) ? ` class="on" style="background:${EL_HEX[p1] === '#F2EEE6' ? '#22211F' : EL_HEX[p1]};border-color:${EL_HEX[p1] === '#F2EEE6' ? '#22211F' : EL_HEX[p1]}"` : L.directions[p2].includes(c) ? ' class="on2"' : '');
  box.innerHTML = `<div class="ac-head"><h2>My lucky elements</h2><span class="rd-small">From your favourable element</span></div>
<div class="lk-grid">
<div class="lk-tile is-main">
<p class="rd-label">FAVOURABLE ELEMENT</p>
<div class="lk-big"><span class="cjk" style="background:${EL_HEX[p1]};color:${p1 === 'metal' ? '#22211F' : '#F2EEE6'}">${EL_CHAR[p1]}</span><div><div class="lk-name">${EL[p1]}</div><div class="rd-small">backed by <span style="color:#F2EEE6">${EL[p2]} ${EL_CHAR[p2]}</span></div></div></div>
<p class="rd-small lk-why">${esc(L.why)}</p>
</div>
<div class="lk-tile">
<p class="rd-label">LUCKY COLOURS</p>
<div class="lk-sw">${L.colours.map((c) => `<span><i style="background:${c.hex}"></i>${esc(c.name)}</span>`).join('')}</div>
</div>
<div class="lk-tile">
<p class="rd-label">LUCKY NUMBERS</p>
<div class="lk-nums">${L.numbers.map((n) => `<b${n.element === p2 ? ' class="is-2"' : ''}>${n.n}</b>`).join('')}</div>
<p class="rd-small">${L.numbers.filter((n) => n.element === p1).map((n) => n.n).join(' and ')} for ${EL[p1]}, ${L.numbers.filter((n) => n.element === p2).map((n) => n.n).join(' and ')} for ${EL[p2]}. For dates, floors, and house and phone numbers.</p>
</div>
<div class="lk-tile is-dir">
<p class="rd-label">LUCKY DIRECTIONS</p>
<div class="lk-cmp" aria-hidden="true">${COMPASS.map((c) => `<span${dirCls(c)}>${c}</span>`).join('')}</div>
<p class="rd-small">${esc(L.directionText)} Face them at your desk, or sleep with your head toward them.</p>
</div>
</div>
<div class="lk-avoid"><span class="rd-label" style="color:#A33A2C">GO EASY ON</span><span><i class="lk-dot" style="background:${EL_HEX[L.avoid] === '#F2EEE6' ? '#FFFFFF' : EL_HEX[L.avoid]}"></i>${esc(L.avoidColours.join(', ').replace(/, ([^,]*)$/, ' and $1'))} (${EL[L.avoid]}), and ${L.avoidNumbers.join(' and ')}</span><span class="rd-small lk-tip">Tip: wear a lucky colour on this week's go-easy day.</span></div>
<details class="cp-fold lk-how"><summary>How we work it out</summary><p class="rd-small">We weigh how much of your chart supports your Day Master (its own element and the element that feeds it), with the month you were born in counting double, because the season matters most. Your chart has ${L.support} of ${L.total} in support, so your Day Master reads as <b>${L.strong ? 'strong' : 'weak'}</b>. ${L.strong ? 'A strong Day Master is helped by elements that give its energy an outlet.' : 'A weaker Day Master is helped by the element that feeds it and by more of its own.'} Colours, numbers (from the 河圖 He Tu diagram) and directions follow those elements. This is the classic "support or restrain" (扶抑) method, simplified; a full consultation also looks at climate and luck pillars.</p></details>`;
  box.hidden = false;
}

// --- my people -----------------------------------------------------------------------------

let compareSel = { a: 'me', b: null };
let giftFor = null; // id of the person whose gift box is open

function personCard(x, d) {
  const cls = x.kind === 'me' ? ' is-me' : x.kind === 'pending' ? ' is-pending' : '';
  let pillars;
  if (x.chart) {
    const P = x.chart.pillars;
    pillars = `<div class="pp-ch">${['hour', 'day', 'month', 'year'].map((k) => (P[k] ? `<span${k === 'day' ? ' class="dm"' : ''}>${P[k][0]}<br>${P[k][1]}</span>` : '<span class="q">?<br>?</span>')).join('')}</div>
<span class="rd-small pp-desc">${cap(x.chart.dayMaster.polarity)} ${EL[x.chart.dayMaster.element]} · ${cap(x.chart.animal)}</span>`;
  } else if (x.kind === 'pending') {
    pillars = `<p class="rd-small pp-desc">Invite sent to ${esc(x.email)}. Their chart shows here once they accept.</p>`;
  } else {
    pillars = `<p class="rd-small pp-desc">${x.kind === 'me' ? 'Add your birth details above.' : 'No chart saved yet.'}</p>`;
  }
  let links = '';
  if (x.kind === 'me') links = '<span class="rd-small">that\'s you</span>';
  else if (x.kind === 'pending') links = `<span class="rd-label">WAITING</span><button type="button" class="ac-link" data-remove="${x.id}" style="margin-left:auto">cancel invite</button>`;
  else {
    const reading = x.birth ? `<a href="/reading?${new URLSearchParams({ date: x.birth.date, ...(x.birth.time ? { time: x.birth.time } : {}), ...(x.birth.place ? { place: x.birth.place } : (x.birth.tz ? { tz: x.birth.tz } : {})) })}">reading &gt;</a>` : '<span class="rd-label" title="Linked account">⇄ LINKED</span>';
    links = `${reading}${x.chart && d.chart ? `<button type="button" class="ac-link" data-compare="${x.id}">compare</button>` : ''}<button type="button" class="ac-link pp-more" data-${x.kind === 'person' ? 'edit' : 'remove'}="${x.id}">${x.kind === 'person' ? 'edit' : 'remove'}</button>`;
  }
  const sel = compareSel.b === x.id ? ' is-sel' : '';
  const gift = x.kind !== 'me' && x.chart?.code && (d.collection || d.shop) ? `<button type="button" class="pp-gift" data-gift="${x.id}">🎁 <span class="pp-gift-long">MAKE THEM A </span>GIFT</button>` : '';
  return `<div class="pp-card${cls}${sel}"><span class="rd-label">${x.kind === 'me' ? 'ME' : esc(x.relation.toUpperCase())}</span><span class="pp-name">${esc(x.name)}</span>${pillars}<span class="pp-links">${links}</span>${gift}</div>`;
}

const relOptions = (d, v) => d.relations.map((r) => `<option value="${r}"${r === v ? ' selected' : ''}>${cap(r)}</option>`).join('');

function addForm(d, x) {
  const b = x?.birth || {};
  return `<form class="pp-card pp-form" data-id="${x ? x.id : ''}">
<div class="ac-head"><span class="pp-name">${x ? `Edit ${esc(x.name)}` : 'Add someone'}</span><span class="rd-small">${x ? '<button type="button" class="ac-link" data-remove-form style="color:#A33A2C">remove</button> · ' : ''}<button type="button" class="ac-link" data-cancel>cancel</button></span></div>
<div class="pp-tabs" ${x ? 'hidden' : ''}><button type="button" class="pp-tab is-on" data-tab="type">TYPE THEIR BIRTH DETAILS</button><button type="button" class="pp-tab" data-tab="invite">INVITE BY EMAIL</button></div>
<div data-pane="type" class="pp-fields">
<label class="px-field" style="flex:1 1 170px"><span class="px-label">NAME</span><input name="name" maxlength="40" value="${esc(x?.name || '')}"></label>
<label class="px-field" style="flex:1 1 150px"><span class="px-label">THEY ARE MY</span><select name="relation">${relOptions(d, x?.relation || 'partner')}</select></label>
<label class="px-field" style="flex:1 1 170px"><span class="px-label">BIRTH DATE</span><input type="date" name="date" min="1900-01-01" max="2100-12-31" value="${esc(b.date || '')}"></label>
<label class="px-field" style="flex:1 1 130px"><span class="px-label">BIRTH TIME</span><input type="time" name="time" value="${esc(b.time || '')}"></label>
<label class="px-field" style="flex:1 1 180px"><span class="px-label">BIRTHPLACE</span><input name="place" list="pp-cities" autocomplete="off" placeholder="Taipei" value="${esc(b.place || '')}"></label>
<label class="px-field" style="flex:1 1 150px"><span class="px-label">BORN (OPTIONAL)</span><select name="sex"><option value="">Not set</option><option value="m"${x?.sex === 'm' ? ' selected' : ''}>Male</option><option value="f"${x?.sex === 'f' ? ' selected' : ''}>Female</option></select></label>
<button type="submit" class="ac-btn">SAVE CHART</button>
<p class="rd-small" style="margin:0;flex-basis:100%">Don't know the birth time? Leave it empty: we read the other three pillars. "Born" only sets which way their ten-year luck pillars run, for the timing part of a compare. Only you can see the people you add.</p>
</div>
<div data-pane="invite" class="pp-fields" hidden>
<label class="px-field" style="flex:1 1 220px"><span class="px-label">THEIR EMAIL</span><input type="email" name="email" autocomplete="off" placeholder="name@example.com"></label>
<label class="px-field" style="flex:1 1 150px"><span class="px-label">THEIR NAME</span><input name="iname" maxlength="40"></label>
<label class="px-field" style="flex:1 1 150px"><span class="px-label">THEY ARE MY</span><select name="irelation">${relOptions(d, 'partner')}</select></label>
${d.name ? '' : '<label class="px-field" style="flex:1 1 150px"><span class="px-label">YOUR FIRST NAME</span><input name="from" maxlength="40" placeholder="So they know it\'s you"></label>'}
<button type="submit" class="ac-btn" ${d.peopleLimits.invitesLeft ? '' : 'disabled'}>✉ SEND INVITE</button>
<p class="rd-small" style="margin:0;flex-basis:100%">We send one email, never a reminder. Once they accept, you see each other's four pillars (not birth dates, times or places), and either of you can remove it any time. ${d.peopleLimits.invitesLeft ? `You have ${d.peopleLimits.invitesLeft} of ${d.peopleLimits.invitesPerMonth} invites left this month.` : `You've used your ${d.peopleLimits.invitesPerMonth} invites for this month.`}</p>
</div>
<datalist id="pp-cities"></datalist>
<p class="px-error" role="alert" hidden style="margin:0"></p>
</form>`;
}

export function renderPeople(d, reload, flash) {
  const box = $('ac-people');
  const list = d.people || [];
  const full = list.filter((x) => x.kind !== 'me').length >= d.peopleLimits.board;
  const comparable = list.filter((x) => x.chart);
  if (!comparable.some((x) => x.id === compareSel.a)) compareSel.a = comparable[0]?.id || 'me';
  if (!comparable.some((x) => x.id === compareSel.b && x.id !== compareSel.a)) compareSel.b = null;
  const opt = (v) => comparable.map((x) => `<option value="${x.id}"${x.id === v ? ' selected' : ''}>${esc(x.kind === 'me' ? `Me (${d.name || 'you'})` : `${x.name} (${x.relation})`)}</option>`).join('');
  box.innerHTML = `<div class="ac-head"><h2>My people</h2><span class="rd-small">Partner, kids and friends: their charts, saved next to yours</span></div>
<div class="pp-grid">${list.map((x) => personCard(x, d)).join('')}${full ? '' : '<button type="button" class="pp-add" data-add><b>+</b>add someone</button>'}</div>
${comparable.length >= 2 ? `<form class="pp-bar" id="pp-bar">
<label class="px-field"><span class="px-label">COMPARE</span><select name="a">${opt(compareSel.a)}</select></label>
<span class="pp-amp">&amp;</span>
<label class="px-field"><span class="px-label">WITH</span><select name="b"><option value="">Pick someone</option>${opt(compareSel.b)}</select></label>
<button type="submit" class="ac-btn">COMPARE CHARTS →</button>
</form><div id="pp-res"></div>` : `<p class="rd-small" style="margin:0">${d.chart ? 'Add someone to compare your charts.' : 'Save your own chart above, then add someone to compare.'}</p>`}
<p class="px-error" id="pp-error" role="alert" hidden style="margin:0"></p>`;
  if (flash) { const e = $('pp-error'); e.textContent = flash; e.hidden = false; e.classList.add('is-ok'); }

  const grid = box.querySelector('.pp-grid');
  const showForm = (x) => {
    grid.querySelector('.pp-form')?.remove();
    grid.insertAdjacentHTML('beforeend', addForm(d, x));
    const f = grid.querySelector('.pp-form');
    wirePlaceSearch(f.elements.place, f.querySelector('#pp-cities'));
    let tab = 'type';
    f.querySelectorAll('[data-tab]').forEach((t) => t.addEventListener('click', () => {
      tab = t.dataset.tab;
      f.querySelectorAll('[data-tab]').forEach((o) => o.classList.toggle('is-on', o === t));
      f.querySelectorAll('[data-pane]').forEach((pn) => { pn.hidden = pn.dataset.pane !== tab; });
    }));
    f.querySelector('[data-cancel]').addEventListener('click', () => f.remove());
    f.querySelector('[data-remove-form]')?.addEventListener('click', () => remove(x.id, x.name));
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const err = f.querySelector('.px-error');
      err.hidden = true;
      const btns = f.querySelectorAll('button[type=submit]');
      btns.forEach((b) => { b.disabled = true; });
      const el = f.elements;
      try {
        if (tab === 'invite') {
          await api('invite', { email: el.email.value, name: el.iname.value, relation: el.irelation.value, from: el.from?.value });
          reload(null, `Invite sent to ${el.email.value.trim()}.`);
        } else {
          const body = { name: el.name.value, relation: el.relation.value, date: el.date.value, time: el.time.value || null, place: el.place.value || null, sex: el.sex.value || null };
          await api(x ? 'people/update' : 'people', x ? { id: x.id, ...body } : body);
          reload(null, x ? `${el.name.value.trim()} updated.` : `${el.name.value.trim()} added.`);
        }
      } catch (e2) {
        err.textContent = e2.message;
        err.hidden = false;
        btns.forEach((b) => { b.disabled = false; });
      }
    });
    f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    f.elements.name.focus({ preventScroll: true });
  };
  const remove = async (id, name) => {
    const x = list.find((y) => y.id === id);
    const q = x?.kind === 'pending' ? `Cancel the invite to ${x.email}?` : x?.kind === 'linked' ? `Remove ${name}? You leave each other's boards.` : `Remove ${name} and their birth details?`;
    if (!confirm(q)) return;
    try { await api('people/remove', { id }); reload(null, x?.kind === 'pending' ? 'Invite cancelled.' : `${name} removed.`); } catch (e) { alert(e.message); }
  };
  grid.addEventListener('click', (ev) => {
    const t = ev.target.closest('button');
    if (!t) return;
    if (t.dataset.add !== undefined) showForm(null);
    else if (t.dataset.edit) showForm(list.find((x) => x.id === t.dataset.edit));
    else if (t.dataset.remove) remove(t.dataset.remove, list.find((x) => x.id === t.dataset.remove)?.name);
    else if (t.dataset.gift) openGift(d, list.find((x) => x.id === t.dataset.gift), grid);
    else if (t.dataset.compare) {
      compareSel = { a: 'me', b: t.dataset.compare };
      const bar = $('pp-bar');
      bar.elements.a.value = 'me';
      bar.elements.b.value = t.dataset.compare;
      bar.requestSubmit();
    }
  });
  const bar = $('pp-bar');
  bar?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    compareSel = { a: bar.elements.a.value, b: bar.elements.b.value };
    giftFor = null;
    grid.querySelectorAll('.pp-card.is-gift').forEach((c) => c.classList.remove('is-gift'));
    grid.querySelectorAll('.pp-card').forEach((c, i) => c.classList.toggle('is-sel', list[i]?.id === compareSel.b));
    const res = $('pp-res');
    if (!compareSel.b) { res.innerHTML = ''; return; }
    try {
      const { result: r } = await api(`compare?a=${encodeURIComponent(compareSel.a)}&b=${encodeURIComponent(compareSel.b)}`);
      res.innerHTML = compareMarkup(r, d.membership.member);
      res.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (e) { res.innerHTML = `<p class="px-error" style="margin:0">${esc(e.message)}</p>`; }
  });
  if (compareSel.b && bar) bar.requestSubmit();
}

// "Make them a gift": the Zodiac Collection made from that person's chart, under the board.
// It reuses the collection's zc-* ids, so the merch tab's copy is emptied first (that tab
// draws itself again when it opens).
function openGift(d, x, grid) {
  const res = $('pp-res');
  if (!x?.chart?.code || !res) return;
  giftFor = x.id;
  grid.querySelectorAll('.pp-card').forEach((c) => c.classList.toggle('is-gift', c.querySelector(`[data-gift="${x.id}"]`) !== null));
  const shop = d.collection || d.shop;
  const col = { code: x.chart.code, v: shop.v, animal: x.chart.animal, products: shop.products, open: shop.open };
  const name = esc(x.name);
  document.querySelector('#ac-merch .zc')?.replaceChildren();
  res.innerHTML = `<div class="gf-box"><div class="ac-head"><h3>A gift for ${name}</h3><span class="rd-small">Made from ${name}'s chart: the ${esc(cap(x.chart.animal))} and their eight characters · <button type="button" class="ac-link" data-gift-close>close</button></span></div>
<p class="rd-small" style="margin:0">Pick a piece and send it straight to ${name}: put their name and address as the shipping address at checkout.</p>
<div class="zc">${collectionMarkup()}</div></div>`;
  renderCollection(col, x.chart, { owner: x.name });
  res.querySelector('[data-gift-close]').addEventListener('click', () => {
    giftFor = null;
    res.innerHTML = '';
    grid.querySelectorAll('.pp-card.is-gift').forEach((c) => c.classList.remove('is-gift'));
  });
  res.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function compareMarkup(r, member) {
  const on = Math.round(r.score / 5);
  const row = (lab, x, extra = '') => `<div class="pp-row"><span class="rd-label">${lab}</span><span class="cjk">${esc(x.cjk)}</span><b>${esc(x.title)}</b><p>${esc(x.text)}${extra}</p></div>`;
  return `<div class="pp-res">
<div class="ac-head"><h3>${esc(r.a)} &amp; ${esc(r.b)}</h3><span class="rd-small">${esc(r.subtitle)}</span></div>
<div class="pp-score"><b>${r.score}</b><span class="rd-small">/ 100 · ${esc(r.tier.toLowerCase())}</span></div>
<div class="pp-meter" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i${i < on ? ' class="on"' : ''}></i>`).join('')}</div>
<div class="pp-rows">${row('DAY MASTERS', r.dayMasters)}${row('ELEMENTS', r.elements)}${row('ANIMALS', r.animals, ` <a href="/compatibility/${r.animals.slug}">${esc(r.animals.pair)} &gt;</a>`)}</div>
<p class="rd-small" style="margin:0">${esc(r.note)}</p>
${r.deep || !member ? deepDiveMarkup(r.deep, member) : ''}
</div>`;
}

// --- invites waiting for me ----------------------------------------------------------------

export function renderInvites(d, token, preview, reload) {
  const box = $('ac-invites');
  const cards = [];
  if (token && preview?.valid) cards.push({ key: { token }, from: preview.from, relation: preview.relation });
  else if (token && preview && !preview.valid) cards.push({ expired: true });
  for (const i of d.invites || []) if (!cards.some((c) => c.from === i.from && !c.expired)) cards.push({ key: { id: i.id }, from: i.from, relation: i.relation });
  if (!cards.length) { box.hidden = true; box.innerHTML = ''; return; }
  box.innerHTML = cards.map((c, n) => (c.expired
    ? '<div class="pp-invite"><p class="rd-label">INVITE</p><p style="margin:0">This invite has expired or was already answered. Ask them to send a new one.</p></div>'
    : `<form class="pp-invite" data-n="${n}">
<p class="rd-label">AN INVITE FOR YOU</p>
<p class="pp-invite-title">${esc(c.from)} wants to add you to their people<span class="px-blink">_</span></p>
<p style="margin:0;color:#D6D0C6">If you accept, ${esc(c.from)} sees your four pillars and you see theirs, to compare your charts. Neither of you sees the other's birth date, time or place. You can remove it any time from My people.</p>
${d.chart ? '' : '<p style="margin:0;color:#F2B8AE">Save your birth details below too, so they can see your chart.</p>'}
<div class="pp-fields" style="align-items:flex-end">
<label class="px-field" style="flex:0 1 220px"><span class="px-label" style="color:#D6D0C6">${esc(c.from).toUpperCase()} IS MY</span><select name="relation">${relOptions(d, 'friend')}</select></label>
<button type="submit" class="ac-btn">ACCEPT</button>
<button type="button" class="ac-link" data-decline style="color:#D6D0C6">no thanks</button>
</div>
<p class="px-error" role="alert" hidden style="margin:0"></p>
</form>`)).join('');
  box.hidden = false;
  box.querySelectorAll('form.pp-invite').forEach((f) => {
    const c = cards[Number(f.dataset.n)];
    const answer = async (kind) => {
      try {
        await api(`invite/${kind}`, { ...c.key, relation: f.elements.relation.value });
        reload(kind === 'accept' ? `You and ${c.from} are now linked. Find them under My people.` : 'Invite declined. We won\'t tell them.', null, true);
      } catch (e) { const er = f.querySelector('.px-error'); er.textContent = e.message; er.hidden = false; }
    };
    f.addEventListener('submit', (ev) => { ev.preventDefault(); answer('accept'); });
    f.querySelector('[data-decline]').addEventListener('click', () => answer('decline'));
  });
}
