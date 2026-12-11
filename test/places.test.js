import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePlaces, searchPlaces } from '../src/places.js';

const places = parsePlaces(readFileSync(new URL('../public/data/places.tsv', import.meta.url), 'utf8'));

test('finds small towns worldwide, however they are typed', () => {
  for (const q of ['Mons', 'mons belgium', 'Mons (Belgium)', 'Mons, Belgium']) {
    const [top] = searchPlaces(places, q, 1);
    assert.equal(top.label, 'Mons, Belgium', q);
    assert.equal(top.timeZone, 'Europe/Brussels');
  }
  assert.equal(searchPlaces(places, 'taipei', 1)[0].timeZone, 'Asia/Taipei');
  assert.equal(searchPlaces(places, 'sao paulo', 1)[0].label, 'São Paulo, Brazil');
  assert.equal(searchPlaces(places, 'Hualien', 1)[0].timeZone, 'Asia/Taipei');
  assert.equal(searchPlaces(places, 'Liège', 1)[0].timeZone, 'Europe/Brussels');
  assert.ok(places.length > 100000);
});

test('every place has a valid time zone and longitude', () => {
  const zones = new Set(places.map((p) => p.timeZone));
  for (const z of zones) new Intl.DateTimeFormat('en', { timeZone: z });
  assert.ok(places.every((p) => Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180));
});
