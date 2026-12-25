import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayMasterCard, weekCard, CARD_TEXT, CARD_STYLES, CARD_LOOKS } from '../src/card/cards.js';
import { codePillars } from '../src/card/routes.js';
import { computeChart, STEMS } from '../src/bazi.js';
import { weekForecast } from '../src/forecast.js';

const size = (png) => { const dv = new DataView(png.buffer, png.byteOffset); return [dv.getUint32(16), dv.getUint32(20)]; };
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];

test('design codes give the four pillars, and need a day pillar', () => {
  const p = codePillars('9-53-2-x');
  assert.equal(p.length, 4);
  assert.deepEqual(p[2], { stem: '丙', branch: '寅' });
  assert.equal(p[3], null);
  assert.equal(codePillars('9-53-x-1'), null);
  assert.equal(codePillars('9-60-2-1'), null);
  assert.equal(codePillars('nope'), null);
});

test('every Day Master has card text, and a 1080 x 1920 PNG card in each design and look', async () => {
  for (const [i, stem] of STEMS.entries()) {
    assert.ok(CARD_TEXT[stem], stem);
    const pillars = [{ stem: '癸', branch: '酉' }, { stem: '丁', branch: '巳' }, { stem, branch: '子丑寅卯辰巳午未申酉戌亥'[i] }, i % 2 ? null : { stem: '丁', branch: '巳' }];
    for (const [style, look] of CARD_STYLES.flatMap((s) => CARD_LOOKS.map((l) => [s, l]))) {
      const r = await dayMasterCard({ pillars, style, look });
      assert.ok(r.pal.length <= 256, `${stem} ${style} ${look}`);
      const png = r.png();
      assert.deepEqual([...png.slice(0, 8)], PNG);
      assert.deepEqual(size(png), [1080, 1920]);
      assert.deepEqual(size((look === 'paper' ? r.smoothHalf() : r.half()).png()), [540, 960]);
    }
  }
});

test('the weekly card renders from a forecast', async () => {
  const chart = computeChart({ date: '1993-06-04', time: '09:15', timeZone: 'Asia/Taipei' });
  for (const look of CARD_LOOKS) {
    const r = await weekCard({ stem: chart.dayMaster.stem, forecast: weekForecast(chart, '2026-12-21'), look });
    assert.ok(r.pal.length <= 256);
    assert.deepEqual(size(r.png()), [1080, 1920]);
  }
});

test('the page script asks for the current card version', async () => {
  const { readFileSync } = await import('node:fs');
  const { CARD_VERSION } = await import('../src/card/cards.js');
  const m = readFileSync(new URL('../public/js/share-card.js', import.meta.url), 'utf8').match(/export const CARD_V = (\d+);/);
  assert.equal(Number(m[1]), CARD_VERSION);
});
