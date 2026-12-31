// Names of email campaigns, shared by the emails (utm_campaign on their links) and /stats.
// Every email kind is one campaign, except the Sunday forecast: each week is its own.

/** 'christmas', 'account-welcome', 'forecast-28-dec-3-jan' */
export function campaignKey(kind, subject = '') {
  const base = String(kind || '').toLowerCase();
  if (base !== 'forecast') return base;
  const week = /^Your week, ([^:]+):/.exec(String(subject || ''))?.[1];
  return week ? `forecast-${week.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : 'forecast';
}

/** Tag an email's links to our own pages, so visits and orders can be traced to the campaign. */
export function tagLinks(html, site, campaign) {
  if (!html || !site || !campaign) return html;
  const tags = `utm_source=email&amp;utm_medium=email&amp;utm_campaign=${encodeURIComponent(campaign)}`;
  return html.replace(/(<a\b[^>]*?\shref=")([^"]+)"/g, (all, pre, href) => {
    if (href !== site && !href.startsWith(`${site}/`)) return all;
    if (href.startsWith(`${site}/api/`) || href.includes('utm_source=')) return all;
    const [url, ...hash] = href.split('#');
    const base = url === site ? `${site}/` : url;
    return `${pre}${base}${base.includes('?') ? '&amp;' : '?'}${tags}${hash.length ? `#${hash.join('#')}` : ''}"`;
  });
}

/** Clicked link as stored: the page only, never the query string (it can hold a personal token). */
export function linkName(link, site = 'https://fourpillarsastro.com') {
  let u;
  try { u = new URL(link); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const host = u.hostname.replace(/^www\./, '');
  const own = host === new URL(site).hostname.replace(/^www\./, '');
  if (own && u.pathname.startsWith('/api/')) return /unsubscribe|stop-weekly/.test(u.pathname) ? 'unsubscribe' : null;
  if (own && u.pathname === '/go/merch') {
    const p = u.searchParams.get('p') || '';
    return `merch box: ${/^[a-z-]{1,30}$/.test(p) ? p : 'other'}`;
  }
  return `${own ? '' : host}${u.pathname}`.slice(0, 120);
}
