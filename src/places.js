// Worldwide birthplace lookup. Data: public/data/places.tsv, built by scripts/build-places.mjs
// from GeoNames (CC BY 4.0). Loaded once per Worker isolate through the assets binding.

let cache = null;

export const normalize = (s) => String(s || '')
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function parsePlaces(text) {
  const [head, ...lines] = text.split('\n');
  const zones = head.split('|');
  const places = [];
  for (const line of lines) {
    if (!line) continue;
    const [label, lon, tz] = line.split('\t');
    places.push({ label, longitude: Number(lon), timeZone: zones[Number(tz)], key: normalize(label) });
  }
  return places; // already sorted by population, largest first
}

async function load(env) {
  if (!cache) {
    cache = env.ASSETS.fetch(new Request('https://assets.local/data/places.tsv'))
      .then((r) => { if (!r.ok) throw new Error(`places.tsv ${r.status}`); return r.text(); })
      .then(parsePlaces)
      .catch((e) => { cache = null; throw e; });
  }
  return cache;
}

/** Places whose label matches every word typed (each as a word prefix), most populous first. */
export function searchPlaces(places, query, limit = 8) {
  const tokens = normalize(query).split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const out = [];
  for (const p of places) {
    if (!p.key.startsWith(tokens[0])) continue;
    const words = p.key.split(' ');
    if (tokens.slice(1).every((t) => words.some((w) => w.startsWith(t)))) {
      out.push(p);
      if (out.length >= limit) break;
    }
  }
  return out;
}

export async function search(env, query, limit) {
  return searchPlaces(await load(env), query, limit);
}

/** Exact label match if there is one, otherwise the best search result. */
export async function resolvePlace(env, query) {
  const places = await load(env);
  const q = normalize(query);
  return places.find((p) => p.key === q) || searchPlaces(places, query, 1)[0] || null;
}
