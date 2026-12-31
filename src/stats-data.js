// Data behind the private dashboard (/stats): date ranges, channels, product names and every query.
// Counted on the site itself, without cookies (see public/js/hit.js). Days are Taiwan time.
import { parseCode } from './design/layout.js';
import { campaignKey } from './campaign.js';

const TZ = '+8 hours'; // Antoine's time zone (Asia/Taipei) for "today" and daily rows.
const DAY = `date(created_at, '${TZ}')`;
export const DM_NAMES = { 甲: 'Yang Wood', 乙: 'Yin Wood', 丙: 'Yang Fire', 丁: 'Yin Fire', 戊: 'Yang Earth', 己: 'Yin Earth', 庚: 'Yang Metal', 辛: 'Yin Metal', 壬: 'Yang Water', 癸: 'Yin Water' };
export const STEMS = Object.keys(DM_NAMES);
export const ANIMALS = ['rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig'];
export const ANIMAL_ZH = { rat: '鼠', ox: '牛', tiger: '虎', rabbit: '兔', dragon: '龍', snake: '蛇', horse: '馬', goat: '羊', monkey: '猴', rooster: '雞', dog: '狗', pig: '豬' };

// --- date ranges --------------------------------------------------------------------------------

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const taiwanToday = (now = Date.now()) => new Date(now + 8 * 3600e3).toISOString().slice(0, 10);
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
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
// Checkouts worth counting: paid ones, and unpaid ones that were not opened by us.
const COUNTED = `(${REAL} AND (status <> 'checkout' OR owner = 0))`;
// People in a merch funnel, one per browser tab. Rows from before 19 Dec carry no tab: each counts as one.
const WHO = "COALESCE(tab, 'row' || id)";
const INSHOP = "path LIKE '/shop%'"; // the shop; merch also shows on readings, accounts and cards
const people = (cond, as) => `COUNT(DISTINCT CASE WHEN ${cond} THEN ${WHO} END) AS ${as}`;
const SAW_MERCH = `((kind = 'view' AND ${INSHOP}) OR kind = 'open')`;
const SHOP_PEOPLE = [
  people(SAW_MERCH, 'merchPeople'), people("kind = 'buy'", 'buyers'),
  people(`kind = 'view' AND ${INSHOP}`, 'shopPeople'), people("kind = 'view' AND path LIKE '/shop/_%'", 'productPeople'), people(`kind = 'buy' AND ${INSHOP}`, 'shopBuyers'),
  people("kind = 'open'", 'ownSeen'), people("kind = 'pick' AND label NOT LIKE 'look-%'", 'ownPicked'), people(`kind = 'buy' AND NOT ${INSHOP}`, 'ownBuyers'),
].join(', ');
// The visit a tab's event happened in: the latest arrival in that tab before it.
const ARRIVAL = "v.id = (SELECT MAX(x.id) FROM events x WHERE x.tab = t.tab AND x.kind = 'view' AND x.entry = 1 AND x.id <= t.id)";
const T_SAW = "((t.kind = 'view' AND t.path LIKE '/shop%') OR t.kind = 'open')";
// Email list: everyone not unsubscribed, without the Resend test address.
const LISTED = "unsubscribed_at IS NULL AND email NOT LIKE '%@resend.dev'";
const SENT_DAY = `date(sent_at, '${TZ}')`;
const MAIL_COUNTS = `COUNT(*) AS sent, SUM(delivered_at IS NOT NULL) AS delivered,
  SUM(opened_at IS NOT NULL OR clicked_at IS NOT NULL) AS opened, SUM(clicked_at IS NOT NULL) AS clicked,
  SUM(bounced_at IS NOT NULL) AS bounced, SUM(complained_at IS NOT NULL) AS complained`;
// Emails to the list (not sign-in codes or receipts).
export const MAILING_KINDS = ['welcome', 'fireGoat', 'collection', 'launch', 'cards', 'christmas', 'newyear', 'account-welcome', 'forecast'];
export const MAIL_NAMES = {
  welcome: 'Welcome (old newsletter)', 'account-welcome': 'Welcome (new account)', fireGoat: 'Day 7: Fire Goat guide', collection: 'Day 14: Zodiac Collection',
  launch: 'Launch (waiting list)', cards: 'Which card are you?', christmas: 'Merry Christmas', newyear: 'Happy New Year', forecast: 'Sunday forecast',
  signin: 'Sign-in codes', membership: 'Membership confirmation (old)', order: 'Order confirmation',
};
export const MAIL_TRANSACTIONAL = ['signin', 'membership', 'order'];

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
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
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
export const placeOf = (k) => (k.startsWith('chart-') ? 'reading / account' : k.startsWith('saying-') ? 'account' : k.startsWith('gift-') ? 'my people' : k.startsWith('card-') ? 'card' : 'shop');

// --- where visits came from ----------------------------------------------------------------------

const SOCIAL = [[/instagram|^ig$/, 'Instagram'], [/facebook|^fb\b|fb\.com/, 'Facebook'], [/threads/, 'Threads'], [/pinterest|pin\.it/, 'Pinterest'],
  [/^t\.co$|twitter|^x\.com/, 'X / Twitter'], [/tiktok/, 'TikTok'], [/linktr\.ee|linktree/, 'Linktree'], [/reddit/, 'Reddit'], [/youtube|youtu\.be/, 'YouTube'], [/line\.me|^jp\.naver\.line/, 'LINE']];
const SEARCH = [[/googlequicksearchbox/, 'Google app'], [/google/, 'Google'], [/bing/, 'Bing'], [/baidu/, 'Baidu'], [/duckduckgo/, 'DuckDuckGo'], [/yahoo/, 'Yahoo'], [/yandex/, 'Yandex'], [/ecosia/, 'Ecosia'], [/naver/, 'Naver']];
const AI = [[/chatgpt|openai/, 'ChatGPT'], [/perplexity/, 'Perplexity'], [/gemini\.google/, 'Gemini'], [/claude\.ai/, 'Claude'], [/copilot/, 'Copilot']];
const EMAIL = [[/com\.google\.android\.gm|gmail/, 'Gmail'], [/outlook|hotmail|live\.com/, 'Outlook'], [/^mail\.|\.mail\.|yahoo.*mail/, 'Webmail'], [/links\.fourpillarsastro\.com/, 'Our emails']];

/** { channel, source } for a referring host plus utm tags. */
export function classify(ref = '', src = '', medium = '') {
  const r = String(ref || '').toLowerCase(), s = String(src || '').toLowerCase(), m = String(medium || '').toLowerCase();
  if (NOISE.some((h) => r === h || r.endsWith(`.${h}`) || r.endsWith(h))) return { channel: 'Excluded (us)', source: r };
  const find = (list, v) => list.find(([re]) => re.test(v))?.[1];
  if (m === 'email' || /newsletter|email/.test(s)) return { channel: 'Email', source: s && s !== 'email' ? `${s} (tagged)` : 'Our emails' };
  const ai = find(AI, s) || find(AI, r); if (ai) return { channel: 'AI assistants', source: ai };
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
export const CHANNEL_ORDER = ['Social', 'Search', 'Email', 'AI assistants', 'Referral', 'Other', 'Direct / app / unknown', 'Excluded (us)'];

// --- gather --------------------------------------------------------------------------------------

/** Headline numbers for one period (current or prior). */
async function periodTotals(all, r) {
  const [[e], [c], [o], [s], [a]] = await Promise.all([
    all(`SELECT SUM(${VISIT}) AS visitors, SUM(kind = 'view') AS views, SUM(kind = 'open') AS opens, SUM(kind = 'pick') AS picks, SUM(kind = 'buy') AS buys, ${SHOP_PEOPLE}
      FROM events WHERE ${between('created_at', r)}`),
    all(`SELECT SUM(${PERSON}) AS charts, COUNT(*) AS readings, SUM(${PERSON} AND has_time = 1) AS withTime,
        COUNT(DISTINCT tab) AS tabs,
        COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM events e WHERE e.tab = readings.tab AND e.kind IN ('pick', 'buy')) THEN tab END) AS tabsPicked,
        COUNT(DISTINCT CASE WHEN EXISTS (SELECT 1 FROM orders o WHERE o.tab = readings.tab AND ${PAID.replaceAll('stripe_session_id', 'o.stripe_session_id').replaceAll('status', 'o.status')}) THEN tab END) AS tabsBought
      FROM readings WHERE ${between('created_at', r)}`),
    all(`SELECT SUM(${PAID}) AS orders, SUM(${COUNTED}) AS checkouts, SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) - COALESCE(refunded_amount, 0) END) AS revenue,
        SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) END) AS gross,
        SUM(${PAID} AND refunded_amount > 0) AS refunds, SUM(${COUNTED} AND status = 'checkout') AS abandoned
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
    merchPeople: n(e.merchPeople), buyers: n(e.buyers), shopPeople: n(e.shopPeople), productPeople: n(e.productPeople), shopBuyers: n(e.shopBuyers),
    ownSeen: n(e.ownSeen), ownPicked: n(e.ownPicked), ownBuyers: n(e.ownBuyers), checkouts: n(o.checkouts),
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
    animals, dayMasters, listDays, segTaps, [list], [allTime], mails, [mailing], emailMerch, [accounts], [invites], [health],
    shopSources, landings, reachedFrom, taggedLinks, signupSteps, mailVisits, mailOrders, mailLinks, mailLeft, [untracked]] = await Promise.all([
    periodTotals(all, r),
    r.prev ? periodTotals(all, r.prev) : null,
    all(`SELECT label AS k, SUM(kind = 'open') AS opened, SUM(kind = 'pick') AS picked, SUM(kind = 'buy') AS buy
      FROM events WHERE kind IN ('open', 'pick', 'buy') AND label IS NOT NULL AND label NOT LIKE 'look-%' AND ${inR()} GROUP BY label`),
    all(`SELECT substr(path, 7) AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND path LIKE '/shop/_%' AND ${inR()} GROUP BY k`),
    all(`SELECT id, design_code, product, colour, size, amount, refunded_amount, status, tab, ref, src, medium, campaign, placement, ${PAID} AS paid,
        created_at, ${DAY} AS day FROM orders WHERE ${COUNTED} AND ${inR()} ORDER BY id DESC`),
    all(`SELECT COALESCE(ref, '') AS ref, COALESCE(src, '') AS src, COALESCE(medium, '') AS medium, COUNT(*) AS n
      FROM events WHERE kind = 'view' AND entry = 1 AND ${inR()} GROUP BY 1, 2, 3`),
    // Merch taps by the source of the visit they happened in (same tab).
    all(`SELECT COALESCE(v.ref, '') AS ref, COALESCE(v.src, '') AS src, COALESCE(v.medium, '') AS medium, COUNT(*) AS n
      FROM events t LEFT JOIN events v ON v.tab = t.tab AND v.kind = 'view' AND v.entry = 1 AND v.id = (SELECT MAX(id) FROM events x WHERE x.tab = t.tab AND x.kind = 'view' AND x.entry = 1 AND x.id <= t.id)
      WHERE t.kind = 'pick' AND t.tab IS NOT NULL AND ${between('t.created_at', r)} GROUP BY 1, 2, 3`),
    all(`SELECT path AS k, COUNT(*) AS n FROM events WHERE kind = 'view' AND ${inR()} GROUP BY k ORDER BY n DESC LIMIT 15`),
    all(`SELECT ${DAY} AS day, SUM(${PERSON}) AS charts, SUM(repeat = 1) AS recalcs FROM readings WHERE ${inR()} GROUP BY day`),
    all(`SELECT ${DAY} AS day, SUM(${VISIT}) AS visitors, SUM(kind = 'view') AS views, SUM(kind = 'open') AS opens, SUM(kind = 'pick') AS picks, SUM(kind = 'buy') AS buys,
        ${people(SAW_MERCH, 'merchPeople')}, ${people("kind = 'buy'", 'buyers')} FROM events WHERE ${inR()} GROUP BY day`),
    all(`SELECT ${DAY} AS day, SUM(${PAID}) AS orders, SUM(${COUNTED}) AS checkouts,
        SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) - COALESCE(refunded_amount, 0) END) AS revenue FROM orders WHERE ${inR()} GROUP BY day`),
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
    all(`SELECT kind, MIN(subject) AS subject, ${MAIL_COUNTS}, MIN(sent_at) AS first, MAX(sent_at) AS last
      FROM email_log GROUP BY kind, CASE WHEN kind = 'forecast' OR kind IS NULL THEN subject END`).catch(() => []),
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
        (SELECT COUNT(*) FROM orders WHERE NOT (${REAL})) AS testOrders, (SELECT COUNT(*) FROM orders WHERE ${REAL} AND status = 'checkout' AND owner = 1) AS ownCheckouts, (SELECT MIN(created_at) FROM events WHERE medium = 'email') AS mailTagsFirst,
        (SELECT MIN(sent_at) FROM email_log) AS mailFirst, (SELECT COUNT(*) FROM subscribers WHERE source = 'account' AND signup_from IS NULL) AS signupsNoPage`).catch(() => [{}]),
    // Who reached merch, by the source of the visit it happened in.
    all(`SELECT COALESCE(v.ref, '') AS ref, COALESCE(v.src, '') AS src, COALESCE(v.medium, '') AS medium,
        COUNT(DISTINCT CASE WHEN ${T_SAW} THEN t.tab END) AS people, COUNT(DISTINCT CASE WHEN t.kind = 'buy' THEN t.tab END) AS buyers
      FROM events t LEFT JOIN events v ON ${ARRIVAL}
      WHERE t.tab IS NOT NULL AND (${T_SAW} OR t.kind = 'buy') AND ${between('t.created_at', r)} GROUP BY 1, 2, 3`),
    all(`SELECT path AS k, COUNT(*) AS n FROM events WHERE ${VISIT} AND ${inR()} GROUP BY k ORDER BY n DESC LIMIT 15`),
    // The page a visit started on, for people who then opened the shop itself.
    all(`SELECT COALESCE(v.path, '') AS k, COUNT(DISTINCT t.tab) AS n FROM events t LEFT JOIN events v ON ${ARRIVAL}
      WHERE t.tab IS NOT NULL AND t.kind = 'view' AND t.path LIKE '/shop%' AND ${between('t.created_at', r)} GROUP BY k ORDER BY n DESC LIMIT 10`),
    all(`SELECT src, medium, campaign, COUNT(*) AS n FROM events
      WHERE kind = 'view' AND entry = 1 AND campaign IS NOT NULL AND COALESCE(medium, '') <> 'email' AND ${inR()} GROUP BY 1, 2, 3 ORDER BY n DESC LIMIT 20`),
    all(`SELECT label AS k, COUNT(DISTINCT ${WHO}) AS n FROM events WHERE kind = 'signup' AND ${inR()} GROUP BY k`),
    // What each email campaign led to on the site (all time), from the tags on its links.
    all(`SELECT v.campaign AS k, COUNT(DISTINCT v.id) AS visits, COUNT(DISTINCT CASE WHEN ${T_SAW} THEN t.tab END) AS merch, COUNT(DISTINCT CASE WHEN t.kind = 'buy' THEN t.tab END) AS buyers
      FROM events v LEFT JOIN events t ON t.tab = v.tab AND t.id >= v.id
      WHERE v.kind = 'view' AND v.entry = 1 AND v.medium = 'email' AND v.campaign IS NOT NULL GROUP BY k`),
    all(`SELECT campaign AS k, SUM(${PAID}) AS orders, SUM(CASE WHEN ${PAID} THEN COALESCE(amount, 0) - COALESCE(refunded_amount, 0) END) AS revenue
      FROM orders WHERE medium = 'email' AND campaign IS NOT NULL GROUP BY k`),
    all('SELECT campaign AS k, link, clicks FROM email_link_clicks ORDER BY clicks DESC'),
    all('SELECT unsubscribed_from AS k, COUNT(*) AS n FROM subscribers WHERE unsubscribed_at IS NOT NULL AND unsubscribed_from IS NOT NULL GROUP BY k'),
    // Sent before opens and clicks were tracked (18 Dec): only the number sent is known.
    all(`SELECT SUM(launch_sent_at IS NOT NULL) AS launch, MIN(launch_sent_at) AS launchFirst, MAX(launch_sent_at) AS launchLast,
        SUM(card_email_sent_at IS NOT NULL) AS cards, MIN(card_email_sent_at) AS cardsFirst, MAX(card_email_sent_at) AS cardsLast FROM subscribers`),
  ]);
  return {
    range: r, cur, prev, merchEvents, shopViews, orders, entries, tapSources, pages,
    days: dayRows(r, { readingDays, eventDays, orderDays, signupDays }),
    animals, dayMasters, segTaps, listGrowth: listGrowth(r, listDays), list: list || {}, allTime: allTime || {},
    mails: campaigns(mails, { mailVisits, mailOrders, mailLinks, mailLeft, untracked: untracked || {} }), mailing: mailing || {}, emailMerch,
    accounts: accounts || {}, invites: invites || {}, health: health || {},
    shopSources, landings, reachedFrom, taggedLinks, signupSteps,
  };
}

// One entry per email campaign, newest first, with what it led to on the site.
function campaigns(rows, { mailVisits, mailOrders, mailLinks, mailLeft, untracked }) {
  const by = new Map();
  for (const m of rows) {
    const key = campaignKey(m.kind, m.subject) || `other-${m.subject}`;
    const c = by.get(key);
    if (!c) { by.set(key, { ...m, key }); continue; }
    for (const f of ['sent', 'delivered', 'opened', 'clicked', 'bounced', 'complained']) c[f] = (c[f] || 0) + (m[f] || 0);
    if (m.first < c.first) c.first = m.first;
    if (m.last > c.last) c.last = m.last;
  }
  for (const kind of ['launch', 'cards']) {
    if (untracked[kind] && !by.has(kind)) by.set(kind, { key: kind, kind, subject: null, sent: untracked[kind], first: untracked[`${kind}First`], last: untracked[`${kind}Last`], untracked: true });
  }
  const find = (list, k) => list.find((x) => x.k === k) || {};
  return [...by.values()].map((c) => {
    const v = find(mailVisits, c.key), o = find(mailOrders, c.key);
    return { ...c, visits: v.visits || 0, merch: v.merch || 0, buyers: v.buyers || 0, orders: o.orders || 0, revenue: o.revenue || 0,
      left: find(mailLeft, c.key).n || 0, links: mailLinks.filter((x) => x.k === c.key).map(({ link, clicks }) => ({ link, clicks })) };
  }).sort((a, b) => (a.last < b.last ? 1 : -1));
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
      orders: od[day]?.orders || 0, checkouts: od[day]?.checkouts || 0, revenue: od[day]?.revenue || 0,
      merchPeople: ev[day]?.merchPeople || 0, buyers: ev[day]?.buyers || 0, signups: sd[day]?.signups || 0, views: ev[day]?.views || 0,
    });
  }
  return out;
}
