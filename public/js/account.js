// /account: create an account or sign in (emailed 6-digit code), then the account page:
// saved chart, this week's forecast (full for members, headline for free accounts),
// membership, orders and email settings. Talks to /api/account/* (src/account.js).
import { wirePlaceSearch } from '/js/signup.js';
import { pay } from '/js/pay.js';
import { cardButtons, CARD_V } from '/js/share-card.js';
import { printOffer } from '/js/card-prints.js';
import { renderCollection, collectionMarkup } from '/js/collection.js';
import { renderLucky, renderPeople, renderInvites } from '/js/people.js';
import { renderLuck } from '/js/luck.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const params = new URLSearchParams(location.search);
const inviteToken = /^[a-f0-9]{48}$/.test(params.get('invite') || '') ? params.get('invite') : null;
let invitePreview = null;
let inviteAnswered = false;
const getInvitePreview = async () => {
  if (inviteToken && !invitePreview) invitePreview = await api(`invite?token=${inviteToken}`).catch(() => ({ valid: false }));
  return invitePreview;
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : '');
const dots = (n) => '●'.repeat(n) + '○'.repeat(4 - n);
const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const browserTz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return null; } })();

async function api(path, body) {
  const res = await fetch(`/api/account/${path}`, body === undefined ? {} : {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Please try again.'), { status: res.status, data });
  return data;
}

// --- signed out ----------------------------------------------------------------------------

function showSignedOut() {
  const form = $('ac-form');
  wirePlaceSearch(form.elements.place, $('cities'));
  for (const k of ['date', 'time', 'place', 'tz', 'solar']) if (params.get(k)) form.elements[k].value = params.get(k);
  const fromReading = Boolean(params.get('date'));
  if (fromReading) $('ac-form-title').textContent = 'Save your chart';
  if (inviteToken) {
    getInvitePreview().then((pv) => {
      if (!pv?.valid) return;
      $('ac-form-title').textContent = `${pv.from} invited you`;
      const n = document.createElement('p');
      n.className = 'rd-small';
      n.style.margin = '0';
      n.textContent = `Create a free account or log in to accept, and you'll see each other's four pillars. Add your birth details so ${pv.from} can see your chart.`;
      $('ac-form-title').after(n);
    });
  }
  const link = params.get('link');
  if (link) {
    $('ac-form-error').textContent = link === 'expired'
      ? 'That link has expired or was already used. Enter your email for a new one.'
      : 'That link did not work. Enter your email for a new one.';
    $('ac-form-error').hidden = false;
  }
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = form.elements;
    const err = $('ac-form-error');
    err.hidden = true;
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const birth = f.date.value ? { date: f.date.value, time: f.time.value || null, place: f.place.value || null, tz: f.tz.value || null, solar: f.solar.value === '1' } : null;
      await api('start', {
        email: f.email.value, name: f.name.value, website: f.website.value,
        birth, forecastTz: browserTz, plan: params.get('plan') || undefined,
      });
      form.hidden = true;
      $('ac-sent-to').textContent = f.email.value.trim();
      $('ac-code-error').hidden = true;
      $('ac-code').value = '';
      $('ac-sent').hidden = false;
      $('ac-code').focus();
    } catch (e) {
      err.textContent = e.message;
      err.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
  const codeForm = $('ac-code-form');
  const codeErr = $('ac-code-error');
  const back = () => { $('ac-sent').hidden = true; form.hidden = false; form.elements.email.focus(); };
  $('ac-code-back').addEventListener('click', back);
  $('ac-code').addEventListener('input', (ev) => {
    const digits = ev.target.value.replace(/\D/g, '').slice(0, 6);
    if (ev.target.value !== digits) ev.target.value = digits;
    if (digits.length === 6) codeForm.requestSubmit();
  });
  codeForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const code = $('ac-code').value.replace(/\D/g, '');
    if (code.length !== 6) { codeErr.textContent = 'The code has 6 digits.'; codeErr.hidden = false; return; }
    const btn = codeForm.querySelector('button[type=submit]');
    if (btn.disabled) return;
    btn.disabled = true;
    codeErr.hidden = true;
    try {
      const r = await api('code', { email: form.elements.email.value, code });
      const next = r.next || '/account';
      location.replace(`${next}${inviteToken ? `${next.includes('?') ? '&' : '?'}invite=${inviteToken}` : ''}${params.get('then') === 'card' ? '#ac-cards' : ''}`);
    } catch (e) {
      codeErr.textContent = e.message;
      codeErr.hidden = false;
      $('ac-code').value = '';
      if (e.data?.expired) { back(); $('ac-form-error').textContent = e.message; $('ac-form-error').hidden = false; } else $('ac-code').focus();
      btn.disabled = false;
    }
  });
  $('ac-out').hidden = false;
}

// --- signed in -----------------------------------------------------------------------------

const PILLAR_LABEL = { hour: 'HOUR 時', day: 'DAY 日 · YOU', month: 'MONTH 月', year: 'YEAR 年' };

function renderChart(d) {
  const box = $('ac-chart');
  if (!d.chart) {
    box.innerHTML = `<div class="ac-head"><h2>My chart</h2></div>
<p style="margin:0;color:#3D3A36">Add your birth details to save your chart. The weekly forecast is built from it.</p>
${birthForm(null)}`;
    wireBirthForm(box);
    return;
  }
  const b = d.birth;
  const cols = ['hour', 'day', 'month', 'year'].map((k) => {
    const p = d.chart.pillars[k];
    if (!p) return `<div class="ac-pill is-empty"><span class="rd-label">${PILLAR_LABEL[k]}</span><span class="cjk">?<br>?</span><span class="rd-small">no birth time</span></div>`;
    return `<div class="ac-pill${k === 'day' ? ' is-day' : ''}"><span class="rd-label">${PILLAR_LABEL[k]}</span><span class="cjk">${p.stem}<br>${p.branch}</span><span class="rd-small">${cap(p.stemInfo.polarity)} ${cap(p.stemInfo.element)} · ${cap(p.branchInfo.animal)}</span></div>`;
  }).join('');
  const q = new URLSearchParams({ date: b.date, ...(b.time ? { time: b.time } : {}), ...(b.place ? { place: b.place } : (b.tz ? { tz: b.tz } : {})), ...(b.solar ? { solar: '1' } : {}) });
  box.innerHTML = `<div class="ac-head"><h2>My chart</h2>
<span class="rd-small">${esc(fmtDate(b.date))}${b.time ? `, ${esc(b.time)}` : ''}${b.place ? `, ${esc(b.place)}` : ''} · <button type="button" class="ac-link" id="ac-edit-birth">edit</button> · <a href="/reading?${q}">full reading &gt;</a></span></div>
<div class="ac-pills">${cols}</div>
<div id="ac-birth-edit" hidden>${birthForm(b)}</div>`;
  $('ac-edit-birth').addEventListener('click', () => { $('ac-birth-edit').hidden = !$('ac-birth-edit').hidden; });
  wireBirthForm(box);
}

function birthForm(b) {
  return `<form class="ac-birthform" style="display:flex;flex-direction:column;gap:12px;margin-top:6px">
<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end">
<label class="px-field"><span class="px-label">BIRTH DATE</span><input type="date" name="date" required min="1900-01-01" max="2100-12-31" value="${esc(b?.date || '')}"></label>
<label class="px-field"><span class="px-label">BIRTH TIME</span><input type="time" name="time" value="${esc(b?.time || '')}"></label>
<label class="px-field"><span class="px-label">BIRTHPLACE</span><input type="text" name="place" list="cities2" autocomplete="off" placeholder="Taipei" value="${esc(b?.place || '')}"></label>
<button type="submit" class="ac-btn">SAVE CHART</button></div>
<datalist id="cities2"></datalist>
<p class="px-error" role="alert" hidden style="margin:0"></p></form>`;
}

function wireBirthForm(root) {
  const form = root.querySelector('.ac-birthform');
  if (!form) return;
  wirePlaceSearch(form.elements.place, root.querySelector('#cities2'));
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const err = form.querySelector('.px-error');
    err.hidden = true;
    try {
      await api('update', { birth: { date: form.elements.date.value, time: form.elements.time.value || null, place: form.elements.place.value || null } });
      load('Chart saved.');
    } catch (e) { err.textContent = e.message; err.hidden = false; }
  });
}

// Story cards: the four designs of the Day Master card.
const STYLES = [['landscape', 'Landscape'], ['chart', 'Chart'], ['tarot', 'Tarot'], ['poster', 'Poster']];
function renderCards(d) {
  const box = $('ac-cards');
  if (!d.chart || !d.designCode) { box.hidden = true; return; }
  const dm = d.chart.dayMaster;
  const name = `${cap(dm.polarity)} ${cap(dm.element)}`;
  box.innerHTML = '<div class="ac-head"><h2>My cards</h2><span class="rd-small">Four designs, sized for Instagram and TikTok stories</span></div><div class="sc-grid"></div>';
  const grid = box.querySelector('.sc-grid');
  for (const [style, title] of STYLES) {
    const url = `/api/card/dm/${d.designCode}.png?style=${style}&v=${CARD_V}`;
    const fig = document.createElement('figure');
    fig.className = 'sc-fig';
    fig.innerHTML = `<img class="sc-img" src="${url}" alt="${esc(name)} Day Master card, ${title.toLowerCase()} design" width="540" height="960" loading="lazy"><figcaption class="rd-label">${title}</figcaption>`;
    fig.append(cardButtons({ url, filename: `four-pillars-${name.toLowerCase().replace(' ', '-')}-${style}.png`, text: `I'm ${name} (${dm.stem}). Which Day Master are you? fourpillarsastro.com`, label: `dm-${style}` }));
    grid.append(fig);
  }
  box.hidden = false;
  printOffer({ code: d.designCode, from: 'account' }).then((el) => box.append(el)).catch(() => {});
}

// The Zodiac Collection for the saved chart, on its own tab. The collection is drawn the
// first time the tab opens (its photos only load then). A gift box on My people uses the
// same zc-* ids, so only one of the two is in the page at a time.
let merchData = null;
function renderMerch(d) {
  const box = $('ac-merch');
  const col = d.collection;
  merchData = col && d.chart ? d : null;
  const head = `<div class="ac-merch-art" aria-hidden="true"><i class="mo mo-lantern mo-light" style="--s:3"></i><i class="mo mo-coin mo-light" style="--s:2"></i></div>
<div class="ac-head"><h2>My chart merch</h2><span class="rd-small">Tees, prints, mugs, journals and engraved jewellery, made from your chart</span></div>`;
  if (!merchData) { delete box.dataset.code; box.innerHTML = `${head}<p style="margin:0">Add your birth details on My account and the pieces made from your chart appear here.</p>`; return; }
  if (box.dataset.code === col.code) return; // already set up for this chart
  box.dataset.code = col.code;
  box.innerHTML = `${head}<div class="zc"></div>`;
  if (!$('ac-tab-merch').hidden) drawMerch();
}

function drawMerch() {
  const zc = $('ac-merch').querySelector('.zc');
  if (!merchData || !zc || zc.querySelector('#zc-tabs')) return;
  $('pp-res')?.querySelector('.gf-box')?.remove(); // a gift box elsewhere holds the zc-* ids
  zc.innerHTML = collectionMarkup();
  renderCollection(merchData.collection, merchData.chart);
}

function renderWeek(d) {
  const box = $('ac-week');
  const w = d.week;
  if (!w) { box.innerHTML = '<h2>This week</h2><p class="rd-small" style="margin:0">Add your birth details and your week appears here.</p>'; return; }
  const member = d.membership.member;
  const strip = w.days.map((x) => {
    const cls = w.best?.date === x.date ? ' is-best' : (w.easy?.date === x.date ? ' is-easy' : '');
    const [s, br] = [x.pillar[0], x.pillar[1]];
    return `<div class="ac-day${cls}"><b>${x.dow}</b><span class="cjk">${s}<br>${br}</span>${member ? `<span class="ac-dots">${dots(x.rating)}</span>` : `<span class="rd-small" style="font-size:15px">${Number(x.date.slice(8))}</span>`}</div>`;
  }).join('');
  const headline = `${w.best ? `<p style="margin:0"><b>Best day:</b> ${w.best.dow} ${Number(w.best.date.slice(8))} <span class="cjk-inline">${w.best.pillar}</span>, ${esc(w.best.title.toLowerCase())}.` : ''}${w.easy ? ` <b style="color:#A33A2C">Go easy:</b> ${w.easy.dow} ${Number(w.easy.date.slice(8))} <span class="cjk-inline">${w.easy.pillar}</span>, ${esc(w.easy.title.toLowerCase())}.` : ''}</p>`;
  let body;
  if (member) {
    body = `<p style="margin:0;color:#3D3A36">${esc(w.intro)}</p>${headline}
${w.days.map((x) => `<div class="ac-dayrow"><span class="cjk">${x.pillar[0]}<br>${x.pillar[1]}</span><div><b>${x.dow} ${Number(x.date.slice(8))} · ${esc(x.title)}</b> <span class="ac-dots">${dots(x.rating)}</span><p>${esc(x.text)} ${esc(x.notes.join(' '))}</p></div></div>`).join('')}
<p class="rd-small" style="margin:0">Colour for the week: ${esc(w.colour.name)}.</p>
${d.past.length ? `<p class="rd-label" style="margin:6px 0 0">PAST WEEKS</p><div style="display:flex;flex-wrap:wrap;gap:8px 20px">${d.past.map((p) => `<button type="button" class="ac-link" data-week="${p.monday}">${esc(p.label)}</button>`).join('')}</div>` : ''}`;
  } else {
    body = `${headline}
<div class="ac-locked"><p style="margin:0">Members see every day of the week, read against their own four pillars, and get it by email every Sunday morning.</p><a href="#membership" class="ac-btn is-light" style="align-self:flex-start">UNLOCK THE FULL WEEK</a></div>`;
  }
  box.innerHTML = `<div class="ac-head"><h2 id="ac-week-title">This week</h2><span class="rd-small">${esc(w.label)}</span></div><div class="ac-days">${strip}</div>${body}`;
  for (const btn of box.querySelectorAll('[data-week]')) {
    btn.addEventListener('click', async () => {
      try {
        const { week } = await api(`forecast?week=${btn.dataset.week}`);
        renderWeek({ ...d, week });
        $('ac-week-title').textContent = 'Past week';
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (e) { alertFlash(e.message); }
    });
  }
}

function renderMember(d) {
  const box = $('ac-member');
  const m = d.membership;
  if (m.member) {
    let status;
    if (m.plan === 'lifetime') status = `Lifetime member since ${esc(fmtDate(m.since))}. Thank you.`;
    else if (m.cancelAtPeriodEnd) status = `Monthly membership, cancelled. You keep your forecasts until ${esc(fmtDate(m.until))}.`;
    else if (m.status === 'past_due') status = 'Monthly membership. Your last payment did not go through: please update your card.';
    else status = `Monthly membership, $5 a month${m.until ? `. Renews ${esc(fmtDate(m.until))}` : ''}.`;
    box.innerHTML = `<h2>Membership</h2><p style="margin:0">${status}</p>
<p class="rd-small" style="margin:0">${d.weekly ? 'Your forecast arrives every Sunday at 8am.' : 'Weekly emails are off: turn them on under Email settings.'}</p>
${m.canManage ? '<button type="button" class="ac-btn is-light" id="ac-portal" style="align-self:flex-start">MANAGE OR CANCEL</button><p class="rd-small" style="margin:0">Opens Stripe, our payment provider, to change your card or cancel.</p>' : ''}
${m.plan === 'monthly' && !m.cancelAtPeriodEnd ? `<button type="button" class="ac-link" data-plan="lifetime" style="align-self:flex-start">Switch to lifetime for ${money(m.prices.lifetime)}</button>` : ''}`;
  } else {
    box.innerHTML = `<h2>Become a member</h2>
<ul class="rd-list" style="margin:0"><li>Your full forecast every Sunday at 8am: seven days, each read against your own pillars</li><li>Your luck pillars 大運: your life in ten-year eras, and what each one brings</li><li>Relationship deep dive: the whole of two charts compared, for anyone on My people</li></ul>
<div style="display:flex;flex-direction:column;gap:12px">
<button type="button" class="ac-btn" data-plan="monthly"><span class="ac-num">${money(m.prices.monthly)}</span>&nbsp;/ MONTH</button>
<button type="button" class="ac-btn is-light" data-plan="lifetime"><span class="ac-num">${money(m.prices.lifetime)}</span>&nbsp;ONCE · LIFETIME</button>
</div>
<p class="rd-small" style="margin:0">Monthly: cancel any time, you keep access until the end of the month you paid for. Secure payment by Stripe.</p>
${d.chart ? '' : '<p class="px-error" style="margin:0">Add your birth details first: the forecast is built from your chart.</p>'}
${m.open ? '' : '<p class="rd-small" style="margin:0">Memberships open very soon.</p>'}`;
  }
  for (const btn of box.querySelectorAll('[data-plan]')) {
    btn.disabled = !d.chart || !m.open;
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try { await pay('/api/account/membership', { plan: btn.dataset.plan }); } catch (e) { alertFlash(e.message); }
      btn.disabled = false;
    });
  }
  $('ac-portal')?.addEventListener('click', async (ev) => {
    ev.target.disabled = true;
    try { location.href = (await api('portal', {})).url; } catch (e) { alertFlash(e.message); ev.target.disabled = false; }
  });
}

const PRODUCT = { pendant: 'Engraved pendant', dogtag: 'Engraved dog tag', bar: 'Bar necklace', bracelet: 'Bar bracelet', tee: 'Zodiac tee', print: 'Art print', mug: 'Mug', journal: 'Journal', tote: 'Tote', crewneck: 'Crewneck', cap: 'Cap', socks: 'Socks', phone: 'Phone case', stickers: 'Sticker sheet', cards: 'New Year cards', 'tarot-poster': 'Card poster', 'tarot-framed': 'Framed card print' };
const STATUS = { paid: 'Paid', placing: 'Paid', on_hold: 'Being prepared', in_production: 'In production', printify_failed: 'Being prepared', needs_attention: 'Being prepared' };

function renderOrders(d) {
  const box = $('ac-orders');
  const link = d.collection ? '<a href="#merch" data-open-merch>shop with my chart &gt;</a>' : '<a href="/shop">visit the shop &gt;</a>';
  const items = d.orders.map((o) => {
    const mine = o.design_code && o.design_code === d.designCode;
    const card = String(o.design_code || '').startsWith('card:');
    const design = String(o.design_code || '').startsWith('fixed:') ? cap(o.design_code.slice(6).replace(/^(animal|motif)-/, '').replaceAll('-', ' ')) : card ? (o.design_code.slice(5) === d.designCode ? 'Your Day Master card' : 'A Day Master card') : (mine ? 'Your chart' : 'A chart');
    const detail = card ? esc(o.size.replace('×', ' × ')) : `${esc(cap(o.colour))}${o.size && o.size !== 'one' ? `, ${esc(o.size)}` : ''}`;
    return `<div class="ac-order"><span class="rd-label">${esc(fmtDate(o.created_at))}${o.amount ? ` · ${money(o.amount)}` : ''}</span><b>${esc(PRODUCT[o.product] || cap(o.product))}</b><span>${esc(design)} · ${detail}</span><span class="rd-label" style="color:#5E8A5C">■ ${esc(STATUS[o.status] || cap(o.status))}</span></div>`;
  }).join('');
  box.onclick = (ev) => { if (ev.target.closest('[data-open-merch]')) { ev.preventDefault(); showTab('merch', true); scrollTo(0, 0); } };
  box.innerHTML = `<div class="ac-head"><h2>My orders</h2><span class="rd-small">${link}</span></div>
${items ? `<div class="ac-orders">${items}</div>` : '<p class="rd-small" style="margin:0">No orders yet. Merch you buy while signed in shows up here, linked to your chart.</p>'}
<p class="rd-small" style="margin:0">Questions about an order? Email <a href="mailto:hello@fourpillarsastro.com">hello@fourpillarsastro.com</a>.</p>`;
}

function renderSettings(d) {
  const box = $('ac-settings');
  const zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [d.forecastTz || 'UTC'];
  const tz = d.forecastTz || browserTz || 'UTC';
  box.innerHTML = `<h2>Email settings</h2>
<form class="ac-settings" id="ac-settings-form">
<label class="px-field" style="flex:1 1 200px"><span class="px-label">FIRST NAME</span><input type="text" name="name" maxlength="60" value="${esc(d.name || '')}"></label>
<label class="px-field" style="flex:1 1 260px"><span class="px-label">SUNDAY 8AM IN</span><select name="tz">${zones.map((z) => `<option value="${esc(z)}"${z === tz ? ' selected' : ''}>${esc(z.replaceAll('_', ' '))}</option>`).join('')}</select></label>
<label class="px-consent" style="flex:1 1 260px"><input type="checkbox" name="weekly"${d.weekly ? ' checked' : ''}> Weekly forecast email${d.membership.member ? '' : ' (for members)'}</label>
<label class="px-consent" style="flex:1 1 260px"><input type="checkbox" name="news"${d.news ? ' checked' : ''}> Four Pillars letter: news, new designs, the year ahead (untick to unsubscribe)</label>
<button type="submit" class="ac-btn">SAVE</button>
</form>`;
  $('ac-settings-form').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target.elements;
    try { await api('update', { name: f.name.value, forecastTz: f.tz.value, weekly: f.weekly.checked, news: f.news.checked }); load('Settings saved.'); } catch (e) { alertFlash(e.message); }
  });
}

// Tabs: My account / Membership / My chart merch (#membership and #merch open the others).
const TAB_HASH = { member: '#membership', merch: '#merch' };
function showTab(name, push) {
  for (const b of document.querySelectorAll('.ac-tab')) b.setAttribute('aria-selected', String(b.dataset.tab === name));
  for (const t of ['account', 'member', 'merch']) $(`ac-tab-${t}`).hidden = name !== t;
  if (name === 'merch') drawMerch();
  if (push) history.replaceState(null, '', `/account${TAB_HASH[name] || ''}`);
}
const tabFromHash = () => Object.keys(TAB_HASH).find((k) => TAB_HASH[k] === location.hash);
for (const b of document.querySelectorAll('.ac-tab')) b.addEventListener('click', () => showTab(b.dataset.tab, true));
addEventListener('hashchange', () => { const t = tabFromHash(); if (t) { showTab(t); scrollTo(0, 0); } });

function alertFlash(msg) {
  const el = $('ac-flash');
  el.textContent = msg;
  el.hidden = false;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function showSignedIn(d, flash, peopleFlash) {
  $('ac-hello').innerHTML = `${d.name ? `Hi ${esc(d.name)}` : 'Hello'}<span class="px-blink">_</span>`;
  $('ac-email').textContent = d.email;
  renderChart(d);
  renderLuck(d, async (sex) => { try { await api('update', { sex }); load(); } catch (e) { alertFlash(e.message); } });
  renderInvites(d, inviteAnswered ? null : inviteToken, invitePreview, reloadPeople);
  renderLucky(d);
  renderPeople(d, reloadPeople, peopleFlash);
  renderCards(d);
  renderMerch(d);
  renderWeek(d);
  renderMember(d);
  renderOrders(d);
  renderSettings(d);
  if (params.get('joined')) showTab('member');
  else if (tabFromHash()) showTab(tabFromHash());
  if (flash) alertFlash(flash);
  $('ac-in').hidden = false;
}

function reloadPeople(flash, peopleFlash, answered) {
  if (answered) inviteAnswered = true;
  load(flash, peopleFlash);
}

let firstLoad = true;
async function load(flash, peopleFlash) {
  const first = firstLoad;
  firstLoad = false;
  const joined = first ? params.get('joined') : null;
  let d;
  try { d = await api(joined ? 'me?check=1' : 'me'); } catch { d = { signedIn: false }; }
  $('ac-loading').hidden = true;
  if (!d.signedIn) { showSignedOut(); return; }
  if (first) await getInvitePreview();
  if (!flash && first) {
    if (joined && d.membership.member) flash = joined === 'lifetime' ? 'Welcome, lifetime member. Your first forecast is on its way to your inbox.' : 'Welcome to the membership. Your first forecast is on its way to your inbox.';
    else if (joined) flash = 'Payment received. Your membership will show here in a minute: refresh the page.';
    else if (params.get('stopped')) flash = 'Weekly emails are off. Turn them back on below any time.';
    else if (params.get('welcome')) flash = d.chart ? 'You are signed in and your chart is saved.' : 'You are signed in. Add your birth details below to save your chart.';
  }
  showSignedIn(d, flash, peopleFlash);
  // Came from "become a member" before signing in: go straight to checkout.
  const plan = first ? params.get('plan') : null;
  if (plan && !d.membership.member && d.chart && d.membership.open) {
    history.replaceState(null, '', '/account');
    try { await pay('/api/account/membership', { plan }); } catch (e) { alertFlash(e.message); }
  } else if (first && location.search) history.replaceState(null, '', `/account${location.hash}`);
  if (first && location.hash === '#ac-cards' && !$('ac-cards').hidden) $('ac-cards').scrollIntoView({ block: 'start' });
}

$('ac-logout').addEventListener('click', async () => { await api('logout', {}).catch(() => {}); location.href = '/'; });
$('ac-delete').addEventListener('click', async () => {
  if (!confirm('Delete your account, your saved chart and your birth details? A monthly membership is cancelled too. This cannot be undone.')) return;
  try { await api('delete', {}); location.href = '/'; } catch (e) { alertFlash(e.message); }
});
load();
