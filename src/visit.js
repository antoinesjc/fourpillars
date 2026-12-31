// Where a visit came from, as sent by public/js/hit.js visit(): validated, never trusted.
// tab = random per-tab id (sessionStorage), ref = referring host, src/medium/campaign = utm_* tags,
// from = last page before the account form, page = the page making the request.
const TAB = /^[a-z0-9]{12}$/;
const HOST = /^[a-z0-9.-]{1,80}$/;
const TAG = /^[a-z0-9._-]{1,80}$/;
const PATH = /^\/[\w\-/.]{0,100}$/;

export function cleanVisit(v) {
  const o = v && typeof v === 'object' ? v : {};
  const pick = (val, re) => (typeof val === 'string' && re.test(val.toLowerCase()) ? val.toLowerCase() : null);
  return {
    tab: typeof o.tab === 'string' && TAB.test(o.tab) ? o.tab : null,
    ref: pick(o.ref, HOST),
    src: pick(o.src, TAG),
    medium: pick(o.medium, TAG),
    campaign: pick(o.campaign, TAG),
    from: typeof o.from === 'string' && PATH.test(o.from) ? o.from : null,
    owner: o.owner === 1 ? 1 : 0, // our own browser: left out of the sales funnel unless paid
    page: typeof o.page === 'string' && PATH.test(o.page) ? o.page : null,
  };
}
