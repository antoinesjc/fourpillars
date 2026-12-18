import { test } from 'node:test';
import assert from 'node:assert/strict';
import lunar from 'lunar-javascript';
import { computeChart, tenGod, localToUtc, ChartInputError } from '../src/bazi.js';

const { Solar } = lunar;
// lunar-javascript names Ten Gods in simplified characters; the site uses traditional.
const T = { 财: '財', 杀: '殺', 伤: '傷' };
const trad = (s) => s.replace(/[财杀伤]/g, (ch) => T[ch]);

test('matches lunar-javascript pillars when no birthplace is given', () => {
  for (let i = 0; i < 400; i++) {
    const t = Date.UTC(1930, 0, 1) + Math.floor(Math.random() * 90 * 365.25 * 86400000);
    const dt = new Date(t);
    const [y, m, d, h, mi] = [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), dt.getUTCHours(), dt.getUTCMinutes()];
    const ec = Solar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar();
    const c = computeChart({ date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, time: `${h}:${String(mi).padStart(2, '0')}` });
    assert.deepEqual(
      [c.pillars.year.ganZhi, c.pillars.month.ganZhi, c.pillars.day.ganZhi, c.pillars.hour.ganZhi],
      [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()],
    );
    assert.equal(c.pillars.year.stemTenGod, trad(ec.getYearShiShenGan()));
    assert.equal(c.pillars.month.stemTenGod, trad(ec.getMonthShiShenGan()));
    assert.equal(c.pillars.hour.stemTenGod, trad(ec.getTimeShiShenGan()));
    // Same hidden stems and Ten Gods (巳's residual order differs between sources, so compare as sets).
    const pairs = (stems, gods) => stems.map((s, k) => s + gods[k]).sort();
    assert.deepEqual(
      pairs(c.pillars.month.hiddenStems.map((x) => x.stem), c.pillars.month.hiddenStems.map((x) => x.tenGod)),
      pairs(ec.getMonthHideGan(), ec.getMonthShiShenZhi().map(trad)),
    );
  }
});

test('known chart: 1994-03-12 07:45 Taipei', () => {
  const c = computeChart({ date: '1994-03-12', time: '07:45', timeZone: 'Asia/Taipei', longitude: 121.56 });
  assert.equal(c.pillars.year.ganZhi, '甲戌');
  assert.equal(c.pillars.month.ganZhi, '丁卯');
  assert.equal(c.pillars.day.ganZhi, '丁酉');
  assert.equal(c.pillars.hour.ganZhi, '甲辰');
  assert.equal(c.animal, 'dog');
  assert.equal(c.dayMaster.element, 'fire');
  assert.equal(c.elements.total, 8);
});

test('year pillar switches at the exact 立春 moment, in absolute time', () => {
  // 立春 1994: 1994-02-04 09:30:56 UTC+8 = 01:30:56 UTC.
  const before = computeChart({ date: '1994-02-04', time: '01:30', timeZone: 'UTC' });
  const after = computeChart({ date: '1994-02-04', time: '01:32', timeZone: 'UTC' });
  assert.equal(before.pillars.year.ganZhi, '癸酉');
  assert.equal(after.pillars.year.ganZhi, '甲戌');
  // Same wall time in New York is 13 hours later in absolute terms, so it is already the new year.
  const ny = computeChart({ date: '1994-02-03', time: '21:00', timeZone: 'America/New_York' });
  assert.equal(ny.pillars.year.ganZhi, '甲戌');
  // ...but the day pillar still follows the New York calendar date.
  const ref = Solar.fromYmdHms(1994, 2, 3, 21, 0, 0).getLunar().getEightChar();
  assert.equal(ny.pillars.day.ganZhi, ref.getDay());
});

test('time zones use historical rules (Taiwan DST 1974)', () => {
  // Taiwan observed DST (UTC+9) in summer 1974.
  const utc = localToUtc({ y: 1974, m: 7, d: 1, h: 12, mi: 0 }, 'Asia/Taipei');
  assert.equal(new Date(utc).toISOString(), '1974-07-01T03:00:00.000Z');
});

test('true solar time shifts the hour pillar for western Chinese cities', () => {
  // Urumqi runs on Beijing time but sits at 87.6°E: true solar noon is ~2h10m later.
  const clock = computeChart({ date: '2000-06-15', time: '12:30', timeZone: 'Asia/Shanghai', longitude: 87.6 });
  const solar = computeChart({ date: '2000-06-15', time: '12:30', timeZone: 'Asia/Shanghai', longitude: 87.6, trueSolarTime: true });
  assert.equal(clock.pillars.hour.branch, '午');
  assert.equal(solar.pillars.hour.branch, '巳');
  assert.match(solar.input.solarTime, /^2000-06-15 10:/);
});

test('missing hour gives three pillars and six characters', () => {
  const c = computeChart({ date: '1988-08-08' });
  assert.equal(c.pillars.hour, null);
  assert.equal(c.elements.total, 6);
  assert.equal(c.animal, 'dragon');
});

test('flags a birth on a solar-term day when the hour is unknown', () => {
  const c = computeChart({ date: '1994-02-04' });
  assert.ok(c.notes.length > 0);
});

test('rejects bad input', () => {
  assert.throws(() => computeChart({ date: '1994-02-30' }), ChartInputError);
  assert.throws(() => computeChart({ date: 'yesterday' }), ChartInputError);
  assert.throws(() => computeChart({ date: '1994-02-03', time: '25:00' }), ChartInputError);
  assert.throws(() => computeChart({ date: '1994-02-03', timeZone: 'Mars/Olympus' }), ChartInputError);
});

test('ten gods table', () => {
  assert.equal(tenGod('甲', '甲'), '比肩');
  assert.equal(tenGod('甲', '乙'), '劫財');
  assert.equal(tenGod('甲', '丙'), '食神');
  assert.equal(tenGod('甲', '戊'), '偏財');
  assert.equal(tenGod('甲', '庚'), '七殺');
  assert.equal(tenGod('甲', '辛'), '正官');
  assert.equal(tenGod('甲', '壬'), '偏印');
  assert.equal(tenGod('甲', '癸'), '正印');
});
