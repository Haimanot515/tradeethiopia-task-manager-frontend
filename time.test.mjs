import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
const m = await import('data:text/javascript,' + encodeURIComponent(readFileSync('lib/time.js', 'utf8')));
test('Addis Ababa conversion round trip', () => {
  assert.equal(m.toInput('2026-12-10T21:30:00Z'), '2026-12-11T00:30');
  assert.equal(new Date(m.fromInput('2026-12-11T00:30')).toISOString(), '2026-12-10T21:30:00.000Z');
});
