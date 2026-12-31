// The page of the private dashboard (/stats): five tabs in one document, switched without a reload.
import { parseRange, classify, orderKey, orderChart, productName, placeOf, cap, addDays, FIRST_DAY, DM_NAMES, STEMS, ANIMALS, ANIMAL_ZH, CHANNEL_ORDER, MAIL_NAMES, MAIL_TRANSACTIONAL } from './stats-data.js';

const BLUE = '#2F6FB0', GOLD = '#C27A12', GREEN = '#257A4C', RED = '#CF3F27'; // the site's element colours
const TABS = [['overview', 'Overview'], ['sales', 'Sales'], ['website', 'Website'], ['emails', 'Emails'], ['data', 'Data']];

// --- helpers -------------------------------------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Number(n || 0).toLocaleString('en-US');
const money = (cents) => `$${((cents || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pctNum = (n, of) => (of ? (n / of) * 100 : null);
const fmtPct = (v) => (v === null || v === undefined ? '—' : `${v >= 10 || v === 0 ? Math.round(v) : Math.round(v * 10) / 10}%`);
const pct = (n, of) => fmtPct(pctNum(n || 0, of));
/** "—" with a tooltip that says why, instead of a misleading zero. */
const na = (why, text = '—') => `<span class="na" title="${esc(why)}">${esc(text)}</span>`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDay = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}` : '');
const twIso = (utc) => new Date(Date.parse(`${utc.replace(' ', 'T')}Z`) + 8 * 3600e3).toISOString();
const twDate = (utc) => twIso(utc).slice(0, 10);
const twTime = (utc) => { if (!utc) return ''; const d = twIso(utc); return `${fmtDay(d.slice(0, 10))} ${d.slice(11, 16)}`; };
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

// Rates are out of delivered emails once Resend reports deliveries, otherwise out of sent.
export function mailRates(m = {}) {
  const base = m.delivered || m.sent || 0;
  const rate = (n) => (base ? `${Math.round(((n || 0) / base) * 1000) / 10}%` : '–');
  return { base, open: rate(m.opened), click: rate(m.clicked), clickToOpen: m.opened ? `${Math.round((m.clicked / m.opened) * 100)}%` : '–' };
}

/** Change against the prior period. */
function delta(cur, prev, range, { money: isMoney = false } = {}) {
  if (!range.prev || prev === null || prev === undefined) return '';
  const vs = `vs ${range.prev.label}`;
  const title = `title="${esc(`${range.prev.label}: ${isMoney ? money(prev) : num(prev)}`)}"`;
  if (!cur && !prev) return `<span class="delta flat" ${title}>no change ${vs}</span>`;
  if (!prev) return `<span class="delta up" ${title}>▲ new ${vs}</span>`;
  const d = ((cur - prev) / prev) * 100;
  if (Math.abs(d) < 0.5) return `<span class="delta flat" ${title}>no change ${vs}</span>`;
  return `<span class="delta ${d > 0 ? 'up' : 'down'}" ${title}>${d > 0 ? '▲' : '▼'} ${Math.abs(Math.round(d))}% ${vs}</span>`;
}

const kpi = (label, value, sub = '', { lead = false } = {}) => `<div class="card kpi${lead ? ' lead' : ''}"><div class="lab">${label}</div><div class="val">${value}</div><div class="sub">${sub}</div></div>`;

/** Sortable, filterable table. cols: [{ label, num, hideS }]. cells(row) -> html per col, raw(row) -> sort value per col. */
function table(id, cols, rows, cells, { filter = '', empty = 'Nothing yet.', raw = null, attrs = null } = {}) {
  const head = cols.map((c, i) => `<th class="s${c.num ? ' n' : ''}${c.hideS ? ' hide-s' : ''}" data-col="${i}" data-num="${c.num ? 1 : 0}" tabindex="0"${c.tip ? ` title="${esc(c.tip)}"` : ''}>${c.label}</th>`).join('');
  const body = rows.length
    ? rows.map((r) => `<tr${attrs ? attrs(r) : ''}>${cells(r).map((h, i) => `<td class="${cols[i].num ? 'n' : ''}${cols[i].hideS ? ' hide-s' : ''}" data-v="${esc(raw ? raw(r)[i] ?? '' : '')}">${h}</td>`).join('')}</tr>`).join('')
    : `<tr class="empty"><td colspan="${cols.length}" class="muted">${empty}</td></tr>`;
  const search = filter ? `<input class="search" type="search" data-filter="${id}" placeholder="${esc(filter)}" aria-label="${esc(filter)}">` : '';
  return { search, html: `<div class="tw"><table id="${id}" class="sortable"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` };
}

/** A card; `panel` adds a CSV button for that part of the data. */
function card(title, sub, inner, { panel = '', cls = '' } = {}) {
  const o = typeof inner === 'object' ? inner : { html: inner };
  return `<div class="card${cls ? ` ${cls}` : ''}"><div class="ch"><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}<span class="tools">${o.search || ''}${panel ? `<button class="btn sm" data-export="${panel}" data-fmt="csv">CSV</button>` : ''}</span></div>${o.html}</div>`;
}
const note = (t) => `<p class="note">${t}</p>`;
const go = (tab, label) => `<a class="more" href="#" data-tab="${tab}">${label} →</a>`;

/** Horizontal bars: rows [{ name, n, sub }]. One colour: the length carries the number. */
function bars(rows, { empty = 'Nothing yet.', total = 0, colour = 'var(--ink)' } = {}) {
  const list = rows.filter((x) => x.n);
  if (!list.length) return `<p class="muted">${empty}</p>`;
  const max = Math.max(...list.map((x) => x.n));
  return `<div class="bars">${list.map((x) => `<div class="br"><span class="bn">${esc(x.name)}</span><span class="bt"><i style="width:${Math.max(1, (x.n / max) * 100).toFixed(1)}%;background:${colour}"></i></span><span class="bv"><b>${num(x.n)}</b>${total ? ` <small>${pct(x.n, total)}</small>` : ''}</span></div>`).join('')}</div>`;
}

/** Funnel: steps [[label, n, hint]]; the small number is the share that came through from the step before. */
function funnel(steps, { colour = 'var(--ink)' } = {}) {
  const max = Math.max(1, ...steps.map(([, n]) => n));
  return `<div class="bars fun">${steps.map(([label, n, hint], i) => {
    const before = i ? steps[i - 1][1] : 0;
    return `<div class="br"><span class="bn">${label}${hint ? `<small>${hint}</small>` : ''}</span><span class="bt"><i style="width:${n ? Math.max(1, (n / max) * 100).toFixed(1) : 0}%;background:${colour}"></i></span><span class="bv"><b>${num(n)}</b>${i ? ` <small>${pct(n, before)}</small>` : ''}</span></div>`;
  }).join('')}</div>`;
}

function niceTicks(lo, hi, count = 4) {
  const span = Math.max(1, hi - lo);
  const step0 = Math.pow(10, Math.floor(Math.log10(span / count)));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * step0).find((v) => span / v <= count) || 1);
  const from = Math.floor(lo / step) * step, out = [];
  for (let v = from; v < hi + step; v += step) out.push(v);
  return out;
}

/** Daily chart, oldest day left, one axis. series: [{ key, name, colour }]; type 'line' or 'bar' (one series). */
function daily(days, series, { label, type = 'line', fmt = num, zero = true, W = 1080, H = 260 } = {}) {
  if (!days.length) return '<p class="muted">Nothing yet.</p>';
  const l = 44, rgt = 14, t = 12, b = 28, n = days.length;
  const vals = days.flatMap((d) => series.map((s) => d[s.key] || 0));
  const ticks = niceTicks(zero ? 0 : Math.min(...vals), Math.max(zero ? 4 : 0, ...vals));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const slot = (W - l - rgt) / n;
  const x = (i) => l + slot * (i + 0.5);
  const y = (v) => t + (H - t - b) * (1 - (v - lo) / (hi - lo || 1));
  let s = ticks.map((v) => `<line x1="${l}" x2="${W - rgt}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="${v === lo ? 'axis' : 'gridl'}"/><text x="${l - 8}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`).join('');
  const every = Math.max(1, Math.ceil(n / 10));
  days.forEach((d, i) => { if ((n - 1 - i) % every === 0) s += `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${fmtDay(d.day)}</text>`; });
  if (type === 'bar') {
    const bw = Math.min(24, Math.max(2, slot - 2));
    days.forEach((d, i) => {
      const h = y(lo) - y(d[series[0].key] || 0), r = Math.min(4, bw / 2, h);
      if (h > 0) s += `<path d="M${(x(i) - bw / 2).toFixed(1)},${y(lo).toFixed(1)}v${(-(h - r)).toFixed(1)}q0,${-r} ${r},${-r}h${(bw - 2 * r).toFixed(1)}q${r},0 ${r},${r}v${(h - r).toFixed(1)}z" fill="${series[0].colour}"/>`;
    });
  } else {
    for (const se of series) {
      if (n > 1) s += `<polyline fill="none" stroke="${se.colour}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${days.map((d, i) => `${x(i).toFixed(1)},${y(d[se.key] || 0).toFixed(1)}`).join(' ')}"/>`;
      if (n <= 31) days.forEach((d, i) => { s += `<circle cx="${x(i).toFixed(1)}" cy="${y(d[se.key] || 0).toFixed(1)}" r="4" fill="${se.colour}" stroke="#fff" stroke-width="2"/>`; });
    }
  }
  days.forEach((d, i) => {
    const tip = JSON.stringify({ h: fmtDay(d.day), r: series.map((se) => [fmt(d[se.key] || 0), se.name, se.colour]) });
    s += `<g class="hit"${n <= 31 ? ' tabindex="0"' : ''} data-tip="${esc(tip)}"><rect x="${(l + slot * i).toFixed(1)}" y="${t}" width="${slot.toFixed(1)}" height="${H - t - b}" fill="transparent"/><line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${t}" y2="${H - b}" class="hair"/></g>`;
  });
  const legend = series.length > 1 ? `<div class="legend">${series.map((se) => `<span><i style="background:${se.colour}"></i>${se.name}</span>`).join('')}</div>` : '';
  return `${legend}<div class="plot"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${s}</svg></div>`;
}

const ORDER_STATUS = { checkout: 'Not paid', paid: 'Paid', placing: 'Paid, being placed', on_hold: 'Paid, on hold in Printify', in_production: 'Paid, in production', printify_failed: 'Paid, Printify failed', needs_attention: 'Paid, needs attention' };
const isShop = (o) => (o.placement ? o.placement.startsWith('/shop') : placeOf(orderKey(o)) === 'shop');

function campaignName(m) {
  if (m.kind === 'forecast') { const w = /^Your week, ([^:]+):/.exec(m.subject || '')?.[1]; return w ? `Sunday forecast, ${w}` : 'Sunday forecast'; }
  return MAIL_NAMES[m.kind] || m.kind || m.subject || 'Other';
}
const campaignType = (m) => (MAIL_TRANSACTIONAL.includes(m.kind) ? 'transactional' : m.kind === 'forecast' ? 'weekly' : ['welcome', 'account-welcome', 'fireGoat', 'collection'].includes(m.kind) ? 'automatic' : 'one-off');

// --- page ----------------------------------------------------------------------------------------

export function renderStats(s, { key = '', tab = '' } = {}) {
  const r = s.range || parseRange(new URLSearchParams());
  const c = s.cur, p = s.prev || {}, h = s.health || {}, l = s.list;
  const active = TABS.some(([id]) => id === tab) ? tab : 'overview';
  const period = esc(r.label);
  const days = [...s.days].reverse(); // oldest first, for the charts
  const x = { exportData: {} };

  // ---- products, sources, orders (Sales)
  const products = new Map();
  const prod = (k) => { if (!products.has(k)) products.set(k, { k, seen: 0, picked: 0, buy: 0, checkouts: 0, paid: 0, revenue: 0, refunds: 0 }); return products.get(k); };
  for (const e of s.merchEvents) { const o = prod(e.k); o.seen += e.opened || 0; o.picked += e.picked || 0; o.buy += e.buy || 0; }
  for (const v of s.shopViews) prod(v.k).seen += v.n;
  for (const o of s.orders) {
    const it = prod(orderKey(o));
    it.checkouts += 1;
    if (o.paid) { it.paid += 1; it.revenue += (o.amount || 0) - (o.refunded_amount || 0); if (o.refunded_amount) it.refunds += 1; }
  }
  const prodRows = [...products.values()].sort((a, b) => b.paid - a.paid || b.buy - a.buy || b.checkouts - a.checkouts || b.picked + b.seen - a.picked - a.seen || a.k.localeCompare(b.k));
  x.exportData.merch = prodRows.map((o) => ({ product: productName(o.k), key: o.k, seen: o.seen, picked: o.picked, buy: o.buy, checkouts: o.checkouts, paid: o.paid, revenueUsd: o.revenue / 100, refunds: o.refunds }));
  const prodT = table('skuT', [
    { label: 'Product' }, { label: 'Seen', num: 1, tip: 'Product page views, or the collection scrolled into view with this piece showing' }, { label: 'Picked', num: 1, hideS: 1, tip: 'Tapped on a reading, account or card' },
    { label: 'Buy pressed', num: 1 }, { label: 'Checkouts', num: 1 }, { label: 'Paid', num: 1 }, { label: 'Revenue', num: 1 },
  ], prodRows, (o) => [
    `${esc(productName(o.k))} <span class="pill">${placeOf(o.k)}</span>`, num(o.seen),
    placeOf(o.k) === 'shop' && !o.picked ? na('Shop pieces have no pick step: their own page opens straight away', 'n/a') : num(o.picked),
    num(o.buy), num(o.checkouts), num(o.paid), money(o.revenue),
  ], { filter: 'Filter products', empty: `No product was looked at, ${period}.`, raw: (o) => [productName(o.k), o.seen, o.picked, o.buy, o.checkouts, o.paid, o.revenue] });

  const src = new Map();
  const srcRow = (ch, so) => { const k = `${ch}|${so}`; if (!src.has(k)) src.set(k, { channel: ch, source: so, people: 0, buyers: 0, checkouts: 0, paid: 0, revenue: 0 }); return src.get(k); };
  for (const e of s.shopSources || []) { const { channel, source } = classify(e.ref, e.src, e.medium); const o = srcRow(channel, source); o.people += e.people; o.buyers += e.buyers; }
  for (const o of s.orders) {
    const { channel, source } = o.ref || o.src || o.placement ? classify(o.ref || '', o.src || '', o.medium || '') : { channel: 'Unknown', source: 'Before 19 Dec' };
    const it = srcRow(channel, source); it.checkouts += 1;
    if (o.paid) { it.paid += 1; it.revenue += (o.amount || 0) - (o.refunded_amount || 0); }
  }
  const srcRows = [...src.values()].sort((a, b) => b.revenue - a.revenue || b.paid - a.paid || b.people - a.people);
  x.exportData.salesSources = srcRows.map((o) => ({ ...o, revenueUsd: o.revenue / 100 }));
  const srcT = table('srcT', [{ label: 'Source' }, { label: 'Saw merch', num: 1 }, { label: 'Buy pressed', num: 1 }, { label: 'Checkouts', num: 1 }, { label: 'Paid', num: 1 }, { label: 'Revenue', num: 1 }],
    srcRows, (o) => [`${esc(o.source)} <span class="pill">${esc(o.channel)}</span>`, num(o.people), num(o.buyers), num(o.checkouts), num(o.paid), money(o.revenue)],
    { empty: `Nobody reached the merch, ${period}.`, raw: (o) => [o.source, o.people, o.buyers, o.checkouts, o.paid, o.revenue] });

  const ordersRows = s.orders.slice(0, 50);
  x.exportData.orders = s.orders.map((o) => ({ time: twTime(o.created_at), product: productName(orderKey(o)), colour: o.colour, size: o.size, amountUsd: (o.amount || 0) / 100, refundedUsd: (o.refunded_amount || 0) / 100, status: o.status, source: classify(o.ref || '', o.src || '', o.medium || '').source, campaign: o.campaign, page: o.placement }));
  const ordT = table('ordT', [{ label: 'When' }, { label: 'Product' }, { label: 'Amount', num: 1 }, { label: 'Status' }, { label: 'Came from', hideS: 1 }, { label: 'Bought on', hideS: 1 }],
    ordersRows, (o) => [esc(twTime(o.created_at)), `${esc(productName(orderKey(o)))}<br><small>${esc([o.colour, o.size].filter(Boolean).join(', '))}</small>`,
      `${money(o.amount)}${o.refunded_amount ? `<br><small>${money(o.refunded_amount)} refunded</small>` : ''}`,
      `<span class="st ${o.paid ? (/failed|attention/.test(o.status) ? 'bad' : 'good') : ''}">${esc(ORDER_STATUS[o.status] || o.status)}</span>`,
      `${esc(classify(o.ref || '', o.src || '', o.medium || '').source)}${o.campaign ? `<br><small>${esc(o.campaign)}</small>` : ''}`, esc(o.placement || '—')],
    { empty: `No checkouts, ${period}.`, raw: (o) => [o.created_at, orderKey(o), o.amount, o.status, o.ref || '', o.placement || ''] });

  const shopO = s.orders.filter(isShop), ownO = s.orders.filter((o) => !isShop(o));
  const paidN = (list) => list.filter((o) => o.paid).length;
  const mainFunnel = funnel([['Saw merch', c.merchPeople], ['Pressed Buy', c.buyers, 'our add to cart'], ['Opened checkout', c.checkouts], ['Paid', c.orders]], { colour: RED });
  const conv = pctNum(c.orders, c.merchPeople);

  const segOrders = {}, segTaps = {};
  const add = (o, k, n) => { if (k) o[k] = (o[k] || 0) + n; };
  for (const o of s.orders) if (o.paid) { const ch = orderChart(o); add(segOrders, ch.dm, 1); add(segOrders, ch.animal, 1); }
  for (const t of s.segTaps) { add(segTaps, t.dm, t.n); add(segTaps, t.animal, t.n); }

  const sales = `
<div class="grid g6">
${kpi('Saw merch', num(c.merchPeople), delta(c.merchPeople, p.merchPeople, r))}
${kpi('Pressed Buy', num(c.buyers), delta(c.buyers, p.buyers, r))}
${kpi('Opened checkout', num(c.checkouts), delta(c.checkouts, p.checkouts, r))}
${kpi('Orders', num(c.orders), `${delta(c.orders, p.orders, r)} ${num(s.allTime.orders)} all time`, { lead: true })}
${kpi('Revenue', money(c.revenue), `${delta(c.revenue, p.revenue, r, { money: true })} ${money(s.allTime.revenue)} all time`, { lead: true })}
${kpi('Average order', c.orders ? money(Math.round(c.gross / c.orders)) : na('No paid orders in this period'), c.refunds ? `${plural(c.refunds, 'refund')}` : 'before refunds')}
</div>
<div class="grid gw mt">
${card('From looking to buying', `people, ${period}`, `${mainFunnel}${note(`${conv === null ? '' : `${fmtPct(conv)} of people who saw merch paid. `}The small number is the share that came through from the step before. The site has no cart: each piece is bought on its own, so pressing Buy is the add-to-cart step.`)}`)}
${card('Where they buy', `people, ${period}`, `<h4>The shop</h4>${funnel([['Visited the shop', c.shopPeople], ['Opened a product', c.productPeople], ['Pressed Buy', c.shopBuyers], ['Opened checkout', shopO.length], ['Paid', paidN(shopO)]])}
<h4>Made from their chart</h4>${funnel([['Saw the collection', c.ownSeen], ['Tapped a product', c.ownPicked], ['Pressed Buy', c.ownBuyers], ['Opened checkout', ownO.length], ['Paid', paidN(ownO)]])}`)}
</div>
<div class="mt">${card('Merch per day', period, daily(days, [{ key: 'merchPeople', name: 'Saw merch', colour: BLUE }, { key: 'buyers', name: 'Pressed Buy', colour: GOLD }, { key: 'orders', name: 'Orders', colour: GREEN }], { label: 'People who saw merch, pressed Buy and ordered, per day' }))}</div>
<div class="mt">${card('Revenue per day', `${period}, after refunds`, c.revenue ? daily(days, [{ key: 'revenue', name: 'Revenue', colour: GREEN }], { label: 'Revenue per day', type: 'bar', fmt: money, H: 200 }) : `<p class="muted">No revenue, ${period}.</p>`)}</div>
<div class="mt">${card('Where merch traffic comes from', `people, ${period}`, srcT, { panel: 'salesSources' })}</div>
<div class="mt">${card('Products', period, prodT, { panel: 'merch' })}</div>
<div class="mt">${card('Orders and unfinished checkouts', `${period}, newest first`, ordT, { panel: 'orders' })}</div>
<div class="mt">${card('Pages that lead to the shop', `first page of the visit, ${period}`, bars((s.reachedFrom || []).map((o) => ({ name: o.k || 'Unknown', n: o.n })), { empty: `Nobody opened the shop, ${period}.` }))}</div>`;

  // ---- website
  const chans = new Map();
  let excluded = 0;
  for (const e of s.entries) {
    const { channel, source } = classify(e.ref, e.src, e.medium);
    if (channel === 'Excluded (us)') { excluded += e.n; continue; }
    const ch = chans.get(channel) || { channel, n: 0, sources: new Map() };
    ch.n += e.n; ch.sources.set(source, (ch.sources.get(source) || 0) + e.n); chans.set(channel, ch);
  }
  const visits = [...chans.values()].reduce((a, o) => a + o.n, 0);
  const chanRows = [...chans.values()].sort((a, b) => b.n - a.n || CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel));
  x.exportData.traffic = chanRows.flatMap((ch) => [...ch.sources].map(([source, n]) => ({ channel: ch.channel, source, visits: n })));
  const refHtml = chanRows.length ? `<div class="tw"><table><thead><tr><th>Channel and source</th><th class="n">Visits</th><th class="n">Share</th></tr></thead><tbody>${chanRows.map((ch) => `<tr class="grp"><td><b>${esc(ch.channel)}</b></td><td class="n"><b>${num(ch.n)}</b></td><td class="n">${pct(ch.n, visits)}</td></tr>${
    ch.channel === 'Direct / app / unknown' ? '' : [...ch.sources].sort((a, b) => b[1] - a[1]).map(([so, n]) => `<tr class="sub"><td>${esc(so)}</td><td class="n">${num(n)}</td><td class="n"></td></tr>`).join('')}`).join('')}</tbody></table></div>` : `<p class="muted">No visits, ${period}.</p>`;
  x.exportData.pages = s.pages.map((o) => ({ page: o.k, views: o.n }));
  const step = Object.fromEntries((s.signupSteps || []).map((o) => [o.k, o.n]));
  const signups = ['popup', 'chart', 'bottom'].map((k) => ({ k, name: { popup: '30-second pop-up', chart: 'Box under the chart', bottom: 'Box at the end' }[k], shown: k === 'popup' ? step['popup-shown'] || 0 : null, code: step[`${k}-code`] || 0, done: step[`${k}-done`] || 0 }));
  const boxT = table('boxT', [{ label: 'Sign-up box' }, { label: 'Shown', num: 1 }, { label: 'Asked for a code', num: 1 }, { label: 'Signed up', num: 1 }], signups,
    (o) => [o.name, o.shown === null ? na('Only the pop-up counts how often it is shown') : num(o.shown), num(o.code), num(o.done)], { raw: (o) => [o.name, o.shown, o.code, o.done] });
  const count = (rows) => Object.fromEntries(rows.map((o) => [o.k, o.n]));
  const dmCharts = count(s.dayMasters), anCharts = count(s.animals);
  const segT = (id, keys, charts, name) => {
    const rows = keys.map((k) => ({ name: name(k), charts: charts[k] || 0, taps: segTaps[k] || 0, orders: segOrders[k] || 0 })).sort((a, b) => b.charts - a.charts);
    return table(id, [{ label: 'Group' }, { label: 'Charts', num: 1 }, { label: 'Share', num: 1 }, { label: 'Merch taps', num: 1 }, { label: 'Orders', num: 1 }], rows,
      (o) => [esc(o.name), num(o.charts), pct(o.charts, c.charts), num(o.taps), num(o.orders)], { raw: (o) => [o.name, o.charts, o.charts, o.taps, o.orders] });
  };
  x.exportData.audience = [...ANIMALS.map((k) => ({ group: 'animal', key: k, charts: anCharts[k] || 0, taps: segTaps[k] || 0, orders: segOrders[k] || 0 })), ...STEMS.map((k) => ({ group: 'dayMaster', key: k, name: DM_NAMES[k], charts: dmCharts[k] || 0, taps: segTaps[k] || 0, orders: segOrders[k] || 0 }))];
  const visitorsChart = daily(days, [{ key: 'visitors', name: 'Visitors', colour: BLUE }, { key: 'charts', name: 'Free charts', colour: GOLD }, { key: 'signups', name: 'New accounts', colour: GREEN }], { label: 'Visitors, free charts and new accounts per day' });

  const website = `
<div class="grid g5">
${kpi('Visitors', num(c.visitors), `${delta(c.visitors, p.visitors, r)} ${num(s.allTime.visitors)} all time`)}
${kpi('Pages viewed', num(c.views), `${delta(c.views, p.views, r)} ${c.visitors ? `${(c.views / c.visitors).toFixed(1)} per visitor` : ''}`)}
${kpi('Free charts', num(c.charts), `${delta(c.charts, p.charts, r)} ${num(s.allTime.charts)} all time`)}
${kpi('Visitors who make a chart', pct(c.charts, c.visitors), `${num(c.charts)} of ${num(c.visitors)}`)}
${kpi('New accounts', num(c.accounts), `${delta(c.accounts, p.accounts, r)} ${num(s.accounts.total)} in total`)}
</div>
<div class="mt">${card('Visitors per day', period, visitorsChart)}</div>
<div class="grid g2 mt ta">
${card('Where visits come from', period, `${refHtml}${excluded ? note(`${plural(excluded, 'visit')} from our own tools left out.`) : ''}`, { panel: 'traffic' })}
<div class="grid">${card('Most viewed pages', period, bars(s.pages.map((o) => ({ name: o.k, n: o.n }))), { panel: 'pages' })}
${card('Pages visits start on', period, bars((s.landings || []).slice(0, 10).map((o) => ({ name: o.k, n: o.n }))))}</div>
</div>
<div class="grid g2 mt ta">
${card('Sign-up boxes on the reading', `people, ${period}`, boxT)}
${card('Tagged links', `posts, stories and ads, ${period}`, table('tagT', [{ label: 'Campaign' }, { label: 'Source' }, { label: 'Visits', num: 1 }], s.taggedLinks || [], (o) => [esc(o.campaign), esc([o.src, o.medium].filter(Boolean).join(' / ')), num(o.n)], { empty: `No visits from links with a campaign tag, ${period}.`, raw: (o) => [o.campaign, o.src, o.n] }))}
</div>
<h2>Who makes a chart</h2>
<div class="grid g2 ta">
${card('Zodiac animal', period, segT('anT', ANIMALS, anCharts, (k) => `${cap(k)} ${ANIMAL_ZH[k]}`), { panel: 'audience' })}
${card('Day Master', `${period}. ${pct(c.withTime, c.charts)} gave a birth time`, segT('dmT', STEMS, dmCharts, (k) => `${k} ${DM_NAMES[k]}`))}
</div>`;

  // ---- emails
  const camps = s.mails.map((m) => ({ ...m, name: campaignName(m), type: campaignType(m), rates: mailRates(m) }));
  const mailings = camps.filter((m) => m.type !== 'transactional');
  const tagsDay = h.mailTagsFirst ? fmtDay(twDate(h.mailTagsFirst)) : null;
  const noTags = 'Links in this email had no campaign tag, so visits and orders could not be traced back to it';
  const site = (m, v) => (m.visits || m.orders ? v : na(m.type === 'transactional' ? 'No visits traced' : noTags));
  const when = (m) => { const a = twDate(m.first), b = twDate(m.last); return a === b ? fmtDay(a) : `${fmtDay(a)} to ${fmtDay(b)}`; };
  x.exportData.email = camps.map((m) => ({ email: m.name, type: m.type, key: m.key, sent: m.sent, delivered: m.delivered, opened: m.opened, clicked: m.clicked, bounced: m.bounced, complained: m.complained, unsubscribed: m.left, visits: m.visits, sawMerch: m.merch, pressedBuy: m.buyers, orders: m.orders, revenueUsd: m.revenue / 100, first: m.first, last: m.last }));
  const old = na('Sent before opens and clicks were tracked (18 Dec)');
  const campCols = [{ label: 'Campaign' }, { label: 'Sent', num: 1 }, { label: 'Delivered', num: 1, hideS: 1 }, { label: 'Opened', num: 1 }, { label: 'Clicked', num: 1 }, { label: 'Visits', num: 1, hideS: 1 }, { label: 'Orders', num: 1 }, { label: 'Revenue', num: 1 }, { label: 'Unsubscribed', num: 1, hideS: 1 }];
  const campCells = (m) => [
    `<a href="#c-${esc(m.key)}" data-camp="c-${esc(m.key)}">${esc(m.name)}</a> <span class="pill">${m.type}</span><br><small>${esc(when(m))}</small>`,
    num(m.sent), m.untracked ? old : pct(m.delivered, m.sent), m.untracked ? old : `${m.rates.open}<br><small>${num(m.opened)}</small>`, m.untracked ? old : `${m.rates.click}<br><small>${num(m.clicked)}</small>`,
    site(m, num(m.visits)), site(m, num(m.orders)), site(m, money(m.revenue)), m.left ? num(m.left) : m.visits ? '0' : na('Counted per email once its unsubscribe link carries the campaign'),
  ];
  const campRaw = (m) => [m.name, m.sent, m.delivered, m.untracked ? -1 : (m.opened || 0) / (m.rates.base || 1), m.untracked ? -1 : (m.clicked || 0) / (m.rates.base || 1), m.visits, m.orders, m.revenue, m.left];
  const campT = table('mailT', campCols, mailings, campCells, { filter: 'Filter campaigns', empty: 'No emails sent yet.', raw: campRaw });
  const PIECES = { 'saying-tee': 'Saying tee', 'saying-bar': 'Saying bar necklace', 'saying-bracelet': 'Saying bracelet', tee: 'Chart tee', pendant: 'Round pendant', dogtag: 'Dog tag', bar: 'Bar necklace', bracelet: 'Bar bracelet', cardprint: 'Day Master card print' };
  const campaignCard = (m, i) => `<details class="camp" id="c-${esc(m.key)}"${i === 0 ? ' open' : ''}><summary><b>${esc(m.name)}</b><span>${esc(when(m))} · ${num(m.sent)} sent${m.untracked ? '' : ` · ${m.rates.open} opened · ${m.rates.click} clicked`}${m.orders ? ` · ${plural(m.orders, 'order')}, ${money(m.revenue)}` : ''}</span></summary>
${m.untracked ? note('Sent before opens and clicks were tracked (18 Dec), so only the number sent is known.') : `${m.subject && m.kind !== 'forecast' ? `<p class="subj">Subject: ${esc(m.subject)}</p>` : ''}
<div class="grid g2 ta"><div>${funnel([['Sent', m.sent], ['Delivered', m.delivered || 0], ['Opened', m.opened || 0, 'approximate'], ['Clicked', m.clicked || 0]], { colour: BLUE })}
${note(`${plural(m.bounced || 0, 'bounce')}, ${plural(m.complained || 0, 'spam report')}${m.left ? `, ${num(m.left)} unsubscribed` : ''}. ${m.rates.clickToOpen === '–' ? '' : `${m.rates.clickToOpen} of openers clicked.`}`)}</div>
<div><h4>On the site</h4>${m.visits || m.orders ? funnel([['Visits', m.visits], ['Saw merch', m.merch], ['Pressed Buy', m.buyers], ['Paid', m.orders]], { colour: RED }) : note(`${noTags}.`)}
<h4>Links clicked</h4>${bars(m.links.slice(0, 8).map((o) => ({ name: o.link, n: o.clicks })), { empty: 'No link clicks recorded.' })}</div></div>`}</details>`;
  const mr = mailRates(s.mailing);
  const mailOrders = s.orders.filter((o) => o.paid && classify(o.ref || '', o.src || '', o.medium || '').channel === 'Email');
  const net = c.joined - c.unsubscribed;
  const emT = table('emT', [{ label: 'Piece shown' }, { label: 'Email' }, { label: 'Sent', num: 1 }, { label: 'Clicks', num: 1 }, { label: 'People', num: 1 }, { label: 'Click rate', num: 1 }],
    s.emailMerch, (m) => [esc(PIECES[m.product] || m.product), esc(MAIL_NAMES[m.kind] || m.kind), num(m.sent), num(m.clicks), num(m.people), pct(m.people, m.sent)],
    { empty: 'No account emails with a merch box sent yet.', raw: (m) => [m.product, m.kind, m.sent, m.clicks, m.people, m.sent ? m.people / m.sent : -1] });

  const emails = `
<div class="grid g6">
${kpi('On the list', num(l.active), `<span class="delta ${net > 0 ? 'up' : net < 0 ? 'down' : 'flat'}">${net > 0 ? '+' : ''}${net}, ${period}</span>`)}
${kpi('Emails sent', num(s.mailing.sent), period)}
${kpi('Open rate', mr.open, 'approximate')}
${kpi('Click-through', mr.click, `${num(s.mailing.clicked)} clicked`)}
${kpi('Unsubscribed', num(c.unsubscribed), `${num(l.unsubscribed)} all time`)}
${kpi('Sales from emails', money(mailOrders.reduce((a, o) => a + (o.amount || 0) - (o.refunded_amount || 0), 0)), plural(mailOrders.length, 'order'), { lead: true })}
</div>
<div class="mt">${card('Campaigns', 'all time, newest first. Tap one for its details', { ...campT, html: `${campT.html}${note(`Opens are approximate: Apple Mail opens everything and some apps block images. Clicks are reliable. ${tagsDay ? `Visits and orders per campaign count since ${esc(tagsDay)}.` : 'Visits and orders per campaign start with the next email.'}`)}` }, { panel: 'email' })}</div>
<h2 id="camps">Campaign by campaign</h2>
${mailings.map(campaignCard).join('')}
<div class="grid gw mt ta">
${card('List size', `end of each day, ${period}`, daily((s.listGrowth || []).map((d) => ({ day: d.day, size: d.size })), [{ key: 'size', name: 'On the list', colour: GREEN }], { label: 'People on the email list per day', zero: false, W: 640, H: 250 }))}
${card('Who is on the list', 'now', bars([{ name: 'From the waiting list', n: l.waitlist || 0 }, { name: 'Made an account', n: l.viaAccount || 0 }, { name: 'Older sign-up forms', n: Math.max(0, (l.site || 0) - (l.viaAccount || 0)) }], { total: l.active || 0 }))}
</div>
<div class="mt">${card('Merch box in account emails', 'which piece gets clicked, all time', emT)}</div>
<div class="mt">${card('Service emails', 'sign-in codes and receipts, all time', table('svcT', [{ label: 'Email' }, { label: 'Sent', num: 1 }, { label: 'Delivered', num: 1 }], camps.filter((m) => m.type === 'transactional'), (m) => [esc(m.name), num(m.sent), pct(m.delivered, m.sent)], { raw: (m) => [m.name, m.sent, m.delivered] }))}</div>`;

  // ---- overview
  x.exportData.executive = [{ period: `${r.from} to ${r.to}`, visitors: c.visitors, chartMakers: c.charts, newAccounts: c.accounts, sawMerch: c.merchPeople, pressedBuy: c.buyers, checkouts: c.checkouts, orders: c.orders, revenueUsd: c.revenue / 100, subscribers: l.active || 0,
    prior: r.prev ? { period: `${r.prev.from} to ${r.prev.to}`, visitors: p.visitors, chartMakers: p.charts, sawMerch: p.merchPeople, pressedBuy: p.buyers, checkouts: p.checkouts, orders: p.orders, revenueUsd: (p.revenue || 0) / 100 } : null }];
  const last = mailings.find((m) => !m.untracked);
  const overview = `
<div class="grid g6">
${kpi('Visitors', num(c.visitors), delta(c.visitors, p.visitors, r))}
${kpi('Free charts', num(c.charts), delta(c.charts, p.charts, r))}
${kpi('New accounts', num(c.accounts), delta(c.accounts, p.accounts, r))}
${kpi('Saw merch', num(c.merchPeople), delta(c.merchPeople, p.merchPeople, r))}
${kpi('Orders', num(c.orders), delta(c.orders, p.orders, r), { lead: true })}
${kpi('Revenue', money(c.revenue), delta(c.revenue, p.revenue, r, { money: true }), { lead: true })}
</div>
<div class="mt">${card('Visitors per day', period, visitorsChart)}</div>
<div class="grid g3 mt ta">
${card('Sales', `people, ${period}`, `${mainFunnel}${go('sales', 'Open Sales')}`)}
${card('Website', `visits by channel, ${period}`, `${bars(chanRows.map((o) => ({ name: o.channel, n: o.n })), { total: visits, empty: `No visits, ${period}.` })}${go('website', 'Open Website')}`)}
${card('Latest email', last ? esc(when(last)) : '', `${last ? `<p class="subj">${esc(last.name)}</p>${funnel([['Sent', last.sent], ['Opened', last.opened || 0, 'approximate'], ['Clicked', last.clicked || 0]], { colour: BLUE })}` : '<p class="muted">No emails sent yet.</p>'}${go('emails', 'Open Emails')}`)}
</div>`;

  // ---- data
  const evSince = h.eventsSince || '9999', rdSince = h.readingsSince || '9999';
  const ledgerT = table('ledgerT', [{ label: 'Day' }, { label: 'Visitors', num: 1 }, { label: 'Pages', num: 1 }, { label: 'Charts', num: 1 }, { label: 'Accounts', num: 1 }, { label: 'Saw merch', num: 1 }, { label: 'Pressed Buy', num: 1 }, { label: 'Checkouts', num: 1 }, { label: 'Orders', num: 1 }, { label: 'Revenue', num: 1 }], s.days, (d) => {
    const ev = (v) => (d.day < evSince ? na('Page tracking started on 12 Dec') : num(v));
    return [esc(d.day), ev(d.visitors), ev(d.views), d.day < rdSince ? na('Before launch') : num(d.charts), num(d.signups), ev(d.merchPeople), ev(d.buyers), num(d.checkouts), num(d.orders), money(d.revenue)];
  }, { filter: 'Filter dates', raw: (d) => [d.day, d.visitors, d.views, d.charts, d.signups, d.merchPeople, d.buyers, d.checkouts, d.orders, d.revenue] });
  x.exportData.ledger = s.days;
  const notes = [
    `Visits are counted since ${esc(twTime(h.eventsFirst))} and readings since ${esc(twTime(h.readingsFirst))}, Taiwan time. Readings before 12 Dec 20:30 include test charts.`,
    'Your own browser is left out of visits, taps and unpaid checkouts, once it has opened this page. Bots are left out too.',
    'A person in the merch numbers is one browser tab. Before 19 Dec tabs were not told apart, so each view counts as one.',
    h.ownCheckouts ? `${plural(h.ownCheckouts, 'unpaid checkout')} of our own left out.` : '',
    h.testOrders ? `${plural(h.testOrders, 'test order')} left out.` : '',
    'Refunds are counted once "charge.refunded" is switched on in the live Stripe webhook.',
    h.mailFirst ? `Email opens and clicks are tracked since ${esc(twTime(h.mailFirst))}.` : '',
  ].filter(Boolean);
  const a = s.accounts, inv = s.invites;
  const data = `
${card('Day by day', `${period}, newest first`, ledgerT, { panel: 'ledger' })}
<div class="grid g4 mt">${kpi('Accounts', num(a.total), `${num(a.inRange)} new, ${period}`)}${kpi('With a saved chart', num(a.withChart))}${kpi('Get the Sunday forecast', num(a.weekly))}${kpi('Family and friends invites', num(inv.total), `${num(inv.accepted)} accepted, ${num(inv.typed)} charts typed in`)}</div>
<div class="mt">${card('How this is counted', '', `<ul class="gaps">${notes.map((t) => `<li>${t}</li>`).join('')}</ul>`)}</div>
<p class="mt"><button class="btn" data-export="all" data-fmt="json">Download everything (JSON)</button></p>`;

  // ---- shell
  const href = (over) => `?${new URLSearchParams({ key, tab: active, range: r.id, ...(r.id === 'custom' && !over.range ? { from: r.from, to: r.to } : {}), ...over }).toString().replace(/&/g, '&amp;')}`;
  const rangeLink = (id, label) => `<a class="${r.id === id ? 'on' : ''}" data-range href="${href({ range: id })}">${label}</a>`;
  const bodies = { overview, sales, website, emails, data };
  const range = r.from === r.to ? fmtDay(r.from) : `${fmtDay(r.from)} to ${fmtDay(r.to)}`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Dashboard · Four Pillars</title>
<style>${CSS}</style></head><body>
<header class="top"><div class="in">
  <h1>Four Pillars</h1>
  <nav class="tabs" aria-label="Dashboard">${TABS.map(([id, label]) => `<a href="${href({ tab: id })}" data-tab="${id}"${id === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
</div></header>
<main>
<div class="ctrls">
  <nav class="seg" aria-label="Date range">${rangeLink('today', 'Today')}${rangeLink('7d', '7 days')}${rangeLink('30d', '30 days')}${rangeLink('all', 'All time')}<a href="#" data-custom class="${r.id === 'custom' ? 'on' : ''}">Custom</a></nav>
  <form class="custom${r.id === 'custom' ? ' show' : ''}" method="get"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="tab" value="${active}"><input type="hidden" name="range" value="custom">
    <input type="date" name="from" value="${r.from}" min="${FIRST_DAY}" max="${r.today}" aria-label="From"> to <input type="date" name="to" value="${r.to}" min="${FIRST_DAY}" max="${r.today}" aria-label="To"><button class="btn">Go</button></form>
  <span class="period">${esc(range)}${r.prev ? `, compared with ${esc(r.prev.from === r.prev.to ? fmtDay(r.prev.from) : `${fmtDay(r.prev.from)} to ${fmtDay(r.prev.to)}`)}` : ''}. Taiwan time.</span>
</div>
${TABS.map(([id, label]) => `<section id="t-${id}" aria-label="${label}"${id === active ? '' : ' hidden'}>${bodies[id]}</section>`).join('\n')}
</main>
<div id="tip" role="status" hidden></div>
<script type="application/json" id="fp-data">${JSON.stringify(x.exportData).replace(/</g, '\\u003c')}</script>
<script>${script(`${r.from}_${r.to}`)}</script>
</body></html>`;
}

const CSS = `
@font-face{font-family:Archivo;src:url(/fonts/archivo-latin.woff2) format('woff2');font-weight:100 900;font-stretch:62% 125%;font-display:swap}
:root{--ink:#17191C;--ash:#5B5F65;--line:#DDDCD8;--sand:#F3F2EE;--fire:#CF3F27}
*{box-sizing:border-box}[hidden]{display:none!important}
body{font:15px/1.45 Archivo,'Noto Sans TC','PingFang TC','Microsoft JhengHei',sans-serif;background:var(--sand);color:var(--ink);margin:0}
a{color:inherit}:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.top{background:var(--ink);color:#fff;position:sticky;top:0;z-index:5}
.in,main{max-width:1240px;margin:auto;padding-inline:24px}
.in{display:flex;align-items:center;gap:6px 28px;flex-wrap:wrap;padding-block:12px}
h1{font-size:18px;font-weight:900;font-stretch:125%;margin:0;white-space:nowrap}
.tabs{display:flex;gap:4px;overflow-x:auto}
.tabs a{padding:8px 16px;border-radius:99px;text-decoration:none;font-weight:600;white-space:nowrap}
.tabs a:hover{background:#33363B}.tabs a[aria-current]{background:#fff;color:var(--ink)}
main{padding-block:18px 60px}
.ctrls{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;margin-bottom:16px}
.seg{display:flex;background:#fff;border-radius:99px;padding:3px}
.seg a{font-size:14px;padding:6px 13px;color:var(--ash);text-decoration:none;border-radius:99px;white-space:nowrap}.seg a.on{background:var(--ink);color:#fff}
.period{font-size:13px;color:var(--ash)}
form.custom{display:none;gap:6px;align-items:center;font-size:14px;flex-wrap:wrap}form.custom.show{display:flex}
input{font:inherit;font-size:14px;border:1px solid var(--line);border-radius:10px;padding:5px 9px;background:#fff;color:inherit}
.btn{font:600 14px/1.2 Archivo,sans-serif;border:1px solid var(--line);background:#fff;border-radius:99px;padding:8px 14px;cursor:pointer;color:var(--ink)}.btn:hover{border-color:var(--ink)}.btn.sm{font-size:12px;padding:5px 10px;color:var(--ash)}
h2{font-size:20px;font-weight:800;margin:34px 0 12px}
.grid{display:grid;gap:14px}.grid>*{min-width:0}.mt{margin-top:14px}.ta{align-items:start}
.g6{grid-template-columns:repeat(6,1fr)}.g5{grid-template-columns:repeat(5,1fr)}.g4{grid-template-columns:repeat(4,1fr)}.g3{grid-template-columns:repeat(3,1fr)}.g2,.gw{grid-template-columns:1fr 1fr}
.card,.camp{background:#fff;border-radius:16px;padding:18px 20px;min-width:0}
.ch{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px;margin-bottom:12px}
h3{font-size:16px;margin:0;font-weight:700}h4{font-size:14px;margin:18px 0 8px;font-weight:700}h4:first-child{margin-top:0}
small{color:var(--ash);font-size:12.5px;font-weight:400}
.tools{margin-left:auto;display:flex;gap:6px;align-self:center}.search{font-size:13px;width:160px}
.kpi{padding:14px 16px}.kpi .lab{font-size:14px;color:var(--ash)}.kpi .val{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.15;margin:2px 0 4px}
.kpi .sub{font-size:12.5px;color:var(--ash);display:flex;flex-wrap:wrap;gap:2px 8px}
.kpi.lead{background:var(--ink);color:#fff}.kpi.lead :is(.lab,.sub,.delta){color:#C9C9C6}
.delta{white-space:nowrap}.up{color:#1F6B41}.down{color:#A62F1B}.kpi.lead .na{color:#fff}
.na{color:var(--ash);cursor:help}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums}
th,td{padding:8px;border-bottom:1px solid #ECEBE7;text-align:left;vertical-align:top}tr:last-child td{border-bottom:0}
th{font-size:12.5px;font-weight:600;color:var(--ash);white-space:nowrap}th.s{cursor:pointer;user-select:none}
th.asc::after{content:' ↑'}th.desc::after{content:' ↓'}
td.n,th.n{text-align:right;white-space:nowrap}tr.sub td{border-bottom:0;padding-block:3px;color:var(--ash)}tr.sub td:first-child{padding-left:20px}tr.grp td{border-bottom:0;border-top:1px solid #ECEBE7}
.pill{font-size:11.5px;border-radius:99px;padding:1px 8px;background:var(--sand);color:var(--ash);white-space:nowrap}
.st{white-space:nowrap;color:var(--ash)}.st.good{color:#1F6B41;font-weight:600}.st.good::before{content:'✓ '}.st.bad{color:#A62F1B;font-weight:600}.st.bad::before{content:'! '}
.muted,.note{color:var(--ash)}.note{font-size:13px;margin:12px 0 0;max-width:80ch}.subj{margin:0 0 12px;color:var(--ash)}
.bars{display:grid;gap:8px}.br{display:grid;grid-template-columns:minmax(110px,34%) 1fr 92px;gap:12px;align-items:center;font-size:14px}
.bn{overflow-wrap:anywhere;line-height:1.25}.bn small{display:block}.bt{height:14px;display:block}.bt i{display:block;height:100%;border-radius:0 4px 4px 0;background:var(--ink)}
.bv{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.bv small{display:inline-block;min-width:36px}
.fun .bt{height:22px}
.legend{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px;margin-bottom:6px}.legend i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:6px;vertical-align:4px}
.plot svg{width:100%;height:auto;display:block}svg text{font:12px Archivo,sans-serif;fill:var(--ash)}
.gridl{stroke:#ECEBE7}.axis{stroke:#BDBCB7}.hair{stroke:var(--ink);opacity:0}.hit{outline:0}.hit:is(:hover,:focus) .hair{opacity:.35}
#tip{position:fixed;z-index:9;pointer-events:none;background:#fff;border:1px solid var(--line);border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.12);padding:8px 12px;font-size:13px}
#tip div{display:flex;align-items:center;gap:7px}#tip div i{width:12px;height:3px;border-radius:2px}#tip div span{color:var(--ash)}#tip p{margin:0 0 3px;color:var(--ash)}
.camp{margin-top:10px;scroll-margin-top:80px}.camp summary{cursor:pointer;display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline}.camp summary::before{content:'+';font-weight:800;width:12px}.camp[open] summary::before{content:'–'}.camp summary::-webkit-details-marker{display:none}
.camp summary span{color:var(--ash);font-size:14px}.camp[open] summary{margin-bottom:14px}
.more{display:inline-block;margin-top:14px;font-weight:700;font-size:14px}
ul.gaps{margin:0;padding-left:18px;font-size:14px}ul.gaps li{margin:5px 0}
@media(max-width:1020px){.g6{grid-template-columns:repeat(3,1fr)}.g5{grid-template-columns:repeat(3,1fr)}.g4{grid-template-columns:1fr 1fr}.g3,.g2,.gw{grid-template-columns:1fr}}
@media(max-width:600px){.in,main{padding-inline:14px}.g6,.g5{grid-template-columns:1fr 1fr}.tabs{width:100%;margin-inline:-6px}.tabs a{padding:8px 12px}.seg{overflow-x:auto;max-width:100%}.seg a{padding:6px 10px}.kpi .val{font-size:25px}.card,.camp{padding:14px}.hide-s{display:none}.br{grid-template-columns:104px 1fr 78px;gap:8px}.plot{overflow-x:auto}.plot svg{min-width:560px}td,th{padding:7px 5px}.delta{white-space:normal}.tools{margin-left:0;flex-basis:100%}.tools:empty{display:none}.search{flex:1}}
`;

// Tabs, exports, sorting, filters and chart tooltips. Opening the page also marks this browser as ours.
const script = (range) => `
try{localStorage.setItem('fp-owner','1')}catch(e){}
(function(){
var data=JSON.parse(document.getElementById('fp-data').textContent),range=${JSON.stringify(range)},tip=document.getElementById('tip');
function csv(rows){if(!rows||!rows.length)return'';var keys=[];rows.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)})});
function cell(v){if(v===null||v===undefined)return'';if(typeof v==='object')v=JSON.stringify(v);v=String(v);if(/^[=+@-]/.test(v)&&isNaN(v))v="'"+v;return /[",\\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
return keys.join(',')+'\\n'+rows.map(function(r){return keys.map(function(k){return cell(r[k])}).join(',')}).join('\\n')+'\\n'}
function show(id,push){
  if(!document.getElementById('t-'+id))return;
  document.querySelectorAll('main>section').forEach(function(s){s.hidden=s.id!=='t-'+id});
  document.querySelectorAll('.tabs a').forEach(function(a){if(a.dataset.tab===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.querySelectorAll('[data-range]').forEach(function(a){var u=new URL(a.href);u.searchParams.set('tab',id);a.href=u});
  document.querySelector('form.custom [name=tab]').value=id;
  latest();
  if(push){var u=new URL(location.href);u.searchParams.set('tab',id);u.hash='';history.pushState(null,'',u);scrollTo(0,0)}}
// On phones the charts scroll sideways: start at the newest day.
function latest(){document.querySelectorAll('.plot').forEach(function(p){p.scrollLeft=p.scrollWidth})}
latest();
addEventListener('popstate',function(){show(new URL(location.href).searchParams.get('tab')||'overview')});
document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-export]');
  if(b){var p=b.dataset.export,f=b.dataset.fmt,rows=p==='all'?data:data[p],a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([f==='csv'?csv(rows):JSON.stringify(rows,null,2)],{type:f==='csv'?'text/csv':'application/json'}));
    a.download='fourpillars-'+p+'-'+range+'.'+f;document.body.appendChild(a);a.click();a.remove();return}
  var t=ev.target.closest('[data-tab]');if(t&&!ev.metaKey&&!ev.ctrlKey){ev.preventDefault();show(t.dataset.tab,true);return}
  var k=ev.target.closest('[data-camp]');if(k){ev.preventDefault();var d=document.getElementById(k.dataset.camp);if(d){d.open=true;d.scrollIntoView({behavior:'smooth'})}return}
  if(ev.target.closest('[data-custom]')){ev.preventDefault();document.querySelector('form.custom').classList.toggle('show');return}
  var th=ev.target.closest('th.s');if(th)sortBy(th);
});
document.addEventListener('keydown',function(ev){var th=ev.target.closest&&ev.target.closest('th.s');if(th&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();sortBy(th)}});
function sortBy(th){var t=th.closest('table'),i=+th.dataset.col,n=th.dataset.num==='1',dir=th.classList.contains('desc')?'asc':'desc';
  t.querySelectorAll('th').forEach(function(x){x.classList.remove('asc','desc')});th.classList.add(dir);
  var tb=t.tBodies[0],rows=[].slice.call(tb.rows).filter(function(r){return !r.classList.contains('empty')});
  rows.sort(function(a,b){var x=a.cells[i].dataset.v,y=b.cells[i].dataset.v,r=n?(parseFloat(x)||0)-(parseFloat(y)||0):x.localeCompare(y);return dir==='asc'?r:-r});
  rows.forEach(function(r){tb.appendChild(r)})}
document.querySelectorAll('[data-filter]').forEach(function(inp){inp.addEventListener('input',function(){
  var q=inp.value.toLowerCase();[].forEach.call(document.getElementById(inp.dataset.filter).tBodies[0].rows,function(r){r.hidden=q&&r.textContent.toLowerCase().indexOf(q)<0})})});
function tipFor(g){var d=JSON.parse(g.dataset.tip);tip.textContent='';var p=document.createElement('p');p.textContent=d.h;tip.appendChild(p);
  d.r.forEach(function(r){var w=document.createElement('div'),i=document.createElement('i'),b=document.createElement('b'),s=document.createElement('span');i.style.background=r[2];b.textContent=r[0];s.textContent=r[1];w.append(i,b,s);tip.appendChild(w)});
  tip.hidden=false;var c=g.getBoundingClientRect(),w=tip.offsetWidth,x=c.left+c.width/2+12;if(x+w>innerWidth-8)x=c.left+c.width/2-w-12;tip.style.left=Math.max(8,x)+'px';tip.style.top=Math.max(8,c.top+8)+'px'}
function onTip(ev){var g=ev.target.closest&&ev.target.closest('.hit');if(g)tipFor(g);else tip.hidden=true}
['pointermove','pointerdown','focusin'].forEach(function(e){document.addEventListener(e,onTip)});
addEventListener('scroll',function(){tip.hidden=true},{passive:true});
})();
`;
