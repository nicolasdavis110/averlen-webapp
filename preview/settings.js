// Keep the wire format compatible with SettingsSync and MerchantRuleStore on iOS.
export const keys = {
  people: 'candor_p2p_category_id', cash: 'candor_atm_category_id',
  investments: 'candor_include_investments', trends: 'candor_trends_excluded_ids',
};

export function merchantKey(raw, exact = false) {
  const fallback = raw.trim().toLowerCase();
  const words = fallback.replace(/\s+/g, ' ').replace(/^[a-z0-9&]{2,6}\s*\*\s*/, '')
    .replace(/#\s*\d+|\*\s*\w+\s*$|\b\d{4,}\b/g, ' ').replace(/\d{1,2}\/\d{1,2}(\/\d{2,4})?/g, ' ')
    .trim().split(/\s+/);
  const noise = 'llc inc co corp ltd online payment autopay recurring subscription purchase authorized card pos debit credit transaction store'.split(' ');
  while (!exact && noise.includes(words.at(-1))) words.pop();
  return words.join(' ') || fallback;
}

async function settingsId(namespace, key) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(namespace + ':' + key));
  const bytes = new Uint8Array(digest, 0, 16);
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (byte, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export async function change(table, previous, data, purge = false) {
  const base_version = previous ? Number(previous.version) : 0;
  if (!Number.isSafeInteger(base_version) || base_version < 0 || (previous && !base_version)) throw Error('Missing version');
  let id = previous?.id;
  if (!id) {
    if (table === 'merchant_rules') id = await settingsId('merchant_rule', data.merchant_name);
    else if (table === 'recurring_overrides') id = await settingsId('recurring_override', data.merchant_key);
    else if (table === 'user_preferences') id = await settingsId('user_preference', data.pref_key);
    else id = crypto.randomUUID();
  }
  if (!data) {
    if (!previous || (purge && (table !== 'transactions' || !previous.is_deleted))) throw Error('Invalid deletion');
    const deletion = { id, base_version, op: 'delete' };
    if (purge) deletion.purge = true;
    if (purge && previous.plaid_id) {
      deletion.purge_protocol = 2;
      deletion.plaid_id = previous.plaid_id;
      if (previous.plaid_item_id) deletion.plaid_item_id = previous.plaid_item_id;
    }
    return deletion;
  }
  return { id, base_version, op: 'upsert', data: { ...data, id } };
}

export function restoreData(row) {
  const fields = ['date', 'merchant_name', 'amount', 'note', 'is_income', 'source', 'plaid_id', 'plaid_item_id',
    'merchant_logo_url', 'needs_categorization', 'is_atm', 'is_internal_transfer', 'category_id', 'auto_categorized_by'];
  return { ...Object.fromEntries(fields.map(key => [key, row[key]])), is_deleted: false, deleted_date: null };
}
