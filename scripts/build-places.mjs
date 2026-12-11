// Builds public/data/places.tsv: every GeoNames place with 1,000+ people (all-the-cities, CC BY 4.0),
// with its IANA time zone (from coordinates, @photostructure/tz-lookup) and longitude.
// Run: node scripts/build-places.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const cities = require('all-the-cities');
const tzLookup = require('@photostructure/tz-lookup');
const regions = new Intl.DisplayNames(['en'], { type: 'region' });

const zones = [];
const zoneIndex = new Map();
const rows = new Map();
for (const c of cities) {
  const [lon, lat] = c.loc.coordinates;
  let tz;
  try { tz = tzLookup(lat, lon); } catch { continue; }
  try { new Intl.DateTimeFormat('en', { timeZone: tz }); } catch { continue; }
  if (!zoneIndex.has(tz)) { zoneIndex.set(tz, zones.length); zones.push(tz); }
  const country = regions.of(c.country) || c.country;
  const name = c.name.replace(/[\t\n|]/g, ' ');
  const key = `${name}|${c.adminCode}|${c.country}`;
  const prev = rows.get(key);
  if (prev && prev.population >= c.population) continue;
  rows.set(key, { name, admin: c.adminCode || '', country, population: c.population || 0, lon: lon.toFixed(2), tz: zoneIndex.get(tz) });
}

// Labels: "Mons, Belgium", or "Springfield, IL, United States" when the name repeats inside a country.
const counts = new Map();
for (const r of rows.values()) counts.set(`${r.name}|${r.country}`, (counts.get(`${r.name}|${r.country}`) || 0) + 1);
const sorted = [...rows.values()].sort((a, b) => b.population - a.population);
const lines = sorted.map((r) => {
  const label = counts.get(`${r.name}|${r.country}`) > 1 && r.admin ? `${r.name}, ${r.admin}, ${r.country}` : `${r.name}, ${r.country}`;
  return `${label}\t${r.lon}\t${r.tz}`;
});
// Drop exact duplicate labels (keep the most populous, which sorts first).
const seen = new Set();
const out = lines.filter((l) => { const k = l.split('\t')[0].toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
writeFileSync(new URL('../public/data/places.tsv', import.meta.url), `${zones.join('|')}\n${out.join('\n')}\n`);
console.log(`${out.length} places, ${zones.length} zones`);
