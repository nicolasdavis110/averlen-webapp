import test from 'node:test';
import assert from 'node:assert/strict';
import { monthReport, reportMonth, reportCardMonth, LIMITS } from './report.js';
import { trendsComparison, wellRecorded, forMonth, addMonths } from './model.js';
import { readFileSync } from 'node:fs';

const today = new Date(2026, 11, 26, 12), month = '2026-11';
let next = 0;
const tx = (date, merchant, cents, category = 'groceries', extra = {}) => ({ id: `t${next++}`, date, merchant, cents, category, income: false, transfer: false, ...extra });
/** A steady household: the same everyday spending each month through December. */
function steady(count = 12) {
  const rows = [];
  for (let offset = -1; offset < count; offset++) {
    const m = addMonths(month, -offset);
    rows.push(tx(`${m}-01`, 'Whole Foods Market', 20000 + (offset % 3) * 300), tx(`${m}-15`, 'Trader Joes', 15100 + (offset % 2) * 200),
      tx(`${m}-09`, 'Chipotle', 6000 + (offset % 4) * 90, 'restaurants'), tx(`${m}-25`, 'Local Bistro', 9010 + (offset % 5) * 70, 'restaurants'));
  }
  return rows;
}
const run = (rows, options) => monthReport(rows, month, today, options);
const kinds = report => report.findings.map(item => item.kind);
const only = (report, kind) => report.findings.filter(item => item.kind === kind);

test('a quiet month says so, with no findings', () => {
  const report = run(steady());
  assert.deepEqual(report.findings, []);
  assert.equal(report.headline.direction, 'flat');
  assert.equal(report.incomplete, false);
});
test('the comparison is the same Usual figure as Trends', () => {
  const rows = [...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping')];
  const report = run(rows), trends = trendsComparison(rows, month, today);
  assert.equal(report.comparison.usual, true);
  assert.equal(report.comparison.delta, trends.totalDelta);
  assert.equal(report.comparison.reference, trends.reference);
});
test('two new stores sharing a first word are listed apart', () => {
  const report = run([...steady(), tx('2026-11-10', 'The Home Depot #2207', 40000, 'shopping'), tx('2026-11-15', 'Home Chef', 30000, 'shopping')]);
  assert.deepEqual(report.findings.map(item => [item.kind, item.merchant, item.cents]), [['oneTime', 'The Home Depot #2207', 40000], ['firstTime', 'Home Chef', 30000]]);
});
test('Trends leaves out the same partly recorded months as the report', () => {
  const later = steady().filter(row => row.date >= '2026-05-01');
  const partial = [tx('2026-04-20', 'Trader Joes', 9000), ...later];
  const sparse = steady().filter(row => row.date.slice(0, 7) !== '2026-08' || row.date.endsWith('-01'));
  for (const rows of [partial, sparse]) {
    const report = run(rows), trends = trendsComparison(rows, month, today, { baseline: wellRecorded(forMonth(rows, month)) });
    assert.equal(report.comparison.usual, true);
    assert.equal(report.comparison.reference, trends.reference);
    assert.equal(report.comparison.delta, trends.totalDelta);
  }
  assert.equal(trendsComparison(partial, month, today).count, 6, 'April began on the 20th');
  assert.equal(run(sparse).comparison.reference, run(steady().filter(row => row.date.slice(0, 7) !== '2026-08')).comparison.reference);
});
test('one large purchase explains the month and is listed once', () => {
  const report = run([...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping')]);
  assert.deepEqual(kinds(report), ['oneTime']);
  assert.equal(report.headline.direction, 'more');
  assert.equal(report.headline.purchase.merchant, 'Southwest');
  assert.equal(report.findings[0].cents, 38000);
});
test('a rise in a regular bill is not a one-time purchase', () => {
  const rows = steady();
  for (let i = -1; i < 12; i++) rows.push(tx(`${addMonths(month, -i)}-03`, 'Oak Apartments', i <= 0 ? 220000 : 200000, 'utilities'));
  assert.equal(only(run(rows), 'oneTime').length, 0);
});
test('a refunded purchase is not reported', () => {
  const rows = [...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping'), tx('2026-12-03', 'Southwest', 38000, 'shopping', { income: true })];
  assert.deepEqual(kinds(run(rows)), []);
});
test('hidden-from-Trends, transfer and excluded rows are left out', () => {
  for (const flag of ['trendExcluded', 'transfer', 'excluded', 'deleted']) {
    assert.deepEqual(kinds(run([...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping', { [flag]: true })])), [], flag);
  }
});
test('creeping up needs three months in a row, and stops once it is the new usual', () => {
  const withRise = length => { const rows = steady(); for (let i = -1; i < length; i++) for (const day of ['06', '13', '20']) rows.push(tx(`${addMonths(month, -i)}-${day}`, 'Sweetgreen', 2510 + i * 40 + Number(day), 'restaurants')); return rows; };
  assert.equal(only(run(withRise(2)), 'creeping').length, 0);
  const found = only(run(withRise(3)), 'creeping');
  assert.equal(found.length, 1);
  assert.equal(found[0].months, 3);
  assert.equal(found[0].categoryName, 'Restaurants');
  assert.equal(only(run(withRise(5)), 'creeping')[0].months, 5);
  assert.equal(only(run(withRise(6)), 'creeping').length, 0);
});
test('three unrelated one-time purchases are not creeping up', () => {
  const rows = [...steady(), tx('2026-11-12', 'Southwest', 38000, 'restaurants'), tx('2026-10-12', 'Best Buy', 41000, 'restaurants'), tx('2026-09-12', 'Ikea', 36000, 'restaurants')];
  assert.equal(only(run(rows), 'creeping').length, 0);
});
test('creeping up leaves one-time purchases out of its figure', () => {
  const rows = steady();
  for (let i = -1; i < 3; i++) for (const day of ['06', '13', '20']) rows.push(tx(`${addMonths(month, -i)}-${day}`, 'Sweetgreen', 2500, 'restaurants'));
  const plain = only(run(rows), 'creeping')[0];
  const [found] = only(run([...rows, tx('2026-11-12', 'Alinea', 38000, 'restaurants'), tx('2026-11-13', 'Nobu', 21000, 'restaurants')]), 'creeping');
  assert.equal(plain.setAside, 0);
  assert.equal(found.cents, plain.cents);
  assert.equal(found.setAside, 59000);
});
test('a small possible double charge is never crowded out', () => {
  const report = run([...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping'), tx('2026-11-13', 'Maple Dental', 32500, 'transport'),
    tx('2026-11-14', 'Ikea', 30000, 'entertainment'), tx('2026-11-15', 'Delta', 29000, 'utilities'), tx('2026-11-10', 'Costco', 2400), tx('2026-11-10', 'Costco', 2400)]);
  assert.equal(report.findings.length, 4);
  assert.equal(only(report, 'duplicate').length, 1);
});
const monthly = (merchant, price, from = 11, to = -1, day = '05') => Array.from({ length: from - to + 1 }, (_, i) => { const offset = from - i; return tx(`${addMonths(month, -offset)}-${day}`, merchant, typeof price === 'function' ? price(offset) : price, 'subscriptions'); });
test('subscription price change shows once with both prices', () => {
  const report = run([...steady(), ...monthly('Netflix', offset => offset <= 0 ? 1799 : 1549)]);
  assert.deepEqual(kinds(report), ['price']);
  assert.equal(report.findings[0].before, 1549);
  assert.equal(report.findings[0].cents, 1799);
});
test('last month\'s price change is not repeated this month', () => {
  assert.deepEqual(kinds(run([...steady(), ...monthly('Netflix', offset => offset <= 1 ? 1799 : 1549)])), []);
});
test('new and stopped subscriptions', () => {
  const started = run([...steady(), ...monthly('Netflix', 1549, 1)]);
  assert.deepEqual(kinds(started), ['newSubscription']);
  assert.equal(started.findings[0].since, '2026-10-05');
  // Records that only start in October can't show that it is new.
  assert.deepEqual(kinds(run([...steady(2), ...monthly('Netflix', 1549, 1)])), []);
  const gone = [...steady(), ...monthly('Netflix', 1549, 11, 1)];
  assert.deepEqual(kinds(run(gone)), ['stopped']);
  assert.equal(run(gone).findings[0].last, '2026-10-05');
  // It charged again in December, or some records are missing: not a stop.
  assert.deepEqual(kinds(run([...gone, tx('2026-12-05', 'Netflix', 1549, 'subscriptions')])), []);
  assert.deepEqual(kinds(run(gone, { incomplete: true })), []);
});
test('a subscription the household dismissed stays quiet', () => {
  assert.deepEqual(kinds(run([...steady(), ...monthly('Netflix', offset => offset <= 0 ? 1799 : 1549)], { plans: { dismissed: ['netflix'], manual: [] } })), []);
});
test('possible duplicates: same store and amount within a day', () => {
  const pair = (a, b, extra = []) => run([...steady(), tx('2026-07-02', 'Target', 3000, 'shopping'), tx(a, 'Target', 6400, 'shopping'), tx(b, 'Target', 6400, 'shopping'), ...extra]);
  assert.equal(only(pair('2026-11-10', '2026-11-11'), 'duplicate').length, 1);
  assert.equal(pair('2026-11-10', '2026-11-11').findings.filter(item => item.kind !== 'duplicate').length, 0);
  assert.equal(only(pair('2026-11-10', '2026-11-13'), 'duplicate').length, 0);
  assert.equal(only(pair('2026-11-10', '2026-11-11', [tx('2026-11-20', 'Target', 6400, 'shopping', { income: true })]), 'duplicate').length, 0);
  // Two of the same is normal at this store.
  assert.equal(only(pair('2026-11-10', '2026-11-11', [tx('2026-08-10', 'Target', 2500, 'shopping'), tx('2026-08-10', 'Target', 2500, 'shopping')]), 'duplicate').length, 0);
});
test('first-time merchants need the amount and six months of history', () => {
  const small = tx('2026-11-12', 'Maple Dental', 12500, 'shopping');
  const usual = count => { const rows = steady(count); for (let i = -1; i < count; i++) rows.push(tx(`${addMonths(month, -i)}-08`, 'Amazon', i ? 60000 : 47000, 'shopping')); return rows; };
  assert.deepEqual(kinds(run([...usual(12), small])), ['firstTime']);
  assert.deepEqual(kinds(run([...usual(5), small])), []);
  assert.deepEqual(kinds(run([...usual(12), { ...small, cents: 9900 }])), []);
});
test('short history compares with last month, and none compares with nothing', () => {
  const short = run(steady(3));
  assert.equal(short.comparison.usual, false);
  assert.equal(short.comparison.prior, '2026-10');
  assert.equal(run(steady(4)).comparison.usual, true);
  assert.equal(run(steady(1)).comparison, null);
  assert.equal(run(steady(1)).headline.direction, 'none');
});
test('missing records are flagged, never called quiet', () => {
  assert.equal(run(steady(), { incomplete: true }).incomplete, true);
  assert.equal(run(steady().filter(row => row.date <= '2026-11-15')).incomplete, true);
  assert.equal(run(steady().filter(row => row.date < '2026-11-01')).empty, true);
});
test('four findings at most, largest first, and no charge twice', () => {
  const report = run([...steady(), ...monthly('Netflix', offset => offset <= 0 ? 1799 : 1549), ...monthly('Spotify', 1199, 1, -1, '07'),
    tx('2026-11-12', 'Southwest', 38000, 'shopping'), tx('2026-11-13', 'Maple Dental', 12500, 'transport'), tx('2026-11-14', 'Ikea', 30000, 'entertainment'),
    tx('2026-11-10', 'Costco', 6400), tx('2026-11-10', 'Costco', 6400)]);
  assert.equal(report.findings.length, LIMITS.findings);
  const impacts = report.findings.map(item => item.impact);
  assert.deepEqual(impacts, [...impacts].sort((a, b) => b - a));
  const ids = report.findings.filter(item => item.kind !== 'creeping').flatMap(item => item.ids);
  assert.equal(new Set(ids).size, ids.length);
});
test('December rows never change what November says about its own charges', () => {
  const rows = [...steady(), tx('2026-11-12', 'Southwest', 38000, 'shopping')];
  assert.deepEqual(run([...rows, tx('2026-12-12', 'Southwest', 90000, 'shopping')]).findings, run(rows).findings);
});
test('reports cover finished months, and Home offers one from the 4th to the 14th', () => {
  assert.equal(reportMonth('2026-12', today), '2026-11');
  assert.equal(reportMonth('2026-08', today), '2026-08');
  assert.equal(reportCardMonth(new Date(2027, 0, 3)), null);
  assert.equal(reportCardMonth(new Date(2027, 0, 4)), '2026-12');
  assert.equal(reportCardMonth(new Date(2027, 0, 14)), '2026-12');
  assert.equal(reportCardMonth(new Date(2027, 0, 15)), null);
});
test('a bill price change needs four steady charges before it', async () => {
  // The versioned module report.js itself loads, so its category can be marked as bills.
  const [url] = readFileSync(new URL('./report.js', import.meta.url), 'utf8').match(/\.\/model\.js\?v=\w+/);
  const { categories } = await import(url);
  const slug = categories.find(cat => cat.id === 'utilities'), old = slug.slug;
  slug.slug = 'bills_utilities';
  try {
    const bill = prices => prices.map((cents, i) => tx(`${addMonths(month, i - prices.length + 1)}-20`, 'Google Fiber', cents, 'utilities'));
    const prices = list => only(run([...steady(), ...bill(list)]), 'price').map(item => [item.before, item.cents]);
    assert.deepEqual(prices([7000, 7000, 7000, 7000, 8000]), [[7000, 8000]]);
    assert.deepEqual(prices([7000, 7000, 7000, 8000]), [], 'only three before');
    assert.deepEqual(prices([10900, 9700, 10400, 10410, 9900]), [], 'a bill that varies');
    const other = Array.from({ length: 8 }, (_, i) => tx(`${addMonths(month, -i)}-04`, 'Google One', 299, 'utilities'));
    assert.deepEqual(only(run([...steady(), ...other, ...bill([7000, 7000, 7000, 7000, 8000])]), 'price').map(item => item.cents), [8000], 'another service from the company');
  } finally { slug.slug = old; }
});
test('six months before are only claimed when recorded', () => {
  const trip = tx('2026-11-12', 'Southwest', 38000, 'shopping');
  assert.equal(only(run([...steady(2), trip]), 'oneTime')[0].fullLookback, false);
  assert.equal(only(run([...steady(), trip]), 'oneTime')[0].fullLookback, true);
});
test('a household that rarely spends keeps its comparison after a busy month', () => {
  const busy = Array.from({ length: 20 }, (_, i) => tx(`2026-11-${String(i + 1).padStart(2, '0')}`, `Store ${i}`, 3000, 'shopping'));
  assert.equal(run([...steady(), ...busy]).comparison.usual, true);
});
test('a barely recorded month is not a baseline', () => {
  const full = m => Array.from({ length: 26 }, (_, i) => tx(`${m}-${String(i + 1).padStart(2, '0')}`, 'Cafe', 2000, 'restaurants'));
  const rows = [...full('2026-11'), ...full('2026-12'), tx('2026-10-01', 'Cafe', 2000, 'restaurants'), tx('2026-10-20', 'Cafe', 2000, 'restaurants')];
  assert.equal(run(rows).comparison, null);
  assert.ok(run([...rows, ...full('2026-10')]).comparison);
});
test('a subscription that varies has no price change', () => {
  const amounts = [2199, 1849, 2099, 1749, 1999, 1899, 1849];
  const rows = steady(); amounts.forEach((cents, i) => rows.push(tx(`${addMonths(month, -i)}-05`, 'Netflix', cents, 'subscriptions')));
  assert.equal(only(run(rows), 'price').length, 0);
});
test('stores sharing a first word stay apart, and nameless charges are left out', () => {
  const found = only(run([...steady(), tx('2026-11-12', 'Best Buy', 38000, 'shopping'), tx('2026-11-13', 'Best Western', 30000, 'shopping')]), 'oneTime');
  assert.deepEqual([found[0].merchant, found[0].cents], ['Best Buy', 38000]);
  assert.ok(run([...steady(), tx('2026-11-12', '', 38000, 'shopping'), tx('2026-11-12', '', 38000, 'shopping')]).findings.every(item => item.merchant));
});
