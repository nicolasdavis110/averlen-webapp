// Only server-filtered household rows enter this adapter. Never infer access
// from purchase metadata or read directly from Firebase/SQL financial stores.
export class DataError extends Error {
  constructor(code) { super(code); this.code = code; }
}
export function cents(value) {
  const input = typeof value === 'number' ? String(value) : value;
  if (typeof input !== 'string' || !/^-?\d+(?:\.\d{1,2})?$/.test(input)) throw new DataError('INVALID_FINANCIAL_VALUE');
  const negative = input.startsWith('-'), [whole, fraction = ''] = input.replace('-', '').split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(amount)) throw new DataError('INVALID_FINANCIAL_VALUE');
  return negative ? -amount : amount;
}
const text = value => typeof value === 'string' ? value : '';
const flag = value => { if (value == null) return false; if (typeof value !== 'boolean') throw new DataError('INVALID_SYNC_RESPONSE'); return value; };
// Timestamps (transactions.date) display on the browser's local calendar, as
// iOS does. Postgres DATE columns (snapshots) carry no time: node-pg serializes
// them as UTC midnight, so the local conversion would move US users back a day.
function day(value, { calendarDate = false } = {}) {
  if (typeof value !== 'string') throw new DataError('INVALID_DATE');
  if (calendarDate && /^\d{4}-\d{2}-\d{2}T00:00:00(?:\.0+)?Z$/.test(value)) return day(value.slice(0, 10));
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    const instant = new Date(value);
    if (!Number.isFinite(instant.getTime())) throw new DataError('INVALID_DATE');
    return `${instant.getFullYear()}-${String(instant.getMonth() + 1).padStart(2, '0')}-${String(instant.getDate()).padStart(2, '0')}`;
  }
  const date = value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(`${date}T12:00:00Z`)) || new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) !== date) throw new DataError('INVALID_DATE');
  return date;
}
// The exact moment, for Subscriptions, which measures gaps the way the iPhone
// does (parseServerDate: a date with no time is local midnight).
function instant(value) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) { const [y, m, d] = value.split('-').map(Number); return new Date(y, m - 1, d).getTime(); }
  return new Date(value).getTime();
}
// Same rule as PlaidRemoteLogo on iOS: only https artwork served by Plaid.
function plaidLogo(value) {
  if (typeof value !== 'string' || !value) return '';
  try { const url = new URL(value); const host = url.hostname.toLowerCase(); return url.protocol === 'https:' && (host === 'plaid.com' || host.endsWith('.plaid.com')) ? url.href : ''; } catch { return ''; }
}
// The app saves the pension beside the plan, so versions up to 1.0.30 can't
// erase it when they save the plan (RetirementPlanStore.pensionKey on iOS).
const withPension = (plan, pension) => plan && typeof plan === 'object' && !Array.isArray(plan) ? { ...plan, pension: pension ?? null } : plan ?? null;
const plainObject = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
function rows(value) { if (!Array.isArray(value)) throw new DataError('INVALID_SYNC_RESPONSE'); return value; }
function belongs(row, householdId) {
  if (!row || typeof row.id !== 'string' || row.household_id !== householdId) throw new DataError('HOUSEHOLD_CHANGED');
  return true;
}
function recurringChoices(overrides) {
  // The iPhone's subscription choices ("not a subscription" / "add as one"),
  // applied in server version order as SyncManager.applyRemoteRecurringOverrides does.
  const manualRecurring = new Set(), dismissedRecurring = new Set();
  for (const row of overrides) {
    const key = row.merchant_key;
    if (typeof key !== 'string') continue;
    if (flag(row.is_deleted)) { manualRecurring.delete(key); dismissedRecurring.delete(key); }
    else if (row.override_type === 'manual') { dismissedRecurring.delete(key); manualRecurring.add(key); }
    else if (row.override_type === 'dismissed') { manualRecurring.delete(key); dismissedRecurring.add(key); }
  }
  return { manual: [...manualRecurring], dismissed: [...dismissedRecurring] };
}

const uncategorizedCategory = () => ({ id: 'uncategorized', name: 'Uncategorized', color: '#6C6E73', icon: 'bag' });
function categoryViews(categoryRows, householdId) {
  return categoryRows.filter(row => belongs(row, householdId) && !flag(row.is_deleted)).map(row => ({
    id: row.id, name: text(row.name) || 'Unnamed category',
    color: /^[\da-f]{6}$/i.test(text(row.color_hex).replace('#', '')) ? `#${row.color_hex.replace('#', '')}` : '#6C6E73',
    icon: text(row.icon) || 'bag', excluded: flag(row.is_excluded), income: row.default_slug === 'income', slug: text(row.default_slug),
    transfer: row.default_slug === 'internal_transfers', order: Number(row.sort_order) || 0,
  })).sort((a, b) => a.order - b.order);
}

export function normalizeSnapshot(profile, billing, payload) {
  const householdId = profile?.household?.id;
  if (!householdId || !profile.user?.id || !Array.isArray(profile.members) || billing?.household_id !== householdId || payload?.household_id !== householdId) throw new DataError('HOUSEHOLD_CHANGED');
  const changes = payload.changes;
  if (!changes) throw new DataError('INVALID_SYNC_RESPONSE');
  const categoryRows = rows(changes.categories);
  const categories = categoryViews(categoryRows, householdId);
  const categoryMap = new Map(categories.map(row => [row.id, row]));
  const preferences = new Map();
  for (const row of rows(changes.user_preferences || [])) {
    belongs(row, householdId);
    if (row.user_id != null && row.user_id !== profile.user.id) throw new DataError('HOUSEHOLD_CHANGED');
    if (flag(row.is_deleted)) continue;
    // iOS stores every preference as {"v": value} (SyncManager.encodePreferenceValue).
    let value = row.pref_value;
    if (typeof value === 'string') { try { value = JSON.parse(value); } catch { throw new DataError('INVALID_SYNC_RESPONSE'); } }
    if (value && typeof value === 'object' && !Array.isArray(value) && 'v' in value) value = value.v;
    preferences.set(row.pref_key, value);
  }
  const trendExclusions = preferences.get('candor_trends_excluded_ids') || [];
  if (!Array.isArray(trendExclusions)) throw new DataError('INVALID_SYNC_RESPONSE');
  const trendExcludedIds = new Set(trendExclusions.map(id => String(id).toLowerCase()));
  const includeInvestments = preferences.get('candor_include_investments') === true;
  const purges = new Set(rows(changes.transaction_purges || []).map(row => row.id));
  const editableKeys = new Set(['candor_debt_loans', 'candor_retirement_income_v1', 'candor_p2p_category_id', 'candor_atm_category_id', 'candor_include_investments', 'candor_trends_excluded_ids']);
  const settings = {
    categories: categoryRows,
    recurring_overrides: rows(changes.recurring_overrides || []).filter(row => belongs(row, householdId)),
    merchant_rules: rows(changes.merchant_rules || []).filter(row => belongs(row, householdId)),
    transaction_rules: rows(changes.transaction_rules || []).filter(row => belongs(row, householdId)),
    user_preferences: (changes.user_preferences || []).filter(row => editableKeys.has(row.pref_key)),
    preferences: Object.fromEntries([...preferences].filter(([key]) => editableKeys.has(key))),
    transactions: [],
  };
  let needsUncategorized = false;
  // One unreadable transaction (a bad date or amount) used to blank the whole
  // web app. Skip it and count it instead. Rows from another household, and a
  // non-boolean is_deleted, still fail the whole snapshot: those mean the
  // response itself can't be trusted, not that one record is damaged.
  let skippedTransactions = 0;
  // The saved rows behind `transactions`, for the version and fields a delete needs.
  const savedRows = new Map();
  const transactions = rows(changes.transactions).filter(row => belongs(row, householdId) && !flag(row.is_deleted) && !purges.has(row.id)).flatMap(row => {
    let converted;
    try { converted = transactionFromRow(row); } catch (error) {
      if (!(error instanceof DataError) || error.code === 'HOUSEHOLD_CHANGED') throw error;
      skippedTransactions += 1;
      return [];
    }
    if (converted.uncategorized) needsUncategorized = true;
    delete converted.uncategorized;
    savedRows.set(row.id, row);
    return [converted];
  }).sort((a, b) => b.date.localeCompare(a.date));
  function transactionFromRow(row) {
    const category = categoryMap.get(row.category_id);
    return {
      uncategorized: !category,
      id: row.id, date: day(row.date), merchant: text(row.merchant_name) || 'Transaction',
      // Coming up reads the name and amount exactly as synced, as the iPhone does.
      ...(row.plaid_item_id ? { account: text(row.plaid_item_id) } : {}),
      merchantName: text(row.merchant_name), signedCents: cents(row.amount), at: instant(row.date),
      cents: Math.abs(cents(row.amount)), category: category?.id || 'uncategorized',
      income: flag(row.is_income),
      transfer: flag(row.is_internal_transfer) || category?.transfer === true,
      // "Count investments as expenses" off leaves investment money out both
      // ways, as on iOS: a brokerage or IRA withdrawal is not income.
      excluded: category?.excluded === true || (categoryRows.find(cat => cat.id === row.category_id)?.default_slug === 'investments' && !includeInvestments),
      trendExcluded: trendExcludedIds.has(row.id.toLowerCase()), note: text(row.note), logo: plaidLogo(row.merchant_logo_url),
    };
  }
  for (const row of changes.transactions) {
    if (!row.is_deleted || purges.has(row.id)) continue;
    try { settings.transactions.push({ ...row, display: transactionFromRow(row) }); }
    catch { skippedTransactions++; }
  }
  settings.transactions.sort((a, b) => Date.parse(b.deleted_date) - Date.parse(a.deleted_date));
  if (needsUncategorized) categories.push(uncategorizedCategory());
  const accounts = rows(changes.manual_accounts).filter(row => belongs(row, householdId) && !flag(row.is_deleted)).map(row => ({
    id: row.id, name: text(row.name) || 'Manual account', cents: flag(row.is_asset) ? cents(row.balance) : Math.abs(cents(row.balance)),
    asset: flag(row.is_asset), manual: true, type: flag(row.is_asset) ? 'Other Assets' : 'Other Liabilities',
    updatedAt: text(row.last_updated), institution: 'Manual', mask: '', icon: text(row.icon),
  }));
  const historyByDate = new Map();
  for (const row of rows(changes.net_worth_snapshots)) {
    belongs(row, householdId);
    if (flag(row.is_deleted)) continue;
    const assets = cents(row.total_assets) + cents(row.manual_assets);
    const liabilities = cents(row.total_liabilities) + cents(row.manual_liabilities);
    // A day saved with nothing in it means balances hadn't loaded, not $0.
    if (!assets && !liabilities) continue;
    const date = day(row.date, { calendarDate: true });
    const prior = historyByDate.get(date);
    if (!prior || Number(row.version) >= prior.version) historyByDate.set(date, { date, assets, liabilities, cents: assets - liabilities, version: Number(row.version) || 0 });
  }
  return {
    profile, billing: { hasAccess: billing.has_access === true, status: text(billing.status), expiresAt: billing.access_expires_at || null, isPurchaser: billing.is_purchaser === true ? true : billing.is_purchaser === false ? false : null, productId: text(billing.product_id), trialEndsAt: billing.trial_ends_at || null },
    settings, transactions, savedRows, skippedTransactions, categories, accounts, history: [...historyByDate.values()].sort((a, b) => a.date.localeCompare(b.date)), householdId,
    // Planning blobs are parsed by preview/planning.js, which rejects any
    // shape the app itself would not accept.
    plans: {
      retirement: withPension(preferences.get('candor_retirement_plan'), preferences.get('candor_retirement_pension')), loans: preferences.get('candor_debt_loans') ?? null,
      ownership: preferences.get('candor_ownership_split') ?? null,
      nicknames: plainObject(preferences.get('candor_account_nicknames')), hideIdle: preferences.get('candor_hide_idle_accounts') === true,
      recurring: recurringChoices(settings.recurring_overrides),
    },
    bankAccounts: [], accountsOff: [], canSwitchAccounts: false, banksUnavailable: null, banksToSignIn: [], bankNames: [],
  };
}

// Apply only acknowledged edits. Keep the session object stable so a save
// cannot reset the dashboard, an open conversation, or the bank read time.
export function applyConfirmedChanges(snapshot, changes, versions) {
  const settings = { ...snapshot.settings };
  const plans = { ...snapshot.plans };
  let { transactions, categories, savedRows } = snapshot;
  for (const [table, edits] of Object.entries(changes)) {
    if (!edits.length) continue;
    const byId = new Map(edits.map(edit => [edit.id, edit]));
    const previous = settings[table];
    settings[table] = previous.filter(row => !byId.has(row.id));
    for (const edit of edits) {
      const version = versions.get(edit.id);
      if (table === 'transactions') {
        // The only web transaction writes are delete, purge and restore. The deleted
        // record already has a validated display row, including its signed amount.
        if (edit.op === 'delete' && !edit.purge) {
          const display = transactions.find(row => row.id === edit.id);
          settings.transactions.unshift({ ...savedRows.get(edit.id), version, is_deleted: true, deleted_date: new Date().toISOString(),
            display: { ...display, uncategorized: display.category === 'uncategorized' } });
          transactions = transactions.filter(row => row !== display);
          savedRows = new Map(savedRows);
          savedRows.delete(edit.id);
        }
        if (edit.op === 'upsert') {
          const { display, ...saved } = previous.find(row => row.id === edit.id);
          const { uncategorized, ...restored } = display;
          savedRows = new Map(savedRows).set(edit.id, { ...saved, ...edit.data, version });
          transactions = [...transactions, restored].sort((a,b) => b.date.localeCompare(a.date));
          if (uncategorized && !categories.some(c => c.id === 'uncategorized')) {
            categories = [...categories, uncategorizedCategory()];
          }
        }
      } else if (edit.op === 'upsert') {
        settings[table].push({ ...edit.data, id: edit.id, household_id: snapshot.householdId, version, is_deleted: false });
      } else if (table === 'merchant_rules') {
        // Re-adding a deterministic merchant key needs the deletion version.
        const prior = previous.find(row => row.id === edit.id);
        settings[table].push({ ...prior, version, is_deleted: true });
      }
    }
  }
  if (changes.categories) {
    categories = categoryViews(settings.categories, snapshot.householdId);
    if (snapshot.categories.some(c => c.id === 'uncategorized')) categories.push(uncategorizedCategory());
  }
  if (changes.recurring_overrides) plans.recurring = recurringChoices(settings.recurring_overrides);
  if (changes.user_preferences) {
    const prefs = { ...settings.preferences };
    for (const { data } of changes.user_preferences) prefs[data.pref_key] = data.pref_value.v;
    settings.preferences = prefs;
    plans.loans = prefs.candor_debt_loans ?? null;
    const keys = new Set(changes.user_preferences.map(edit => edit.data.pref_key));
    if (keys.has('candor_trends_excluded_ids') || keys.has('candor_include_investments')) {
      const hidden = new Set((prefs.candor_trends_excluded_ids || []).map(id => id.toLowerCase()));
      const investments = new Set(categories.filter(c => c.slug === 'investments' && !c.excluded).map(c => c.id));
      function updateFlags(row) {
        const trendExcluded = hidden.has(row.id.toLowerCase());
        const excluded = investments.has(row.category) ? prefs.candor_include_investments !== true : row.excluded;
        return trendExcluded === row.trendExcluded && excluded === row.excluded ? row : { ...row, trendExcluded, excluded };
      }
      transactions = transactions.map(updateFlags);
      settings.transactions = settings.transactions.map(row => ({ ...row, display: updateFlags(row.display) }));
    }
  }
  Object.assign(snapshot, { settings, plans, transactions, savedRows, categories });
}

// Balances from /get_balances (Plaid accounts/get, cached, no extra charge).
// Same buckets as the app: depository and investment are assets; credit and
// loan are liabilities; anything else is left out of net worth, as on iOS.
export function normalizeBankAccounts(items) {
  const accounts = [];
  for (const { item, response } of items) {
    if (!item || typeof item.item_id !== 'string' || !Array.isArray(response?.accounts)) throw new DataError('INVALID_BALANCES');
    for (const account of response.accounts) {
      if (!account || typeof account.id !== 'string') throw new DataError('INVALID_BALANCES');
      const type = text(account.type), current = account.balances?.current;
      if (!['depository', 'investment', 'credit', 'loan'].includes(type)) continue;
      if (current != null && (typeof current !== 'number' || !Number.isFinite(current))) throw new DataError('INVALID_BALANCES');
      accounts.push({
        id: account.id, itemId: item.item_id, institution: text(item.institution_name) || 'Connected bank', name: text(account.name) || 'Account',
        mask: text(account.mask), type, subtype: text(account.subtype), currency: text(account.balances?.iso_currency_code),
        ...(current == null ? { missingBalance: true } : {}), balance: current ?? 0, asset: type === 'depository' || type === 'investment',
      });
    }
  }
  return accounts;
}

// Accounts someone turned off inside a connected bank. The server names them
// without a balance and leaves them out of everything else. An older server
// doesn't send the list; then the page doesn't offer to turn accounts off.
export function accountsTurnedOff(items) {
  return items.flatMap(({ item, response }) => (Array.isArray(response?.turned_off) ? response.turned_off : [])
    .filter(account => typeof account?.id === 'string' && account.id)
    .map(account => ({ id: account.id, itemId: item.item_id, name: text(account.name) || 'Account', mask: text(account.mask), type: text(account.type) })));
}
export const canSwitchAccounts = items => items.length > 0 && items.every(({ response }) => Array.isArray(response?.turned_off));
