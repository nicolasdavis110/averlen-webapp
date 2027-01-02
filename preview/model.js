import { transactions as specs } from './demo.js?v=75b2344bc7';

// This preview is intentionally isolated from authentication, storage, and APIs.
export const categories = [
  { id: 'groceries', name: 'Groceries', color: '#5FAF87', icon: 'cart' },
  { id: 'restaurants', name: 'Restaurants', color: '#D27C35', icon: 'utensils' },
  { id: 'transport', name: 'Transport', color: '#5B8DEF', icon: 'car' },
  { id: 'entertainment', name: 'Entertainment', color: '#A78BFA', icon: 'play' },
  { id: 'shopping', name: 'Shopping', color: '#D768A1', icon: 'bag' },
  { id: 'subscriptions', name: 'Subscriptions', color: '#C49423', icon: 'repeat' },
  { id: 'utilities', name: 'Utilities', color: '#299B90', icon: 'bolt' },
  { id: 'income', name: 'Income', color: '#35795A', icon: 'income', income: true },
];
export const accounts = [
  { id: 'checking', name: 'Everyday Checking', institution: 'First Horizon', mask: '4521', cents: 428732, asset: true, type: 'Cash' },
  { id: 'savings', name: 'Emergency Fund', institution: 'First Horizon', mask: '8934', cents: 1245000, asset: true, type: 'Cash' },
  { id: 'credit', name: 'Cash Rewards Card', institution: 'Apex Card', mask: '1234', cents: 84721, asset: false, type: 'Credit card' },
];
export function localDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
// Older synthetic months so Trends and pacing have a year of history, like the
// app's demo. Deterministic: the same dates and amounts on every load.
function historySpecs() {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const vary = (cents, spread = .25) => Math.round(cents * (1 - spread + random() * spread * 2));
  const rows = [];
  const add = (daysAgo, merchant, cents, category, income = false) => rows.push({ id: `demo-h${rows.length}`, daysAgo, merchant, cents, category, income, transfer: false });
  for (let daysAgo = 30; daysAgo <= 372; daysAgo++) {
    if (daysAgo < 89 && daysAgo % 2) continue; // lighter where the app demo already has rows
    if (daysAgo >= 89 && daysAgo % 14 === 0) add(daysAgo, 'Acme Corp Payroll', 425000, 'income', true);
    if (daysAgo % 7 === 3) add(daysAgo, random() < .5 ? 'Whole Foods Market' : "Trader Joe's", vary(9800), 'groceries');
    if (daysAgo % 7 === 1 || daysAgo % 7 === 5) add(daysAgo, ['Chipotle', 'Starbucks', 'Sweetgreen', 'Local Bistro'][Math.floor(random() * 4)], vary(2400, .5), 'restaurants');
    if (daysAgo % 9 === 2) add(daysAgo, random() < .5 ? 'Shell' : 'Uber', vary(4200), 'transport');
    if (daysAgo % 30 === 6) add(daysAgo, 'Netflix', 1549, 'subscriptions');
    if (daysAgo % 30 === 11) add(daysAgo, 'Spotify', 1199, 'subscriptions');
    if (daysAgo % 30 === 16) add(daysAgo, 'City Power & Light', vary(11200, .2), 'utilities');
    if (daysAgo % 17 === 4) add(daysAgo, random() < .5 ? 'Target' : 'Amazon', vary(6500, .6), 'shopping');
    if (daysAgo % 23 === 8) add(daysAgo, random() < .5 ? 'AMC Theatres' : 'Steam', vary(3200, .4), 'entertainment');
  }
  return rows;
}
const history = historySpecs();
export function makeDemo(today = new Date()) {
  const anchor = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  return [...specs, ...history].map(spec => {
    const date = new Date(anchor);
    date.setDate(date.getDate() - spec.daysAgo);
    return { ...spec, date: localDateKey(date) };
  });
}
export function eligible(rows) { return rows.filter(row => !row.transfer && !row.deleted && !row.excluded); }
export function forMonth(rows, month, throughDay = 31) {
  return eligible(rows).filter(row => row.date.slice(0, 7) === month && Number(row.date.slice(8)) <= throughDay);
}
// Same rules as MoneyFlow on iOS. Money in with no category or in Income is
// income; money in under any other category is a refund that comes off that
// category's spending (a return, a friend paying you back on Venmo).
const isIncomeCategory = id => !id || id === 'uncategorized' || categories.find(cat => cat.id === id)?.income === true;
export function flowOf(row) {
  if (row.transfer || row.deleted || row.excluded) return 'excluded';
  if (!row.income) return 'spending';
  return isIncomeCategory(row.category) ? 'income' : 'refund';
}
// What a row adds to a running spending figure (a day on a chart).
export function spendingChange(row) {
  const flow = flowOf(row);
  return flow === 'spending' ? row.cents : flow === 'refund' ? -row.cents : 0;
}
// If more came back to a category than went out, it shows nothing spent and
// the rest counts as income, so income minus spending is still the real net.
function moneyTotals(rows) {
  let income = 0, spending = 0;
  const net = new Map(), byCategory = new Map();
  for (const row of rows) {
    const flow = flowOf(row);
    if (flow === 'income') income += row.cents;
    else if (flow !== 'excluded') net.set(row.category, (net.get(row.category) || 0) + spendingChange(row));
  }
  for (const [category, cents] of net) {
    if (cents >= 0) { spending += cents; byCategory.set(category, cents); } else income -= cents;
  }
  return { income, spending, byCategory };
}
export function totals(rows) {
  const { income, spending } = moneyTotals(rows);
  return { income, spending, net: income - spending };
}
export function categoryTotals(rows) {
  const { byCategory } = moneyTotals(rows);
  return categories.filter(cat => cat.id !== 'income' && cat.income !== true).map(cat => ({
    ...cat, cents: byCategory.get(cat.id) || 0,
  })).filter(cat => cat.cents > 0).sort((a, b) => b.cents - a.cents);
}
// A bank reports an overpaid credit card as a negative balance: money owed to
// the user, so it lowers debt. Loans always count as debt, as on iOS.
export function bankAccountCents({ asset, type, balance }) {
  return Math.round((asset || type === 'credit' ? balance : Math.abs(balance)) * 100);
}
// The user's blended share of household debt, used to scale saved history.
// Weighs accounts by size, ignoring sign: an overpaid card could otherwise
// bring the household total near zero and distort every past point.
export function debtShareRatio(entries, fallback) {
  const size = key => entries.reduce((sum, entry) => sum + Math.abs(entry[key]), 0);
  return size('cents') > 1 ? size('shareCents') / size('cents') : fallback;
}
export function wealthTotals(rows = accounts) {
  const assets = rows.filter(a => a.asset).reduce((sum, a) => sum + a.cents, 0);
  const liabilities = rows.filter(a => !a.asset).reduce((sum, a) => sum + a.cents, 0);
  return { assets, liabilities, net: assets - liabilities };
}

export function previousMonth(month) {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() - 1);
  return localDateKey(date).slice(0, 7);
}
export function categoryChanges(rows, month, today = new Date()) {
  const prior = previousMonth(month);
  const cutoff = month === localDateKey(today).slice(0, 7) ? today.getDate() : 31;
  const coverageStart = rows.map(row => row.date).sort()[0];
  if (!coverageStart || coverageStart > `${prior}-01`) return { available: false, prior, cutoff, changes: [] };
  const current = categoryTotals(forMonth(rows, month, cutoff));
  const previous = categoryTotals(forMonth(rows, prior, cutoff));
  const changes = categories.filter(cat => cat.id !== 'income' && cat.income !== true).map(cat => {
    const now = current.find(row => row.id === cat.id)?.cents || 0;
    const before = previous.find(row => row.id === cat.id)?.cents || 0;
    return { ...cat, now, before, delta: now - before };
  }).filter(cat => cat.now || cat.before).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  return { available: true, prior, cutoff, changes };
}
const daysIn = month => new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
export function addMonths(month, count) {
  const date = new Date(`${month}-01T12:00:00`);
  date.setMonth(date.getMonth() + count);
  return localDateKey(date).slice(0, 7);
}
// Missing history is not a zero-spend month: only months covered from day 1 count.
const coveredFrom = rows => rows.map(row => row.date).sort()[0];
const isCovered = (rows, month) => { const start = coveredFrom(rows); return Boolean(start) && start <= `${month}-01`; };
function iqrBounds(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length / 4)], q3 = sorted[Math.floor(sorted.length * 3 / 4)], iqr = q3 - q1;
  return [q1 - 1.5 * iqr, q3 + 1.5 * iqr];
}
// HomeView's trimmed mean: plain mean below three months, IQR-filtered above.
function trimmedMean(values) {
  if (!values.length) return null;
  if (values.length < 3) return values.reduce((a, b) => a + b, 0) / values.length;
  const [low, high] = iqrBounds(values), kept = values.filter(v => v >= low && v <= high);
  return kept.length ? kept.reduce((a, b) => a + b, 0) / kept.length : [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

// Home hero badge: the current month compares with the same day of last month.
export function monthChange(rows, month, today = new Date()) {
  const isCurrent = month === localDateKey(today).slice(0, 7), prior = previousMonth(month);
  const cutoff = isCurrent ? Math.min(today.getDate(), daysIn(prior)) : 31;
  const now = totals(forMonth(rows, month, isCurrent ? today.getDate() : 31)).spending, before = totals(forMonth(rows, prior, cutoff)).spending;
  if (!before) return null;
  return { before, delta: now - before, percent: (now - before) / before * 100, label: isCurrent ? 'vs this time last month' : 'vs last month' };
}
// Before day 5 a month-to-date comparison mostly shows which bills happened to
// post first. Monthly pace waits for the same day before projecting.
export function tooEarlyToCompare(month, today = new Date()) {
  return month === localDateKey(today).slice(0, 7) && today.getDate() < 5;
}
// A category is down only because of timing when one charge from last month
// makes up most of the drop and nothing near its size has posted yet.
function awaitingCharge(id, delta, now, before) {
  if (delta >= 0) return false;
  const largest = list => Math.max(0, ...list.filter(row => row.category === id && flowOf(row) === 'spending').map(row => row.cents));
  const expected = largest(before);
  return expected > -delta / 2 && largest(now) < expected * .75;
}
// Rank changes in both directions using the same days as the spending headline.
export function attentionStory(rows, month, today = new Date()) {
  if (tooEarlyToCompare(month, today)) return null;
  const isCurrent = month === localDateKey(today).slice(0, 7), prior = previousMonth(month);
  const cutoff = isCurrent ? Math.min(today.getDate(), daysIn(prior)) : 31;
  const previousRows = forMonth(rows, prior, cutoff), currentRows = forMonth(rows, month, isCurrent ? today.getDate() : 31);
  if (!totals(previousRows).spending) return null;
  const now = categoryTotals(currentRows), before = categoryTotals(previousRows);
  const changes = categories.filter(cat => cat.id !== 'income' && cat.income !== true && !cat.excluded).map(cat => {
    const current = now.find(row => row.id === cat.id)?.cents || 0, previous = before.find(row => row.id === cat.id)?.cents || 0;
    return { ...cat, current, previous, delta: current - previous };
  }).filter(cat => Math.max(cat.current, cat.previous) >= 4000 && Math.abs(cat.delta) >= 2500).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
  const ranked = changes.filter(cat => !isCurrent || !awaitingCharge(cat.id, cat.delta, currentRows, previousRows));
  const [best] = ranked;
  // `awaiting`: the month's total is still missing a charge, so "everything
  // else" would only describe that gap.
  return best ? { ...best, awaiting: ranked.length < changes.length, offset: ranked.find(c => c.delta * best.delta < 0 && Math.abs(c.delta) >= Math.abs(best.delta) / 2), comparison: isCurrent ? 'to date' : '', prior } : null;
}
// Home pace chart: cumulative spending against the typical curve of up to 12
// prior covered months, outlier months removed, with HomeView's capped projection.
export function pace(rows, month, today = new Date()) {
  const isCurrent = month === localDateKey(today).slice(0, 7), length = daysIn(month);
  const day = isCurrent ? today.getDate() : length;
  const dailyFor = target => {
    const out = Array(daysIn(target)).fill(0), net = new Map();
    const monthRows = eligible(rows).filter(tx => tx.date.slice(0, 7) === target);
    for (const tx of monthRows.sort((a,b) => a.date.localeCompare(b.date))) {
      const before = net.get(tx.category) || 0, after = before + spendingChange(tx);
      net.set(tx.category, after);
      out[Number(tx.date.slice(8)) - 1] += Math.max(0, after) - Math.max(0, before);
    }
    return out;
  };
  let running = 0;
  const current = dailyFor(month).slice(0, day).map(cents => running += cents);
  const result = { length, day, current, spent: running, typical: null, typicalToday: null, projected: null };
  if (!isCurrent || day < 3) return result;
  const history = [];
  for (let offset = 1; offset <= 12; offset++) {
    const target = addMonths(month, -offset);
    if (!isCovered(rows, target)) break;
    const daily = dailyFor(target), total = totals(forMonth(rows, target)).spending;
    if (total > 0) history.push({ daily, total });
  }
  if (!history.length) return result;
  const totalsList = history.map(row => row.total);
  const [low, high] = history.length >= 3 ? iqrBounds(totalsList) : [-Infinity, Infinity];
  const kept = history.filter(row => row.total >= low && row.total <= high);
  // Each history month becomes its own running total first, then those are
  // averaged (matches iPhone 803006d). Averaging day-by-day changes instead
  // let 28-31 day months drop or double-count month-end spending and could
  // pull the line below zero. Last day lines up with last day: an Oct 31 bill
  // counts by Nov 30; a shorter month holds its total through its extra days.
  const keptCumulative = kept.map(row => { let sum = 0; return row.daily.map(cents => sum += cents); });
  const onDay = (cum, dayNumber) => dayNumber >= length ? cum.at(-1) : cum[Math.min(dayNumber, cum.length) - 1];
  result.typical = Array.from({ length }, (_, i) =>
    Math.round(keptCumulative.reduce((sum, cum) => sum + onDay(cum, i + 1), 0) / keptCumulative.length));
  result.typicalToday = result.typical[day - 1];
  const typicalMonth = trimmedMean(totalsList);
  if (day >= 5 && typicalMonth != null) {
    // Nothing spent yet says nothing about pace (charges may not have
    // posted), so that also uses the typical month, as on iOS.
    const ratio = result.typicalToday > 0 && running > 0 ? Math.min(running / result.typicalToday, 1.5) : 1;
    result.projected = Math.round(Math.max(running, typicalMonth * ratio));
  }
  return result;
}
// Trends: each category against your typical month (up to 12 prior covered
// months with data), through the same day while the month is in progress.
// Which earlier months say what is "usual"; Trends and the monthly report share
// it. A month with less than half this one's active days is probably only partly
// recorded, unless most of a longer history is like that: then the household is.
export const wellRecorded = now => history => {
  const activeDays = list => new Set(list.map(row => row.date)).size, days = activeDays(now);
  const full = history.filter(entry => activeDays(entry.rows) * 2 >= days);
  return history.length < 3 || full.length * 2 >= history.length ? full : history;
};
export function trendsComparison(rows, month, today = new Date(), options = {}) {
  rows = rows.filter(tx => !tx.trendExcluded && flowOf(tx) !== 'excluded');
  const isCurrent = month === localDateKey(today).slice(0, 7), cutoff = options.cutoff ?? (isCurrent ? today.getDate() : 31);
  let history = [];
  for (let offset = 1; offset <= (options.previous ? 1 : 12); offset++) {
    const target = addMonths(month, -offset);
    if (!isCovered(rows, target)) break;
    const monthRows = forMonth(rows, target, cutoff);
    if (monthRows.length) history.unshift({ month: target, rows: monthRows });
  }
  if (options.baseline) history = options.baseline(history);
  const count = history.length;
  const label = !count ? 'Not enough history' : isCurrent ? (count === 1 ? 'vs prior month to date' : 'vs typical month to date') : (count === 1 ? 'vs prior month' : `vs ${count}-mo avg`);
  if (!count || !forMonth(rows, month, cutoff).length) return { available: false, label, count, drivers: [], totalDelta: 0 };
  const now = categoryTotals(forMonth(rows, month, cutoff));
  const typicalOf = id => history.reduce((sum, row) => sum + (categoryTotals(row.rows).find(cat => cat.id === id)?.cents || 0), 0) / count;
  const drivers = categories.filter(cat => cat.id !== 'income' && cat.income !== true && !cat.excluded).map(cat => {
    const current = now.find(row => row.id === cat.id)?.cents || 0, typical = Math.round(typicalOf(cat.id));
    return { ...cat, current, typical, delta: current - typical };
  }).filter(cat => cat.delta !== 0).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, options.limit ?? 3);
  const typicalTotal = history.reduce((sum, row) => sum + totals(row.rows).spending, 0) / count;
  return { available: true, reference: Math.round(typicalTotal), prior: history.at(-1).month, label, count, drivers, totalDelta: totals(forMonth(rows, month, cutoff)).spending - Math.round(typicalTotal) };
}
// Trends bars: up to 12 covered months ending at the selected one, all cut at
// the same day while it is in progress, plus the typical (average prior) level.
export function monthlySeries(rows, month, today = new Date()) {
  const cutoff = month === localDateKey(today).slice(0, 7) ? today.getDate() : 31;
  const bars = [];
  for (let offset = 11; offset >= 0; offset--) {
    const target = addMonths(month, -offset);
    if (offset && !isCovered(rows, target)) continue;
    const data = forMonth(rows, target, cutoff);
    bars.push({ month: target, spending: totals(data).spending, hasData: data.length > 0 });
  }
  const prior = bars.slice(0, -1).filter(bar => bar.spending > 0);
  return { bars, cutoff, typical: prior.length ? Math.round(prior.reduce((sum, bar) => sum + bar.spending, 0) / prior.length) : null };
}
// The 3-month trend line on Trends (TrendLine.swift on iOS). `months` is
// oldest first: [{ month: 'YYYY-MM', value }], value null for a month with no
// history yet, which is never counted as $0. A window is three calendar months.
export function trendLinePoints(months, firstDisplayed) {
  const index = month => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7));
  return months.flatMap((entry, i) => {
    if (entry.month < firstDisplayed) return [];
    const windowMonths = months.slice(Math.max(0, i - 2), i + 1).filter((other, j, list) => j === list.length - 1 || index(entry.month) - index(other.month) < 3);
    if (windowMonths.at(-1).value == null) return [];
    const real = windowMonths.map(other => other.value).filter(value => value != null);
    return real.length >= 2 ? [{ month: entry.month, value: real.reduce((sum, value) => sum + value, 0) / real.length }] : [];
  });
}
// Trends' line: the 12 charted months plus the one before, so the first bar can
// still get a point. A month counts as history when it has any counted row
// through the comparison day (comparableTransactionCount on iOS).
export function spendingTrendLine(rows, month, today = new Date()) {
  const cutoff = month === localDateKey(today).slice(0, 7) ? today.getDate() : 31;
  const months = [];
  for (let offset = 12; offset >= 0; offset--) {
    const target = addMonths(month, -offset);
    const counted = forMonth(rows, target, cutoff);
    months.push({ month: target, value: counted.length ? totals(counted).spending : null });
  }
  return trendLinePoints(months, addMonths(month, -11));
}
export function applyOwnership(rows, percent = 100) {
  const share = Number.isFinite(percent) ? Math.max(0, Math.min(100, percent)) : 50;
  return rows.map(row => ({ ...row, cents: Math.round(row.cents * share / 100) }));
}
export function makeWealthHistory(today = new Date(), endingCents = wealthTotals().net) {
  // Synthetic weekly history with the iPhone demo's drift/noise, anchored to
  // the preview's reconciled account total rather than a mismatching endpoint.
  return Array.from({ length: 27 }, (_, i) => {
    const week = 26 - i;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - week * 7, 12);
    return { date: localDateKey(date), cents: endingCents - week * 17500 + Math.round(Math.sin(week * .7) * 25000) };
  });
}
export function amortize({ balanceCents, apr, paymentCents, extraCents = 0, lumpSumCents = 0 }) {
  if (![balanceCents, apr, paymentCents, extraCents, lumpSumCents].every(Number.isFinite)
      || [balanceCents, apr, paymentCents, extraCents, lumpSumCents].some(value => value < 0)) throw new RangeError('Use finite, nonnegative amounts.');
  let balance = Math.max(0, balanceCents - lumpSumCents) / 100;
  const rate = apr / 100 / 12;
  const payment = (paymentCents + extraCents) / 100;
  let months = 0, interest = 0;
  if (balance <= .01) return { months: 0, interestCents: 0, paysOff: true };
  if (payment <= balance * rate || payment <= 0) return { months: 0, interestCents: 0, paysOff: false };
  while (balance > .01 && months < 1200) {
    const charge = balance * rate;
    balance -= Math.min(balance, payment - charge);
    interest += charge;
    months++;
  }
  return { months, interestCents: Math.round(interest * 100), paysOff: balance <= .01 };
}
export function retirementEstimate({ age, retirementAge, balanceCents, monthlyCents, realReturn }) {
  if (![age, retirementAge, balanceCents, monthlyCents, realReturn].every(Number.isFinite)
      || !Number.isInteger(age) || !Number.isInteger(retirementAge) || age < 18 || retirementAge < age || retirementAge > 100
      || balanceCents < 0 || monthlyCents < 0 || realReturn < -10 || realReturn > 15) throw new RangeError('Check the ages, amounts, and return assumption.');
  let balance = balanceCents / 100;
  const points = [{ age, cents: Math.round(balance * 100) }];
  for (let next = age + 1; next <= retirementAge; next++) {
    // End-of-year contribution timing matches the app's projection loop.
    balance = balance * (1 + realReturn / 100) + monthlyCents / 100 * 12;
    if (!Number.isSafeInteger(Math.round(balance * 100))) throw new RangeError('This projection exceeds the supported amount. Try smaller sample inputs.');
    points.push({ age: next, cents: Math.round(balance * 100) });
  }
  return { cents: Math.round(balance * 100), contributionsCents: monthlyCents * 12 * (retirementAge - age), points };
}
export function deletionPolicy({ owner = false, memberCount = 1, freshIdentity = false }) {
  if (owner && memberCount > 1) return { allowed: false, reason: 'transfer_ownership' };
  if (!freshIdentity) return { allowed: false, reason: 'reauthenticate' };
  return { allowed: true, reason: null };
}


// One comparison window follows a category all the way into Activity.
// Short amounts such as "$12.5K". The unit is chosen after rounding, so
// $999,960 reads "$1M" and not "$1000K".
export function shortDollars(value) {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(Math.round(value * 100) / 100);
  // Half-even, like the app's other whole-dollar amounts.
  const whole = abs % 1 === .5 ? 2 * Math.round(abs / 2) : Math.round(abs), sign = value < 0 && whole ? '−' : '';
  if (whole < 1000) return `${sign}$${whole}`;
  const thousands = Math.round(abs / 100) / 10;
  return thousands < 1000 ? `${sign}$${thousands}K` : `${sign}$${(Math.round(abs / 1e5) / 10).toLocaleString('en-US')}M`;
}
// An instant as the viewer's own calendar date. Date-only text stays as written.
export function localDay(stamp) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(stamp)) return stamp;
  const date = new Date(stamp);
  return Number.isNaN(date.getTime()) ? null : localDateKey(date);
}
export function activityMatches(rows, { month, category, type, query, visit, allDates }) {
  const needle = query.toLowerCase().trim();
  // "$45" and "1,234.56" should find the amount as well as "45" does.
  const typed = needle.replace(/[$,\s]/g, ''), typedAmount = /^(?:\d+\.?\d*|\.\d+)$/.test(typed) ? typed : '';
  const found = tx => {
    const amount = (tx.cents / 100).toFixed(2);
    return `${tx.merchant} ${categories.find(c => c.id === tx.category)?.name || 'Uncategorized'} ${tx.note || ''} ${amount}`.toLowerCase().includes(needle) ||
      Boolean(typedAmount && amount.includes(typedAmount));
  };
  const chosen = visit?.month || month, cutoff = visit?.cutoff ?? 31;
  const inPeriod = date => visit?.week ? date >= visit.week.from && date <= visit.week.to : date.slice(0, 7) === chosen && Number(date.slice(8)) <= cutoff;
  const transfer = type === 'transfers' || categories.find(c => c.id === category)?.transfer === true;
  let hidden = 0, transfers = 0;
  const matches = rows.filter(tx => {
    if (visit?.planIDs && !visit.planIDs.has(tx.id)) return false;
    if (tx.deleted || (!allDates && !inPeriod(tx.date))) return false;
    if (category && tx.category !== category) return false;
    if (needle && !found(tx)) return false;
    if (!transfer && tx.transfer) { transfers++; return false; }
    const flow = flowOf(tx);
    if (type === 'transfers' && !tx.transfer) return false;
    if (type === 'income' && flow !== 'income') return false;
    if (type === 'spending' && !['spending','refund'].includes(flow)) return false;
    // The weekly email leaves these out too, so its week adds up the same here.
    if ((visit?.source === 'trends' || visit?.week) && tx.trendExcluded) {
      hidden++;
      if (!visit.includeHidden) return false;
    }
    return true;
  }).sort((a,b) => b.date.localeCompare(a.date));
  return { matches, hidden, transfers };
}

export function chargeSummary(rows, month, cutoff, category) {
  const charges = forMonth(rows, month, cutoff).filter(tx => tx.category === category && !tx.trendExcluded);
  const purchases = charges.filter(tx => flowOf(tx) === 'spending');
  const refunds = charges.filter(tx => flowOf(tx) === 'refund').reduce((n,tx) => n + tx.cents, 0);
  const gross = purchases.reduce((n,tx) => n + tx.cents, 0);
  return { count: purchases.length, refunds, average: purchases.length ? Math.round(gross / purchases.length) : null, net: Math.max(0,gross - refunds) };
}

// Respect a deliberate range even when it contains only one balance.
export function defaultWealthRange(points) {
  if (points.length < 2) return 1;
  return [1,3,12].find(months => wealthWindow(points, months).length >= 2) ?? 0;
}
export function wealthWindow(points, months) {
  if (!months || !points.length) return points;
  const end = points.at(-1).date;
  const month = addMonths(end.slice(0,7), -months);
  const start = month + '-' + String(Math.min(daysIn(month), Number(end.slice(8)))).padStart(2,'0');
  return points.filter(p => p.date >= start);
}
