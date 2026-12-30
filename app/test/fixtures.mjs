export const householdId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
export const userId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
export function fixture({ owner = true, members = 1, hasAccess = true, suffix = '' } = {}) {
  const household = householdId + suffix, user = userId + suffix;
  return {
    profile: { user: { id: user, email: 'test@example.com', display_name: `Test account${suffix}` }, household: { id: household, name: `Test household${suffix}`, is_owner: owner }, members: Array.from({ length: members }, (_, i) => ({ id: i ? 'other-member' : user, is_you: !i })) },
    billing: { household_id: household, has_access: hasAccess, status: hasAccess ? 'active' : 'expired' },
    payload: { household_id: household, changes: {
      categories: [{ id: 'groceries', household_id: household, name: 'Groceries', color_hex: '5FAF87', sort_order: 0 }, { id: 'investments', household_id: household, name: 'Investments', default_slug: 'investments' }, { id: 'income', household_id: household, name: 'Income', default_slug: 'income' }],
      transactions: [
        { id: 'tx-1', household_id: household, date: '2026-10-25T12:00:00Z', merchant_name: 'Example market', amount: 123.45, category_id: 'groceries', is_income: false },
        { id: 'tx-2', household_id: household, date: '2026-10-15T12:00:00Z', merchant_name: 'Example salary', amount: 4000, category_id: 'income', is_income: true },
      ],
      manual_accounts: [{ id: 'manual-1', household_id: household, name: 'Example asset', balance: 10000, is_asset: true }],
      net_worth_snapshots: [
        { id: 'snapshot-1', household_id: household, date: '2026-09-25T00:00:00.000Z', total_assets: '2000.00', total_liabilities: '500.00', manual_assets: '9000.00', manual_liabilities: '0.00', version: 1 },
        { id: 'snapshot-2', household_id: household, date: '2026-10-25T00:00:00.000Z', total_assets: '3000.00', total_liabilities: '500.00', manual_assets: '10000.00', manual_liabilities: '0.00', version: 2 },
      ], user_preferences: [], transaction_purges: [],
    } },
    // GET /api/household, as the server returns it to the owner.
    household: { household: { id: household, name: `Test household${suffix}`, owner_id: user }, members: [
      { id: user, display_name: 'Test account', email: 'test@example.com', joined_at: '2026-06-01T00:00:00Z', is_owner: owner, is_you: true },
      { id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', display_name: 'Partner', email: 'partner@example.com', joined_at: '2026-11-03T21:00:50Z', is_owner: !owner, is_you: false },
    ], pending_invites: owner ? [{ id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', invited_email: 'new@example.com', expires_at: '2026-12-26T00:00:00Z' }] : [], pending_invite_count: 1 },
    // /list_connected_accounts and /get_balances, as the server returns them.
    items: [{ item_id: `item-1${suffix}`, institution_name: 'Example Bank', can_manage: true }],
    balances: { [`item-1${suffix}`]: { accounts: [
      { id: 'acct-checking', name: 'Checking', type: 'depository', subtype: 'checking', mask: '1111', balances: { current: 2500.5, iso_currency_code: 'USD' } },
      { id: 'acct-card', name: 'Card', type: 'credit', subtype: 'credit card', mask: '2222', balances: { current: 420.25, iso_currency_code: 'USD' } },
      { id: 'acct-other', name: 'Other', type: 'other', subtype: null, mask: null, balances: { current: 5 } },
    ] } },
  };
}
export function fakeAuth() {
  let user = null, watcher = () => {};
  const calls = [];
  return {
    calls, beforeReauthenticate: null,
    currentUser: () => user,
    subscribe(callback) { watcher = callback; queueMicrotask(() => callback(user)); return () => { watcher = () => {}; }; },
    switchUser(uid = null) { user = uid ? { uid, email: 'test@example.com' } : null; watcher(user); },
    async signIn(email, password) { if (password !== 'sample-password') throw { code: 'auth/invalid-credential' }; this.switchUser('firebase-test'); },
    async signInApple() { this.switchUser('firebase-test'); },
    async signOut() { calls.push('sign-out'); this.switchUser(); },
    async token(target, fresh) { calls.push(fresh ? 'fresh-token' : 'token'); return `test-token-${target.uid}`; },
    async reauthenticate(target) { calls.push('reauthenticate'); await this.beforeReauthenticate?.(); },
    provider: () => 'password',
  };
}
export function fakeServer(data = fixture()) {
  const requests = [];
  const fetchImpl = async (url, options) => {
    requests.push({ path: new URL(url).pathname, method: options.method, headers: options.headers, cache: options.cache, credentials: options.credentials, body: options.body ? JSON.parse(options.body) : undefined });
    const path = new URL(url).pathname;
    let body;
    if (path === '/api/auth/me') body = data.profile;
    else if (path === '/api/billing/status') body = data.billing;
    else if (path === '/api/sync/pull') body = data.payload;
    else if (path === '/list_connected_accounts' && options.method === 'POST') body = { items: data.items };
    else if (path === '/create_update_link_token' && options.method === 'POST') body = data.linkToken || { link_token: 'link-test', web: true };
    else if (path === '/disconnect_account' && options.method === 'POST') {
      const id = JSON.parse(options.body).item_id;
      const reply = data.disconnect ? await data.disconnect(id) : { status: 200, body: { success: true } };
      if (reply.body?.success || reply.removed) data.items = data.items.filter(item => item.item_id !== id);
      if (reply.lost) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else if (['/turn_off_account', '/turn_on_account'].includes(path) && options.method === 'POST') {
      const { item_id: item, account_id: id } = JSON.parse(options.body), off = path === '/turn_off_account', bank = data.balances[item];
      const reply = data.switchAccount ? await data.switchAccount({ item, id, off }) : { status: 200, body: { success: true, [off ? 'removed' : 'added']: 3 } };
      if (reply.body?.success || reply.changed) {
        const [from, to] = off ? [bank.accounts, bank.turned_off] : [bank.turned_off, bank.accounts];
        const [account] = from.splice(from.findIndex(row => row.id === id), 1);
        to.push(off ? { ...account, was: account.balances, balances: undefined } : { ...account, balances: account.was });
      }
      if (reply.lost) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else if (path === '/get_balances' && options.method === 'POST') { body = data.balances[JSON.parse(options.body).item_id]; if (!body || body.code) return new Response(JSON.stringify(body || {}), { status: 500 }); }
    else if (path === '/api/sync/push' && data.settingsPush) body = await data.settingsPush(JSON.parse(options.body));
    else if (path === '/api/auth/export') body = { transactions: data.payload.changes.transactions };
    else if (path === '/api/auth/account' && options.method === 'DELETE') body = { message: 'Account deleted.', provider_cleanup: 'queued' };
    else if (path === '/api/household' && options.method === 'GET') {
      if (data.householdReply) { const reply = await data.householdReply(); return new Response(JSON.stringify(reply.body), { status: reply.status }); }
      body = data.household;
    }
    else if (['/api/household/invite', '/api/household/leave'].includes(path) && options.method === 'POST') {
      const invite = path.endsWith('invite');
      const reply = data.householdPost ? await data.householdPost(path, options.body ? JSON.parse(options.body) : null)
        : { status: invite ? 201 : 200, body: invite ? { message: 'Invite created.', invite_token: 'CANDOR-ABCD-2345-WXYZ-6789', email_delivery: 'accepted' } : { message: 'Left household.' } };
      if (reply.lost) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else if (/^\/api\/household\/(members|invite)\/[^/]+$/.test(path) && options.method === 'DELETE') {
      const reply = data.householdDelete ? await data.householdDelete(path) : { status: 200, body: { message: 'Done.' } };
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else if (path === '/api/weekly-email') {
      const request = options.method === 'POST' ? JSON.parse(options.body) : null;
      const reply = data.weeklyEmail ? await data.weeklyEmail(request)
        : { status: 200, body: { available: false, enabled: false, time_zone: null, notice_version: 'weekly-email-v2', household_id: data.profile.household.id } };
      if (reply.lost) throw new TypeError('Failed to fetch');
      return new Response(reply.text ?? JSON.stringify(reply.body), { status: reply.status });
    }
    else if (path === '/api/withdrawn') {
      const reply = data.withdrawn ? await data.withdrawn(options.method === 'POST' ? JSON.parse(options.body).id : null)
        : { status: 200, body: { ids: [], household_id: data.profile.household.id } };
      if (reply.lost) throw new TypeError('Failed to fetch');
      return new Response(reply.text ?? JSON.stringify(reply.body), { status: reply.status });
    }
    else if (path === '/api/ask/consent') {
      const request = options.method === 'POST' ? JSON.parse(options.body) : null;
      const reply = data.askConsent ? await data.askConsent(request)
        : { status: 200, body: { agreed: request ? request.agreed : true, household_ready: request ? request.agreed : true, available: true, roster: 'initial', decision: 'd1', notice_version: 'ai-questions-v2', household_id: data.profile.household.id } };
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else if (path === '/api/ask' && options.method === 'POST') {
      // Like a real fetch, a cancelled request rejects at once.
      const cancelled = new Promise((_, reject) => {
        const stop = () => reject(new DOMException('The request was cancelled.', 'AbortError'));
        if (options.signal?.aborted) stop(); else options.signal?.addEventListener('abort', stop, { once: true });
      });
      const reply = await Promise.race([data.ask ? data.ask(JSON.parse(options.body)) : { status: 200, body: { answer: 'You spent $130.00 on groceries in October.', cap_reached: false } }, cancelled]);
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }
    else throw new Error('Unexpected test request');
    return new Response(JSON.stringify(body), { status: 200 });
  };
  return { requests, fetchImpl };
}
