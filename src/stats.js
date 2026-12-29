// Private stats page (/stats?key=...): merch first, then traffic, charts, email and a daily ledger.
// Protected by the STATS_KEY secret; without it the page does not exist.
// Counted on the site itself, without cookies (see public/js/hit.js). Days are Taiwan time.
//
//   /stats?key=K&range=today|7d|30d|all|custom[&from=YYYY-MM-DD&to=YYYY-MM-DD]
import { parseCode } from './design/layout.js';

const TZ = '+8 hours'; // Antoine's time zone (Asia/Taipei) for "today" and daily rows.
const DAY = `date(created_at, '${TZ}')`;
const DM_NAMES = { 甲: 'Yang Wood', 乙: 'Yin Wood', 丙: 'Yang Fire', 丁: 'Yin Fire', 戊: 'Yang Earth', 己: 'Yin Earth', 庚: 'Yang Metal', 辛: 'Yin Metal', 壬: 'Yang Water', 癸: 'Yin Water' };
const STEMS = Object.keys(DM_NAMES);
const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
const ANIMAL_ZH = { rat: '鼠', ox: '牛', tiger: '虎', rabbit: '兔', dragon: '龍', snake: '蛇', horse: '馬', goat: '羊', monkey: '猴', rooster: '雞', dog: '狗', pig: '豬' };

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
  const range = parseRange(url.searchParams);
  return new Response(renderStats(await gatherStats(env, range), { key: url.searchParams.get('key') }), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'referrer-policy': 'no-referrer',
    },
  });
}

// --- date ranges --------------------------------------------------------------------------------

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const taiwanToday = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400e3);
export const FIRST_DAY = '2026-12-11'; // site launch: nothing is older

/** { id, from, to, label, prev: { from, to, label } | null }, all dates Taiwan time, inclusive. */
export function parseRange(params, now = Date.now()) {
  const today = taiwanToday(now);
  const id = ['today', '7d', '30d', 'all', 'custom'].includes(params.get('range')) ? params.get('range') : '7d';
  let from, to = today;
  if (id === 'today') from = today;
  else if (id === '30d') from = addDays(today, -29);
  else if (id === 'all') from = FIRST_DAY;
  else if (id === 'custom') {
    const f = params.get('from'), t = params.get('to');
    from = ISO.test(f || '') ? f : addDays(today, -6);
    to = ISO.test(t || '') ? t : today;
    if (to > today) to = today;
    if (from > to) [from, to] = [to, from];
  } else from = addDays(today, -6);
  if (from < FIRST_DAY && id !== 'all') from = FIRST_DAY;
  const len = daysBetween(from, to) + 1;
  const label = { today: 'today', '7d': 'last 7 days', '30d': 'last 30 days', all: 'all time' }[id] || `${from} to ${to}`;
  const prevTo = addDays(from, -1);
  const prev = id === 'all' || prevTo < FIRST_DAY ? null
    : { from: addDays(from, -len), to: prevTo, label: id === 'today' ? 'yesterday' : `prior ${len}d` };
  // The site opened on 11 Dec: a prior period reaching before it only partly existed.
  if (prev && prev.from < FIRST_DAY) { prev.partial = true; prev.label += ' (partial)'; }
  return { id, from, to, len, label, today, prev };
}

// --- shared SQL pieces --------------------------------------------------------------------------

// A "person" is the first reading in a browser tab (repeat = 0). Older rows (repeat NULL)
// were logged before repeats were told apart, so they count as people too.
const PERSON = '(repeat IS NULL OR repeat = 0)';
// Visits from these hosts are us (dashboards, previews), not visitors.
export const NOISE = ['stripe.com', 'printify.com', 'workers.dev', 'claude.ai', 'cloudflare.com', 'localhost', 'fourpillarsastro.com', 'resend.com'];
const NOT_NOISE = `NOT (${NOISE.map((h) => `COALESCE(ref, '') LIKE '%${h}'`).join(' OR ')})`;
const VISIT = `(kind = 'view' AND entry = 1 AND ${NOT_NOISE})`;
// Paid orders: anything past checkout, without test-mode sessions and cancelled tests.
const REAL = "stripe_session_id NOT LIKE 'cs_test_%' AND status NOT LIKE '%test%'";
const PAID = `(${REAL} AND status <> 'checkout')`;
// Email list: everyone not unsubscribed, without the Resend test address.
const LISTED = "unsubscribed_at IS NULL AND email NOT LIKE '%@resend.dev'";
const SENT_DAY = `date(sent_at, '${TZ}')`;
const MAIL_COUNTS = `COUNT(*) AS sent, SUM(delivered_at IS NOT NULL) AS delivered,
  SUM(opened_at IS NOT NULL OR clicked_at IS NOT NULL) AS opened, SUM(clicked_at IS NOT NULL) AS clicked,
  SUM(bounced_at IS NOT NULL) AS bounced, SUM(complained_at IS NOT NULL) AS complained`;
// Emails to the list (not sign-in codes or receipts).
export const MAILING_KINDS = ['welcome', 'fireGoat', 'collection', 'launch', 'cards', 'christmas', 'newyear', 'account-welcome', 'forecast'];
const MAIL_NAMES = {
  welcome: 'Welcome (old newsletter)', 'account-welcome': 'Welcome (new account)', fireGoat: 'Day 7: Fire Goat guide', collection: 'Day 14: Zodiac Collection',
  launch: 'Launch (waiting list)', cards: 'Which card are you?', christmas: 'Merry Christmas', newyear: 'Happy New Year', forecast: 'Sunday forecast',
  signin: 'Sign-in codes', membership: 'Membership confirmation (old)', order: 'Order confirmation',
};
const MAIL_TRANSACTIONAL = ['signin', 'membership', 'order'];

const between = (col, r) => `date(${col}, '${TZ}') BETWEEN '${r.from}' AND '${r.to}'`;

// --- what an order or a click was for ------------------------------------------------------------

/** Product key shared by click labels and orders: chart-mug, gift-tee, twelve-tote, card-poster… */
export function orderKey(o) {
  const d = String(o.design_code || '');
  const p = String(o.product || '');
  if (d.startsWith('fixed:paper')) { // the slug of its page in the shop (public/js/shop.js)
    const what = d.startsWith('fixed:paper-') ? d.slice(12).replace('lionhead', 'lion-head').replace('newyear', 'new-year') : p === 'card' ? 'goat' : 'animal';
    return `paper-${what}-${{ crew: 'crewneck', phone: 'phone-case', sticker: 'stickers', card: 'new-year-cards', door: 'door-print', deck: 'playing-cards', runner: 'table-runner', wrap: 'wrapping-paper', fivecards: 'greeting-cards', kids: 'kids-tee', baby: 'baby-bodysuit' }[p] || p}`;
  }
  if (d.startsWith('fixed:')) return `${d.slice(6) === 'twelve' ? 'twelve' : 'zodiac'}-${p}`;
  if (d.startsWith('card:')) return `card-${p.replace(/^tarot-/, '')}`;
  if (/^p?s\d[sg]$/.test(d)) return `saying-${p}`;
  return `chart-${p}`;
}
/** Animal and Day Master of the chart an order was made from (none for shop designs). */
export function orderChart(o) {
  const d = String(o.design_code || '');
  const parsed = parseCode(d.replace(/^card:/, '').replace(/^p/, ''));
  if (!parsed || parsed.columns.length < 3) return {};
  return { animal: parsed.animal, dm: parsed.columns[2].stem };
}

const PRODUCT_NAMES = { tee: 'tee', print: 'print', mug: 'mug', journal: 'journal', tote: 'tote', pendant: 'round pendant', dogtag: 'dog tag', bar: 'bar necklace', bracelet: 'bar bracelet', cardprint: 'card print' };
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export function productName(k) {
  const s = String(k || '');
  const [head, ...rest] = s.split('-');
  const tail = rest.join('-');
  if (head === 'chart') return `Your chart: ${PRODUCT_NAMES[tail] || tail.replaceAll('-', ' ')}`;
  if (head === 'saying') return `Your saying: ${PRODUCT_NAMES[tail] || tail.replaceAll('-', ' ')}`;
  if (head === 'gift') return `Gift for someone: ${PRODUCT_NAMES[tail] || tail.replaceAll('-', ' ')}`;
  if (head === 'card') return `Day Master card: ${tail.replaceAll('-', ' ')}`;
  return cap(s.replaceAll('-', ' '));
}
const placeOf = (k) => (k.startsWith('chart-') ? 'reading / account' : k.startsWith('saying-') ? 'account' : k.startsWith('gift-') ? 'my people' : k.startsWith('card-') ? 'card' : 'shop');

// --- where visits came from ----------------------------------------------------------------------

const SOCIAL = [[/instagram/, 'Instagram'], [/facebook|^fb\b|fb\.com/, 'Facebook'], [/threads/, 'Threads'], [/pinterest|pin\.it/, 'Pinterest'],
  [/^t\.co$|twitter|^x\.com/, 'X / Twitter'], [/tiktok/, 'TikTok'], [/linktr\.ee|linktree/, 'Linktree'], [/reddit/, 'Reddit'], [/youtube|youtu\.be/, 'YouTube'], [/line\.me|^jp\.naver\.line/, 'LINE']];
const SEARCH = [[/googlequicksearchbox/, 'Google app'], [/google/, 'Google'], [/bing/, 'Bing'], [/baidu/, 'Baidu'], [/duckduckgo/, 'DuckDuckGo'], [/yahoo/, 'Yahoo'], [/yandex/, 'Yandex'], [/ecosia/, 'Ecosia'], [/naver/, 'Naver']];
const EMAIL = [[/com\.google\.android\.gm|gmail/, 'Gmail'], [/outlook|hotmail|live\.com/, 'Outlook'], [/^mail\.|\.mail\.|yahoo.*mail/, 'Webmail'], [/links\.fourpillarsastro\.com/, 'Our emails']];

/** { channel, source } for a referring host plus utm tags. */
export function classify(ref = '', src = '', medium = '') {
  const r = String(ref || '').toLowerCase(), s = String(src || '').toLowerCase(), m = String(medium || '').toLowerCase();
  if (NOISE.some((h) => r === h || r.endsWith(`.${h}`) || r.endsWith(h))) return { channel: 'Excluded (us)', source: r };
  const find = (list, v) => list.find(([re]) => re.test(v))?.[1];
  if (m === 'email' || /newsletter|email/.test(s)) return { channel: 'Email', source: s ? `${s} (tagged)` : 'Email' };
  if (s) {
    const so = find(SOCIAL, s), se = find(SEARCH, s);
    if (so || /social|bio|story|post|reel/.test(m)) return { channel: 'Social', source: `${so || s} (tagged)` };
    if (se || /cpc|organic|search/.test(m)) return { channel: 'Search', source: `${se || s} (tagged)` };
  }
  if (!r) return { channel: s ? 'Other' : 'Direct / app / unknown', source: s ? `${s} (tagged)` : 'No referrer' };
  const em = find(EMAIL, r); if (em) return { channel: 'Email', source: em };
  const so = find(SOCIAL, r); if (so) return { channel: 'Social', source: so };
  const se = find(SEARCH, r); if (se) return { channel: 'Search', source: se };
  return { channel: 'Referral', source: r };
}
const ELEMENTS = [['Wood', ['甲', '乙'], '#5E8A5C'], ['Fire', ['丙', '丁'], '#A33A2C'], ['Earth', ['戊', '己'], '#8A6A48'], ['Metal', ['庚', '辛'], '#22211F'], ['Water', ['壬', '癸'], '#3B5B7A']];
const CHANNEL_COLOURS = { Social: '#A33A2C', Search: '#3B5B7A', Email: '#5E8A5C', Referral: '#8A6A48', Other: '#B97A6F', 'Direct / app / unknown': '#CFC5B4' };
const CHANNEL_ORDER = ['Social', 'Search', 'Email', 'Referral', 'Other', 'Direct / app / unknown', 'Excluded (us)'];

// --- gather --------------------------------------------------------------------------------------

/** Headline numbers for one period (current or prior). */
async function periodTotals(all, r) {
  const [[e], [c], [o], [s], [a]] = await Promise.all([
    all(`SELECT SUM(${VISIT}) AS visitors, SUM(kind = 'view') AS views, SUM(kind = 'open') AS opens, SUM(kind = 'pick') AS picks, SUM(kind = 'buy') AS buys,
        COUNT(DISTINCT CASE WHEN kind = 'pick' THEN tab END) AS pickTabs FROM events WHERE ${between('created_at', r)}`),
    all(`SELECT SUM(${PERSON}) AS charts, COUNT(*) AS readings, SUM(${PERSON} AND has_time = 1) AS withTime,
        COUNT(DISTINCT tab) AS tabs,
        COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.tab = readings.tab AND e.kind IN ('pick', 'buy')) THEN tab END) AS tabsPicked,
        COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.tab = readings.tab AND ${PAID.replaceAll('stripe_session_id', 'o.stripe_session_id').replaceAll('status', 'o.status')}) THEN tab END) AS tabsBought
      FROM readings WHERE ${between('created_at', r)}`),
    all(`SELECT SUM(${PAID}) AS orders, SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) - COALESCE(refunded_amount, 0) END) AS revenue,
        SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) END) AS gross,
        SUM(${PAID} AND refunded_amount > 0) AS refunds, SUM(${REAL} AND status = 'checkout') AS abandoned
      FROM orders WHERE ${between('created_at', r)}`),
    all(`SELECT SUM(source NOT LIKE 'import%' AND email NOT LIKE '%@resend.dev') AS joined,
        SUM(source NOT LIKE 'import%' AND email NOT LIKE '%@resend.dev' AND signup_from LIKE '/reading%') AS fromReading
      FROM subscribers WHERE ${between('created_at', r)}`),
    all(`SELECT COUNT(*) AS accounts, SUM(signup_from LIKE '/reading%') AS fromReading FROM accounts WHERE ${between('created_at', r)}`).catch(() => [{}]),
  ]);
  const [[u]] = await Promise.all([all(`SELECT COUNT(*) AS n FROM subscribers WHERE unsubscribed_at IS NOT NULL AND ${between('unsubscribed_at', r)}`)]);
  const n = (v) => v || 0;
  return {
    visitors: n(e.visitors), views: n(e.views), opens: n(e.opens), picks: n(e.picks), buys: n(e.buys),
    charts: n(c.charts), readings: n(c.readings), withTime: n(c.withTime), tabs: n(c.tabs), tabsPicked: n(c.tabsPicked), tabsBought: n(c.tabsBought),
    orders: n(o.orders), revenue: n(o.revenue), gross: n(o.gross), refunds: n(o.refunds), abandoned: n(o.abandoned),
    joined: n(s.joined), joinedFromReading: n(s.fromReading), accounts: n(a.accounts), accountsFromReading: n(a.fromReading), unsubscribed: n(u.n),
  };
}

export async function gatherStats(env, range = parseRange(new URLSearchParams())) {
  const all = (sql) => env.DB.prepare(sql).all().then((res) => res.results);
  const r = range;
  const inR = (col = 'created_at') => between(col, r);
  const [cur, prev, merchEvents, shopViews, orders, entries, tapSources, pages, readingDays, eventDays, orderDays, signupDays,
    animals, dayMasters, listDays, segTaps, [list], [allTime], mails, [mailing], emailMerch, [accounts], [invites], [health]] = await Promise.all([
    periodTotals(all, r),
    r.prev ? periodTotals(all, r.prev) : null,
    all(`SELECT label AS k, SUM(kind = 'open') AS opened, SUM(kind = 'pick') AS picked, SUM(kind = 'buy') AS buy
      FROM events WHERE kind IN ('open', 'pick', 'buy') AND label IS NOT NULL AND ${inR()} GROUP BY label`),
    all(`SELECT substr(path, 7) AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND path LIKE '/shop/_%' AND ${inR()} GROUP BY k`),
    all(`SELECT design_code, product, amount, refunded_amount, status, ref, src, medium, placement, ${PAID} AS paid,
        ${DAY} AS day FROM orders WHERE ${REAL} AND ${inR()}`),
    all(`SELECT COALESCE(ref, '') AS ref, COALESCE(src, '') AS src, COALESCE(medium, '') AS medium, COUNT(*) AS n
      FROM events WHERE kind = 'view' AND entry = 1 AND ${inR()} GROUP BY 1, 2, 3`),
    // Merch taps by the source of the visit they happened in (same tab).
    all(`SELECT COALESCE(v.ref, '') AS ref, COALESCE(v.src, '') AS src, COALESCE(v.medium, '') AS medium, COUNT(*) AS n
      FROM events t LEFT JOIN events v ON v.tab = t.tab AND v.kind = 'view' AND v.entry = 1 AND v.id = (SELECT MAX(id) FROM events x WHERE x.tab = t.tab AND x.kind = 'view' AND x.entry = 1 AND x.id <= t.id)
      WHERE t.kind = 'pick' AND t.tab IS NOT NULL AND ${between('t.created_at', r)} GROUP BY 1, 2, 3`),
    all(`SELECT path AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND ${inR()} GROUP BY k ORDER BY n DESC LIMIT 15`),
    all(`SELECT ${DAY} AS day, SUM(${PERSON}) AS charts, SUM(repeat = 1) AS recalcs FROM readings WHERE ${inR()} GROUP BY day`),
    all(`SELECT ${DAY} AS day, SUM(${VISIT}) AS visitors, SUM(kind = 'view') AS views, SUM(kind = 'open') AS opens, SUM(kind = 'pick') AS picks, SUM(kind = 'buy') AS buys FROM events WHERE ${inR()} GROUP BY day`),
    all(`SELECT ${DAY} AS day, SUM(${PAID}) AS orders FROM orders WHERE ${inR()} GROUP BY day`),
    all(`SELECT ${DAY} AS day, COUNT(*) AS signups FROM accounts WHERE ${inR()} GROUP BY day`).catch(() => []),
    all(`SELECT animal AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} AND ${inR()} GROUP BY k`),
    all(`SELECT day_master AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} AND ${inR()} GROUP BY k`),
    all(`SELECT d AS day, SUM(j) AS joined, SUM(u) AS left FROM (
        SELECT date(created_at, '${TZ}') AS d, 1 AS j, 0 AS u FROM subscribers WHERE email NOT LIKE '%@resend.dev'
        UNION ALL SELECT date(unsubscribed_at, '${TZ}'), 0, 1 FROM subscribers WHERE unsubscribed_at IS NOT NULL AND email NOT LIKE '%@resend.dev')
      GROUP BY d ORDER BY d`),
    all(`SELECT animal, dm, COUNT(*) AS n FROM events WHERE kind = 'pick' AND (animal IS NOT NULL OR dm IS NOT NULL) AND ${inR()} GROUP BY animal, dm`),
    all(`SELECT SUM(${LISTED}) AS active, SUM(${LISTED} AND source LIKE 'import%') AS waitlist,
        SUM(${LISTED} AND source NOT LIKE 'import%') AS site, SUM(unsubscribed_at IS NOT NULL) AS unsubscribed,
        SUM(email NOT LIKE '%@resend.dev') AS everJoined, SUM(${LISTED} AND source = 'account') AS viaAccount,
        SUM(${LISTED} AND EXISTS (SELECT 1 FROM accounts a WHERE a.email = subscribers.email)) AS withAccount,
        (SELECT COUNT(*) FROM accounts a WHERE EXISTS (SELECT 1 FROM subscribers x WHERE x.email = a.email AND x.unsubscribed_at IS NOT NULL)) AS accountsUnticked,
        (SELECT COUNT(*) FROM accounts a WHERE NOT EXISTS (SELECT 1 FROM subscribers x WHERE x.email = a.email)) AS accountsNotListed FROM subscribers`).catch(() => all(`SELECT SUM(${LISTED}) AS active FROM subscribers`)),
    all(`SELECT (SELECT SUM(${PERSON}) FROM readings) AS charts, (SELECT SUM(${VISIT}) FROM events) AS visitors,
        (SELECT SUM(${PAID}) FROM orders) AS orders, (SELECT SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) - COALESCE(refunded_amount, 0) END) FROM orders) AS revenue`),
    all(`SELECT kind, CASE WHEN kind IS NULL THEN subject END AS subject, ${MAIL_COUNTS}, MIN(${SENT_DAY}) AS first, MAX(${SENT_DAY}) AS last
      FROM email_log GROUP BY kind, 2 ORDER BY MAX(sent_at) DESC`).catch(() => []),
    all(`SELECT ${MAIL_COUNTS}, MIN(${SENT_DAY}) AS since FROM email_log
      WHERE kind IN (${MAILING_KINDS.map((k) => `'${k}'`).join(', ')}) AND ${between('sent_at', r)}`).catch(() => [{}]),
    all(`SELECT k.kind, k.product, k.sent, COALESCE(c.clicks, 0) AS clicks, COALESCE(c.people, 0) AS people FROM
        (SELECT kind, merch AS product, COUNT(*) AS sent FROM email_log WHERE merch IS NOT NULL GROUP BY kind, merch) k
        LEFT JOIN (SELECT kind, product, COUNT(*) AS clicks, COUNT(DISTINCT account_id) AS people FROM email_merch_clicks GROUP BY kind, product) c
        ON c.kind = k.kind AND c.product = k.product
      ORDER BY k.kind, people * 1.0 / k.sent DESC, k.sent DESC`).catch(() => []),
    all(`SELECT COUNT(*) AS total, SUM(birth_date IS NOT NULL) AS withChart, SUM(birth_date IS NOT NULL AND weekly = 1) AS weekly,
        SUM(plan IS NOT NULL AND COALESCE(member_status, '') <> 'comp') AS paidMembers, SUM(member_status = 'comp') AS comp,
        SUM(${inR()}) AS inRange FROM accounts`).catch(() => [{}]),
    all(`SELECT COUNT(*) AS total, SUM(status = 'accepted' OR accepted_at IS NOT NULL) AS accepted, SUM(status = 'declined') AS declined,
        SUM(status = 'pending' AND expires_at > datetime('now')) AS waiting, SUM(status = 'pending' AND expires_at <= datetime('now')) AS expired,
        COUNT(DISTINCT inviter_id) AS inviters, (SELECT COUNT(*) FROM people) AS typed,
        (SELECT COUNT(*) FROM events WHERE kind = 'pick' AND label LIKE 'gift-%') AS giftTaps FROM links`).catch(() => [{}]),
    all(`SELECT (SELECT MIN(${DAY}) FROM events) AS eventsSince, (SELECT MIN(created_at) FROM events) AS eventsFirst,
        (SELECT MIN(${DAY}) FROM readings) AS readingsSince, (SELECT MIN(created_at) FROM readings) AS readingsFirst,
        (SELECT MIN(created_at) FROM events WHERE tab IS NOT NULL) AS tabsFirst,
        (SELECT COUNT(*) FROM events WHERE kind = 'open') AS opensEver, (SELECT COUNT(*) FROM events WHERE kind = 'buy') AS buysEver,
        (SELECT COUNT(*) FROM events WHERE kind = 'pick') AS picksEver, (SELECT COUNT(*) FROM events WHERE kind = 'pick' AND dm IS NULL) AS picksNoSegment,
        (SELECT COUNT(*) FROM orders WHERE NOT (${REAL})) AS testOrders, (SELECT COUNT(*) FROM orders WHERE ${REAL} AND status = 'checkout') AS abandonedEver,
        (SELECT MIN(sent_at) FROM email_log) AS mailFirst, (SELECT COUNT(*) FROM subscribers WHERE source = 'account' AND signup_from IS NULL) AS signupsNoPage`).catch(() => [{}]),
  ]);
  return {
    range: r, cur, prev, merchEvents, shopViews, orders, entries, tapSources, pages,
    days: dayRows(r, { readingDays, eventDays, orderDays, signupDays }),
    animals, dayMasters, segTaps, listGrowth: listGrowth(r, listDays), list: list || {}, allTime: allTime || {}, mails, mailing: mailing || {}, emailMerch,
    accounts: accounts || {}, invites: invites || {}, health: health || {},
  };
}

// List size at the end of each day of the range (everyone ever joined minus everyone who left).
function listGrowth(r, rows) {
  let size = 0;
  const out = [];
  let i = 0;
  for (let day = r.from <= FIRST_DAY ? rows[0]?.day || r.from : r.from; day <= r.to; day = addDays(day, 1)) {
    while (i < rows.length && rows[i].day <= day) { size += (rows[i].joined || 0) - (rows[i].left || 0); i++; }
    if (day >= r.from) out.push({ day, size });
  }
  return out;
}

// One row per day of the range (Taiwan time), newest first, zeros where nothing happened.
function dayRows(r, { readingDays, eventDays, orderDays, signupDays }) {
  const by = (rows) => Object.fromEntries(rows.map((x) => [x.day, x]));
  const rd = by(readingDays), ev = by(eventDays), od = by(orderDays), sd = by(signupDays);
  const out = [];
  for (let day = r.to; day >= r.from && out.length < 400; day = addDays(day, -1)) {
    out.push({
      day, visitors: ev[day]?.visitors || 0, charts: rd[day]?.charts || 0, recalcs: rd[day]?.recalcs || 0,
      opens: ev[day]?.opens || 0, picks: ev[day]?.picks || 0, buys: ev[day]?.buys || 0,
      orders: od[day]?.orders || 0, signups: sd[day]?.signups || 0, views: ev[day]?.views || 0,
    });
  }
  return out;
}

// --- render helpers ------------------------------------------------------------------------------

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = (cents) => `$${((cents || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const pctNum = (n, of) => (of ? (n / of) * 100 : null);
const fmtPct = (v) => (v === null || v === undefined ? null : `${v >= 10 || v === 0 ? Math.round(v) : Math.round(v * 10) / 10}%`);
/** "—" with a tooltip that says why, instead of a misleading zero. */
const na = (why, text = '—') => `<span class="na" title="${esc(why)}">${esc(text)}</span>`;
const fmtDay = (iso) => (iso ? `${Number(iso.slice(8, 10))} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(iso.slice(5, 7)) - 1]}` : '');
const twTime = (utc) => {
  if (!utc) return '';
  const d = new Date(Date.parse(`${utc.replace(' ', 'T')}Z`) + 8 * 3600e3).toISOString();
  return `${fmtDay(d.slice(0, 10))} ${d.slice(11, 16)}`;
};

// Rates are out of delivered emails once Resend reports deliveries, otherwise out of sent.
export function mailRates(m = {}) {
  const base = m.delivered || m.sent || 0;
  const rate = (n) => (base ? `${Math.round(((n || 0) / base) * 1000) / 10}%` : '–');
  return { base, open: rate(m.opened), click: rate(m.clicked), clickToOpen: m.opened ? `${Math.round((m.clicked / m.opened) * 100)}%` : '–' };
}

/** Delta badge: +X% vs prior period. */
function delta(cur, prev, range, { money: isMoney = false } = {}) {
  if (!range.prev || prev === null || prev === undefined) return '';
  const vs = `vs ${range.prev.label}`;
  if (!cur && !prev) return `<span class="delta flat" title="${esc(`${range.prev.from} to ${range.prev.to}`)}">0 ${vs}</span>`;
  if (!prev) return `<span class="delta up" title="Nothing in ${esc(range.prev.label)}">new ${vs}</span>`;
  const d = ((cur - prev) / prev) * 100;
  const cls = Math.abs(d) < 0.5 ? 'flat' : d > 0 ? 'up' : 'down';
  const was = isMoney ? money(prev) : prev;
  return `<span class="delta ${cls}" title="${esc(`${range.prev.label}: ${was}`)}">${d > 0 ? '+' : ''}${Math.round(d)}% ${vs}</span>`;
}

function kpi(label, value, sub = '', { lead = false, id = '' } = {}) {
  return `<div class="card kpi${lead ? ' lead' : ''}"${id ? ` data-k="${id}"` : ''}><div class="lab">${label}</div><div class="val">${value}</div><div class="sub">${sub}</div></div>`;
}

/** A section with export buttons; `panel` names the data exported. */
function section(n, title, panel, body) {
  return `<section id="s${n}"><h2><span class="num">${n}</span> ${title}<span class="tools"><button class="btn" data-export="${panel}" data-fmt="csv">CSV</button><button class="btn" data-export="${panel}" data-fmt="json">JSON</button></span></h2>${body}</section>`;
}

/** Sortable, filterable table. cols: [{ key, label, num }]. cells(row) -> html per col. */
function table(id, cols, rows, cells, { filter = '', empty = 'Nothing yet.', raw = null } = {}) {
  const head = cols.map((c, i) => `<th class="s${c.num ? ' n' : ''}${c.hideS ? ' hide-s' : ''}" data-col="${i}" data-num="${c.num ? 1 : 0}" tabindex="0">${c.label}</th>`).join('');
  const body = rows.length
    ? rows.map((r) => `<tr>${cells(r).map((h, i) => `<td class="${cols[i].num ? 'n' : ''}${cols[i].hideS ? ' hide-s' : ''}" data-v="${esc(raw ? raw(r)[i] ?? '' : '')}">${h}</td>`).join('')}</tr>`).join('')
    : `<tr class="empty"><td colspan="${cols.length}" class="muted">${empty}</td></tr>`;
  const search = filter ? `<input class="search" type="search" data-filter="${id}" placeholder="${esc(filter)}" aria-label="${esc(filter)}">` : '';
  return { search, html: `<div class="tw"><table id="${id}" class="sortable"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` };
}

function card(title, sub, inner, extra = '') {
  const o = typeof inner === 'object' ? inner : { html: inner };
  return `<div class="card"${extra}><h3>${title}${sub ? ` <small>${sub}</small>` : ''}${o.search || ''}</h3>${o.html}</div>`;
}

const bar = (n, max, colour = 'var(--red)') => `<span class="mini" style="width:${Math.max(n ? 3 : 0, Math.round((n / Math.max(1, max)) * 110))}px;background:${colour}"></span>`;

// Daily overlay: visitors, charts and sign-ups as lines, merch taps as bars; oldest day left.
function overlay(days) {
  const rows = [...days].reverse();
  const W = 680, H = 300, l = 34, rgt = 14, t = 12, b = 26;
  const max = Math.max(4, ...rows.flatMap((d) => [d.visitors, d.charts, d.signups, d.picks]));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const tick = [1, 2, 5, 10].map((m) => m * step).find((v) => max / v <= 5);
  const ceil = Math.ceil(max / tick) * tick;
  const n = rows.length;
  const x = (i) => (n === 1 ? (l + W - rgt) / 2 : l + (i * (W - l - rgt)) / (n - 1));
  const y = (v) => t + (H - t - b) * (1 - v / ceil);
  let s = '';
  for (let v = 0; v <= ceil; v += tick) s += `<line x1="${l}" x2="${W - rgt}" y1="${y(v)}" y2="${y(v)}" stroke="#EFE8DC"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.max(1, Math.ceil(n / 8));
  const bw = Math.max(3, Math.min(16, ((W - l - rgt) / Math.max(1, n)) * 0.5));
  rows.forEach((d, i) => {
    if ((n - 1 - i) % every === 0) s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${d.day.slice(5).replace('-', '/')}</text>`;
    if (d.picks) s += `<rect x="${x(i) - bw / 2}" y="${y(d.picks)}" width="${bw}" height="${y(0) - y(d.picks)}" rx="2" fill="#8A6A48" opacity=".55"><title>${d.day}: ${d.picks} merch taps</title></rect>`;
  });
  for (const [k, c, noun] of [['visitors', '#3B5B7A', 'visitors'], ['charts', '#A33A2C', 'charts'], ['signups', '#5E8A5C', 'sign-ups']]) {
    if (n > 1) s += `<polyline fill="none" stroke="${c}" stroke-width="2.25" stroke-linejoin="round" points="${rows.map((d, i) => `${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(' ')}"/>`;
    if (n <= 45) rows.forEach((d, i) => { s += `<circle cx="${x(i).toFixed(1)}" cy="${y(d[k]).toFixed(1)}" r="3" fill="${c}"><title>${d.day}: ${d[k]} ${noun}</title></circle>`; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visitors, charts, sign-ups and merch taps per day">${s}</svg>`;
}

// Stacked daily bars, oldest day left. series: [[key, colour, noun]].
function stackedBars(days, series, label) {
  const rows = [...days].reverse();
  const W = 1100, H = 190, l = 34, rgt = 8, t = 12, b = 26;
  const max = Math.max(4, ...rows.map((d) => series.reduce((a, [k]) => a + (d[k] || 0), 0)));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const tick = [1, 2, 5, 10].map((m) => m * step).find((v) => max / v <= 4);
  const ceil = Math.ceil(max / tick) * tick;
  const n = rows.length, slot = (W - l - rgt) / n, bw = Math.max(2, Math.min(28, slot - 3));
  const y = (v) => t + (H - t - b) * (1 - v / ceil);
  let s = '';
  for (let v = 0; v <= ceil; v += tick) s += `<line x1="${l}" x2="${W - rgt}" y1="${y(v)}" y2="${y(v)}" stroke="#EFE8DC"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  const every = Math.max(1, Math.ceil(n / 8));
  rows.forEach((d, i) => {
    const x = l + i * slot + (slot - bw) / 2;
    let acc = 0;
    const tip = series.map(([k, , noun]) => `${d[k] || 0} ${noun}`).join(', ');
    for (const [k, colour] of series) {
      const v = d[k] || 0;
      if (v) s += `<rect x="${x.toFixed(1)}" y="${y(acc + v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(y(acc) - y(acc + v)).toFixed(1)}" fill="${colour}"><title>${d.day}: ${tip}</title></rect>`;
      acc += v;
    }
    if ((n - 1 - i) % every === 0) s += `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${d.day.slice(5).replace('-', '/')}</text>`;
  });
  const legend = `<div class="legend">${series.map(([, c, noun]) => `<span><i style="background:${c}"></i>${noun}</span>`).join('')}</div>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${s}</svg>${legend}`;
}

// Single line (e.g. list size), oldest day left; the y axis starts near the data, not at 0.
function lineChart(points, colour, noun) {
  if (!points.length) return '<p class="muted">Nothing yet.</p>';
  const W = 680, H = 230, l = 40, rgt = 10, t = 12, b = 26;
  const vals = points.map((p) => p.size);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max(2, Math.ceil((hi - lo) * 0.2));
  lo = Math.max(0, lo - pad); hi += pad;
  const n = points.length;
  const x = (i) => (n === 1 ? (l + W - rgt) / 2 : l + (i * (W - l - rgt)) / (n - 1));
  const y = (v) => t + (H - t - b) * (1 - (v - lo) / (hi - lo || 1));
  let s = '';
  const stepV = Math.max(1, Math.ceil((hi - lo) / 4));
  hi = lo + stepV * 4;
  for (let v = lo; v <= hi; v += stepV) { s += `<line x1="${l}" x2="${W - rgt}" y1="${y(v)}" y2="${y(v)}" stroke="#EFE8DC"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`; }
  const every = Math.max(1, Math.ceil(n / 8));
  points.forEach((p, i) => { if ((n - 1 - i) % every === 0) s += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${p.day.slice(5).replace('-', '/')}</text>`; });
  const pts = points.map((p, i) => `${x(i).toFixed(1)},${y(p.size).toFixed(1)}`);
  if (n > 1) s += `<polygon points="${pts.join(' ')} ${x(n - 1).toFixed(1)},${y(lo)} ${x(0).toFixed(1)},${y(lo)}" fill="${colour}" opacity=".1"/><polyline fill="none" stroke="${colour}" stroke-width="2.25" points="${pts.join(' ')}"/>`;
  if (n <= 45) points.forEach((p, i) => { s += `<circle cx="${x(i).toFixed(1)}" cy="${y(p.size).toFixed(1)}" r="3" fill="${colour}"><title>${p.day}: ${p.size} ${noun}</title></circle>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${noun} per day">${s}</svg>`;
}

// Donut with a legend: rows [{ name, n, colour }].
function donut(rows, centre) {
  const total = rows.reduce((a, x) => a + x.n, 0);
  if (!total) return '<p class="muted">Nothing yet.</p>';
  const R = 60, r0 = 38, cx = 70, cy = 70;
  let a0 = -Math.PI / 2, s = '';
  for (const x of rows) {
    if (!x.n) continue;
    const a1 = a0 + (x.n / total) * Math.PI * 2 - (x.n === total ? 0.0001 : 0);
    const big = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, rad) => `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
    s += `<path d="M${p(a0, R)} A${R},${R} 0 ${big} 1 ${p(a1, R)} L${p(a1, r0)} A${r0},${r0} 0 ${big} 0 ${p(a0, r0)} Z" fill="${x.colour}"><title>${esc(x.name)}: ${x.n}</title></path>`;
    a0 = a1;
  }
  s += `<text x="${cx}" y="${cy + 2}" text-anchor="middle" class="dc">${total}</text><text x="${cx}" y="${cy + 18}" text-anchor="middle">${esc(centre)}</text>`;
  const legend = rows.filter((x) => x.n).map((x) => `<div><i style="background:${x.colour}"></i>${esc(x.name)} <b>${x.n}</b> <span class="muted">${Math.round((x.n / total) * 100)}%</span></div>`).join('');
  return `<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(centre)} by group">${s}</svg><div class="dleg">${legend}</div></div>`;
}

// --- render --------------------------------------------------------------------------------------

export function renderStats(s, { key = '' } = {}) {
  const r = s.range || parseRange(new URLSearchParams());
  const c = s.cur, p = s.prev || {};
  const h = s.health || {};
  const tracked = Boolean(h.tabsFirst); // tab ids, segments, open events (this release) have started
  const perPrior = r.prev ? `vs ${r.prev.label}` : '';
  const exportData = {};

  // ---- 1. executive strip
  const pickRate = c.tabs ? pctNum(c.tabsPicked, c.tabs) : null;
  const pickRatePrev = p.tabs ? pctNum(p.tabsPicked, p.tabs) : null;
  const approxPick = pctNum(c.picks, c.charts);
  const pickVal = pickRate !== null ? fmtPct(pickRate)
    : approxPick !== null ? `${fmtPct(approxPick)}` : na('No charts in this period');
  const pickSub = pickRate !== null
    ? `${c.tabsPicked} of ${c.tabs} chart makers tapped a product ${pickRatePrev !== null ? delta(Math.round(pickRate), Math.round(pickRatePrev), r) : ''}`
    : `${c.picks} taps ÷ ${c.charts} charts ${na('Taps are counted per click until readings and taps carry the same tab id (new tracking). Then this becomes people who tapped ÷ chart makers.', 'approx.')}`;
  const exec = [
    kpi('Visitors', c.visitors, `${delta(c.visitors, p.visitors, r)} all time ${s.allTime.visitors || 0}`, { id: 'visitors' }),
    kpi('Chart makers', c.charts, `${delta(c.charts, p.charts, r)} all time ${s.allTime.charts || 0}`, { id: 'charts' }),
    kpi('Chart → merch pick rate', pickVal, pickSub, { lead: true, id: 'pickRate' }),
    kpi('Merch orders · revenue', `${c.orders} · ${money(c.revenue)}`, `${delta(c.revenue, p.revenue, r, { money: true })} ${c.abandoned ? `${c.abandoned} checkout${c.abandoned === 1 ? '' : 's'} not paid` : `all time ${s.allTime.orders || 0} · ${money(s.allTime.revenue)}`}`, { lead: true, id: 'orders' }),
    kpi('Email subscribers', s.list.active || 0, `<span class="delta ${c.joined - c.unsubscribed > 0 ? 'up' : c.joined - c.unsubscribed < 0 ? 'down' : 'flat'}">${c.joined - c.unsubscribed >= 0 ? '+' : ''}${c.joined - c.unsubscribed} net, ${esc(r.label)}</span>`, { id: 'subscribers' }),
  ].join('');
  exportData.executive = [{ period: `${r.from} to ${r.to}`, visitors: c.visitors, chartMakers: c.charts, pickRatePct: pickRate ?? approxPick, pickRateIsApprox: pickRate === null, orders: c.orders, revenueUsd: c.revenue / 100, subscribers: s.list.active || 0,
    prior: r.prev ? { period: `${r.prev.from} to ${r.prev.to}`, visitors: p.visitors, chartMakers: p.charts, orders: p.orders, revenueUsd: (p.revenue || 0) / 100 } : null }];

  // ---- 2. merch
  const products = new Map();
  const prod = (k) => { if (!products.has(k)) products.set(k, { k, opened: 0, picked: 0, buy: 0, checkouts: 0, paid: 0, revenue: 0, refunds: 0, shop: false }); return products.get(k); };
  for (const e of s.merchEvents) { const x = prod(e.k); x.opened += e.opened || 0; x.picked += e.picked || 0; x.buy += e.buy || 0; }
  for (const v of s.shopViews) { const x = prod(v.k); x.opened += v.n; x.shop = true; }
  for (const o of s.orders) {
    const x = prod(orderKey(o));
    if (x.k.startsWith('twelve-') || x.k.startsWith('zodiac-') || x.k.startsWith('paper-')) x.shop = true;
    x.checkouts += 1;
    if (o.paid) { x.paid += 1; x.revenue += (o.amount || 0) - (o.refunded_amount || 0); if (o.refunded_amount) x.refunds += 1; }
  }
  for (const k of ['chart-tee', 'chart-print', 'chart-mug', 'chart-journal']) prod(k);
  const prodRows = [...products.values()].sort((a, b) => b.paid - a.paid || b.revenue - a.revenue || b.picked + b.opened - a.picked - a.opened || a.k.localeCompare(b.k));
  const aov = c.orders ? c.gross / c.orders : null;
  const merchKpis = [
    kpi('Paid orders', c.orders, `${delta(c.orders, p.orders, r)} all time ${s.allTime.orders || 0}${h.testOrders ? ` · ${h.testOrders} test left out` : ''}`),
    kpi('Gross revenue', money(c.revenue), `${delta(c.revenue, p.revenue, r, { money: true })} after refunds · all time ${money(s.allTime.revenue)}`),
    kpi('Average order', aov === null ? na('No paid orders in this period') : money(Math.round(aov)), aov === null ? 'needs a paid order' : 'before refunds'),
    kpi('Refunds', c.orders ? fmtPct(pctNum(c.refunds, c.orders)) : na('No paid orders in this period'), `${c.refunds} refunded · recorded from 19 Dec`),
    kpi('Merch attach rate', c.tabs ? fmtPct(pctNum(c.tabsBought, c.tabs)) : na('Needs readings with a tab id (new tracking): then it is chart makers who paid for merch in the same tab ÷ chart makers'), c.tabs ? `${c.tabsBought} of ${c.tabs} chart makers bought` : '% of chart makers who buy'),
  ].join('');
  // Funnel for the chart collection (reading, account, gifts): seen → picked → buy → paid.
  const chartish = prodRows.filter((x) => /^(chart|gift|saying)-/.test(x.k));
  const f = { seen: c.opens, picked: chartish.reduce((a, x) => a + x.picked, 0), buy: chartish.reduce((a, x) => a + x.buy, 0), paid: chartish.reduce((a, x) => a + x.paid, 0) };
  const fMax = Math.max(1, f.seen, f.picked, f.buy, f.paid);
  const step = (label, n, prevN, why) => {
    const w = Math.round((n / fMax) * 100);
    const conv = prevN === undefined ? '' : prevN ? fmtPct(pctNum(n, prevN)) : '—';
    const inside = n === null ? na(why, 'not tracked yet') : (w < 12 ? `${n}` : '');
    return `<div class="fstep"><span>${label}</span><div class="fbar">${n ? `<span style="width:${w}%"></span>` : ''}${inside ? `<em>${inside}</em>` : ''}</div><span class="fconv"><b>${n === null ? '—' : n}</b>${conv ? ` <small>${conv}</small>` : ''}</span></div>`;
  };
  const funnel = `<div class="funnel">
${step('Saw merch', tracked || f.seen ? f.seen : null, undefined, 'The "seen" event starts with this release: it fires when the collection scrolls into view')}
${step('Picked', f.picked, tracked || f.seen ? f.seen : undefined)}
${step('Buy pressed', f.buy, f.picked)}
${step('Paid', f.paid, f.buy)}</div>`;
  const totalTaps = prodRows.reduce((a, x) => a + x.picked, 0);
  const palette = ['#A33A2C', '#5E8A5C', '#3B5B7A', '#8A6A48', '#22211F', '#B97A6F', '#7D9A7B', '#7A8FA5'];
  const shareRows = prodRows.filter((x) => x.picked).sort((a, b) => b.picked - a.picked);
  const share = totalTaps
    ? `<div class="share">${shareRows.map((x, i) => `<span style="width:${(x.picked / totalTaps) * 100}%;background:${palette[i % palette.length]}" title="${esc(productName(x.k))}: ${x.picked}"></span>`).join('')}</div>
<div class="legend">${shareRows.map((x, i) => `<span><i style="background:${palette[i % palette.length]}"></i>${esc(productName(x.k).replace(/^Your chart: /, ''))} ${x.picked} · ${fmtPct(pctNum(x.picked, totalTaps))}</span>`).join('')}</div>`
    : `<p class="muted">No product taps ${esc(r.label)}.</p>`;
  const revTotal = prodRows.reduce((a, x) => a + x.revenue, 0);
  const revShare = revTotal ? `<h3 style="margin-top:14px">Revenue share</h3><div class="share">${prodRows.filter((x) => x.revenue).map((x, i) => `<span style="width:${(x.revenue / revTotal) * 100}%;background:${palette[i % palette.length]}" title="${esc(productName(x.k))}: ${money(x.revenue)}"></span>`).join('')}</div>` : '';
  const openedCell = (x) => {
    if (x.opened) return String(x.opened);
    if (x.shop) return '0';
    return tracked ? '0' : na('Chart products have no page of their own; "opened" = the collection scrolled into view with this product showing. Tracked from this release on.');
  };
  const skuT = table('skuT', [
    { label: 'Product' }, { label: 'Opened', num: 1 }, { label: 'Picked', num: 1 }, { label: 'Buy', num: 1 }, { label: 'Checkouts', num: 1 },
    { label: 'Paid', num: 1 }, { label: 'Revenue', num: 1 }, { label: 'Pick → paid', num: 1, hideS: 1 },
  ], prodRows, (x) => [
    `${esc(productName(x.k))} <span class="pill">${placeOf(x.k)}</span>`, openedCell(x),
    x.shop && !x.picked ? na('Shop products have no pick step: the product page opens straight away', 'n/a') : String(x.picked),
    String(x.buy), String(x.checkouts), String(x.paid), money(x.revenue),
    x.picked ? fmtPct(pctNum(x.paid, x.picked)) : '—',
  ], { filter: 'Filter products…', raw: (x) => [productName(x.k), x.opened, x.picked, x.buy, x.checkouts, x.paid, x.revenue, x.picked ? x.paid / x.picked : -1] });
  exportData.merch = prodRows.map((x) => ({ product: productName(x.k), key: x.k, opened: x.opened, picked: x.picked, buy: x.buy, checkouts: x.checkouts, paid: x.paid, revenueUsd: x.revenue / 100, refunds: x.refunds }));

  // Segments: taps and paid orders by Day Master and by animal.
  const segOrders = { dm: {}, animal: {} };
  for (const o of s.orders) if (o.paid) { const ch = orderChart(o); if (ch.dm) segOrders.dm[ch.dm] = (segOrders.dm[ch.dm] || 0) + 1; if (ch.animal) segOrders.animal[ch.animal] = (segOrders.animal[ch.animal] || 0) + 1; }
  const segTaps = { dm: {}, animal: {} };
  for (const t of s.segTaps) { if (t.dm) segTaps.dm[t.dm] = (segTaps.dm[t.dm] || 0) + t.n; if (t.animal) segTaps.animal[t.animal] = (segTaps.animal[t.animal] || 0) + t.n; }
  const hasSegTaps = s.segTaps.length > 0 || tracked;
  const chartsBy = (rows) => Object.fromEntries(rows.map((x) => [x.k, x.n]));
  const dmCharts = chartsBy(s.dayMasters), anCharts = chartsBy(s.animals);
  const segRows = (keys, charts, taps, ords, name) => keys.map((k) => ({ k, name: name(k), charts: charts[k] || 0, taps: taps[k] || 0, orders: ords[k] || 0 }));
  const dmRows = segRows(STEMS, dmCharts, segTaps.dm, segOrders.dm, (k) => `${k} ${DM_NAMES[k]}`);
  const anRows = segRows(ANIMALS, anCharts, segTaps.animal, segOrders.animal, (k) => `${cap(k)} ${ANIMAL_ZH[k]}`);
  const topSeg = [...dmRows.map((x) => ({ ...x, kind: 'Day Master' })), ...anRows.map((x) => ({ ...x, kind: 'Animal' }))]
    .filter((x) => x.taps || x.orders).sort((a, b) => b.orders - a.orders || b.taps - a.taps).slice(0, 8);
  const tapsCell = (n) => (hasSegTaps ? String(n) : na('Taps carry the chart (animal, Day Master) from this release on'));
  const topSegT = table('segT', [{ label: 'Segment' }, { label: 'Charts', num: 1 }, { label: 'Taps', num: 1 }, { label: 'Taps per chart', num: 1 }, { label: 'Orders', num: 1 }],
    topSeg, (x) => [`${esc(x.name)} <span class="pill">${x.kind}</span>`, String(x.charts), String(x.taps), x.charts ? (x.taps / x.charts).toFixed(2) : '—', String(x.orders)],
    { empty: hasSegTaps ? `No taps or orders ${esc(r.label)}.` : 'Taps start carrying the Day Master and animal with this release. Orders already do.', raw: (x) => [x.name, x.charts, x.taps, x.charts ? x.taps / x.charts : -1, x.orders] });

  // Attribution: taps (by the visit's source) and orders (own source), by channel.
  const attr = new Map();
  const at = (ch) => { if (!attr.has(ch)) attr.set(ch, { channel: ch, taps: 0, checkouts: 0, paid: 0, revenue: 0 }); return attr.get(ch); };
  for (const t of s.tapSources) at(classify(t.ref, t.src, t.medium).channel).taps += t.n;
  for (const o of s.orders) {
    const ch = o.ref || o.src ? classify(o.ref, o.src, o.medium).channel : o.placement ? 'Direct / app / unknown' : 'Unknown (before 19 Dec)';
    const x = at(ch); x.checkouts += 1; if (o.paid) { x.paid += 1; x.revenue += (o.amount || 0) - (o.refunded_amount || 0); }
  }
  const attrRows = [...attr.values()].sort((a, b) => b.paid - a.paid || b.taps - a.taps);
  const place = new Map();
  for (const e of s.merchEvents) { const k = placeOf(e.k); const x = place.get(k) || { taps: 0, checkouts: 0, paid: 0 }; x.taps += e.picked || 0; place.set(k, x); }
  for (const o of s.orders) {
    const k = o.placement ? (o.placement === '/reading' ? 'reading' : o.placement === '/account' ? 'account' : o.placement.startsWith('/shop') ? 'shop' : o.placement) : placeOf(orderKey(o));
    const x = place.get(k) || { taps: 0, checkouts: 0, paid: 0 }; x.checkouts += 1; if (o.paid) x.paid += 1; place.set(k, x);
  }
  const attrT = table('attrT', [{ label: 'Channel' }, { label: 'Taps', num: 1 }, { label: 'Checkouts', num: 1 }, { label: 'Paid', num: 1 }, { label: 'Revenue', num: 1 }],
    attrRows, (x) => [esc(x.channel), String(x.taps), String(x.checkouts), String(x.paid), money(x.revenue)],
    { empty: tracked ? `No taps or checkouts ${esc(r.label)}.` : 'Channel per tap and order starts with this release (tab id + utm tags).', raw: (x) => [x.channel, x.taps, x.checkouts, x.paid, x.revenue] });
  const placeT = table('placeT', [{ label: 'Placement' }, { label: 'Taps', num: 1 }, { label: 'Checkouts', num: 1 }, { label: 'Paid', num: 1 }],
    [...place.entries()].map(([k, v]) => ({ k, ...v })), (x) => [esc(x.k), String(x.taps), String(x.checkouts), String(x.paid)], { raw: (x) => [x.k, x.taps, x.checkouts, x.paid] });
  exportData.attribution = attrRows.map((x) => ({ ...x, revenueUsd: x.revenue / 100 }));

  // ---- 3. traffic
  const chans = new Map();
  let excluded = 0;
  for (const e of s.entries) {
    const { channel, source } = classify(e.ref, e.src, e.medium);
    if (channel === 'Excluded (us)') { excluded += e.n; }
    const ch = chans.get(channel) || { channel, n: 0, sources: new Map() };
    ch.n += e.n; ch.sources.set(source, (ch.sources.get(source) || 0) + e.n); chans.set(channel, ch);
  }
  const visitTotal = [...chans.values()].filter((x) => x.channel !== 'Excluded (us)').reduce((a, x) => a + x.n, 0);
  const chanRows = [...chans.values()].sort((a, b) => CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel) || b.n - a.n);
  const refHtml = chanRows.length ? chanRows.map((ch) => {
    const ex = ch.channel === 'Excluded (us)';
    const head = `<tr class="grp${ex ? ' ex' : ''}"><td><b>${esc(ch.channel)}</b>${ex ? ' <span class="pill">not counted as visits</span>' : ''}</td><td class="n">${ch.n}</td><td class="n">${ex ? '—' : fmtPct(pctNum(ch.n, visitTotal))}</td></tr>`;
    const subs = [...ch.sources.entries()].sort((a, b) => b[1] - a[1]).map(([src, n]) => `<tr class="sub${ex ? ' ex' : ''}"><td>${ex ? `<span class="pill noise">${esc(src)}</span>` : esc(src)}</td><td class="n">${n}</td><td class="n"></td></tr>`).join('');
    return head + (ch.sources.size > 1 || ch.channel !== 'Direct / app / unknown' ? subs : '');
  }).join('') : '<tr><td class="muted">No visits yet.</td></tr>';
  exportData.traffic = chanRows.flatMap((ch) => [...ch.sources.entries()].map(([source, n]) => ({ channel: ch.channel, source, visits: n })));
  const pagesT = table('pagesT', [{ label: 'Page' }, { label: 'Views', num: 1 }], s.pages, (x) => [esc(x.k), String(x.n)], { filter: 'Filter pages…', raw: (x) => [x.k, x.n] });
  exportData.pages = s.pages.map((x) => ({ page: x.k, views: x.n }));

  // ---- 4. audience
  const recalcRatio = c.charts ? (c.readings / c.charts).toFixed(2) : null;
  const audKpis = [
    kpi('Free charts (people)', c.charts, `${delta(c.charts, p.charts, r)} ${c.readings} readings incl. recalculations`),
    kpi('Gave a birth time', c.charts ? fmtPct(pctNum(c.withTime, c.charts)) : na('No charts in this period'), `${c.withTime} of ${c.charts}`),
    kpi('Visitor → chart', c.visitors ? fmtPct(pctNum(c.charts, c.visitors)) : na('No visitors in this period'), `${c.charts} charts ÷ ${c.visitors} visitors`),
    kpi('Recalculation ratio', recalcRatio ? `${recalcRatio}×` : na('No charts in this period'), `${c.readings} readings ÷ ${c.charts} people`),
  ].join('');
  const maxDm = Math.max(1, ...dmRows.map((x) => x.charts)), maxAn = Math.max(1, ...anRows.map((x) => x.charts));
  const segCols = [{ label: 'Segment' }, { label: 'Charts', num: 1 }, { label: 'Share', num: 1 }, { label: 'Taps', num: 1 }, { label: 'Orders', num: 1 }];
  const segCells = (max) => (x) => [esc(x.name), `${bar(x.charts, max)} ${x.charts}`, c.charts ? fmtPct(pctNum(x.charts, c.charts)) : '—', tapsCell(x.taps), String(x.orders)];
  const segRaw = (x) => [x.name, x.charts, x.charts, x.taps, x.orders];
  const anT = table('anT', segCols, [...anRows].sort((a, b) => b.charts - a.charts), segCells(maxAn), { raw: segRaw });
  const dmT = table('dmT', segCols, [...dmRows].sort((a, b) => b.charts - a.charts), segCells(maxDm), { raw: segRaw });
  exportData.audience = [...anRows.map((x) => ({ segment: 'animal', key: x.k, charts: x.charts, taps: x.taps, orders: x.orders })), ...dmRows.map((x) => ({ segment: 'dayMaster', key: x.k, name: DM_NAMES[x.k], charts: x.charts, taps: x.taps, orders: x.orders }))];

  // ---- 5. email
  const l = s.list;
  const fromReadingPct = c.charts ? fmtPct(pctNum(c.accountsFromReading, c.charts)) : null;
  const mailKpis = [
    kpi('On the list', l.active || 0, `${c.joined} joined · ${c.unsubscribed} left, ${esc(r.label)}`),
    kpi('From the waiting list', l.waitlist || 0, 'imported 12 Dec'),
    kpi('Accounts on the list', l.withAccount || 0, `every new account joins unless they untick it · ${l.accountsUnticked || 0} unticked${l.accountsNotListed ? ` · ${l.accountsNotListed} older account${l.accountsNotListed === 1 ? '' : 's'} never joined` : ''}`),
    kpi('From a reading', fromReadingPct === null ? na('No charts in this period') : `<span class="${c.accountsFromReading ? '' : 'hot'}">${fromReadingPct}</span>`, `${c.accountsFromReading} of ${c.charts} chart makers made an account`),
    kpi('Unsubscribed', l.unsubscribed || 0, `${l.everJoined ? fmtPct(pctNum(l.unsubscribed || 0, l.everJoined)) : '—'} of everyone who joined · all time`),
  ].join('');
  const mr = mailRates(s.mailing);
  const mailRows = s.mails.map((m) => ({ ...m, name: MAIL_NAMES[m.kind] || m.kind || m.subject || 'Other', rates: mailRates(m) }));
  const mailT = table('mailT', [{ label: 'Email' }, { label: 'Sent', num: 1 }, { label: 'Delivered', num: 1 }, { label: 'Opened ~', num: 1 }, { label: 'Clicked', num: 1 }, { label: 'Click-to-open', num: 1, hideS: 1 }, { label: 'Bounce / spam', num: 1, hideS: 1 }],
    mailRows, (m) => [
      `${esc(m.name)}${MAIL_TRANSACTIONAL.includes(m.kind) ? ' <span class="pill">transactional</span>' : ''}<br><span class="muted small">${esc(m.first === m.last ? m.first : `${m.first} to ${m.last}`)}</span>`,
      String(m.sent), m.sent ? fmtPct(pctNum(m.delivered || 0, m.sent)) : '—', m.rates.open, m.rates.click, m.rates.clickToOpen, String((m.bounced || 0) + (m.complained || 0)),
    ], { empty: 'No tracked emails yet.', raw: (m) => [m.name, m.sent, m.delivered, m.opened, m.clicked, m.opened ? m.clicked / m.opened : -1, (m.bounced || 0) + (m.complained || 0)] });
  exportData.email = mailRows.map((m) => ({ email: m.name, kind: m.kind, sent: m.sent, delivered: m.delivered, opened: m.opened, clicked: m.clicked, bounced: m.bounced, complained: m.complained, first: m.first, last: m.last }));
  const PIECES = { 'saying-tee': 'Saying tee', 'saying-bar': 'Saying bar necklace', 'saying-bracelet': 'Saying bracelet', tee: 'Chart tee', pendant: 'Round pendant', dogtag: 'Dog tag', bar: 'Bar necklace', bracelet: 'Bar bracelet', cardprint: 'Day Master card print' };
  const emT = table('emT', [{ label: 'Email' }, { label: 'Piece shown' }, { label: 'Sent', num: 1 }, { label: 'Clicks', num: 1 }, { label: 'People', num: 1 }, { label: 'Click rate', num: 1 }],
    s.emailMerch, (m) => [esc(MAIL_NAMES[m.kind] || m.kind), esc(PIECES[m.product] || m.product), String(m.sent), String(m.clicks), String(m.people), m.sent ? fmtPct(pctNum(m.people, m.sent)) : '—'],
    { empty: 'No account emails with a merch box sent yet.', raw: (m) => [m.kind, m.product, m.sent, m.clicks, m.people, m.sent ? m.people / m.sent : -1] });

  // ---- 6. ledger + health
  const ledgerCols = [{ label: 'Day' }, { label: 'Visitors', num: 1 }, { label: 'Charts', num: 1 }, { label: 'Recalcs', num: 1 }, { label: 'Seen', num: 1 }, { label: 'Picks', num: 1 }, { label: 'Buys', num: 1 }, { label: 'Orders', num: 1 }, { label: 'Sign-ups', num: 1 }, { label: 'Pages', num: 1 }];
  const evSince = h.eventsSince || '9999', rdSince = h.readingsSince || '9999', tabSince = h.tabsFirst ? twDate(h.tabsFirst) : '9999';
  const ledgerT = table('ledgerT', ledgerCols, s.days, (d) => {
    const ev = (v) => (d.day < evSince ? na('Page tracking started on 12 Dec') : String(v));
    return [d.day, ev(d.visitors), d.day < rdSince ? na('Before launch') : String(d.charts), d.day < '2026-12-12' ? na('Recalculations were told apart from 12 Dec') : String(d.recalcs),
      d.day < tabSince && !d.opens ? na('"Seen" is tracked from this release on') : String(d.opens), ev(d.picks), ev(d.buys), String(d.orders), String(d.signups), ev(d.views)];
  }, { filter: 'Filter dates…', raw: (d) => [d.day, d.visitors, d.charts, d.recalcs, d.opens, d.picks, d.buys, d.orders, d.signups, d.views] });
  exportData.ledger = s.days;

  const gaps = [];
  if (!tracked) gaps.push(['gap', 'New tracking (tab id, "seen" event, chart on taps, utm tags, sign-up page) starts once this version is live. Numbers marked — fill in from then on.']);
  else gaps.push(['ok', `New tracking live since ${esc(twTime(h.tabsFirst))}: attach rate, per-person pick rate, segments and channels count from then.`]);
  if (!h.buysEver) gaps.push(['gap', '<b>Buy</b> has 0 presses ever. Your own browser is skipped, so test checkouts don\'t count.']);
  if (!h.opensEver) gaps.push(['gap', '<b>Opened / seen</b> has never been recorded: chart products had no "seen" event before this release, and no /shop product page has a view yet.']);
  if (h.picksNoSegment) gaps.push(['note', `${h.picksNoSegment} of ${h.picksEver} product taps were logged before taps carried the chart, so they are missing from the segment tables.`]);
  if (h.testOrders) gaps.push(['note', `${h.testOrders} test order${h.testOrders === 1 ? '' : 's'} (test mode or cancelled test) left out of orders and revenue.`]);
  if (h.abandonedEver) gaps.push(['note', `${h.abandonedEver} live checkout${h.abandonedEver === 1 ? ' was' : 's were'} opened and never paid (orders before 19 Dec have no source or placement).`]);
  gaps.push(['note', 'Refunds are recorded from 19 Dec, once "charge.refunded" is added to the live Stripe webhook.']);
  gaps.push(['note', `Short history: visits since ${esc(twTime(h.eventsFirst))}, readings since ${esc(twTime(h.readingsFirst))} (Taiwan). Readings before 12 Dec 20:30 include test charts.`]);
  if (h.mailFirst) gaps.push(['note', `Email opens and clicks are tracked from ${esc(twTime(h.mailFirst))}. Earlier sends (e.g. "Which card are you?") have no open data. Opens are approximate (Apple Mail opens everything, some apps block images); clicks are reliable.`]);
  if (h.signupsNoPage) gaps.push(['note', `${h.signupsNoPage} account sign-up${h.signupsNoPage === 1 ? '' : 's'} came before sign-ups recorded the page they started on, so they can't count as "from a reading".`]);
  const tagName = { gap: 'gap', note: 'note', ok: 'ok', bug: 'bug' };
  const healthTop = gaps.filter(([k]) => k === 'gap').map(([, t]) => t.replace(/<[^>]+>/g, '')).slice(0, 2).join(' ');

  const a = s.accounts, inv = s.invites;
  const rangeLink = (id, label) => `<a class="${r.id === id ? 'on' : ''}" href="?key=${encodeURIComponent(key)}&amp;range=${id}">${label}</a>`;

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Stats · Four Pillars</title>
<style>
@font-face{font-family:'Space Grotesk';src:url(/fonts/space-grotesk-latin-wght-normal.woff2) format('woff2');font-weight:300 700;font-display:swap}
:root{--ink:#22211F;--mute:#6F695F;--line:#E4DCCE;--paper:#F4EFE6;--red:#A33A2C;--blue:#3B5B7A;--green:#5E8A5C;--earth:#8A6A48}
*{box-sizing:border-box}
body{font:15px/1.45 'Space Grotesk',system-ui,sans-serif;background:var(--paper);color:var(--ink);margin:0;font-variant-numeric:tabular-nums}
a{color:var(--ink)}
main{max-width:1180px;margin:auto;padding:20px 24px 60px}
header.top{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;padding-bottom:14px;border-bottom:1px solid var(--line)}
header.top h1{font-size:22px;margin:0;font-weight:700;letter-spacing:-.01em}
.tz{font-size:13px;color:var(--mute);border:1px solid var(--line);border-radius:99px;padding:3px 10px;background:#fff}
.ctrls{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.seg{display:flex;border:1px solid var(--line);border-radius:8px;overflow:hidden;background:#fff}
.seg a{font-size:13px;padding:6px 11px;color:var(--mute);text-decoration:none}.seg a+a{border-left:1px solid var(--line)}.seg a.on{background:var(--ink);color:#fff}
form.custom{display:none;gap:6px;align-items:center;font-size:13px}form.custom.show{display:flex}
form.custom input{font:inherit;font-size:13px;border:1px solid var(--line);border-radius:8px;padding:4px 6px;background:#fff}
.btn{font:inherit;font-size:13px;border:1px solid var(--line);background:#fff;border-radius:8px;padding:6px 11px;cursor:pointer;color:var(--ink)}
.period{font-size:13px;color:var(--mute);margin:10px 0 0}
.health{margin:12px 0 0;background:#FFF6DC;border:1px solid #EBD9A6;border-radius:10px;padding:10px 14px;font-size:14px}
.health b{color:#7A5600}
section{margin-top:30px}
section>h2{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin:0 0 10px;display:flex;align-items:center;gap:10px}
.num{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;background:var(--ink);color:#fff;font-size:12px;letter-spacing:0;flex:none}
.tools{margin-left:auto;display:flex;gap:6px;text-transform:none;letter-spacing:0}.tools .btn{padding:3px 9px;font-size:12px;color:var(--mute)}
.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:16px;min-width:0;break-inside:avoid}
.grid{display:grid;gap:12px}.grid>*{min-width:0}.mt{margin-top:12px}
.g5{grid-template-columns:repeat(5,1fr)}.g4{grid-template-columns:repeat(4,1fr)}.g2{grid-template-columns:1fr 1fr}.gw{grid-template-columns:1.35fr 1fr}
.kpi .lab{font-size:13px;color:var(--mute)}
.kpi .val{font-size:30px;font-weight:700;letter-spacing:-.02em;margin:2px 0 4px;line-height:1.1}
.kpi .sub{font-size:12px;color:var(--mute);display:flex;gap:4px 6px;align-items:center;flex-wrap:wrap}
.kpi.lead{border-color:var(--red);box-shadow:inset 3px 0 0 var(--red)}
.hot{color:var(--red)}
.delta{font-size:12px;font-weight:600;border-radius:99px;padding:1px 7px;white-space:nowrap}
.up{background:#E7F0E4;color:#3E6B3C}.down{background:#F6E3DF;color:#8C2F23}.flat{background:#EEE9E0;color:var(--mute)}
.na{color:#8F887C;border-bottom:1px dotted #8F887C;cursor:help}.val .na{border:0;font-weight:500}
h3{font-size:15px;margin:0 0 10px;font-weight:600;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
h3 small{font-weight:400;color:var(--mute);font-size:12px}
.tw{overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:14px}
th,td{padding:7px 8px;border-bottom:1px solid #EFE8DC;text-align:left;vertical-align:middle}
th{font-size:12px;font-weight:600;color:var(--mute);white-space:nowrap}
th.s{cursor:pointer;user-select:none}th.s::after{content:' ↕';color:#C2B9AA}th.asc::after{content:' ↑';color:var(--ink)}th.desc::after{content:' ↓';color:var(--ink)}
tr{break-inside:avoid}td.n,th.n{text-align:right;white-space:nowrap}
tr.sub td:first-child{padding-left:22px}tr.ex td{color:#8F887C}
.pill{font-size:11px;border-radius:99px;padding:1px 7px;background:#EEE9E0;color:var(--mute);white-space:nowrap;font-weight:400}
.pill.noise{text-decoration:line-through}
.muted{color:var(--mute)}.small{font-size:12px}p.note{font-size:12px;color:var(--mute);margin:8px 0 0}
.search{font:inherit;font-size:13px;border:1px solid var(--line);border-radius:8px;padding:5px 10px;width:180px;background:#fff;margin-left:auto}
.funnel{display:grid;gap:8px}
.fstep{display:grid;grid-template-columns:110px 1fr 86px;gap:10px;align-items:center;font-size:14px}
.fbar{height:26px;background:#F1ECE3;border-radius:6px;overflow:hidden;position:relative}
.fbar>span{display:block;height:100%;background:var(--red);border-radius:6px}
.fbar em{position:absolute;left:8px;top:4px;font-style:normal;font-size:12px;color:var(--mute)}
.fconv{text-align:right}.fconv small{color:var(--mute)}
.mini{display:inline-block;height:8px;border-radius:4px;vertical-align:middle}
.share{display:flex;height:14px;border-radius:7px;overflow:hidden;margin:6px 0 8px;background:#F1ECE3}
.legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--mute)}
.legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
svg{width:100%;height:auto;display:block}svg text{font:11px 'Space Grotesk',sans-serif;fill:#8A8378}
svg text.dc{font-size:22px;font-weight:700;fill:var(--ink)}
.donut{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.donut svg{width:140px;flex:none}.dleg{font-size:13px;display:grid;gap:4px}.dleg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
ul.gaps{margin:6px 0 0;padding-left:18px;font-size:13px}ul.gaps li{margin:4px 0}
.tag{font-size:11px;font-weight:600;border-radius:4px;padding:1px 6px;margin-right:4px}
.tag.gap{background:#F6E3DF;color:#8C2F23}.tag.note{background:#EEE9E0;color:var(--mute)}.tag.ok{background:#E7F0E4;color:#3E6B3C}
details{background:#fff;border:1px dashed #CFC5B4;border-radius:12px;padding:12px 16px;margin-top:12px}
details summary{cursor:pointer;font-weight:600;font-size:14px}details summary span{font-weight:400;color:var(--mute);font-size:13px;margin-left:6px}
@media(max-width:900px){.g5{grid-template-columns:repeat(2,1fr)}.g4{grid-template-columns:repeat(2,1fr)}.g2,.gw{grid-template-columns:1fr}.ctrls{margin-left:0}}
@media(max-width:520px){main{padding:14px}.delta{white-space:normal}header.top h1{font-size:19px}.kpi .val{font-size:24px}.fstep{grid-template-columns:76px 1fr 70px}.search{width:100%}.hide-s{display:none}.seg a{padding:6px 8px}td,th{padding:6px 5px}.tools .btn+.btn{display:none}}
@media print{body{background:#fff;font-size:12px}.ctrls,.tools,.search{display:none}main{max-width:none;padding:0}section{break-inside:auto}details{border-style:solid}.card{box-shadow:none}}
</style></head><body><main>
<header class="top">
  <h1>Four Pillars · stats</h1>
  <span class="tz">Asia/Taipei · UTC+8</span>
  <div class="ctrls">
    <nav class="seg" aria-label="Date range">${rangeLink('today', 'Today')}${rangeLink('7d', '7D')}${rangeLink('30d', '30D')}${rangeLink('all', 'All time')}<a href="#" data-custom class="${r.id === 'custom' ? 'on' : ''}">Custom</a></nav>
    <form class="custom${r.id === 'custom' ? ' show' : ''}" method="get"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="range" value="custom">
      <input type="date" name="from" value="${r.from}" min="${FIRST_DAY}" max="${r.today}" aria-label="From"> to <input type="date" name="to" value="${r.to}" min="${FIRST_DAY}" max="${r.today}" aria-label="To"><button class="btn">Go</button></form>
    <button class="btn" data-export="all" data-fmt="json">Export all (JSON)</button>
  </div>
</header>
<p class="period">Showing <b>${esc(r.label)}</b> (${esc(fmtDay(r.from))}${r.from === r.to ? '' : ` to ${esc(fmtDay(r.to))}`})${r.prev ? `, compared with ${esc(fmtDay(r.prev.from))}${r.prev.from === r.prev.to ? '' : ` to ${esc(fmtDay(r.prev.to))}`}` : ''}. Counted without cookies; bots and your own browser are left out.</p>
${healthTop ? `<div class="health"><b>⚠ Data health:</b> ${esc(healthTop)} <a href="#s6">Details ↓</a></div>` : ''}

${section(1, 'Executive strip', 'executive', `<div class="grid g5">${exec}</div>`)}

${section(2, 'Merch command center', 'merch', `<div class="grid g5">${merchKpis}</div>
<div class="grid gw mt">
  ${card('Funnel', `chart merch · ${esc(r.label)}`, `${funnel}<p class="note">Step-to-step conversion under each number. Saw merch = the collection scrolled into view (reading, account, gifts).</p>`)}
  ${card('Product tap share', esc(r.label), `${share}${revShare}`)}
</div>
<div class="mt">${card('Merch activity per day', esc(r.label), stackedBars(s.days, [['opens', '#D9CBB6', 'seen'], ['picks', '#8A6A48', 'taps'], ['buys', '#A33A2C', 'buy presses'], ['orders', '#22211F', 'paid orders']], 'Merch activity per day'))}</div>
<div class="mt">${card('By product (SKU)', `${esc(r.label)} · click a header to sort`, skuT)}</div>
<div class="grid g2 mt">
  ${card('Top merch segments', 'Day Master and animal by taps and orders', { search: '', html: `${topSegT.html}<p class="note">Orders carry the chart (design code), so orders by Day Master and animal count from the first order.</p>` })}
  ${card('Merch attribution', 'channel of the visit with the tap or order', { search: '', html: `${attrT.html}<h3 style="margin-top:14px">By placement</h3>${placeT.html}` })}
</div>`)}

${section(3, 'Traffic and acquisition quality', 'traffic', `<div class="grid gw" style="align-items:start">
  <div class="grid">${card('Daily overlay', 'visitors · charts · sign-ups · merch taps', `${overlay(s.days)}<div class="legend"><span><i style="background:var(--blue)"></i>Visitors</span><span><i style="background:var(--red)"></i>Charts</span><span><i style="background:var(--green)"></i>Sign-ups</span><span><i style="background:var(--earth)"></i>Merch taps</span></div>`)}
  ${card('Pages viewed', esc(r.label), pagesT)}</div>
  ${card('Where visits came from', `${esc(r.label)} · grouped by channel`, `${donut(chanRows.filter((x) => x.channel !== 'Excluded (us)').map((x) => ({ name: x.channel, n: x.n, colour: CHANNEL_COLOURS[x.channel] || '#B8AFA2' })), 'visits')}<div class="tw mt"><table><thead><tr><th>Channel / source</th><th class="n">Visits</th><th class="n">Share</th></tr></thead><tbody>${refHtml}</tbody></table></div><p class="note">Tag links with ?utm_source=instagram&amp;utm_medium=bio (or post, story) to split Instagram bio from posts.${excluded ? ` ${excluded} visit${excluded === 1 ? '' : 's'} from our own tools left out.` : ''}</p>`)}
</div>`)}

${section(4, 'Chart and BaZi audience', 'audience', `<div class="grid g4">${audKpis}</div>
<div class="grid g2 mt">${card('Day Master element', 'charts by element of the Day Master', donut(ELEMENTS.map(([name, stems, colour]) => ({ name, n: stems.reduce((a, k) => a + (dmCharts[k] || 0), 0), colour })), 'charts'))}
${card('Birth time given', 'more detail means a fuller chart', donut([{ name: 'With birth time', n: c.withTime, colour: '#3B5B7A' }, { name: 'Date only', n: Math.max(0, c.charts - c.withTime), colour: '#CFC5B4' }], 'charts'))}</div>
<div class="grid g2 mt">${card('Zodiac animal', 'charts · merch taps · orders', anT)}${card('Day Master', 'charts · merch taps · orders', dmT)}</div>`)}

${section(5, 'Email and lifecycle', 'email', `<div class="grid g5">${mailKpis}</div>
<div class="grid gw mt">${card('List size', `${esc(r.label)} · end of each day`, lineChart(s.listGrowth || [], '#5E8A5C', 'on the list'))}
${card('Who is on the list', 'now', donut([{ name: 'Waiting list (imported)', n: l.waitlist || 0, colour: '#CFC5B4' }, { name: 'Joined by creating an account', n: l.viaAccount || 0, colour: '#5E8A5C' }, { name: 'Other site sign-ups (old forms)', n: Math.max(0, (l.site || 0) - (l.viaAccount || 0)), colour: '#8A6A48' }], 'on the list'))}</div>
${c.charts && !c.accountsFromReading ? `<div class="card mt" style="border-left:3px solid var(--red)"><b>Reading → email gap.</b> ${c.charts} people made a chart ${esc(r.label)} and none of them created an account (the only way onto the list since 19 Dec). ${h.signupsNoPage ? 'Sign-ups before this release did not record where they started.' : ''}</div>` : ''}
<div class="grid g5 mt">${kpi('List emails sent', s.mailing.sent || 0, esc(r.label))}${kpi('Open rate ~', mr.open, 'approximate')}${kpi('Click-through', mr.click, 'reliable')}${kpi('Click-to-open', mr.clickToOpen, '')}${kpi('Bounced or spam', (s.mailing.bounced || 0) + (s.mailing.complained || 0), `${s.mailing.sent ? fmtPct(pctNum(s.mailing.delivered || 0, s.mailing.sent)) : '—'} delivered`)}</div>
<div class="mt">${card('Per email', 'all time · clicks are reliable, opens approximate', mailT)}</div>
<div class="mt">${card('Merch box in account emails', 'which piece gets clicked · best first', emT)}</div>`)}

${section(6, 'Day-by-day ledger and data health', 'ledger', `${card('Daily ledger', `${esc(r.label)} · newest first · sortable`, ledgerT)}
<div class="card mt" style="border-color:#EBD9A6;background:#FFFDF6"><h3>Data health</h3><ul class="gaps">${gaps.map(([k, t]) => `<li><span class="tag ${tagName[k]}">${k}</span>${t}</li>`).join('')}</ul></div>
<details><summary>Legacy / Accounts (archived) <span>paid membership sunsetted 19 Dec 2026</span></summary>
<div class="grid g4 mt">${kpi('Accounts', a.total || 0, `${a.inRange || 0} new ${esc(r.label)}`)}${kpi('With a saved chart', a.withChart || 0)}${kpi('Get the Sunday forecast', a.weekly || 0)}${kpi('Paying members ever', a.paidMembers || 0, a.comp ? `${a.comp} complimentary` : '')}</div>
<p class="note">The $5 monthly and $37 lifetime plans are retired: everything they gave is free on every account. The old plan and member columns stay in the database so past queries still work.</p></details>
<details><summary>Experimental: invites and gifts <span>${inv.total || inv.giftTaps ? '' : 'all zero so far'}</span></summary>
<div class="grid g4 mt">${kpi('Invites sent', inv.total || 0, `${inv.inviters || 0} accounts invited`)}${kpi('Accepted', inv.accepted || 0, `${inv.waiting || 0} waiting · ${inv.declined || 0} declined · ${inv.expired || 0} expired`)}${kpi('Charts typed for others', inv.typed || 0, 'family and friends')}${kpi('Gift taps', inv.giftTaps || 0, '"make them a gift" product taps, all time')}</div>
<p class="note">Gift orders show in the SKU table as "Gift for someone" once the gift is ordered from My people.</p></details>`)}
</main>
<script type="application/json" id="fp-data">${JSON.stringify(exportData).replace(/</g, '\\u003c')}</script>
<script>
try{localStorage.setItem('fp-owner','1')}catch(e){}
(function(){
var data=JSON.parse(document.getElementById('fp-data').textContent);
var range=${JSON.stringify(`${r.from}_${r.to}`)};
function csv(rows){if(!rows||!rows.length)return'';var keys=[];rows.forEach(function(r){Object.keys(r).forEach(function(k){if(keys.indexOf(k)<0)keys.push(k)})});
function cell(v){if(v===null||v===undefined)return'';if(typeof v==='object')v=JSON.stringify(v);v=String(v);return /[",\\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
return keys.join(',')+'\\n'+rows.map(function(r){return keys.map(function(k){return cell(r[k])}).join(',')}).join('\\n')+'\\n'}
document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-export]');
  if(b){var p=b.getAttribute('data-export'),f=b.getAttribute('data-fmt');var rows=p==='all'?data:data[p];
    var body=f==='csv'?csv(rows):JSON.stringify(rows,null,2);
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:f==='csv'?'text/csv':'application/json'}));
    a.download='fourpillars-'+p+'-'+range+'.'+f;document.body.appendChild(a);a.click();a.remove();return}
  var c=ev.target.closest('[data-custom]');if(c){ev.preventDefault();document.querySelector('form.custom').classList.toggle('show');return}
  var th=ev.target.closest('th.s');if(th)sortBy(th);
});
document.addEventListener('keydown',function(ev){var th=ev.target.closest&&ev.target.closest('th.s');if(th&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();sortBy(th)}});
function sortBy(th){var t=th.closest('table'),i=+th.getAttribute('data-col'),num=th.getAttribute('data-num')==='1';
  var dir=th.classList.contains('desc')?'asc':'desc';t.querySelectorAll('th').forEach(function(x){x.classList.remove('asc','desc')});th.classList.add(dir);
  var tb=t.tBodies[0],rows=[].slice.call(tb.rows).filter(function(r){return !r.classList.contains('empty')});
  rows.sort(function(a,b){var x=a.cells[i].getAttribute('data-v'),y=b.cells[i].getAttribute('data-v');
    var r=num?(parseFloat(x)||0)-(parseFloat(y)||0):String(x).localeCompare(String(y));return dir==='asc'?r:-r});
  rows.forEach(function(r){tb.appendChild(r)})}
document.querySelectorAll('[data-filter]').forEach(function(inp){inp.addEventListener('input',function(){
  var q=inp.value.toLowerCase(),t=document.getElementById(inp.getAttribute('data-filter'));
  [].forEach.call(t.tBodies[0].rows,function(r){r.hidden=q&&r.textContent.toLowerCase().indexOf(q)<0})})});
})();
</script>
</body></html>`;
}

const twDate = (utc) => new Date(Date.parse(`${utc.replace(' ', 'T')}Z`) + 8 * 3600e3).toISOString().slice(0, 10);
