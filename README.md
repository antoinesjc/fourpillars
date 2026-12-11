# Four Pillars

Free BaZi (Four Pillars) chart and reading, with merch recommended from each chart.
Runs on Cloudflare Workers (static assets + a small API) with a D1 database.

- **No AI.** The chart is calculated in code and the reading is assembled from static text in `src/content.js`.
- **Revenue** comes from Printify merch picked from the chart (`src/merch.js`).
- **Birth data is never stored.** D1 keeps emails, anonymous reading counts and "Notify me" clicks.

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
| `public/` | Static site: homepage (ported from the pixel design), `reading.html`, privacy, 404 |
| `public/data/places.tsv` | 133k birthplaces (GeoNames, CC BY 4.0) with time zone and longitude; rebuild with `node scripts/build-places.mjs` |
| `src/places.js` | Birthplace search (`/api/places`) and lookup |
| `src/index.js` | Worker: `/api/reading`, `/api/subscribe`, `/api/interest`, `/api/unsubscribe` |
| `src/bazi.js` | Chart maths |
| `src/content.js`, `src/reading.js` | Interpretation text and how a reading is put together |
| `src/merch.js` | Product lines and which ones each chart gets |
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
1. **Resend.** In the existing Resend account, add the domain `mail.fourpillarsastro.com`, add its DNS
   records in Cloudflare, and create an API key with *Sending access* for that domain only.
   Then set `EMAIL_FROM` in `wrangler.jsonc` to an address on that domain.
2. **D1.** `npm run db:migrate:remote` creates the tables in the `fourpillars` database.
3. **Deploy.** `wrangler.jsonc` routes fourpillarsastro.com and www.fourpillarsastro.com as custom domains.
   `npm run deploy` (or the Workers Builds deploy on `main`).
4. **Secret.** Cloudflare dashboard → Workers & Pages → fourpillars → Settings → Variables and Secrets →
   Add → type *Secret*, name `RESEND_API_KEY`. (Or `npx wrangler secret put RESEND_API_KEY`.)
   Never commit the key.
5. **Merch.** For each product line in `src/merch.js`, set `url` (it can use `{animal}`, `{stem}`,
   `{element}`, `{weak}`) and `price` once the Printify product is published. Until then cards show
   *Notify me* and clicks are counted in `merch_interest`.

## Useful queries

```sh
npx wrangler d1 execute fourpillars --remote --command "SELECT product_id, COUNT(*) n FROM merch_interest GROUP BY 1 ORDER BY n DESC"
npx wrangler d1 execute fourpillars --remote --command "SELECT animal, COUNT(*) FROM readings GROUP BY 1"
```
