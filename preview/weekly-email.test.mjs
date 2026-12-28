import test from 'node:test';
import assert from 'node:assert/strict';
import { weekFromHash, weekName, clockName } from './weekly-email.js';
import { activityMatches, categories, totals } from './model.js';

test('the link in the weekly email opens a real Monday to Sunday only', () => {
  assert.deepEqual(weekFromHash('week-2026-12-14'), { from: '2026-12-14', to: '2026-12-20' });
  assert.deepEqual(weekFromHash('week-2026-12-28'), { from: '2026-12-28', to: '2027-01-03' });
  for (const hash of ['', 'activity', 'week-', 'week-2026-12-15', 'week-2026-02-30', 'week-2026-13-01', 'week-2026-12-14x', 'xweek-2026-12-14']) assert.equal(weekFromHash(hash), null, hash);
});
test('weeks and time zones read naturally', () => {
  assert.equal(weekName(weekFromHash('week-2026-12-14')), 'Dec 14–20, 2026');
  assert.equal(weekName(weekFromHash('week-2026-11-30')), 'Nov 30 – Dec 6, 2026');
  assert.equal(weekName(weekFromHash('week-2026-12-28')), 'Dec 28 – Jan 3, 2027');
  assert.equal(clockName('America/Los_Angeles'), 'Los Angeles time');
});
test('a week in Activity counts what the weekly email counts', () => {
  const food = categories.find(c => !c.income && !c.transfer).id;
  const row = (id, date, cents, extra = {}) => ({ id, date, cents, merchant: id, category: food, income: false, ...extra });
  const rows = [
    row('before', '2026-11-29', 100), row('monday', '2026-11-30', 1000), row('sunday', '2026-12-06', 2000), row('after', '2026-12-07', 100),
    row('refund', '2026-12-02', 500, { income: true }), row('hidden', '2026-12-03', 700, { trendExcluded: true }),
    row('transfer', '2026-12-03', 900, { transfer: true }), row('excluded', '2026-12-03', 900, { excluded: true }), row('deleted', '2026-12-03', 900, { deleted: true }),
  ];
  const state = { month: '2026-12', category: '', type: 'spending', query: '', allDates: false, visit: { source: 'home', week: weekFromHash('week-2026-11-30'), includeHidden: false } };
  const { matches, hidden } = activityMatches(rows, state);
  assert.deepEqual(matches.map(tx => tx.id), ['sunday', 'refund', 'monday']);
  assert.equal(totals(matches).spending, 2500);
  assert.equal(hidden, 1);
  assert.equal(activityMatches(rows, { ...state, allDates: true }).matches.length, 5);
});
