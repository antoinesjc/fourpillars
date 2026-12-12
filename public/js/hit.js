// Anonymous page views and merch clicks for the owner's /stats page.
// No cookies, no identifiers, never the query string (it can hold a birth date).
const own = (h) => h === location.hostname;
let skip = navigator.webdriver;
try { skip ||= Boolean(localStorage.getItem('fp-owner')); } catch {}

function send(data) {
  if (skip) return;
  const body = JSON.stringify({ path: location.pathname, ...data });
  if (!(navigator.sendBeacon && navigator.sendBeacon('/api/hit', new Blob([body], { type: 'application/json' })))) {
    fetch('/api/hit', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  }
}

export function track(kind, label) { send({ kind, label }); }

let ref = '';
try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch {}
// A visit starts on a page reached from another site, a link in an app, or typed in.
send({ kind: 'view', entry: own(ref) ? 0 : 1, ref: own(ref) ? '' : ref.replace(/^(www|m|l|lm)\./, '') });
