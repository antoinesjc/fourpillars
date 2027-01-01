import './menu.js';
import './lit.js';
// Anonymous page views and merch clicks for the owner's /stats page.
// No cookies, no identifiers that outlive the tab, never the query string (it can hold a birth
// date). Only utm_source / utm_medium / utm_campaign are read from it, on the first page of a visit.
const own = (h) => h === location.hostname;
let skip = navigator.webdriver;
try { skip ||= Boolean(localStorage.getItem('fp-owner')); } catch {}

// Session storage dies with the tab: the tab id links a reading to the merch picked after it.
const store = (() => { try { return sessionStorage; } catch { return null; } })();
const get = (k) => { try { return store?.getItem(k) || ''; } catch { return ''; } };
const put = (k, v) => { try { store?.setItem(k, v); } catch {} };

let tab = get('fp-tab');
if (!/^[a-z0-9]{12}$/.test(tab)) {
  tab = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
  put('fp-tab', tab);
}

const clean = (s, n = 60) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, n);
let ref = '';
try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
const entry = !own(ref);
const p = new URLSearchParams(location.search);
const utm = { src: clean(p.get('utm_source')), medium: clean(p.get('utm_medium')), campaign: clean(p.get('utm_campaign'), 80) };
if (entry) {
  // A new visit (from another site, an app, or typed in): remember where it came from for this tab.
  put('fp-visit', JSON.stringify({ ref: ref.replace(/^(www|m|l|lm)\./, ''), ...utm }));
}
// The last page before the account page, so a sign-up can say where it started.
if (location.pathname !== '/account') put('fp-from', location.pathname);

/** What /api/checkout and /api/account/start get to attribute an order or sign-up. */
export function visit() {
  let v = {};
  try { v = JSON.parse(get('fp-visit') || '{}'); } catch {}
  return { tab, ref: v.ref || '', src: v.src || '', medium: v.medium || '', campaign: v.campaign || '', from: get('fp-from'), page: location.pathname, ...(skip ? { owner: 1 } : {}) };
}

function send(data) {
  if (skip) return;
  const body = JSON.stringify({ path: location.pathname, tab, ...data });
  if (!(navigator.sendBeacon && navigator.sendBeacon('/api/hit', new Blob([body], { type: 'application/json' })))) {
    fetch('/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  }
}

/** track('pick', 'chart-mug', { animal: 'goat', dm: '丁' }) */
export function track(kind, label, chart = {}) { send({ kind, label, animal: chart.animal, dm: chart.dm }); }

// Taps on a banner that leads to the shop (data-banner names it).
addEventListener('click', (ev) => {
  const b = ev.target.closest?.('[data-banner]');
  if (b) track('banner', b.dataset.banner);
});

// A visit starts on a page reached from another site, a link in an app, or typed in.
send({ kind: 'view', entry: entry ? 1 : 0, ref: entry ? ref.replace(/^(www|m|l|lm)\./, '') : '', ...(entry ? utm : {}) });

// Signed in (fp_in cookie, set with the account session): the menu says "my account".
if (/(?:^|;\s*)fp_in=1/.test(document.cookie)) {
  for (const a of document.querySelectorAll('a[data-account-link]')) a.textContent = a.dataset.signedIn || 'My account';
}
