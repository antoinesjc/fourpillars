import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeChart } from '../src/bazi.js';
import { dayPillar, mondayOf, nextMonday, fmtWeek, readDay, weekForecast, teaser, previewWeek } from '../src/forecast.js';

const chart = computeChart({ date: '1994-06-21', time: '08:30', timeZone: 'Asia/Taipei' }); // 丙辰 戊寅 庚午 甲戌

test('day pillars of a known week', () => {
  assert.deepEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-18', '2026-12-20'].map(dayPillar), ['壬戌', '癸亥', '甲子', '丙寅', '戊辰']);
});

test('week dates', () => {
  assert.equal(mondayOf('2026-12-13'), '2026-12-07'); // Sunday belongs to the week before
  assert.equal(mondayOf('2026-12-14'), '2026-12-14');
  assert.equal(nextMonday('2026-12-13'), '2026-12-14');
  assert.equal(fmtWeek('2026-12-14'), '14–20 Dec');
  assert.equal(fmtWeek('2026-12-28'), '28 Dec–3 Jan');
});

test('clash, combination and the fire triangle are found', () => {
  const wed = readDay(chart, '2026-12-16'); // 甲子: Rat clashes the month Horse
  assert.ok(wed.tags.includes('沖'));
  assert.equal(wed.tenGod, '七殺');
  assert.equal(wed.rating, 1);
  const tue = readDay(chart, '2026-12-15'); // 癸亥: Pig combines with the day Tiger, 癸 combines with 戊
  assert.ok(tue.tags.includes('六合'));
  const fri = readDay(chart, '2026-12-18'); // 丙寅 completes 寅午戌
  assert.ok(fri.tags.includes('三合'));
});

test('week summary and teaser', () => {
  const f = weekForecast(chart, '2026-12-14');
  assert.equal(f.days.length, 7);
  assert.equal(f.days[0].dow, 'MON');
  assert.equal(f.best.date, '2026-12-15');
  assert.equal(f.easy.date, '2026-12-16');
  assert.match(f.intro, /戊 Yang Earth/);
  const t = teaser(f);
  assert.equal(t.days[0].notes, undefined);
  assert.equal(t.best.date, f.best.date);
});

test('works without a birth time', () => {
  const c = computeChart({ date: '1990-01-01' });
  const f = weekForecast(c, '2026-12-14');
  assert.equal(f.days.length, 7);
  for (const d of f.days) assert.ok(d.rating >= 1 && d.rating <= 4);
});

test('the preview on a free reading shows one day and never gives away the best or go-easy day', () => {
  const chart = computeChart({ date: '1994-06-21', time: '08:30', timeZone: 'Asia/Taipei' });
  const week = weekForecast(chart, '2026-12-28');
  const p = previewWeek(week, '2026-12-30');
  assert.equal(p.open.date, '2026-12-30');
  assert.equal(p.open.today, true);
  assert.deepEqual(Object.keys(p).sort(), ['days', 'intro', 'label', 'open']);
  for (const d of p.days) assert.deepEqual(Object.keys(d).sort(), ['date', 'dow', 'pillar']);
  const next = previewWeek(week, '2026-12-27'); // Sunday: the week shown is the next one
  assert.equal(next.open.date, '2026-12-28');
  assert.equal(next.open.today, false);
});
