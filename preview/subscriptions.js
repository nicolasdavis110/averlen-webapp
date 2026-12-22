// Subscriptions: a line-by-line port of RecurringDetector.detect on iOS, with
// the input rules from its DerivedTransactionStore overload. Keep the two in
// step. Unlike Coming up, this works on exact moments, not calendar days: the
// iPhone measures gaps with timeIntervalSince, so a gap can be 30.96 days.
import { normalizeMerchant, legacyMerchantKey, subscriptionMatch } from './money-ahead.js?v=431f547441';

const DAY = 86400000;
const gapDays = (newer, older) => (newer.at - older.at) / DAY;
// calendar.date(byAdding: .day, ...) keeps the wall-clock time across DST.
const addDays = (at, count) => { const date = new Date(at); date.setDate(date.getDate() + count); return date.getTime(); };
const monthOf = at => { const date = new Date(at); return `${date.getFullYear()}-${date.getMonth()}`; };

const billingCycles = [[6, 8], [13, 16], [26, 35], [57, 65], [85, 95], [175, 190], [350, 380]];
const longCycleDays = 150;

/** Median days between consecutive charges, given newest first. */
function medianGapDays(charges) {
  if (charges.length < 2) return null;
  const gaps = charges.slice(1).map((older, i) => gapDays(charges[i], older)).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length / 2)];
}
function billsOnCycle(charges) {
  const cycle = medianGapDays(charges);
  if (cycle == null) return false;
  if (charges.length === 2) return billingCycles.some(([low, high]) => cycle >= low && cycle <= high);
  const band = billingCycles.map(([low, high]) => [low * 0.9, high * 1.1]).find(([low, high]) => cycle >= low && cycle <= high);
  if (!band) return false;
  const gaps = charges.slice(1).map((older, i) => gapDays(charges[i], older));
  const onCycle = gaps.filter(gap => (gap >= band[0] && gap <= band[1]) || Math.abs(gap - cycle) <= Math.max(4, cycle * 0.2));
  return onCycle.length * 3 >= gaps.length * 2;
}
const isLongCycle = charges => (medianGapDays(charges) ?? 0) >= longCycleDays;
function hasExactPrice(charges) {
  if (!charges.length) return false;
  const amounts = charges.map(charge => charge.amount);
  const low = Math.min(...amounts), high = Math.max(...amounts);
  return high - low <= Math.max(0.10, Math.abs(low) * 0.005);
}
const continuesCycle = (gap, cycle) => Math.abs(gap - cycle) <= Math.max(5, cycle * 0.35);
/** Charges grouped by price, each group newest first. */
function priceStreams(charges) {
  const streams = [];
  let previous = 0, lowest = 0;
  for (const charge of charges.slice().sort((a, b) => a.amount - b.amount)) {
    if (streams.length && charge.amount - previous <= Math.max(0.50, Math.abs(previous) * 0.01) && charge.amount - lowest <= Math.max(1.00, Math.abs(lowest) * 0.03)) {
      streams.at(-1).push(charge);
    } else {
      streams.push([charge]);
      lowest = charge.amount;
    }
    previous = charge.amount;
  }
  return streams.map(stream => stream.sort((a, b) => b.at - a.at));
}
/** Each result is one subscription's charges, newest first. */
export function subscriptionChains(charges) {
  const mixed = charges.length && isMixed(normalizeMerchant(charges[0].merchantName));
  const streams = priceStreams(charges).flatMap(monthlySlots).sort((a, b) => b[0].at - a[0].at);
  const chains = [];
  for (const stream of streams) {
    const streamEnd = stream[0].at;
    let best = null;
    const cycle = medianGapDays(stream);
    if (cycle != null && cycle < longCycleDays) {
      chains.forEach((chain, index) => {
        const chainStart = chain.at(-1)?.at;
        if (chainStart == null || (chain.length === 1 && mixed) || Math.abs(chain.at(-1).amount - stream[0].amount) > Math.max(2, stream[0].amount * .5)) return;
        const gap = (chainStart - streamEnd) / DAY;
        const missed = !mixed && stream.length >= 3 && chain.length >= 2 && cycle >= 26 && cycle <= 35 &&
          Math.abs(gap - cycle * 2) <= 5 && medianGapDays(chain) >= 26 && medianGapDays(chain) <= 35;
        if (!(gap > 0) || (!missed && !continuesCycle(gap, cycle)) || !(gap < (best?.gap ?? Infinity))) return;
        best = { index, gap };
      });
    }
    if (best) chains[best.index].push(...stream); else chains.push(stream);
  }
  return chains;
}

export const cycles = [
  [7, 'Weekly', 52, 7], [14, 'Every 2 weeks', 26, 14], [30, 'Monthly', 12, 15],
  [60, 'Every 2 months', 6, 28], [90, 'Quarterly', 4, 28], [180, 'Twice a year', 2, 60], [365, 'Yearly', 1, 30],
].map(([value, label, periods, grace]) => ({ value, label, periods, grace }));
const midnight = at => new Date(at).setHours(0, 0, 0, 0);
export function advance(at, cycle, n = 1) {
  if (cycle.value <= 14) return addDays(midnight(at), n * cycle.value);
  const d = new Date(at), month = d.getMonth() + n * (12 / cycle.periods);
  const last = new Date(d.getFullYear(), month + 1, 0).getDate();
  return +new Date(d.getFullYear(), month, Math.min(d.getDate(), last));
}
function nextRenewal(latest, cycle, choice) {
  if (!choice) return advance(latest.at, cycle);
  const threshold = midnight(latest.at) + 3 * DAY;
  if (choice.anchor === String(latest.id).toLowerCase() || choice.nextAt > threshold) return choice.nextAt;
  let n = Math.max(1, Math.floor((latest.at - choice.nextAt) / DAY / (365.25 / cycle.periods)) - 1);
  while (n < 10000 && advance(choice.nextAt, cycle, n) <= threshold) n++;
  return advance(choice.nextAt, cycle, n);
}
export function readChoice(key, hidden = false) {
  const parts = /^avp1:([a-z0-9_-]+):(\d+):(\d{4})(\d{2})(\d{2}):([1-9]\d*)$/.exec(key);
  if (!parts) return null;
  const [, anchor, value, y, m, d, revision] = parts;
  const cycle = cycles.find(c => String(c.value) === value), date = new Date(+y, m - 1, +d);
  if (!cycle || y < 1900 || date.getFullYear() !== +y || date.getMonth() !== m - 1 || date.getDate() !== +d ||
      !Number.isSafeInteger(+revision) || +revision >= Number.MAX_SAFE_INTEGER) return null;
  return { anchor, cycle, nextAt: +date, revision: +revision, hidden };
}
function group(rows, field) {
  const map = new Map();
  for (const row of rows) {
    const key = field(row);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  }
  return map;
}
function accountGroups(rows) {
  const accounts = [...group(rows, row => row.account).values()];
  if (accounts.length < 2 || accounts.some(a => !a[0].account || a.length < 2)) return [rows];
  const dates = accounts.map(a => a.map(r => r.at));
  return Math.max(...dates.map(a => Math.min(...a))) <= Math.min(...dates.map(a => Math.max(...a))) ? accounts : [rows];
}
function monthlySlots(rows) {
  if (rows.length < 6) return [rows];
  const day = row => new Date(row.at).getDate();
  const groups = group(rows, row => { const date = new Date(row.at); return date.getFullYear() * 12 + date.getMonth(); });
  const paired = [...groups.keys()].filter(key => groups.get(key).length === 2);
  if (paired.length < 3 || !paired.some(key => groups.get(key - 1)?.length === 2 && groups.get(key - 2)?.length === 2) ||
      [...groups.values()].some(a => a.length > 2)) return [rows];
  const first = paired.map(k => day(groups.get(k)[1])), second = paired.map(k => day(groups.get(k)[0]));
  const left = Math.max(...first), right = Math.min(...second);
  if (left - Math.min(...first) > 3 || Math.max(...second) - right > 3 || left >= right) return [rows];
  return [rows.filter(r => day(r) * 2 <= left + right), rows.filter(r => day(r) * 2 > left + right)];
}
const isMixed = key => /apple[./ ]*(?:com[./ ]*)?bill|google[ *]+play|amazon fresh/.test(key);
const isBill = key => /\b(?:insurance|mortgage|utilities|electric|wireless|verizon|t[ -]?mobile|xfinity|comcast|spectrum internet|at&t|geico|state farm|allstate|progressive|phone bill|rent payment|water bill)\b/.test(key);

export function detectSubscriptions(transactions, { categories = [], referenceAt, dismissed = [], manual = [],
  skipCategoryIds = [], includeReview = false, incomplete = false, onPlan }) {
  const no = new Set(dismissed), yes = new Set(manual), skip = new Set(skipCategoryIds);
  const cats = new Map(categories.map(cat => [cat.id, cat]));
  const overrides = new Map();
  for (const key of [...yes, ...no]) {
    const choice = readChoice(key, no.has(key));
    if (choice && choice.revision >= (overrides.get(choice.anchor)?.revision || 0)) overrides.set(choice.anchor, choice);
  }
  const choiceOf = row => overrides.get(String(row.id).toLowerCase());
  const day = midnight(referenceAt), earliest = addDays(day, -820), recent = addDays(day, -425);
  const inputs = transactions.filter(r => !r.isIncome && !r.transfer && !r.excluded && !r.deleted && Number.isFinite(r.amount) &&
    r.amount > 0 && r.at <= referenceAt && (r.at >= earliest || choiceOf(r)));
  const results = [];
  for (const [key, rows] of group(inputs, r => normalizeMerchant(r.merchantName))) {
    if (!key) continue;
    const marked = yes.has(key), scoped = rows.some(r => choiceOf(r));
    const blocked = no.has(key) || (!marked && rows.every(r => r.merchantName.includes('*') && no.has(legacyMerchantKey(r.merchantName))));
    if (!scoped && (blocked || (!marked && rows.length < 2))) continue;
    const match = subscriptionMatch(key), bill = isBill(key), mixed = isMixed(key);
    if (!scoped && !marked && (bill || (match === 'none' && (!includeReview || rows.length < 3)))) continue;
    let found = false;
    for (const account of accountGroups(rows)) {
      const gap = account.length === 2 ? Math.abs(gapDays(...account)) : 0;
      const annualPair = match !== 'none' && gap >= 350 && gap <= 380;
      let chains = (annualPair ? [account.slice().sort((a,b) => b.at - a.at)] : subscriptionChains(account))
        .map(chain => isLongCycle(chain) || chain.some(r => choiceOf(r)) ? chain : chain.filter(r => r.at >= recent)).filter(c => c.length);
      // Keep a well-established schedule through one duplicate posting.
      // Repeated same-day pairs without account IDs need explicit choices.
      chains = chains.flatMap(chain => {
        const days = group(chain, r => midnight(r.at));
        if (days.size === chain.length) return [chain];
        const explicit = chain.filter(choiceOf);
        if (days.size >= 5 && days.size + 1 === chain.length && explicit.length <= 1) {
          return [[...days.values()].map(day => day.find(choiceOf) || day.sort((a,b) => b.at - a.at || String(a.id).localeCompare(String(b.id)))[0])];
        }
        if (days.size >= 3 && !explicit.length && match !== 'none' && hasExactPrice(chain)) return [chain];
        return explicit.map(row => [row]);
      });
      if (match === 'guaranteed' && !scoped && !annualPair && chains.length && chains.every(c => c.length === 1) && account.length >= 2) {
        chains = [account.filter(r => r.at >= recent).sort((a,b) => b.at - a.at)].filter(c => c.length);
      }
      chains.sort((a,b) => b.length - a.length || b[0].at - a[0].at);
      let accepted = false;
      for (const chain of chains) {
        const latest = chain[0], cat = cats.get(latest.category);
        const choice = chain.map(r => choiceOf(r)).filter(Boolean).sort((a,b) => b.revision - a.revision)[0];
        if (choice) onPlan?.(chain, choice, nextRenewal(latest, choice.cycle, choice));
        const fixed = skip.has(latest.category) || ['housing','debt','childcare','bills_utilities'].includes(cat?.slug);
        if (choice?.hidden || (!choice && (blocked || (!marked && (bill || fixed))))) continue;
        const legacy = marked && !found, median = medianGapDays(chain);
        const inferred = choice?.cycle || cycles[billingCycles.findIndex(([lo, hi]) => median >= lo * .9 && median <= hi * 1.1)];
        const regular = inferred && billsOnCycle(chain) && (inferred.value > 14 || chain.length >= 3);
        const months = new Set(chain.map(r => monthOf(r.at))).size;
        const steady = regular && new Set(chain.map(r => midnight(r.at))).size === chain.length &&
          (months >= 2 || (chain.length >= 3 && inferred.value === 7));
        const long = isLongCycle(chain), supported = !accepted || (chain.length >= (mixed ? 4 : 3) && !long);
        // A shifted first-of-month posting can join two monthly plans into a false fortnight.
        const clustered = chain.filter(r => [1, 15].includes(new Date(r.at).getDate())).length;
        const ambiguous = !choice && (new Set(chain.map(r=>midnight(r.at))).size < chain.length ||
          (inferred?.value===14 && chain.length>=6 && clustered*4>=chain.length*3));
        const confident = choice || (!ambiguous && ( (legacy && rows.length === 1) || (steady && (match !== 'none' || legacy) &&
          supported && (!long || hasExactPrice(chain)) && !(mixed && chain.length < 3))));
        const unknown = steady && chain.length >= 3 && chain.length * 3 >= account.length * 2 && hasExactPrice(chain);
        const plausible = (ambiguous && match !== 'none') || legacy || (match === 'none' ? unknown : steady) ||
          (match === 'guaranteed' && chain.length >= 2 && months >= 2);
        if (!confident && !(includeReview && plausible)) continue;
        const cycle = inferred || cycles[2], nextAt = nextRenewal(latest, cycle, choice);
        const age = Math.round((day - nextAt) / DAY);
        let status, reason;
        if (age > cycle.grace) {
          if (!(includeReview && (choice || legacy || (confident && age <= cycle.grace + 90)))) continue;
          status = incomplete ? 'possible' : 'overdue';
          reason = incomplete ? 'Check recent bank activity' : 'No recent renewal found';
        } else if (confident) {
          status = 'active';
          reason = choice ? 'Confirmed' : chain.length + ' matching charges';
          accepted = true;
        } else {
          status = 'possible';
          reason = ambiguous ? 'Check for duplicate charges or separate plans' : steady ? chain.length + ' similar charges' : 'Verify the billing frequency';
        }
        found = true;
        results.push({ id: latest.id, ids: chain.map(r => r.id), amount: latest.amount, lastAt: latest.at,
          merchantName: latest.merchantName, logo: latest.logo || '', category: latest.category, categoryIcon: cat?.icon ?? null,
          categoryColor: cat?.color ?? null, status, reason, cycle, intervalDays: cycle.value, nextAt });
      }
    }
  }
  return results.sort((a,b) => monthlyEquivalent(b) - monthlyEquivalent(a) || a.merchantName.localeCompare(b.merchantName) || a.lastAt - b.lastAt);
}

export function monthlyEquivalent(item) {
  return item.amount * item.cycle.periods / 12;
}

/** The web app's rows as the iPhone's DerivedTransactionStore overload feeds them in. */
export function subscriptionInputs(rows) {
  return rows.filter(tx => !tx.deleted && !tx.transfer && !tx.excluded).map(tx => ({
    id: tx.id, account: tx.account,
    at: tx.at ?? new Date(`${tx.date}T12:00:00`).getTime(), amount: (tx.signedCents ?? tx.cents) / 100,
    merchantName: tx.merchantName ?? tx.merchant, logo: tx.logo || '', isIncome: tx.income === true,
    category: tx.category === 'uncategorized' ? null : tx.category,
  }));
}

// Resolve the same latest per-plan decision as the subscription list, before
// the general bill detector has a chance to combine two sibling schedules.
export function planForecast(inputs, preferences, referenceAt) {
  const claimed = new Set(), events = [];
  const keys = [...(preferences.dismissed || []), ...(preferences.manual || [])];
  if (!keys.some(k => k.startsWith('avp1:'))) return {claimed, events};
  const today = midnight(referenceAt), end = addDays(today, 30);
  detectSubscriptions(inputs, { ...preferences, referenceAt, onPlan(chain, choice, next) {
    const ids = chain.map(tx=>tx.id);
    ids.forEach(id=>claimed.add(id));
    const {cycle} = choice;
    if (choice.hidden || next < addDays(today,-cycle.grace)) return;
    for (let n=0; n<=7; n++) {
      const at = n ? advance(next,cycle,n) : next;
      if (at>=end) break;
      if (at>=today) events.push({id:`plan|${chain[0].id}|${n}`, merchant:chain[0].merchantName,
        at, amount:chain[0].amount, isIncome:false, isAnnual:cycle.value===365, transactionIDs:ids});
    }
  }});
  return {claimed, events};
}
