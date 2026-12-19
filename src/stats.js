// Private stats page (/stats?key=...): visitors, free charts, merch clicks and the email list.
// Protected by the STATS_KEY secret; without it the page does not exist.

const TZ = '+8 hours'; // Antoine's time zone (Asia/Taipei) for "today" and daily rows.
const DAY = `date(created_at, '${TZ}')`;
const DM_NAMES = { 甲: 'Yang Wood', 乙: 'Yin Wood', 丙: 'Yang Fire', 丁: 'Yin Fire', 戊: 'Yang Earth', 己: 'Yin Earth', 庚: 'Yang Metal', 辛: 'Yin Metal', 壬: 'Yang Water', 癸: 'Yin Water' };

export function keyMatches(given, expected) {
  if (!expected || typeof given !== 'string' || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function stats(url, env) {
  if (!keyMatches(url.searchParams.get('key'), env.STATS_KEY)) {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  return new Response(renderStats(await gatherStats(env)), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'referrer-policy': 'no-referrer',
    },
  });
}

// A "person" is the first reading in a browser tab (repeat = 0). Older rows (repeat NULL)
// were logged before repeats were told apart, so they count as people too.
const PERSON = '(repeat IS NULL OR repeat = 0)';
const LAST30 = `${DAY} >= date('now', '${TZ}', '-29 days')`;
// Email list: everyone not unsubscribed, without the Resend test address.
const LISTED = "unsubscribed_at IS NULL AND email NOT LIKE '%@resend.dev'";
// Emails (email_log, filled by src/email-log.js). A click counts as an open too, since images
// (the open pixel) are often blocked while links still work.
const SENT_DAY = `date(sent_at, '${TZ}')`;
const MAIL_COUNTS = `COUNT(*) AS sent, SUM(delivered_at IS NOT NULL) AS delivered,
  SUM(opened_at IS NOT NULL OR clicked_at IS NOT NULL) AS opened, SUM(clicked_at IS NOT NULL) AS clicked,
  SUM(bounced_at IS NOT NULL) AS bounced, SUM(complained_at IS NOT NULL) AS complained`;
// Emails to the mailing list (not sign-in codes, receipts or members' forecasts).
export const MAILING_KINDS = ['welcome', 'fireGoat', 'collection', 'launch', 'cards', 'account-welcome', 'forecast'];
const MAIL_NAMES = {
  welcome: 'Welcome (old newsletter)', 'account-welcome': 'Welcome (new account)', fireGoat: 'Day 7: Fire Goat guide', collection: 'Day 14: Zodiac Collection',
  launch: 'Launch (waiting list)', cards: 'Which card are you?', forecast: 'Sunday forecast',
  signin: 'Sign-in codes', membership: 'Membership confirmation (old)', order: 'Order confirmation',
};

export async function gatherStats(env) {
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const win = (cond) => `SUM(${cond} AND ${DAY} = date('now', '${TZ}')) AS today,
        SUM(${cond} AND ${DAY} >= date('now', '${TZ}', '-6 days')) AS week,
        SUM(${cond} AND ${LAST30}) AS month, SUM(${cond}) AS total`;
  const [[charts], [visits], [readingMeta], readingDays, visitDays, signupDays, animals, dayMasters, pages, refs, merch, [list], [orders], [accounts], mails, [mailing], [invites], emailMerch] = await Promise.all([
    all(`SELECT ${win(PERSON)}, COUNT(*) AS readings, MIN(${DAY}) AS since FROM readings`),
    all(`SELECT ${win('(kind = \'view\' AND entry = 1)')}, SUM(kind = 'view' AND ${LAST30}) AS views, MIN(${DAY}) AS since FROM events`),
    all(`SELECT SUM(${PERSON} AND has_time = 1) AS withTime FROM readings`),
    all(`SELECT ${DAY} AS day, SUM(${PERSON}) AS n FROM readings WHERE ${LAST30} GROUP BY day`),
    all(`SELECT ${DAY} AS day, SUM(kind = 'view' AND entry = 1) AS n, SUM(kind = 'view') AS views FROM events WHERE ${LAST30} GROUP BY day`),
    all(`SELECT ${DAY} AS day, COUNT(*) AS n FROM subscribers WHERE source NOT LIKE 'import%' AND email NOT LIKE '%@resend.dev' AND ${LAST30} GROUP BY day`),
    all(`SELECT animal AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} GROUP BY k ORDER BY n DESC`),
    all(`SELECT day_master AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} GROUP BY k ORDER BY n DESC`),
    all(`SELECT path AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND ${LAST30} GROUP BY k ORDER BY n DESC LIMIT 15`),
    all(`SELECT COALESCE(NULLIF(ref, ''), 'direct / app') AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND entry = 1 AND ${LAST30} GROUP BY k ORDER BY n DESC LIMIT 10`),
    all(`SELECT COALESCE(label, substr(path, 7)) AS product,
        SUM(kind = 'view') AS opened, SUM(kind = 'pick') AS picked, SUM(kind = 'buy') AS buy
      FROM events WHERE ${LAST30} AND ((kind = 'view' AND path LIKE '/shop/_%') OR kind IN ('pick', 'buy'))
      GROUP BY product ORDER BY opened + picked + buy DESC`),
    all(`SELECT SUM(${LISTED}) AS active,
        SUM(${LISTED} AND source LIKE 'import%') AS waitlist,
        SUM(${LISTED} AND source NOT LIKE 'import%') AS site,
        SUM(${LISTED} AND source NOT LIKE 'import%' AND ${DAY} >= date('now', '${TZ}', '-6 days')) AS week,
        SUM(unsubscribed_at IS NOT NULL) AS unsubscribed,
        SUM(source = 'reading' AND email NOT LIKE '%@resend.dev') AS fromReading
      FROM subscribers`),
    all(`SELECT COUNT(*) AS n FROM orders WHERE status <> 'checkout'`),
    all(`SELECT COUNT(*) AS total, SUM(${DAY} >= date('now', '${TZ}', '-6 days')) AS week,
        SUM(birth_date IS NOT NULL) AS withChart, SUM(birth_date IS NOT NULL AND weekly = 1) AS weekly FROM accounts`).catch(() => [{}]),
    all(`SELECT kind, CASE WHEN kind IS NULL THEN subject END AS subject, ${MAIL_COUNTS}, MIN(${SENT_DAY}) AS first, MAX(${SENT_DAY}) AS last
      FROM email_log GROUP BY kind, 2 ORDER BY MAX(sent_at) DESC`).catch(() => []),
    all(`SELECT ${MAIL_COUNTS}, MIN(${SENT_DAY}) AS since FROM email_log
      WHERE kind IN (${MAILING_KINDS.map((k) => `'${k}'`).join(', ')}) AND ${SENT_DAY} >= date('now', '${TZ}', '-29 days')`).catch(() => [{}]),
    // "My people" invites (links table): every row is one invite email sent.
    all(`SELECT ${win('1')}, SUM(status = 'accepted' OR accepted_at IS NOT NULL) AS accepted,
        SUM(status = 'declined') AS declined, SUM(status = 'pending' AND expires_at > datetime('now')) AS waiting,
        SUM(status = 'pending' AND expires_at <= datetime('now')) AS expired,
        SUM(status IN ('cancelled', 'removed')) AS ended,
        COUNT(DISTINCT inviter_id) AS inviters,
        SUM(invitee_id IS NOT NULL AND EXISTS (SELECT 1 FROM accounts a WHERE a.id = links.invitee_id AND a.created_at >= links.created_at)) AS newAccounts,
        (SELECT COUNT(*) FROM people) AS typed
      FROM links`).catch(() => [{}]),
    // Merch box in account emails: emails sent per piece (email_log.merch) and clicks on it (/go/merch).
    all(`SELECT k.kind, k.product, k.sent, COALESCE(c.clicks, 0) AS clicks, COALESCE(c.people, 0) AS people FROM
        (SELECT kind, merch AS product, COUNT(*) AS sent FROM email_log WHERE merch IS NOT NULL GROUP BY kind, merch) k
        LEFT JOIN (SELECT kind, product, COUNT(*) AS clicks, COUNT(DISTINCT account_id) AS people FROM email_merch_clicks GROUP BY kind, product) c
        ON c.kind = k.kind AND c.product = k.product
      ORDER BY k.kind, people * 1.0 / k.sent DESC, k.sent DESC`).catch(() => []),
  ]);
  return { charts, visits, withTime: readingMeta.withTime || 0, days: lastDays(30, { readingDays, visitDays, signupDays }), animals, dayMasters, pages, refs, merch, list, orders: orders.n, accounts: accounts || {}, mails, mailing: mailing || {}, invites: invites || {}, emailMerch };
}

// One row per day for the last n days (Taiwan time), newest first, zeros where nothing happened.
function lastDays(n, { readingDays, visitDays, signupDays }, now = Date.now()) {
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.day, r]));
  const r = by(readingDays), v = by(visitDays), s = by(signupDays);
  const out = [];
  for (let i = 0; i < n; i++) {
    const day = new Date(now + 8 * 3600e3 - i * 86400e3).toISOString().slice(0, 10);
    out.push({ day, charts: r[day]?.n || 0, visitors: v[day]?.n || 0, views: v[day]?.views || 0, signups: s[day]?.n || 0 });
  }
  return out;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
const PRODUCT_NAMES = { 'chart-tee': 'Your chart: tee', 'chart-print': 'Your chart: print', 'chart-mug': 'Your chart: mug', 'chart-journal': 'Your chart: journal' };
const productName = (k) => PRODUCT_NAMES[k] || (String(k).startsWith('gift-') ? `Gift for someone: ${String(k).slice(5).replaceAll('-', ' ')}` : null) || cap(String(k || '').replaceAll('-', ' '));

function bars(rows, label) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return rows.map((r) => `<tr><td>${esc(label(r.k))}</td><td class="bar"><span style="width:${Math.round((r.n / max) * 100)}%"></span></td><td class="n">${r.n}</td></tr>`).join('') || '<tr><td class="muted">Nothing yet.</td></tr>';
}

// Daily bar chart, oldest day on the left. Hover a bar for the day and number.
function dayChart(days, key, colour, noun) {
  const rows = [...days].reverse();
  const W = 680, H = 160, top = 16, bottom = 22, left = 28;
  const max = Math.max(1, ...rows.map((d) => d[key]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const tick = [1, 2, 5, 10].map((m) => m * step).find((t) => max / t <= 4);
  const ceil = Math.ceil(max / tick) * tick;
  const y = (n) => top + (H - top - bottom) * (1 - n / ceil);
  const slot = (W - left) / rows.length, bw = Math.max(2, slot - 4);
  let grid = '';
  for (let t = 0; t <= ceil; t += tick) grid += `<line x1="${left}" x2="${W}" y1="${y(t)}" y2="${y(t)}" stroke="#E6DED1"/><text x="${left - 6}" y="${y(t) + 4}" text-anchor="end">${t}</text>`;
  const marks = rows.map((d, i) => {
    const x = left + i * slot + 2, h = y(0) - y(d[key]);
    const bar = h > 0 ? `<path d="M${x},${y(0)} v${-Math.max(0, h - 3)} q0,-3 3,-3 h${bw - 6} q3,0 3,3 v${Math.max(0, h - 3)} z" fill="${colour}"/>` : '';
    const last = i === rows.length - 1;
    const label = (i % 5 === 4 && i < rows.length - 3) || last ? `<text x="${last ? x + bw : x + bw / 2}" y="${H - 6}" text-anchor="${last ? 'end' : 'middle'}">${d.day.slice(5).replace('-', '/')}</text>` : '';
    return `<g class="hov"><title>${d.day}: ${d[key]} ${noun}</title><rect x="${x - 2}" y="${top}" width="${slot}" height="${H - top - bottom}" fill="transparent"/>${bar}</g>${label}`;
  }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(noun)} per day, last 30 days">${grid}${marks}</svg>`;
}

// Rates are out of delivered emails once Resend reports deliveries, otherwise out of sent.
export function mailRates(m = {}) {
  const base = m.delivered || m.sent || 0;
  const rate = (n) => (base ? `${Math.round(((n || 0) / base) * 1000) / 10}%` : '–');
  return { base, open: rate(m.opened), click: rate(m.clicked), clickToOpen: m.opened ? `${Math.round((m.clicked / m.opened) * 100)}%` : '–' };
}

export function renderStats({ charts, visits, withTime, days, animals, dayMasters, pages, refs, merch, list, orders, accounts = {}, mails = [], mailing = {}, invites = {}, emailMerch = [] }) {
  const c = charts || {}, v = visits || {}, l = list || {};
  const pct = (n, of) => (of ? `${Math.round((n / of) * 100)}%` : '–');
  const tile = (n, label) => `<div class="tile"><b>${n ?? 0}</b><span>${label}</span></div>`;
  const dayRows = days.filter((d) => d.visitors || d.charts || d.signups || d.views)
    .map((d) => `<tr><td>${esc(d.day)}</td><td class="n">${d.visitors}</td><td class="n">${d.charts}</td><td class="n">${d.signups}</td><td class="n muted">${d.views}</td></tr>`).join('');
  const mr = mailRates(mailing);
  const mailRows = mails.map((m) => {
    const r = mailRates(m);
    const when = m.first === m.last ? m.first : `${m.first} to ${m.last}`;
    return `<tr><td>${esc(MAIL_NAMES[m.kind] || m.kind || m.subject || 'Other')}<br><span class="muted small">${esc(when || '')}</span></td><td class="n">${m.sent}</td><td class="n">${r.open}</td><td class="n">${r.click}</td><td class="n">${r.clickToOpen}</td><td class="n muted">${(m.bounced || 0) + (m.complained || 0) || '–'}</td></tr>`;
  }).join('');
  const PIECES = { tee: 'Chart tee', pendant: 'Round pendant', dogtag: 'Dog tag', bar: 'Bar necklace', bracelet: 'Bar bracelet', cardprint: 'Day Master card print' };
  const emailMerchRows = emailMerch.map((m) => `<tr><td>${esc(MAIL_NAMES[m.kind] || m.kind)}</td><td>${esc(PIECES[m.product] || m.product)}</td><td class="n">${m.sent}</td><td class="n">${m.clicks || '–'}</td><td class="n">${m.people || '–'}</td><td class="n">${m.people ? pct(m.people, m.sent) : '–'}</td></tr>`).join('');
  const merchRows = merch.map((m) => `<tr><td>${esc(productName(m.product))}</td><td class="n">${m.opened || '–'}</td><td class="n">${m.picked || '–'}</td><td class="n">${m.buy || '–'}</td></tr>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Stats · Four Pillars</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;background:#F4EFE6;color:#22211F;margin:0;padding:24px}
main{max-width:760px;margin:auto}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:40px 0 4px}h3{font-size:15px;margin:24px 0 8px}
.muted{color:#7A746B}p.muted{margin:0 0 8px;font-size:14px}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-top:12px}
.tile{background:#fff;border-radius:10px;padding:14px}.tile b{display:block;font-size:30px}.tile span{color:#7A746B;font-size:14px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden}
td,th{padding:6px 12px;text-align:left;border-bottom:1px solid #EEE7DC;font-size:15px}th{font-weight:600;color:#7A746B}
td:first-child{white-space:nowrap}.n{text-align:right;width:64px;white-space:nowrap}.bar{width:50%}.bar span{display:block;height:10px;border-radius:5px;background:#A33A2C}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:600px){.cols{grid-template-columns:1fr}}
.chart{background:#fff;border-radius:10px;padding:12px 12px 4px}svg{width:100%;height:auto;display:block}svg text{font-size:11px;fill:#7A746B}
.hov:hover path{opacity:.75}.small{font-size:13px}
</style></head><body><main>
<h1>Four Pillars stats</h1>
<p class="muted">Counted on the site itself, without cookies. Bots and your own browser are left out (once you have opened this page). Days in Taiwan time.</p>

<h2>Visitors</h2>
<p class="muted">A visit starts when someone arrives from another site or app, or types the address. Clicking around the site is the same visit.${v.since ? ` Counting since ${esc(v.since)}.` : ''}</p>
<div class="tiles">${tile(v.today, 'today')}${tile(v.week, 'last 7 days')}${tile(v.month, 'last 30 days')}${tile(v.views, 'pages viewed, 30 days')}</div>
<h3>Visitors per day</h3><div class="chart">${dayChart(days, 'visitors', '#3B5B7A', 'visitors')}</div>
<div class="cols">
<div><h3>Where they came from (30 days)</h3><table>${bars(refs, (k) => k)}</table></div>
<div><h3>Pages viewed (30 days)</h3><table>${bars(pages, (k) => k)}</table></div>
</div>

<h2>Free charts</h2>
<p class="muted">A person = a new reading in a browser tab; recalculating or reloading in the same tab is not counted again.${c.since ? ` Counting since ${esc(c.since)}.` : ''}</p>
<div class="tiles">${tile(c.today, 'today')}${tile(c.week, 'last 7 days')}${tile(c.month, 'last 30 days')}${tile(c.total, 'all time')}</div>
<div class="tiles">${tile(pct(withTime, c.total), 'gave a birth time')}${tile(pct(c.month, v.month), 'of visitors made a chart (30 days)')}${tile(c.readings, 'readings incl. recalculations')}</div>
<h3>Free charts per day</h3><div class="chart">${dayChart(days, 'charts', '#A33A2C', 'free charts')}</div>
<div class="cols">
<div><h3>Zodiac animal</h3><table>${bars(animals, cap)}</table></div>
<div><h3>Day Master</h3><table>${bars(dayMasters, (k) => `${k} ${DM_NAMES[k] || ''}`)}</table></div>
</div>

<h2>Merch</h2>
<p class="muted">Last 30 days. Opened = someone opened the product page. Picked = tapped that product under their own reading. Buy = pressed Order or Buy now.</p>
<div class="tiles">${tile(orders, 'paid orders, all time')}</div>
<h3>Clicks by product</h3>
<table><tr><th>Product</th><th class="n">Opened</th><th class="n">Picked</th><th class="n">Buy</th></tr>${merchRows || '<tr><td colspan="4" class="muted">No clicks yet.</td></tr>'}</table>

<h2>Email list</h2>
<p class="muted">Everyone who can receive your emails: the imported waiting list plus sign-ups on the site, minus unsubscribes.</p>
<div class="tiles">${tile(l.active, 'on the list')}${tile(l.waitlist, 'from the waiting list')}${tile(l.site, 'signed up on the site')}${tile(l.week, 'new this week')}${tile(l.unsubscribed, 'unsubscribed')}${tile(l.fromReading, `signed up from a reading (${pct(l.fromReading, c.total)} of chart makers)`)}</div>

<h2>Emails: opens and clicks</h2>
<p class="muted">Open rate = share of delivered emails that were opened. Click-through rate = share that had a link clicked. Click-to-open = clicks among those who opened. Opens are approximate: Apple Mail opens every email automatically (inflates it) and some apps block images (hides it). Clicks are the reliable number.${mailing.since ? '' : ' Counting starts with the first email sent after tracking was switched on.'}</p>
<h3>Mailing list emails, last 30 days</h3>
<div class="tiles">${tile(mailing.sent || 0, 'sent')}${tile(mr.open, 'open rate')}${tile(mr.click, 'click-through rate')}${tile(mr.clickToOpen, 'click-to-open')}${tile((mailing.bounced || 0) + (mailing.complained || 0), 'bounced or marked spam')}</div>
<h3>By email, all time</h3>
<table><tr><th>Email</th><th class="n">Sent</th><th class="n">Opened</th><th class="n">Clicked</th><th class="n">Click-to-open</th><th class="n">Bounced / spam</th></tr>${mailRows || '<tr><td colspan="6" class="muted">No tracked emails yet.</td></tr>'}</table>
<h3>Merch box in account emails: which piece works best</h3>
<p class="muted">Every welcome and Sunday email ends with one piece made from the reader's chart (welcome: a random piece; Sunday: a different piece each week). Click rate = people who clicked out of emails sent with that piece. Best first.</p>
<table><tr><th>Email</th><th>Piece shown</th><th class="n">Sent</th><th class="n">Clicks</th><th class="n">People</th><th class="n">Click rate</th></tr>${emailMerchRows || '<tr><td colspan="6" class="muted">No account emails with a merch box sent yet.</td></tr>'}</table>

<h2>Accounts</h2>
<p class="muted">Every account is free. Weekly forecast = accounts with a saved chart and the Sunday email on.</p>
<div class="tiles">${tile(accounts.total, 'accounts')}${tile(accounts.week, 'new this week')}${tile(accounts.withChart, 'with a saved chart')}${tile(accounts.weekly, 'get the Sunday forecast')}</div>

<h2>Invites and My people</h2>
<p class="muted">Invites sent from My people on the account page (one email each, 3 per account a month). Accept rate = accepted out of invites already answered or expired.</p>
<div class="tiles">${tile(invites.today, 'invites sent today')}${tile(invites.week, 'last 7 days')}${tile(invites.month, 'last 30 days')}${tile(invites.total, 'all time')}${tile(invites.inviters, 'accounts that invited')}</div>
<div class="tiles">${tile(invites.accepted, 'accepted')}${tile(pct(invites.accepted, (invites.accepted || 0) + (invites.declined || 0) + (invites.expired || 0)), 'accept rate')}${tile(invites.waiting, 'waiting for an answer')}${tile(invites.declined, 'declined')}${tile(invites.newAccounts, 'new accounts from invites')}${tile(invites.typed, 'charts typed in for family and friends')}</div>

<h2>Day by day</h2>
<table><tr><th>Day</th><th class="n">Visitors</th><th class="n">Charts</th><th class="n">Sign-ups</th><th class="n">Pages</th></tr>${dayRows || '<tr><td colspan="5" class="muted">Nothing yet.</td></tr>'}</table>
</main>
<script>try{localStorage.setItem('fp-owner','1')}catch(e){}</script>
</body></html>`;
}
