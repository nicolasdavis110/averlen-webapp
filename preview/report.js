// Monthly report: what stood out in one finished month. Fixed rules only; it
// says what Trends and Home don't, and says so plainly when nothing did.
// Money is in cents. Every threshold lives in LIMITS so it can be tuned.
import { categories, addMonths, forMonth, totals, categoryTotals, flowOf, trendsComparison, localDateKey } from './model.js?v=834c8483e8';
import { generate as moneyAhead, moneyAheadInputs, webTransactions, dayNumber, normalizeMerchant, brandKey } from './money-ahead.js?v=834c8483e8';
import { detectSubscriptions, subscriptionInputs, monthlyEquivalent } from './subscriptions.js?v=834c8483e8';

export const LIMITS = {
  findings: 4, perKind: 2,
  usualMonths: 3,                       // fewer earlier months: compare with last month
  flatCents: 2500, flatShare: .03,      // closer than either is "about usual"
  riseCents: 5000, riseShare: .2,       // a category must rise this much for a one-time purchase
  oneTimeShare: .5, oneTimeCharges: 3, lookbackDays: 190,
  creepShare: 1.15, creepCents: 2500, creepMin: 3, creepMax: 5, creepBaseline: 3,
  duplicateCents: 2000, duplicateDays: 1,
  firstTimeCents: 10000, firstTimeMonths: 6,
  priceShare: .02, priceCents: 50,
  steadyCharges: 4, steadyShare: .01, similarShare: .3, // a bill's price must have held this long to have changed
};
// Home offers last month's report once most late charges have posted.
export const reportCardMonth = today => today.getDate() >= 4 && today.getDate() <= 14 ? addMonths(localDateKey(today).slice(0, 7), -1) : null;
/** The month to report on: the chosen one, or the latest finished month. */
export function reportMonth(selected, today) {
  const current = localDateKey(today).slice(0, 7);
  return selected && selected < current ? selected : addMonths(current, -1);
}

const sum = list => list.reduce((total, row) => total + row.cents, 0);
const median = values => { const s = [...values].sort((a, b) => a - b), mid = s.length >> 1; return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2; };
const lastDay = month => { const [y, m] = month.split('-').map(Number); return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; };
const nameOf = row => normalizeMerchant(row.merchantName ?? row.merchant);
const brandOf = row => brandKey(row.merchantName ?? row.merchant);

/**
 * rows: the app's transactions. plans: the household's subscription choices.
 * incomplete: some records or banks could not be loaded.
 * Returns { month, spent, comparison, headline, findings, incomplete, empty }.
 */
export function monthReport(allRows, month, today = new Date(), { plans = {}, incomplete = false, skipCategoryIds = [] } = {}) {
  const end = lastDay(month), endDay = dayNumber(end);
  const rows = allRows.filter(row => !row.trendExcluded && flowOf(row) !== 'excluded');
  const inMonth = forMonth(rows, month);
  // Nothing recorded near or after the month's end: the bank may have stopped updating.
  const newest = rows.reduce((max, row) => row.date > max ? row.date : max, '');
  const oldest = rows.reduce((min, row) => !min || row.date < min ? row.date : min, '');
  const unsure = incomplete || !newest || endDay - dayNumber(newest) > 5;
  const spent = totals(inMonth).spending;
  if (!inMonth.length) return { month, spent, comparison: null, headline: null, findings: [], incomplete: unsure, empty: true };

  // The same "Usual" as Trends, or last month until there is enough history.
  // A month with less than half this one's active days is probably only partly
  // recorded, so it can't say what is usual, unless most of a longer history is
  // like that: then the household is.
  const activeDays = list => new Set(list.map(row => row.date)).size, days = activeDays(inMonth);
  const options = { limit: Infinity, baseline: history => {
    const full = history.filter(entry => activeDays(entry.rows) * 2 >= days);
    return history.length < LIMITS.usualMonths || full.length * 2 >= history.length ? full : history;
  } };
  let compared = trendsComparison(rows, month, today, options);
  const usual = compared.available && compared.count >= LIMITS.usualMonths;
  if (!usual) compared = trendsComparison(rows, month, today, { ...options, previous: true });
  const comparison = compared.available ? { usual, reference: compared.reference, delta: compared.totalDelta, prior: compared.prior } : null;

  const charges = rows.filter(row => flowOf(row) === 'spending' && row.cents > 0);
  const refunds = rows.filter(row => row.income);
  const byBrand = group(charges, brandOf);
  const refundsByBrand = group(refunds, brandOf);
  const isRefunded = charge => (refundsByBrand.get(brandOf(charge)) || []).some(row => row.date >= charge.date && Math.abs(row.cents - charge.cents) <= 1);

  // Unusual purchases in a category, largest first: one merchant, up to three
  // charges, none like them there in the six months before.
  const unusualPurchases = (categoryId, target) => {
    const list = charges.filter(row => row.category === categoryId && row.date.slice(0, 7) === target && !isRefunded(row));
    const found = [];
    // Grouped by full name, so Best Buy and Best Western stay apart; earlier
    // charges match loosely, so a store isn't called unusual because its bank
    // name changed.
    for (const [name, own] of group(list, nameOf)) {
      if (!name) continue;
      const largest = Math.max(...own.map(row => row.cents));
      if (largest < LIMITS.riseCents) continue; // a few small charges are a habit, not a purchase
      const big = own.filter(row => row.cents >= largest / 2);
      const from = dayNumber(`${target}-01`);
      const seenBefore = (byBrand.get(brandOf(own[0])) || []).some(row => {
        const gap = from - dayNumber(row.date);
        return gap > 0 && gap <= LIMITS.lookbackDays && row.cents >= largest / 2;
      });
      const cents = sum(big);
      if (seenBefore || big.length > LIMITS.oneTimeCharges) continue;
      found.push({ cents, merchant: big[0].merchant, count: big.length, ids: big.map(row => row.id) });
    }
    return found.sort((a, b) => b.cents - a.cents);
  };

  const oneTime = [], creeping = [];
  if (comparison) for (const driver of compared.drivers) {
    if (driver.delta < LIMITS.riseCents || driver.delta < driver.typical * LIMITS.riseShare) continue;
    const [found] = unusualPurchases(driver.id, month);
    if (found && found.cents >= driver.delta * LIMITS.oneTimeShare) oneTime.push({ kind: 'oneTime', ...found, category: driver.id, categoryName: driver.name, impact: Math.min(found.cents, driver.delta),
      fullLookback: oldest <= `${addMonths(month, -LIMITS.firstTimeMonths)}-01` });
  }

  // Above its earlier level three to five months running, without counting
  // one-time purchases. Longer than that is simply the new usual.
  const history = [];
  for (let offset = 0; offset <= 12; offset++) {
    const target = addMonths(month, -offset), data = forMonth(rows, target);
    if (offset && (!data.length || !rows.some(row => row.date <= `${target}-01`))) break;
    history.push({ month: target, byCategory: new Map(categoryTotals(data).map(cat => [cat.id, cat.cents])) });
  }
  for (const cat of categories) {
    if (cat.income || cat.id === 'income' || cat.excluded) continue;
    const values = history.map(entry => entry.byCategory.get(cat.id) || 0);
    for (let length = LIMITS.creepMin; length <= LIMITS.creepMax; length++) {
      const earlier = values.slice(length);
      if (earlier.length < LIMITS.creepBaseline) break;
      const before = median(earlier);
      if (!before) break;
      const bar = Math.max(before * LIMITS.creepShare, before + LIMITS.creepCents);
      if (values[length] >= bar) continue;
      // A category that often jumps this high isn't creeping, just uneven.
      if (earlier.filter(value => value >= bar).length > earlier.length / 4) continue;
      const streak = values.slice(0, length).map((value, i) => value - (value >= bar ? sum(unusualPurchases(cat.id, history[i].month)) : 0));
      if (!streak.every(value => value >= bar)) continue;
      creeping.push({ kind: 'creeping', category: cat.id, categoryName: cat.name, months: length, cents: streak[0], setAside: values[0] - streak[0], before: Math.round(before),
        impact: Math.round(streak.reduce((total, value) => total + value - before, 0)),
        ids: inMonth.filter(row => row.category === cat.id).sort((a, b) => b.cents - a.cents).map(row => row.id) });
      break;
    }
  }

  // Subscriptions that started, changed price or went quiet during the month.
  const byId = new Map(rows.map(row => [row.id, row]));
  const within = id => byId.get(id)?.date.slice(0, 7) === month;
  const subscriptions = [];
  const monthStart = new Date(`${month}-01T00:00:00`);
  const inputs = subscriptionInputs(rows);
  const detect = at => detectSubscriptions(inputs, { ...plans, categories, referenceAt: at, includeReview: true, incomplete: unsure, skipCategoryIds });
  // A plan billed by use or number of seats varies; that is no price change. A
  // yearly one has nothing in the last six months to compare.
  const heldSteady = (changed, before) => (byBrand.get(brandOf(changed)) || [])
    .filter(row => row.date < changed.date && dayNumber(changed.date) - dayNumber(row.date) <= LIMITS.lookbackDays && Math.abs(row.cents - before) <= before * LIMITS.similarShare)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, LIMITS.steadyCharges)
    .every(row => Math.abs(row.cents - before) <= Math.max(LIMITS.priceCents, before * LIMITS.steadyShare));
  const now = detect(+new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1) - 1);
  const previous = detect(+monthStart - 1).filter(item => item.status === 'active');
  const matched = new Set();
  for (const item of now.filter(entry => entry.status === 'active')) {
    const ids = new Set(item.ids), old = previous.find(entry => !matched.has(entry) && entry.ids.some(id => ids.has(id)));
    const base = { merchant: byId.get(item.id)?.merchant ?? item.merchantName, cents: Math.round(item.amount * 100), cycle: item.cycle, ids: item.ids };
    if (old) {
      matched.add(old);
      const change = item.amount - old.amount;
      if (within(item.id) && item.cycle.value === old.cycle.value && heldSteady(byId.get(item.id), Math.round(old.amount * 100)) && Math.abs(change) * 100 >= Math.max(LIMITS.priceCents, old.amount * 100 * LIMITS.priceShare) - .001) {
        subscriptions.push({ kind: 'price', ...base, before: Math.round(old.amount * 100), impact: Math.round(Math.abs(monthlyEquivalent(item) - monthlyEquivalent(old)) * 1200) });
      }
      continue;
    }
    const first = item.ids.map(id => byId.get(id)?.date).filter(Boolean).sort()[0];
    // Two charges are needed to call it a subscription, so allow last month's start.
    // Records must reach back well before it, or it may only look new.
    if (first && dayNumber(first) - dayNumber(oldest) >= 62 && endDay - dayNumber(first) <= 75 && within(item.id) && !isRefunded(byId.get(item.id))) {
      subscriptions.push({ kind: 'newSubscription', ...base, since: first, impact: Math.round(monthlyEquivalent(item) * 1200) });
    }
  }
  if (!unsure) for (const old of previous) {
    if (matched.has(old)) continue;
    const key = normalizeMerchant(old.merchantName);
    if (!now.some(item => item.status === 'overdue' && item.ids.some(id => old.ids.includes(id)))) continue;
    if (rows.some(row => row.date > end && normalizeMerchant(row.merchantName ?? row.merchant) === key)) continue;
    subscriptions.push({ kind: 'stopped', merchant: byId.get(old.id)?.merchant ?? old.merchantName, cents: Math.round(old.amount * 100), cycle: old.cycle,
      last: byId.get(old.id)?.date, ids: old.ids, impact: Math.round(monthlyEquivalent(old) * 1200) });
  }

  // Coming up's steady-bill price changes and repeated bills, as of month end.
  const report = moneyAhead(moneyAheadInputs(webTransactions(rows.filter(row => row.date <= end),
    { categoryOf: id => categories.find(cat => cat.id === id), flowOf }), plans), endDay);
  // Bills like electricity move every month, so two alike in a row prove little.
  // Look back over the merchant's charges of about this size; other services
  // it bills for are left aside.
  const wasSteady = (changed, before) => {
    const earlier = (byBrand.get(brandOf(changed)) || []).filter(row => row.date < changed.date && Math.abs(row.cents - before) <= before * LIMITS.similarShare)
      .sort((a, b) => b.date.localeCompare(a.date)).slice(0, LIMITS.steadyCharges);
    return earlier.length === LIMITS.steadyCharges && earlier.every(row => Math.abs(row.cents - before) <= Math.max(LIMITS.priceCents, before * LIMITS.steadyShare));
  };
  const priced = new Set(subscriptions.map(item => brandKey(item.merchant)));
  const duplicates = [];
  for (const change of report.changes) {
    if (change.isIncome || !within(change.transactionIDs[0])) continue;
    const latest = byId.get(change.transactionIDs[0]);
    const cents = Math.round(change.amount * 100);
    if (change.reason === 'amount' && !priced.has(brandOf(latest))) {
      const before = Math.round(change.previousAmount * 100);
      if (wasSteady(latest, before)) subscriptions.push({ kind: 'price', merchant: latest.merchant, cents, before, ids: change.transactionIDs, impact: Math.abs(cents - before) * 12 });
    }
    if (change.reason === 'possibleDuplicate' && !change.transactionIDs.some(id => isRefunded(byId.get(id)))) {
      duplicates.push({ kind: 'duplicate', merchant: latest.merchant, cents, ids: change.transactionIDs, gap: gapOf(change.transactionIDs, byId), impact: cents });
    }
  }
  // The same store and amount within a day, unless that is normal there.
  for (const [, own] of byBrand) {
    const pairs = [];
    for (const [, same] of group(own.filter(row => nameOf(row) && row.cents >= LIMITS.duplicateCents && row.date <= end), row => `${normalizeMerchant(row.merchantName ?? row.merchant)}|${row.cents}`)) {
      const sorted = same.sort((a, b) => a.date.localeCompare(b.date));
      for (let i = 1; i < sorted.length; i++) {
        if (dayNumber(sorted[i].date) - dayNumber(sorted[i - 1].date) <= LIMITS.duplicateDays) pairs.push([sorted[i], sorted[i - 1]]);
      }
    }
    if (pairs.length !== 1 || !within(pairs[0][0].id) || pairs[0].some(isRefunded)) continue;
    const ids = pairs[0].map(row => row.id);
    if (duplicates.some(item => item.ids.some(id => ids.includes(id)))) continue;
    duplicates.push({ kind: 'duplicate', merchant: pairs[0][0].merchant, cents: pairs[0][0].cents, ids, gap: gapOf(ids, byId), impact: pairs[0][0].cents });
  }

  const firstTime = [];
  if (history.length > LIMITS.firstTimeMonths) {
    for (const [brand, own] of byBrand) {
      if (!brand || own.some(row => row.date < `${month}-01`)) continue;
      const big = own.filter(row => row.date <= end && row.cents >= LIMITS.firstTimeCents && !isRefunded(row));
      if (big.length) firstTime.push({ kind: 'firstTime', merchant: big[0].merchant, cents: sum(big), count: big.length, ids: big.map(row => row.id), impact: sum(big) });
    }
  }

  // Claim charges in order of how useful the explanation is, so none appears
  // twice. A possible double charge always keeps its place, however small; the
  // largest of the rest fill the list. A creeping category is about the category,
  // so it may share charges with the others.
  const used = new Set(), kept = [];
  for (const list of [duplicates, subscriptions, oneTime, firstTime]) {
    let count = 0;
    for (const item of list.sort((a, b) => b.impact - a.impact)) {
      if (count === LIMITS.perKind || item.ids.some(id => used.has(id))) continue;
      item.ids.forEach(id => used.add(id));
      kept.push(item); count += 1;
    }
  }
  kept.push(...creeping.sort((a, b) => b.impact - a.impact).slice(0, LIMITS.perKind));
  const urgent = item => Number(item.kind === 'duplicate');
  const findings = kept.sort((a, b) => urgent(b) - urgent(a) || b.impact - a.impact).slice(0, LIMITS.findings)
    .sort((a, b) => b.impact - a.impact).map((item, index) => ({ ...item, id: `${item.kind}-${index}` }));
  return { month, spent, comparison, headline: headline(comparison, compared.drivers, oneTime), findings, incomplete: unsure, empty: false };
}

function group(list, keyOf) {
  const out = new Map();
  for (const row of list) { const key = keyOf(row); if (!out.has(key)) out.set(key, []); out.get(key).push(row); }
  return out;
}
const gapOf = (ids, byId) => Math.abs(dayNumber(byId.get(ids[0]).date) - dayNumber(byId.get(ids[1]).date));

// Why the total moved: one purchase, one or two categories, or a bit of everything.
function headline(comparison, drivers, oneTime) {
  if (!comparison) return { direction: 'none' };
  const { delta, reference } = comparison, size = Math.abs(delta);
  if (size < Math.max(LIMITS.flatCents, reference * LIMITS.flatShare)) return { direction: 'flat' };
  const direction = delta > 0 ? 'more' : 'less';
  const purchase = delta > 0 ? [...oneTime].sort((a, b) => b.cents - a.cents)[0] : null;
  if (purchase && purchase.cents >= size / 2) return { direction, purchase, offset: purchase.cents > size };
  const same = drivers.filter(driver => driver.delta * delta > 0);
  for (const count of [1, 2]) {
    const moved = same.slice(0, count).reduce((total, driver) => total + Math.abs(driver.delta), 0);
    if (same.length >= count && moved >= size / 2) return { direction, categories: same.slice(0, count).map(driver => driver.name), offset: moved > size };
  }
  return { direction };
}
