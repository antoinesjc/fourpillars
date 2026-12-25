// GET /api/card/dm/<design code>.png    the Day Master story card for a chart (signed-in accounts;
//                                        ?preview=1 gives anyone a half-size preview;
//                                        ?style=landscape|chart|tarot|poster, tarot by default;
//                                        ?look=paper|pixel, pixel by default)
// GET /api/card/week.png?w=YYYY-MM-DD    an account's weekly card (session, or ?t=<email token> from
//                                        the Sunday email, where no cookie is sent; ?look= as above)
// Add &download=1 to get it as a file download.
// GET /api/card/print/v<CARD_VERSION>/<print>/<design code>.png   the print file Printify downloads
//                                        (public; ?preview=1 gives a small version for the page;
//                                        a code that starts with p is the paper-cut card)
// GET /api/card/prints                   the prints on offer, with prices

import { dayMasterCard, weekCard, tarotPrint, CARD_VERSION, CARD_STYLES, CARD_LOOKS } from './cards.js';
import { CARD_PRINTS, publicCardPrints } from './print.js';
import { paperTarotPrint } from './paper-print.js';
import { currentAccount, chartOf, currentWeek } from '../account.js';
import { weekForecast, mondayOf } from '../forecast.js';
import { STEMS, BRANCHES } from '../bazi.js';
import { DAY_MASTERS } from '../content.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});

/** [year, month, day, hour] from a design code ("12-40-2-x"); null if invalid or no day pillar. */
export function codePillars(code) {
  const m = /^(\d{1,2})-(\d{1,2})-(\d{1,2})-(\d{1,2}|x)$/.exec(code || '');
  if (!m) return null;
  const idx = m.slice(1).map((v) => (v === 'x' ? null : Number(v)));
  if (idx.some((v) => v !== null && v > 59) || idx.slice(0, 3).includes(null)) return null;
  return idx.map((v) => (v === null ? null : { stem: STEMS[v % 10], branch: BRANCHES[v % 12] }));
}

/** Where Printify downloads the print file for an order. */
export const cardPrintUrl = (env, print, code) => `${env.SITE_URL.replace(/\/$/, '')}/api/card/print/v${CARD_VERSION}/${print}/${code}.png`;

const slug = (stem) => DAY_MASTERS[stem].name.toLowerCase().replace(/\s+/g, '-');

// Cards never change for a given key, so the edge keeps each one. Access is checked before this.
async function serve(ctx, key, make, { download, filename, shared }) {
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(`https://cards.fourpillarsastro.com/${key}`);
  let body = null;
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) body = await hit.arrayBuffer();
  }
  if (!body) {
    body = (await make()).png();
    if (cache) ctx.waitUntil(cache.put(cacheKey, new Response(body.slice(), { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=2592000' } })));
  }
  const headers = { 'content-type': 'image/png', 'cache-control': shared === 'immutable' ? 'public, max-age=31536000, immutable' : shared ? 'public, max-age=86400' : 'private, max-age=3600' };
  if (download) headers['content-disposition'] = `attachment; filename="${filename}"`;
  return new Response(body, { headers });
}

export async function cardRoutes(request, url, env, ctx) {
  if (request.method !== 'GET') return json({ error: 'Not found' }, 404);
  const download = url.searchParams.get('download') === '1';

  const dm = /^\/api\/card\/dm\/([\dx-]+)\.png$/.exec(url.pathname);
  if (dm) {
    const pillars = codePillars(dm[1]);
    if (!pillars) return json({ error: 'Unknown chart.' }, 404);
    const preview = url.searchParams.get('preview') === '1';
    const style = CARD_STYLES.includes(url.searchParams.get('style')) ? url.searchParams.get('style') : 'tarot';
    const look = CARD_LOOKS.includes(url.searchParams.get('look')) ? url.searchParams.get('look') : 'pixel';
    if (!preview && !(await currentAccount(request, env))) {
      return json({ error: 'Create a free account or log in to download and share your card.' }, 401);
    }
    return serve(ctx, `dm/v${CARD_VERSION}/${look}-${style}/${dm[1]}${preview ? '/preview' : ''}`, async () => {
      const r = await dayMasterCard({ pillars, style, look });
      if (!preview) return r;
      return look === 'paper' ? r.smoothHalf() : r.half();
    }, { download, filename: `four-pillars-${slug(pillars[2].stem)}-${look === 'paper' ? 'paper-cut-' : ''}${style}.png`, shared: preview });
  }

  if (url.pathname === '/api/card/prints') {
    return new Response(JSON.stringify({ prints: publicCardPrints() }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
  }

  const pr = /^\/api\/card\/print\/v(\d+)\/(\w+)\/(p?[\dx-]+)\.png$/.exec(url.pathname);
  if (pr) {
    const paper = pr[3][0] === 'p'; // the paper-cut card
    const pillars = codePillars(pr[3].replace(/^p/, ''));
    const p = CARD_PRINTS[pr[2]];
    if (!pillars || !p) return json({ error: 'Unknown print.' }, 404);
    const preview = url.searchParams.get('preview') === '1';
    // Older version numbers still resolve (an order placed just before a redesign), drawn as now.
    return serve(ctx, `print/v${CARD_VERSION}/${pr[2]}/${pr[3]}${preview ? '/preview' : ''}`, async () => (paper ? paperTarotPrint(pillars, p.page, preview) : preview ? (await tarotPrint(pillars, { w: p.page.w, h: p.page.h, k: 1 })).half() : tarotPrint(pillars, p.page)), {
      download, filename: `four-pillars-${slug(pillars[2].stem)}-${pr[2]}.png`, shared: preview ? true : 'immutable',
    });
  }

  if (url.pathname === '/api/card/week.png') {
    const token = url.searchParams.get('t');
    let acc = null;
    if (token && /^[a-f0-9]{32}$/.test(token) && env.DB) acc = await env.DB.prepare('SELECT * FROM accounts WHERE email_token = ?').bind(token).first();
    else acc = await currentAccount(request, env);
    if (!acc) return json({ error: 'Sign in to see your weekly card.' }, 401);
    const chart = chartOf(acc);
    if (!chart) return json({ error: 'Add your birth details first.' }, 400);
    const w = url.searchParams.get('w');
    const monday = w && /^\d{4}-\d{2}-\d{2}$/.test(w) && mondayOf(w) === w ? w : currentWeek(acc);
    const look = url.searchParams.get('look') === 'paper' ? 'paper' : 'pixel';
    return serve(ctx, `week/v${CARD_VERSION}/${look}/${acc.id}/${acc.design_code || 'x'}/${monday}`, () => weekCard({
      stem: chart.dayMaster.stem, forecast: weekForecast(chart, monday), look,
    }), { download, filename: `four-pillars-week-${monday}.png`, shared: false });
  }
  return json({ error: 'Not found' }, 404);
}
