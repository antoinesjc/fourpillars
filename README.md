# Four Pillars

Free BaZi (Four Pillars) chart and reading, with merch recommended from each chart.
Runs on Cloudflare Workers (static assets + a small API) with a D1 database.

- **No AI.** The chart is calculated in code and the reading is assembled from static text in `src/content.js`.
- **Revenue** comes from the Zodiac Collection: a tee, art print, mug or journal generated from each chart, paid through Stripe Checkout and printed to order by Printify.
- **Birth data is never stored.** D1 keeps emails, anonymous reading counts, page views and product clicks.

## How the chart is calculated

`src/bazi.js` uses [lunar-javascript](https://github.com/6tail/lunar-javascript) (MIT) for the
sexagenary pillars and solar terms, and adds two things most calculators skip:

1. **Year and month pillars change at the exact solar-term moment in absolute time.** The birth is
   converted to UTC using the birthplace's historical time zone rules (DST included), then compared
   with the solar terms.
2. **Day and hour pillars follow the birthplace's own clock**, or optionally its true solar time
   (longitude plus the equation of time).

Without a birthplace, the clock time is used as entered, and births close to a solar-term change are flagged.
The day changes at midnight (the 23:00 Rat hour keeps the same day pillar).

## Layout

| Path | What it is |
| --- | --- |
| `public/` | Static site: homepage (paper-cut design: `css/papercut.css`, art from `tools/papercut/`), `reading.html`, privacy, 404 |
| `public/data/places.tsv` | 133k birthplaces (GeoNames, CC BY 4.0) with time zone and longitude; rebuild with `node scripts/build-places.mjs` |
| `src/places.js` | Birthplace search (`/api/places`) and lookup |
| `src/index.js` | Worker: `/api/reading`, `/api/subscribe`, `/api/interest`, `/api/unsubscribe`, `/api/design/*`, `/api/checkout`, `/api/stripe/webhook` |
| `src/bazi.js` | Chart maths |
| `data/cwa-solar-terms.json` | Official solar-term times from Taiwan's Central Weather Administration (Open Government Data License v1.0), checked in `test/cwa.test.js` |
| `src/content.js`, `src/reading.js` | Interpretation text and how a reading is put together |
| `src/design/` | Zodiac Collection design: pixel animals, layout, print PNG and preview SVG |
| `src/shop/` | Products and prices (`catalog.js`), Stripe Checkout and webhook, Printify orders |
| `scripts/build-design-glyphs.py` | Rebuilds `src/design/glyphs.js` from the subset Noto Serif TC fonts |
| `src/stats.js`, `stats-data.js`, `stats-view.js`, `public/js/hit.js` | Private dashboard `/stats?key=<STATS_KEY>`, in tabs: Overview, Sales, Website, Emails (per campaign), Data. `hit.js` (on every page) sends anonymous page views and product clicks to `/api/hit` |
| `src/campaign.js` | Names each email campaign and tags its links, so visits and orders can be traced to it |
| `src/email.js` | Welcome email through Resend |
| `migrations/` | D1 schema |

## Develop

```sh
npm install
npm run db:migrate:local
npm run dev          # http://localhost:8787
npm test
```

## Before launch

0. **Preview.** Cloudflare dashboard → Workers & Pages → Create → Import a repository → `antoinesjc/fourpillars`.
   Deploy command: `npx wrangler d1 migrations apply fourpillars --remote && npx wrangler deploy`.
   The site appears at `fourpillars.<account>.workers.dev`. With `EMAIL_FROM` empty, no emails are sent.
1. **Resend.** `fourpillarsastro.com` is verified in the shared Resend account. Use an API key with
   *Sending access* for that domain only. `EMAIL_FROM` is `hello@fourpillarsastro.com`.
2. **D1.** `npm run db:migrate:remote` creates the tables in the `fourpillars` database.
3. **Deploy.** `wrangler.jsonc` routes fourpillarsastro.com and www.fourpillarsastro.com as custom domains.
   `npm run deploy` (or the Workers Builds deploy on `main`).
4. **Secret.** Cloudflare dashboard → Workers & Pages → fourpillars → Settings → Variables and Secrets →
   Add → type *Secret*, name `RESEND_API_KEY`. (Or `npx wrangler secret put RESEND_API_KEY`.)
   Never commit the key.
5. **Shop.** See *The Zodiac Collection* below.

## The Zodiac Collection

After a reading, the visitor picks a heavyweight tee (Comfort Colors 1717, ivory or black), an
art print (unframed matte poster, 12 × 16 or 16 × 20 in), a white 11 oz mug or a
hardcover journal (cream or black) and sees a live preview of their animal with
their eight characters and 年 月 日 時. No English is printed.

1. **Design.** A chart becomes a design code: the sexagenary index of each pillar, e.g. `4-55-13-43`
   (`x` for an unknown hour). `/api/design/print/v1/{product}/{colour}/{size}/{code}.png` returns the
   print-ready PNG, sized to the Printify print area (tee 3745 × 4248 at 250 dpi, posters at 300-360 dpi).
   It is rendered in the Worker in a few milliseconds and cached at the edge.
2. **Checkout.** `/api/checkout` creates a Stripe Checkout Session at the price in `src/shop/catalog.js`
   (free shipping, address collected for the countries the product ships to).
3. **Order.** On `checkout.session.completed`, `/api/stripe/webhook` creates a Printify order with the
   product built on the fly (blueprint, provider, variant and the PNG URL). With
   `PRINTIFY_SEND_TO_PRODUCTION` = `"false"` the order waits *On hold* in Printify for manual approval.
4. **Records.** D1 `orders` keeps the Stripe session, design code, product and status (no addresses).

### Setup

- **Printify API channel.** The shop that receives orders must use the API sales channel. In Printify:
  *My stores* → *Add new store* → *API*. Put its id in `PRINTIFY_SHOP_ID` in `wrangler.jsonc`.
- **Printify token.** Printify → *Account* → *Connections* → *Generate token* (scopes: orders read and
  write, shops read). Save as Worker Secret `PRINTIFY_API_TOKEN`.
- **Stripe.** Use test keys first. Dashboard (Test mode) → *Developers* → *API keys* → Secret key → Worker
  Secret `STRIPE_SECRET_KEY`. *Developers* → *Webhooks* → *Add endpoint*
  `https://fourpillarsastro.com/api/stripe/webhook`, events `checkout.session.completed` and
  `checkout.session.async_payment_succeeded` → its signing secret → Worker Secret `STRIPE_WEBHOOK_SECRET`.
- Until `STRIPE_SECRET_KEY` is set the button reads *Notify me* and counts interest in `merch_interest`.
- Test card: `4242 4242 4242 4242`, any future date, any CVC.

## Useful queries

```sh
npx wrangler d1 execute fourpillars --remote --command "SELECT product_id, COUNT(*) n FROM merch_interest GROUP BY 1 ORDER BY n DESC"
npx wrangler d1 execute fourpillars --remote --command "SELECT created_at, product, colour, size, status, printify_order_id, error FROM orders ORDER BY id DESC LIMIT 20"
npx wrangler d1 execute fourpillars --remote --command "SELECT animal, COUNT(*) FROM readings GROUP BY 1"
```
