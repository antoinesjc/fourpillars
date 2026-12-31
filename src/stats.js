// Private dashboard (/stats?key=...), in tabs: Overview, Sales, Website, Emails, Data.
// Protected by the STATS_KEY secret; without it the page does not exist.
//
//   /stats?key=K&tab=overview|sales|website|emails|data&range=today|7d|30d|all|custom[&from=YYYY-MM-DD&to=YYYY-MM-DD]
//
// Queries: stats-data.js. Page: stats-view.js.
import { gatherStats, parseRange } from './stats-data.js';
import { renderStats } from './stats-view.js';

export { gatherStats, parseRange, classify, orderKey, orderChart, productName, NOISE, FIRST_DAY, MAILING_KINDS } from './stats-data.js';
export { renderStats, mailRates } from './stats-view.js';

export function keyMatches(given, expected) {
  if (!expected || typeof given !== 'string' || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function stats(url, env) {
  const q = url.searchParams;
  if (!keyMatches(q.get('key'), env.STATS_KEY)) {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  }
  return new Response(renderStats(await gatherStats(env, parseRange(q)), { key: q.get('key'), tab: q.get('tab') }), {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex, nofollow',
      'referrer-policy': 'no-referrer',
    },
  });
}
