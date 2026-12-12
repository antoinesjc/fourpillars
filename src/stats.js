// Private stats page (/stats?key=...): how many people made a free chart, and what they did next.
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

export async function gatherStats(env) {
  const all = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const [[totals], daily, animals, dayMasters, [signups], [orders]] = await Promise.all([
    all(`SELECT
        SUM(${PERSON}) AS people, COUNT(*) AS readings,
        SUM(${PERSON} AND ${DAY} = date('now', '${TZ}')) AS today,
        SUM(${PERSON} AND ${DAY} >= date('now', '${TZ}', '-6 days')) AS week,
        SUM(${PERSON} AND ${DAY} >= date('now', '${TZ}', '-29 days')) AS month,
        SUM(${PERSON} AND has_time = 1) AS withTime,
        MIN(${DAY}) AS since
      FROM readings`),
    all(`SELECT ${DAY} AS day, SUM(${PERSON}) AS people, COUNT(*) AS readings
      FROM readings WHERE ${DAY} >= date('now', '${TZ}', '-29 days') GROUP BY day ORDER BY day DESC`),
    all(`SELECT animal AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} GROUP BY k ORDER BY n DESC`),
    all(`SELECT day_master AS k, COUNT(*) AS n FROM readings WHERE ${PERSON} GROUP BY k ORDER BY n DESC`),
    all(`SELECT COUNT(*) AS n FROM subscribers WHERE source = 'reading'`),
    all(`SELECT COUNT(*) AS n FROM orders WHERE status <> 'checkout'`),
  ]);
  return { totals, daily, animals, dayMasters, signups: signups.n, orders: orders.n };
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');

function bars(rows, label) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return rows.map((r) => `<tr><td>${esc(label(r.k))}</td><td class="bar"><span style="width:${Math.round((r.n / max) * 100)}%"></span></td><td class="n">${r.n}</td></tr>`).join('');
}

export function renderStats({ totals, daily, animals, dayMasters, signups, orders }) {
  const t = totals || {};
  const people = t.people || 0;
  const pct = (n) => (people ? `${Math.round((n / people) * 100)}%` : '–');
  const tile = (n, label) => `<div class="tile"><b>${n ?? 0}</b><span>${label}</span></div>`;
  const days = daily.map((d) => `<tr><td>${esc(d.day)}</td><td class="n">${d.people}</td><td class="n muted">${d.readings}</td></tr>`).join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Stats · Four Pillars</title>
<style>
body{font:16px/1.5 system-ui,sans-serif;background:#F4EFE6;color:#22211F;margin:0;padding:24px}
main{max-width:720px;margin:auto}h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:32px 0 8px}
.muted{color:#7A746B}.tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-top:20px}
.tile{background:#fff;border-radius:10px;padding:14px}.tile b{display:block;font-size:30px}.tile span{color:#7A746B;font-size:14px}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:10px;overflow:hidden}
td,th{padding:6px 12px;text-align:left;border-bottom:1px solid #EEE7DC;font-size:15px}th{font-weight:600;color:#7A746B}
td:first-child{white-space:nowrap}.n{text-align:right;width:56px}.bar{width:50%}.bar span{display:block;height:10px;border-radius:5px;background:#A33A2C}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}@media(max-width:600px){.cols{grid-template-columns:1fr}}
</style></head><body><main>
<h1>Free chart requests</h1>
<p class="muted">Counted on the server each time someone gets a reading. A person = a new reading in a browser tab; recalculating or reloading in the same tab is not counted again. Your own browser is left out once you have opened this page. Days in Taiwan time${t.since ? `, since ${esc(t.since)}` : ''}.</p>
<div class="tiles">
${tile(t.today, 'today')}${tile(t.week, 'last 7 days')}${tile(t.month, 'last 30 days')}${tile(people, 'all time')}
</div>
<div class="tiles">
${tile(pct(t.withTime || 0), 'gave a birth time')}${tile(signups, `joined the letter from a reading (${pct(signups)})`)}${tile(orders, 'paid orders')}${tile(t.readings, 'readings incl. recalculations')}
</div>
<h2>Last 30 days</h2>
<table><tr><th>Day</th><th class="n">People</th><th class="n">All</th></tr>${days || '<tr><td colspan="3" class="muted">No readings yet.</td></tr>'}</table>
<div class="cols">
<div><h2>Zodiac animal</h2><table>${bars(animals, cap)}</table></div>
<div><h2>Day Master</h2><table>${bars(dayMasters, (k) => `${k} ${DM_NAMES[k] || ''}`)}</table></div>
</div>
</main>
<script>try{localStorage.setItem('fp-owner','1')}catch(e){}</script>
</body></html>`;
}
