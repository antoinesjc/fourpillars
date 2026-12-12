import test from 'node:test';
import assert from 'node:assert/strict';
import { buildEmail, SERIES } from '../src/email.js';
import { STEPS, dueQuery } from '../src/series.js';

const opts = (date) => ({ site: 'https://fourpillarsastro.com', unsub: 'https://fourpillarsastro.com/api/unsubscribe?token=abc', now: Date.UTC(...date) });

test('every series email builds with subject, html, text and unsubscribe link', () => {
  for (const kind of SERIES) {
    const e = buildEmail(kind, opts([2026, 11, 20]));
    assert.ok(e.subject.length > 10);
    assert.match(e.html, /^<!doctype html>/);
    assert.ok(e.html.includes('/api/unsubscribe?token=abc'));
    assert.ok(e.text.includes('/api/unsubscribe?token=abc'));
    assert.ok(!/undefined|NaN/.test(e.html + e.text), kind);
    assert.ok(e.html.length < 100_000, 'Gmail clips messages over ~102 KB');
  }
});

test('Fire Goat email lists all twelve animals', () => {
  const e = buildEmail('fireGoat', opts([2026, 11, 20]));
  for (const zh of '鼠牛虎兔龍蛇馬羊猴雞狗豬') assert.ok(e.html.includes(zh));
  assert.ok(e.html.includes('BEFORE 4 FEBRUARY'));
  assert.ok(buildEmail('fireGoat', opts([2027, 2, 1])).html.includes('FOR THE YEAR AHEAD'));
});

test('collection email drops the New Year order-by date once it has passed', () => {
  assert.ok(buildEmail('collection', opts([2027, 0, 10])).html.includes('ORDER BY 20 JANUARY'));
  const late = buildEmail('collection', opts([2027, 0, 25]));
  assert.ok(!late.html.includes('ORDER BY'));
  assert.ok(late.subject.includes('in time'));
  assert.ok(!buildEmail('collection', opts([2027, 1, 10])).subject.includes('in time'));
});

test('series steps: 7 then 14 days, test addresses excluded', () => {
  assert.deepEqual(STEPS.map((s) => s.after), ['-7 days', '-14 days']);
  for (const s of STEPS) {
    const q = dueQuery(s);
    assert.ok(q.includes("NOT LIKE '%@resend.dev'"));
    assert.ok(q.includes('unsubscribed_at IS NULL'));
  }
});
