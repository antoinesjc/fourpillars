// Cross-check against Taiwan's official solar-term times (交通部中央氣象署, Central Weather
// Administration; Open Government Data License v1.0). See data/cwa-solar-terms.json.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import lunar from 'lunar-javascript';
import { computeChart } from '../src/bazi.js';

const { Solar } = lunar;
const CWA = JSON.parse(fs.readFileSync(new URL('../data/cwa-solar-terms.json', import.meta.url)));
// lunar-javascript uses simplified names; the CWA tables use traditional ones.
const SIMPLIFIED = { 驚蟄: '惊蛰', 穀雨: '谷雨', 小滿: '小满', 芒種: '芒种', 處暑: '处暑' };
// The 12 "jie" terms start a new month pillar (立春 also starts the year pillar).
const JIE = ['小寒', '立春', '驚蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪'];

const entries = Object.values(CWA.years).flat();
const parse = (s) => s.match(/\d+/g).map(Number);
const pad = (n) => String(n).padStart(2, '0');

test('every official CWA solar-term time matches lunar-javascript to the minute', () => {
  assert.ok(entries.length >= 144);
  for (const [term, at] of entries) {
    const [y, m, d, h, mi] = parse(at);
    const table = Solar.fromYmd(y, m, 15).getLunar().getJieQiTable();
    const names = [term, SIMPLIFIED[term], term === '冬至' ? 'DONG_ZHI' : null, term === '小寒' ? 'XIAO_HAN' : null];
    const s = Object.entries(table).find(([k, v]) => names.includes(k) && v.getYear() === y && v.getMonth() === m)?.[1];
    assert.ok(s, `${term} ${at} not found`);
    const ours = Date.UTC(s.getYear(), s.getMonth() - 1, s.getDay(), s.getHour(), s.getMinute(), s.getSecond());
    const theirs = Date.UTC(y, m - 1, d, h, mi);
    // CWA publishes whole minutes, so the true moment lies within the minute it names.
    assert.ok(ours - theirs >= -60000 && ours - theirs < 120000, `${term} ${at}: lunar-javascript says ${s.toYmdHms()}`);
  }
});

test('month pillar changes at the official CWA minute for a birth in Taipei', () => {
  for (const [term, at] of entries) {
    if (!JIE.includes(term)) continue;
    const [y, m, d, h, mi] = parse(at);
    const t = Date.UTC(y, m - 1, d, h, mi);
    const chart = (ms) => {
      const x = new Date(ms);
      return computeChart({
        date: `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`,
        time: `${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}`,
        timeZone: 'Asia/Taipei',
      }).pillars;
    };
    const before = chart(t - 60000);
    const after = chart(t + 60000);
    assert.notEqual(before.month.ganZhi, after.month.ganZhi, `${term} ${at}`);
    if (term === '立春') assert.notEqual(before.year.ganZhi, after.year.ganZhi, `${term} ${at}`);
    else assert.equal(before.year.ganZhi, after.year.ganZhi, `${term} ${at}`);
  }
});
