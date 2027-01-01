// The page of each shop piece, /shop/<slug>. They all share public/product.html, filled in by js/shop.js;
// search engines and link previews read the HTML as it arrives, so the piece's own title, description,
// share picture and product data are written into it here.
import { LISTINGS, pageTitle, picks, designId, scenePhoto } from '../../public/js/listings.js';
import { fixedCatalog, resolveFixed, parseFixed, ANIMALS } from './fixed.js';
import { MADE, coloursOf } from './made.js';

const SITE = 'https://fourpillarsastro.com';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** What a listing's page says about itself, or null for an unknown slug. animal: the one in a shared link. */
export function pageInfo(slug, animal) {
  const l = LISTINGS.find((x) => x.slug === slug);
  if (!l) return null;
  const design = designId(l, picks(l) && ANIMALS.includes(animal) ? animal : null);
  const p = fixedCatalog().products[l.product];
  const d = parseFixed(design);
  const colour = l.colour || (MADE[l.product] ? coloursOf(MADE[l.product], d.made || d.animal || d.motif || d.kind)[0] : p.colours[0].id);
  // The lowest US price, the one the shop's cards show.
  const items = p.sizes.map((s) => resolveFixed({ design, product: l.product, colour, size: s.id })).filter(Boolean);
  const item = items.reduce((a, b) => (b.price < a.price ? b : a));
  return {
    title: pageTitle(l),
    name: l.title,
    description: `${item.description}${picks(l) ? ' Choose any of the twelve animals.' : ''} Printed to order, free shipping.`,
    text: item.description,
    url: `${SITE}/shop/${l.slug}`,
    image: SITE + scenePhoto(design, l.product, colour),
    price: (item.price / 100).toFixed(2),
  };
}

/** Writes one piece's details into public/product.html. */
export function fillPage(html, i) {
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product', name: i.name, description: i.text, image: [i.image], url: i.url, sku: i.url.split('/').pop(),
        brand: { '@type': 'Brand', name: 'Four Pillars' },
        offers: {
          '@type': 'Offer', url: i.url, price: i.price, priceCurrency: 'USD', availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition',
          // As on /shipping: made in 2 to 7 business days, then 2 to 5 in the United States.
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'USD' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'US' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 7, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 2, maxValue: 5, unitCode: 'DAY' },
            },
          },
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Shop', item: `${SITE}/shop` },
          { '@type': 'ListItem', position: 2, name: i.name, item: i.url },
        ],
      },
    ],
  };
  const head = `<title>${esc(i.title)}</title>
<meta name="description" content="${esc(i.description)}">
<link rel="canonical" href="${i.url}">
<meta property="og:type" content="product">
<meta property="og:site_name" content="Four Pillars">
<meta property="og:url" content="${i.url}">
<meta property="og:title" content="${esc(i.name)} · Four Pillars">
<meta property="og:description" content="${esc(i.description)}">
<meta property="og:image" content="${i.image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="1200">
<meta property="product:price:amount" content="${i.price}">
<meta property="product:price:currency" content="USD">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`;
  return html
    .replace(/<title>[\s\S]*?<meta property="og:description"[^>]*>/, () => head)
    .replace(/(<h1 [^>]*id="pd-title"[^>]*>)/, (m) => m + esc(i.name))
    .replace(/(<p [^>]*id="pd-desc"[^>]*>)/, (m) => m + esc(i.text));
}

export async function productPage(request, url, env) {
  const info = pageInfo(url.pathname.split('/').filter(Boolean)[1], url.searchParams.get('animal'));
  if (!info) return Response.redirect(new URL('/shop', url).href, 302);
  const page = await env.ASSETS.fetch(new Request(new URL('/product', url))); // without If-None-Match: the file is shared, the page is not
  if (!page.ok) return page;
  const headers = new Headers(page.headers);
  for (const h of ['etag', 'content-length', 'last-modified']) headers.delete(h);
  return new Response(request.method === 'HEAD' ? null : fillPage(await page.text(), info), { headers });
}
