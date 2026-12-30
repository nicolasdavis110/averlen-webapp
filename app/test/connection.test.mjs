import test from 'node:test';
import assert from 'node:assert/strict';
import { createConnection, safeMessage, resetTime } from '../connection.js';
import { fixture, fakeAuth, fakeServer } from './fixtures.mjs';

const delay = () => new Promise(resolve => setTimeout(resolve, 0));
async function until(predicate) { for (let i = 0; i < 100; i++) { if (predicate()) return; await delay(); } assert.fail('Expected state transition did not occur'); }
async function setup(data = fixture(), overrides = {}) {
  const auth = fakeAuth(), server = fakeServer(data), events = [];
  const connection = createConnection({ auth, baseUrl: 'https://backend.example', deviceId: async () => '00000000-0000-4000-8000-000000000001', onState: event => events.push(event), fetchImpl: server.fetchImpl, ...overrides });
  auth.switchUser('firebase-test'); await until(() => events.at(-1)?.phase === 'ready');
  return { auth, server, events, connection };
}
test('existing-account loading only reads saved-data endpoints and uses no-store authenticated requests', async () => {
  const { server, connection } = await setup();
  assert.deepEqual(server.requests.map(row => row.path), ['/api/auth/me', '/api/billing/status', '/api/sync/pull', '/list_connected_accounts', '/get_balances']);
  assert.ok(server.requests.every(row => row.cache === 'no-store' && row.credentials === 'omit' && row.headers.Authorization.startsWith('Bearer test-token')));
  assert.ok(server.requests.slice(0, 3).every(row => row.method === 'GET'));
  // Balance reads are POSTs only because the server routes take item_id in a JSON body.
  assert.deepEqual(server.requests.slice(3).map(row => [row.method, row.headers['Content-Type'], row.body]), [['POST', 'application/json', {}], ['POST', 'application/json', { item_id: 'item-1' }]]);
  connection.dispose();
});
test('bank balances load read-only and match the app\'s asset and liability buckets', async () => {
  const { events, connection } = await setup();
  const data = events.at(-1).data;
  assert.equal(data.banksUnavailable, null);
  assert.deepEqual(data.bankAccounts.map(account => [account.id, account.asset, account.balance, account.institution]), [['acct-checking', true, 2500.5, 'Example Bank'], ['acct-card', false, 420.25, 'Example Bank']]);
  connection.dispose();
});
test('no plan means no bank balance requests', async () => {
  const { server, events, connection } = await setup(fixture({ hasAccess: false }));
  assert.ok(!server.requests.some(row => ['/list_connected_accounts', '/get_balances'].includes(row.path)));
  assert.deepEqual(events.at(-1).data.bankAccounts, []);
  connection.dispose();
});
test('a failed bank read keeps saved records available', async () => {
  const data = fixture(); data.balances = {};
  const { events, connection } = await setup(data);
  assert.equal(events.at(-1).phase, 'ready');
  assert.equal(events.at(-1).data.transactions.length, 2);
  assert.deepEqual(events.at(-1).data.bankAccounts, []);
  assert.ok(events.at(-1).data.banksUnavailable);
  connection.dispose();
});
test('sign-out clears ready state before awaiting Firebase completion', async () => {
  const { auth, events, connection } = await setup();
  let finish; auth.signOut = () => new Promise(resolve => { finish = resolve; });
  const signOut = connection.signOut();
  assert.equal(events.at(-1).phase, 'signed-out'); assert.equal(events.at(-1).data, undefined);
  finish(); await signOut; connection.dispose();
});
test('a delayed response from the old account cannot reappear after switching accounts', async () => {
  const auth = fakeAuth(), events = [], first = fixture(), second = fixture({ suffix: '-second' });
  let releaseFirst;
  const deferred = new Promise(resolve => { releaseFirst = resolve; });
  const connection = createConnection({ auth, baseUrl: 'https://backend.example', deviceId: async () => 'device', onState: event => events.push(event), fetchImpl: async (url, options) => {
    const isFirst = options.headers.Authorization.endsWith('first'); const data = isFirst ? first : second;
    const path = new URL(url).pathname;
    if (isFirst && path === '/api/sync/pull') await deferred; // Deliberately ignores abort to exercise the generation check.
    const body = path === '/api/auth/me' ? data.profile : path === '/api/billing/status' ? data.billing : data.payload;
    return new Response(JSON.stringify(body));
  } });
  auth.switchUser('first'); await delay(); auth.switchUser('second');
  await until(() => events.at(-1)?.phase === 'ready'); releaseFirst(); await delay();
  assert.equal(events.at(-1).data.householdId, second.profile.household.id);
  assert.ok(events.filter(event => event.phase === 'ready').every(event => event.data.householdId === second.profile.household.id));
  connection.dispose();
});
test('expired subscriptions can still read and export saved data after fresh authentication', async () => {
  const { auth, server, events, connection } = await setup(fixture({ hasAccess: false }));
  assert.equal(events.at(-1).data.billing.hasAccess, false);
  await connection.exportData('sample-password');
  assert.equal(server.requests.at(-1).path, '/api/auth/export');
  const reauth = auth.calls.indexOf('reauthenticate');
  assert.ok(reauth >= 0 && auth.calls.slice(reauth + 1).includes('fresh-token'));
  connection.dispose();
});
test('shared owners cannot send a deletion request and must transfer ownership first', async () => {
  const { auth, server, connection } = await setup(fixture({ owner: true, members: 2 }));
  await assert.rejects(connection.deleteAccount('sample-password'), { code: 'TRANSFER_OWNERSHIP_FIRST' });
  assert.ok(!server.requests.some(row => row.method === 'DELETE'));
  assert.ok(!auth.calls.includes('reauthenticate')); connection.dispose();
});
test('deletion refreshes identity, revalidates the current household, deletes server data first, then signs out', async () => {
  const { auth, server, events, connection } = await setup();
  const result = await connection.deleteAccount('sample-password');
  assert.equal(result.provider_cleanup, 'queued');
  assert.deepEqual(server.requests.slice(-2).map(row => [row.path, row.method]), [['/api/auth/me', 'GET'], ['/api/auth/account', 'DELETE']]);
  assert.ok(auth.calls.indexOf('fresh-token') > auth.calls.indexOf('reauthenticate'));
  assert.equal(auth.calls.at(-1), 'sign-out'); assert.ok(events.some(event => event.phase === 'deleted'));
  connection.dispose();
});
test('a new shared owner restriction discovered after reauthentication blocks deletion', async () => {
  const data = fixture(), { auth, server, connection } = await setup(data);
  auth.beforeReauthenticate = async () => { data.profile.members.push({ id: 'new-member' }); };
  await assert.rejects(connection.deleteAccount('sample-password'), { code: 'TRANSFER_OWNERSHIP_FIRST' });
  assert.ok(!server.requests.some(row => row.method === 'DELETE')); connection.dispose();
});
test('switching identity while confirming deletion never deletes the replacement account', async () => {
  const { auth, server, connection } = await setup();
  auth.beforeReauthenticate = async () => auth.switchUser('other-account');
  await assert.rejects(connection.deleteAccount('sample-password'), { code: 'SESSION_CHANGED' });
  assert.ok(!server.requests.some(row => row.method === 'DELETE')); connection.dispose();
});
test('an uncertain deletion clears private state and does not automatically retry the request', async () => {
  const data = fixture(), server = fakeServer(data);
  const { events, connection } = await setup(data, { fetchImpl: async (url, options) => {
    if (options.method === 'DELETE') { server.requests.push({ method: 'DELETE' }); throw new TypeError('network'); }
    return server.fetchImpl(url, options);
  } });
  await assert.rejects(connection.deleteAccount('sample-password'), { code: 'NETWORK' });
  assert.equal(server.requests.filter(row => row.method === 'DELETE').length, 1);
  assert.ok(events.some(event => event.phase === 'deletion-unconfirmed'));
  assert.ok(events.at(-1).phase !== 'ready'); connection.dispose();
});
test('provider and backend error text cannot leak into visible messages', () => {
  assert.equal(safeMessage({ code: 'unrecognized', message: 'private record or token' }), 'Could not finish this request. Please try again.');
  assert.equal(safeMessage({ code: 'auth/invalid-credential' }), 'The email or password was not recognized.');
});
test('billing and saved-data outages do not block account management or deletion', async () => {
  const data = fixture(), server = fakeServer(data);
  const { events, connection } = await setup(data, { fetchImpl: async (url, options) => {
    if (['/api/billing/status', '/api/sync/pull'].includes(new URL(url).pathname)) return new Response(JSON.stringify({ code: 'TEMPORARY_FAILURE' }), { status: 503 });
    return server.fetchImpl(url, options);
  } });
  assert.equal(events.at(-1).phase, 'ready');
  assert.equal(events.at(-1).data.billing.hasAccess, false);
  assert.equal(events.at(-1).data.recordsUnavailable.status, 503);
  assert.equal(events.at(-1).data.transactions.length, 0);
  await connection.deleteAccount('sample-password');
  assert.ok(server.requests.some(row => row.method === 'DELETE'));
  connection.dispose();
});
test('an HTML gateway error on records keeps account controls and marks records unavailable', async () => {
  const data = fixture(), server = fakeServer(data);
  const fetchImpl = async (url, options) => new URL(url).pathname === '/api/sync/pull'
    ? new Response('<html>Bad gateway</html>', { status: 502 }) : server.fetchImpl(url, options);
  const { events, connection } = await setup(data, { fetchImpl });
  assert.equal(events.at(-1).data.recordsUnavailable.status, 502);
  assert.equal(events.at(-1).data.transactions.length, 0);
  connection.dispose();
});
test('password reset asks the server for the Averlen email, without a sign-in token', async () => {
  const auth = fakeAuth(), calls = [];
  const connection = createConnection({ auth, baseUrl: 'https://backend.example/', deviceId: async () => 'device', onState: () => {}, fetchImpl: async (url, options) => {
    calls.push({ url, ...options, body: JSON.parse(options.body) });
    return { ok: true, status: 202, json: async () => ({ status: 'accepted' }) };
  } });
  await connection.resetPassword('  person@example.com ');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://backend.example/api/auth/password-reset-email');
  assert.equal(calls[0].method, 'POST');
  assert.deepEqual(calls[0].body, { email: 'person@example.com' });
  assert.equal(calls[0].headers.Authorization, undefined);
  assert.equal(calls[0].credentials, 'omit');
  connection.dispose();
});
test('password reset failures become readable messages', async () => {
  const make = fetchImpl => createConnection({ auth: fakeAuth(), baseUrl: 'https://backend.example', deviceId: async () => 'device', onState: () => {}, fetchImpl });
  const limited = make(async () => ({ ok: false, status: 429, json: async () => ({}) }));
  await assert.rejects(limited.resetPassword('a@example.com'), error => error.code === 'RATE_LIMITED' && /Too many attempts/.test(safeMessage(error)));
  const offline = make(async () => { throw new TypeError('Failed to fetch'); });
  await assert.rejects(offline.resetPassword('a@example.com'), error => error.code === 'NETWORK');
  limited.dispose(); offline.dispose();
});
test('every bank\'s balance is requested at once and results keep the listed order', async () => {
  const data = fixture();
  data.items.push({ item_id: 'item-2', institution_name: 'Second Bank', can_manage: true });
  data.balances['item-2'] = { accounts: [{ id: 'acct-savings', name: 'Savings', type: 'depository', subtype: 'savings', mask: '3333', balances: { current: 10, iso_currency_code: 'USD' } }] };
  const server = fakeServer(data);
  let inFlight = 0, peak = 0;
  const fetchImpl = async (url, options) => {
    if (!new URL(url).pathname.endsWith('/get_balances')) return server.fetchImpl(url, options);
    inFlight += 1; peak = Math.max(peak, inFlight);
    // The first bank answers last, so order must come from the list, not timing.
    await new Promise(resolve => setTimeout(resolve, JSON.parse(options.body).item_id === 'item-1' ? 20 : 0));
    inFlight -= 1;
    return server.fetchImpl(url, options);
  };
  const { events, connection } = await setup(data, { fetchImpl });
  assert.equal(peak, 2);
  assert.deepEqual(events.at(-1).data.bankAccounts.map(account => account.id), ['acct-checking', 'acct-card', 'acct-savings']);
  connection.dispose();
});
test('question bar posts the cleaned question and time zone and returns the answer', async () => {
  const { server, connection } = await setup();
  assert.ok(!server.requests.some(row => row.path === '/api/ask'), 'loading never asks a question');
  const result = await connection.ask('  How much\non groceries?\t ');
  assert.deepEqual(result, { answer: 'You spent $130.00 on groceries in October.', blocks: null, warnings: [], details: [], outcome: '', context: '', editQuestion: '', capReached: false, resetsAt: '' });
  const sent = server.requests.at(-1);
  assert.equal(sent.path, '/api/ask'); assert.equal(sent.method, 'POST');
  assert.equal(sent.cache, 'no-store'); assert.equal(sent.credentials, 'omit');
  assert.equal(sent.body.question, 'How much on groceries?');
  assert.equal(sent.body.time_zone, Intl.DateTimeFormat().resolvedOptions().timeZone);
  assert.deepEqual(Object.keys(sent.body).sort(), ['household_id', 'question', 'revision', 'time_zone']);
  assert.equal(sent.body.revision, '', 'no revision given, none sent');
  await connection.ask('Again?', { revision: 'r-123' });
  assert.equal(server.requests.at(-1).body.revision, 'r-123');
  await connection.ask('And September?', { history: ['  Groceries\nin October? '] });
  assert.deepEqual(server.requests.at(-1).body.history, ['Groceries in October?']);
  assert.equal(sent.body.household_id, fixture().profile.household.id);
  connection.dispose();
});
test('question bar refuses empty or over-long questions without a request', async () => {
  const { server, connection } = await setup();
  const before = server.requests.length;
  await assert.rejects(connection.ask('   '), { code: 'INVALID_QUESTION' });
  await assert.rejects(connection.ask('x'.repeat(301)), { code: 'INVALID_QUESTION' });
  assert.equal((await connection.ask('x'.repeat(300))).capReached, false);
  assert.equal(server.requests.length, before + 1);
  connection.dispose();
});
test('question bar keeps one question at a time and maps server answers', async () => {
  const data = fixture();
  let release; const gate = new Promise(resolve => { release = resolve; });
  const replies = [async () => { await gate; return { status: 200, body: { answer: 'Last one.', cap_reached: true } }; },
    () => ({ status: 429, body: { code: 'MONTHLY_QUESTION_LIMIT' } }),
    () => ({ status: 404, body: {} }),
    () => ({ status: 404, body: { error: 'User not found. Please register first.' } }),
    () => ({ status: 200, body: { answer: '  ', cap_reached: false } }),
    () => ({ status: 402, body: { code: 'SUBSCRIPTION_REQUIRED' } })];
  data.ask = () => replies.shift()();
  const { connection } = await setup(data);
  const first = connection.ask('One?');
  await assert.rejects(connection.ask('Two?'), { code: 'QUESTION_IN_PROGRESS' });
  release();
  assert.deepEqual(await first, { answer: 'Last one.', blocks: null, warnings: [], details: [], outcome: '', context: '', editQuestion: '', capReached: true, resetsAt: '' });
  await assert.rejects(connection.ask('Again?'), { code: 'MONTHLY_QUESTION_LIMIT', status: 429 });
  await assert.rejects(connection.ask('Old server?'), { code: 'AI_QUESTIONS_OFF' });
  // The server's own 404 means the account or household is gone, not that questions are off.
  await assert.rejects(connection.ask('Account gone?'), { code: 'NOT_REGISTERED', status: 404 });
  await assert.rejects(connection.ask('Blank?'), { code: 'QUESTION_FAILED' });
  await assert.rejects(connection.ask('Lapsed?'), { code: 'SUBSCRIPTION_REQUIRED' });
  connection.dispose();
});
test('the AI choice is read and saved separately, before any question text is sent', async () => {
  const data = fixture(), choices = [];
  data.askConsent = request => { if (request) choices.push(request); return { status: 200, body: { agreed: request ? request.agreed : false, household_ready: false, available: true, saved_on: request ? request.agreed : false, roster: 'initial', decision: request ? 'd2' : 'd1', notice_version: 'ai-questions-v2', household_id: data.profile.household.id } }; };
  const { server, connection } = await setup(data);
  const reply = (agreed, decision) => ({ agreed, householdReady: false, savedOn: agreed, available: true, roster: 'initial', decision, revision: '', noticeVersion: 'ai-questions-v2' });
  assert.deepEqual(await connection.askConsent(), reply(false, 'd1'));
  // On for this person, but the partner hasn't turned it on yet. Turning on
  // carries the notice version shown, the household members and the choice read.
  assert.deepEqual(await connection.setAskConsent(true, 'ai-questions-v2', 'initial', 'd1'), reply(true, 'd2'));
  assert.deepEqual(await connection.setAskConsent(false), reply(false, 'd2'));
  assert.deepEqual(choices, [
    { agreed: true, household_id: data.profile.household.id, notice_version: 'ai-questions-v2', roster: 'initial', decision: 'd1' },
    { agreed: false, household_id: data.profile.household.id },
  ]);
  assert.ok(!server.requests.some(row => row.path === '/api/ask'), 'no question was sent');
  connection.dispose();
});
test('transactions a bank took back are listed and kept for this household only', async () => {
  const data = fixture(), kept = [], household_id = data.profile.household.id;
  let reply = null;
  data.withdrawn = keep => { if (keep) kept.push(keep); return reply || { status: 200, body: { ids: keep ? ['b'] : ['a', 'b'], household_id } }; };
  const { connection } = await setup(data);
  assert.deepEqual(await connection.withdrawn(), ['a', 'b']);
  assert.deepEqual(await connection.withdrawn('a'), ['b']);
  assert.deepEqual(kept, ['a']);
  reply = { status: 200, body: { ids: ['c'], household_id: 'someone-else' } };
  await assert.rejects(connection.withdrawn(), { code: 'HOUSEHOLD_CHANGED' });
  reply = { status: 200, body: { household_id } };
  await assert.rejects(connection.withdrawn(), { code: 'INVALID_RESPONSE' });
  // A server from before this list has nothing to show, but a choice must not look saved.
  reply = { status: 404, text: 'Cannot GET /api/withdrawn' };
  assert.deepEqual(await connection.withdrawn(), []);
  await assert.rejects(connection.withdrawn('a'));
  connection.dispose();
});
test('the weekly email choice is this person\'s own, and turning it on carries the wording shown', async () => {
  const data = fixture(), sent = [], household_id = data.profile.household.id;
  let reply = null;
  data.weeklyEmail = request => { if (request) sent.push(request); return reply || { status: 200, body: { available: true, enabled: request?.enabled === true, time_zone: request?.time_zone ?? null, notice_version: 'weekly-email-v2', agreed_version: request?.notice_version ?? null, household_id } }; };
  const { connection } = await setup(data);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  assert.deepEqual(await connection.weeklyEmail(), { available: true, enabled: false, timeZone: '', noticeVersion: 'weekly-email-v2', agreedVersion: '' });
  assert.deepEqual(await connection.weeklyEmail('weekly-email-v2'), { available: true, enabled: true, timeZone, noticeVersion: 'weekly-email-v2', agreedVersion: 'weekly-email-v2' });
  assert.equal((await connection.weeklyEmail(null)).enabled, false);
  assert.deepEqual(sent, [{ enabled: true, time_zone: timeZone, notice_version: 'weekly-email-v2' }, { enabled: false }]);
  reply = { status: 200, body: { available: true, enabled: true, household_id: 'someone-else' } };
  await assert.rejects(connection.weeklyEmail(), { code: 'HOUSEHOLD_CHANGED' });
  reply = { status: 404, text: 'Cannot GET /api/weekly-email' };
  await assert.rejects(connection.weeklyEmail(), { code: 'WEEKLY_EMAIL_OFF' });
  reply = { status: 402, body: { error: 'x', code: 'SUBSCRIPTION_REQUIRED' } };
  await assert.rejects(connection.weeklyEmail('weekly-email-v1'), { code: 'WEEKLY_EMAIL_PLAN' });
  connection.dispose();
});
test('a question stopped partway says whether anything was already sent', async () => {
  for (const sent of [true, false]) {
    const data = fixture();
    data.ask = () => ({ status: 428, body: { error: 'Sharing changed.', code: 'AI_SHARING_CHANGED', retryable: false, may_have_sent: sent } });
    const { connection } = await setup(data);
    await assert.rejects(connection.ask('How much did we spend?'), error => error.code === 'AI_SHARING_CHANGED' && error.mayHaveSent === sent);
    connection.dispose();
  }
});
test('a consent reply for another household, a 428 and a changed notice are reported', async () => {
  const data = fixture();
  let reply = { status: 200, body: { agreed: true, notice_version: 'ai-questions-v2', household_id: 'someone-else' } };
  data.askConsent = () => reply;
  data.ask = () => ({ status: 428, body: { code: 'AI_CONSENT_REQUIRED', notice_version: 'ai-questions-v2' } });
  const { connection } = await setup(data);
  await assert.rejects(connection.askConsent(), { code: 'HOUSEHOLD_CHANGED' });
  await assert.rejects(connection.ask('First?'), { code: 'AI_CONSENT_REQUIRED', status: 428 });
  reply = { status: 409, body: { code: 'AI_NOTICE_CHANGED', error: 'Changed.' } };
  await assert.rejects(connection.setAskConsent(true, 'ai-questions-v1'), { code: 'AI_NOTICE_CHANGED' });
  reply = { status: 409, body: { code: 'AI_MEMBERS_CHANGED', error: 'Changed.' } };
  await assert.rejects(connection.setAskConsent(true, 'ai-questions-v2', 'old'), { code: 'AI_MEMBERS_CHANGED' });
  connection.dispose();
});
test('the reset time comes from the server, on answers and on the cap reply, and nonsense is ignored', async () => {
  const data = fixture(), resets = '2027-01-01T00:00:00.000Z', soon = new Date(Date.now() + 86_400_000).toISOString();
  let reply = { status: 200, body: { answer: 'Last one.', cap_reached: true, resets_at: soon } };
  data.ask = () => reply;
  const { connection } = await setup(data);
  assert.equal((await connection.ask('Last?')).resetsAt, soon);
  reply = { status: 429, body: { code: 'MONTHLY_QUESTION_LIMIT', error: 'Used.', resets_at: soon } };
  await assert.rejects(connection.ask('More?'), error => error.code === 'MONTHLY_QUESTION_LIMIT' && error.resetsAt === soon);
  reply = { status: 200, body: { answer: 'Odd.', cap_reached: true, resets_at: '2099-01-01T00:00:00Z' } };
  assert.equal((await connection.ask('Odd?')).resetsAt, '');
  assert.equal(resetTime(resets, Date.parse('2026-12-15T00:00:00Z')), resets);
  assert.equal(resetTime('not a date'), '');
  connection.dispose();
});
test('server warnings come back apart from the answer, cleaned and limited, and survive a long answer', async () => {
  const data = fixture();
  const warning = 'Some balances were unavailable. This retirement estimate may be incomplete, so we can’t assess your status.';
  data.ask = () => ({ status: 200, body: { answer: 'x'.repeat(5000), notices: [`  ${warning} `, 42, '', 'y'.repeat(400), 'a', 'b'], cap_reached: false } });
  const { connection } = await setup(data);
  const result = await connection.ask('Retirement?');
  assert.equal(result.answer.length, 4000);
  assert.deepEqual(result.warnings, [warning, 'y'.repeat(300), 'a']);
  data.ask = () => ({ status: 200, body: { answer: 'Fine.', notices: 'not a list', cap_reached: false } });
  assert.deepEqual((await connection.ask('Again?')).warnings, []);
  connection.dispose();
});
test('a question in flight is dropped when the person signs out', async () => {
  const data = fixture();
  let release; const gate = new Promise(resolve => { release = resolve; });
  data.ask = async () => { await gate; return { status: 200, body: { answer: 'Too late.', cap_reached: false } }; };
  const { connection } = await setup(data);
  const pending = connection.ask('Still there?');
  await connection.signOut();
  release();
  await assert.rejects(pending, { code: 'SESSION_CHANGED' });
  connection.dispose();
});
test('every question bar code has its own message', () => {
  for (const code of ['AI_QUESTIONS_OFF', 'INVALID_QUESTION', 'MONTHLY_QUESTION_LIMIT', 'QUESTION_IN_PROGRESS', 'ASK_RATE_LIMITED', 'QUESTION_FAILED', 'SUBSCRIPTION_REQUIRED', 'HOUSEHOLD_BUSY', 'AI_CONSENT_REQUIRED', 'AI_PARTNER_CONSENT_REQUIRED', 'AI_NOTICE_CHANGED']) {
    assert.notEqual(safeMessage({ code, status: 400 }), 'Could not finish this request. Please try again.', code);
  }
});
test('the question bar is on here, and hidden where the server does not offer it', async () => {
  const { configuration } = await import('../config.js');
  assert.equal(configuration.questionsEnabled, true);
  // The server decides who gets it. A household outside its pilot list must see
  // no icon and no Settings row unless there's a saved yes to turn off.
  const { readFile } = await import('node:fs/promises');
  const app = await readFile(new URL('../../preview/app.js', import.meta.url), 'utf8');
  assert.match(app, /const askHiddenHere = a => !a\.checked \|\| \(a\.consent !== 'error' && !a\.available && !a\.savedOn && !askAgreed\(a\)/);
  const shell = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
  assert.match(shell, /<button hidden id="ask-open".*aria-haspopup="dialog"/);
  assert.match(app, /askLauncher\.hidden = !askAvailable\(\).*askHiddenHere\(state\.ask\);/);
  assert.match(app, /openDialog\('Ask Averlen'/);
  assert.match(app, /dialog\.querySelector\('\.ask-agree input:enabled:checked'\)/);
  assert.match(app, /\(liveConfiguration\?\.questionsEnabled && state\.ask\.available\) \|\| state\.ask\.savedOn/);
});

test('a question can be cancelled at once, and its reply is never used', async () => {
  const data = fixture();
  let release; const gate = new Promise(resolve => { release = resolve; });
  data.ask = async () => { await gate; return { status: 200, body: { answer: 'Too late.', cap_reached: false } }; };
  const { connection } = await setup(data);
  const pending = connection.ask('Still there?');
  await delay();
  connection.cancelAsk();
  await assert.rejects(pending, error => error.code === 'QUESTION_CANCELLED' && error.mayHaveSent === true);
  release();
  data.ask = () => ({ status: 200, body: { answer: 'Next one.', cap_reached: false } });
  assert.equal((await connection.ask('Next?')).answer, 'Next one.', 'the next question works');
  connection.cancelAsk();
  connection.dispose();
});
test('a failed question says whether it may have reached Anthropic', async () => {
  const data = fixture();
  const replies = [() => ({ status: 502, body: { code: 'QUESTION_FAILED', may_have_sent: true } }),
    () => ({ status: 502, body: { code: 'QUESTION_FAILED', may_have_sent: false } }),
    () => ({ status: 409, body: { code: 'HOUSEHOLD_CHANGED', may_have_sent: true } }),
    () => ({ status: 429, body: { code: 'QUESTION_IN_PROGRESS' } }),
    () => ({ status: 502, body: '<html>proxy</html>' }),
    () => { throw new TypeError('network down'); },
    () => ({ status: 200, body: { answer: ' ', cap_reached: false } })];
  data.ask = () => replies.shift()();
  const { connection } = await setup(data);
  const sent = async () => { try { await connection.ask('How much?'); } catch (error) { return error.mayHaveSent; } assert.fail('expected a failure'); };
  assert.deepEqual([await sent(), await sent(), await sent(), await sent(), await sent(), await sent(), await sent()],
    [true, false, true, false, true, true, true], 'the server\'s word when it answered; may have when no Averlen answer came back');
  connection.dispose();
});
test('turning off works even when the records could not be loaded', async () => {
  const data = fixture(), choices = [];
  data.askConsent = request => { if (request) choices.push(request); return { status: 200, body: { agreed: false, household_ready: false, available: true, roster: 'initial', decision: 'd2', notice_version: 'ai-questions-v2', household_id: data.profile.household.id } }; };
  const auth = fakeAuth(), server = fakeServer(data), events = [];
  const fetchImpl = (url, options) => new URL(url).pathname === '/api/sync/pull' ? Promise.resolve(new Response('{}', { status: 401 })) : server.fetchImpl(url, options);
  const connection = createConnection({ auth, baseUrl: 'https://backend.example', deviceId: async () => '00000000-0000-4000-8000-000000000001', onState: event => events.push(event), fetchImpl });
  auth.switchUser('firebase-test'); await until(() => events.at(-1)?.phase === 'error');
  assert.equal((await connection.setAskConsent(false)).agreed, false);
  assert.deepEqual(choices, [{ agreed: false }], 'no household is named: the server uses the account\'s current one');
  await assert.rejects(connection.setAskConsent(true, 'ai-questions-v2', 'initial', 'd2'), { code: 'SESSION_CHANGED' });
  assert.equal(choices.length, 1, 'turning on still needs the loaded household');
  connection.dispose();
});

test('answer lines are kept only when every line is well formed; otherwise the plain text is shown', async () => {
  const { answerBlocks } = await import('../connection.js');
  const good = [[{ t: 'p', text: ' You spent $5.00. ' }, { t: 'head', text: 'Largest' }, { t: 'row', name: 'Shop', quoted: true, value: '$5.00', detail: 'Oct 3, 2026', extra: 'x' }, { t: 'note', text: 'A note.' }]];
  assert.deepEqual(answerBlocks(good), [[{ t: 'p', text: 'You spent $5.00.' }, { t: 'head', text: 'Largest' }, { t: 'row', name: 'Shop', quoted: true, value: '$5.00', detail: 'Oct 3, 2026' }, { t: 'note', text: 'A note.' }]]);
  for (const bad of [undefined, null, 'text', [], [[]], [[{ t: 'html', text: '<b>x</b>' }]], [[{ t: 'p', text: '' }]], [[{ t: 'row', name: 'Shop' }]], [[{ t: 'p', text: 5 }]], Array(7).fill([{ t: 'p', text: 'x' }])]) {
    assert.equal(answerBlocks(bad), null, JSON.stringify(bad));
  }
  assert.equal(answerBlocks([[{ t: 'p', text: 'x'.repeat(900) }]])[0][0].text.length, 700);
});

const partner = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', invite = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
test('the household page reads members and the owner’s pending invites', async () => {
  const { connection } = await setup();
  const household = await connection.household();
  assert.equal(household.youOwn, true);
  assert.deepEqual(household.members.map(m => [m.name, m.isYou, m.isOwner]), [['Test account', true, true], ['Partner', false, false]]);
  assert.deepEqual(household.invites.map(i => i.email), ['new@example.com']);
  connection.dispose();
});
test('a household answer for another household is refused', async () => {
  const data = fixture(); data.household.household.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  const { connection } = await setup(data);
  await assert.rejects(connection.household(), { code: 'HOUSEHOLD_CHANGED' });
  connection.dispose();
});
test('removing a member confirms identity, rechecks the household with a fresh token, then deletes that member only', async () => {
  const { auth, server, connection } = await setup();
  const member = await connection.removeMember(partner, 'sample-password');
  assert.equal(member.name, 'Partner');
  assert.deepEqual(server.requests.slice(-2).map(row => [row.path, row.method]), [['/api/household', 'GET'], [`/api/household/members/${partner}`, 'DELETE']]);
  assert.ok(auth.calls.indexOf('fresh-token') > auth.calls.indexOf('reauthenticate'));
  connection.dispose();
});
test('removing is refused before any delete when you are not the owner, the member left, or it is you', async () => {
  for (const [data, id, code] of [[fixture({ owner: false }), partner, 'NOT_OWNER'], [fixture(), 'ffffffff-ffff-4fff-8fff-ffffffffffff', 'MEMBER_NOT_FOUND'], [fixture(), 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'MEMBER_NOT_FOUND'], [fixture(), 'not-an-id', 'MEMBER_NOT_FOUND']]) {
    const { server, connection } = await setup(data);
    await assert.rejects(connection.removeMember(id, 'sample-password'), { code });
    assert.ok(!server.requests.some(row => row.method === 'DELETE'));
    connection.dispose();
  }
});
test('a server 404 on remove reads as the member being gone, not a missing account', async () => {
  const data = fixture(); data.householdDelete = async () => ({ status: 404, body: { error: 'Member not found.' } });
  const { connection } = await setup(data);
  await assert.rejects(connection.removeMember(partner, 'sample-password'), { code: 'MEMBER_NOT_FOUND' });
  connection.dispose();
});
test('a stale sign-in on remove keeps the server’s REAUTH_REQUIRED', async () => {
  const data = fixture(); data.householdDelete = async () => ({ status: 403, body: { error: 'Sign in again.', code: 'REAUTH_REQUIRED' } });
  const { connection } = await setup(data);
  await assert.rejects(connection.removeMember(partner, 'sample-password'), { code: 'REAUTH_REQUIRED' });
  connection.dispose();
});
const paths = server => server.requests.map(row => row.path);
test('disconnecting a bank sends only that bank, and only one this person connected', async () => {
  const data = fixture();
  data.items.push({ item_id: 'item-partner', institution_name: 'Partner Bank', can_manage: false });
  data.balances['item-partner'] = { accounts: [] };
  const { server, connection } = await setup(data);
  assert.deepEqual(await connection.banks(), [{ id: 'item-1', name: 'Example Bank', canManage: true }, { id: 'item-partner', name: 'Partner Bank', canManage: false }]);
  await assert.rejects(connection.disconnectBank('item-partner'), { code: 'BANK_NOT_YOURS' });
  assert.ok(!paths(server).includes('/disconnect_account'));
  await connection.disconnectBank('item-1');
  assert.deepEqual(server.requests.filter(row => row.path === '/disconnect_account').map(row => row.body), [{ item_id: 'item-1' }]);
  assert.deepEqual((await connection.banks()).map(bank => bank.id), ['item-partner']);
  // Already gone, for example from the phone: nothing more to send.
  await connection.disconnectBank('item-1');
  assert.equal(paths(server).filter(path => path === '/disconnect_account').length, 1);
  connection.dispose();
});
test('a failed, lost or unconfirmed disconnect says what really happened and is never sent twice', async () => {
  const cases = [
    [{ status: 502, body: { error: 'Could not disconnect from the bank provider.' } }, 'BANK_NOT_DISCONNECTED'],
    [{ status: 200, body: {} }, 'BANK_UNCONFIRMED'],
    [{ lost: true }, 'BANK_UNCONFIRMED'],
    [{ lost: true, removed: true }, null],
    [{ status: 404, body: { error: 'Item not found.' }, removed: true }, null],
    [{ status: 429, body: { code: 'RATE_LIMITED', error: 'Too many requests.' } }, 'RATE_LIMITED'],
  ];
  for (const [reply, code] of cases) {
    const data = fixture(); data.disconnect = async () => reply;
    const { server, connection } = await setup(data);
    if (code) await assert.rejects(connection.disconnectBank('item-1'), { code }); else await connection.disconnectBank('item-1');
    assert.equal(paths(server).filter(path => path === '/disconnect_account').length, 1);
    if (code) assert.notEqual(safeMessage({ code }), safeMessage({ code: 'SOMETHING_ELSE' }));
    connection.dispose();
  }
});
test('banks can be listed and disconnected without a plan, and when balances cannot be read', async () => {
  const broken = fixture(); broken.balances = {};
  for (const data of [fixture({ hasAccess: false }), broken]) {
    const { connection } = await setup(data);
    assert.equal((await connection.banks()).length, 1);
    await connection.disconnectBank('item-1');
    assert.deepEqual(await connection.banks(), []);
    connection.dispose();
  }
});
test('signing out while a bank is being disconnected never reports a result to the next account', async () => {
  let release; const data = fixture();
  data.disconnect = () => new Promise(resolve => { release = () => resolve({ status: 200, body: { success: true } }); });
  const { connection } = await setup(data);
  const pending = assert.rejects(connection.disconnectBank('item-1'), { code: 'SESSION_CHANGED' });
  while (!release) await new Promise(resolve => setTimeout(resolve, 1));
  await assert.rejects(connection.disconnectBank('item-1'), { code: 'REQUEST_BUSY' });
  await connection.signOut(); release(); await pending;
  connection.dispose();
});
const switchData = () => { const data = fixture(); data.balances['item-1'].turned_off = []; return data; };
test('turning an account off sends only that account and takes it out of every balance', async () => {
  const data = switchData(); data.items.push({ item_id: 'item-partner', institution_name: 'Partner Bank', can_manage: false }); data.balances['item-partner'] = { accounts: [], turned_off: [] };
  const { server, connection, events } = await setup(data);
  assert.equal(events.at(-1).data.canSwitchAccounts, true);
  await assert.rejects(connection.switchAccount('item-partner', 'x', { off: true }), { code: 'ACCOUNT_NOT_YOURS' });
  assert.deepEqual(await connection.switchAccount('item-1', 'acct-checking', { off: true, removeTransactions: true }), { count: 3 });
  assert.deepEqual(server.requests.filter(row => row.path === '/turn_off_account').map(row => row.body), [{ item_id: 'item-1', account_id: 'acct-checking', remove_transactions: true }]);
  await connection.refresh();
  assert.deepEqual(events.at(-1).data.bankAccounts.map(account => account.id), ['acct-card']);
  assert.deepEqual(events.at(-1).data.accountsOff, [{ id: 'acct-checking', itemId: 'item-1', name: 'Checking', mask: '1111', type: 'depository' }]);
  await connection.switchAccount('item-1', 'acct-checking', { off: false });
  assert.deepEqual(server.requests.find(row => row.path === '/turn_on_account').body, { item_id: 'item-1', account_id: 'acct-checking' });
  await connection.refresh();
  assert.equal(events.at(-1).data.bankAccounts.length, 2);
  connection.dispose();
});
test('a failed or lost account change says what really happened and is never sent twice', async () => {
  const cases = [
    [{ status: 500, body: { error: 'Failed to change this account.' } }, 'ACCOUNT_NOT_CHANGED'],
    [{ status: 500, body: { error: 'Failed.', code: 'ITEM_LOGIN_REQUIRED' } }, 'ITEM_LOGIN_REQUIRED'],
    [{ status: 404, body: { error: 'Account not found.', code: 'ACCOUNT_NOT_FOUND' } }, 'ACCOUNT_NOT_FOUND'],
    [{ status: 409, body: { error: 'Still sending.', code: 'HISTORY_NOT_READY' } }, 'HISTORY_NOT_READY'],
    [{ status: 409, body: { error: 'Busy.', code: 'HOUSEHOLD_BUSY' } }, 'HOUSEHOLD_BUSY'],
    [{ status: 502, body: {} }, 'ACCOUNT_UNCONFIRMED'],
    [{ lost: true }, 'ACCOUNT_UNCONFIRMED'],
    [{ lost: true, changed: true }, null],
  ];
  for (const [reply, code] of cases) {
    const data = switchData(); data.switchAccount = async () => reply;
    const { server, connection } = await setup(data);
    const change = connection.switchAccount('item-1', 'acct-checking', { off: true, removeTransactions: false });
    if (code) await assert.rejects(change, { code }); else assert.deepEqual(await change, { count: null });
    assert.equal(paths(server).filter(path => path === '/turn_off_account').length, 1);
    if (code) assert.notEqual(safeMessage({ code }), safeMessage({ code: 'SOMETHING_ELSE' }));
    connection.dispose();
  }
});
test('a server that cannot switch accounts yet offers no buttons', async () => {
  const { connection, events } = await setup(fixture());
  assert.equal(events.at(-1).data.canSwitchAccounts, false);
  assert.deepEqual(events.at(-1).data.accountsOff, []);
  connection.dispose();
});
const signInData = () => {
  const data = fixture();
  data.items.push({ item_id: 'item-partner', institution_name: 'Partner Bank', can_manage: false }, { item_id: 'item-ok', institution_name: 'Fine Bank', can_manage: true });
  data.balances['item-ok'] = { accounts: [] };
  data.balances['item-1'] = data.balances['item-partner'] = { code: 'ITEM_LOGIN_REQUIRED', error: 'Failed to get balances' };
  return data;
};
test('every connected bank is counted, even one with no accounts to show', async () => {
  const data = fixture();
  data.items.push({ item_id: 'item-empty', institution_name: 'Empty Bank', can_manage: true });
  data.balances['item-empty'] = { accounts: [] };
  const { connection, events } = await setup(data);
  assert.deepEqual(events.at(-1).data.bankNames, ['Example Bank', 'Empty Bank']);
  assert.equal(new Set(events.at(-1).data.bankAccounts.map(account => account.itemId)).size, 1);
  connection.dispose();
});
test('every bank that needs signing in to again is named, and other failures are not', async () => {
  const { connection, events } = await setup(signInData());
  const ready = () => events.at(-1).data;
  assert.deepEqual(ready().banksToSignIn.map(bank => [bank.id, bank.canManage]), [['item-1', true], ['item-partner', false]]);
  assert.equal(ready().banksUnavailable.code, 'ITEM_LOGIN_REQUIRED');
  connection.dispose();
  const down = fixture(); down.balances = {};
  const other = await setup(down);
  const seen = other.events.at(-1).data;
  assert.deepEqual(seen.banksToSignIn, []); assert.ok(seen.banksUnavailable);
  other.connection.dispose();
});
test('signing in to a bank again asks for a web link and trusts the bank, not the window', async () => {
  for (const [outcome, fixed, expected] of [['finished', true, true], ['error', true, true], ['closed', false, false], ['finished', false, 'BANK_SIGN_IN_UNFINISHED'], ['error', false, 'BANK_SIGN_IN_UNFINISHED']]) {
    const data = signInData(); let opened = 0;
    const { server, connection } = await setup(data, { openBankWindow: async (token, { onOpen }) => {
      assert.equal(token, 'link-test'); onOpen();
      if (fixed) data.balances['item-1'] = { accounts: [] };
      return outcome;
    } });
    const attempt = connection.signInToBank('item-1', { onOpen: () => { opened += 1; } });
    if (typeof expected === 'string') await assert.rejects(attempt, { code: expected }); else assert.equal(await attempt, expected);
    assert.equal(opened, 1);
    assert.deepEqual(server.requests.filter(row => row.path === '/create_update_link_token').map(row => row.body), [{ item_id: 'item-1', web: true }]);
    assert.ok(!paths(server).some(path => path.includes('exchange')));
    connection.dispose();
  }
});
test('the bank window stays shut for a partner’s bank, a missing bank or an older server', async () => {
  for (const [id, linkToken, code] of [['item-partner', null, 'BANK_SIGN_IN_NOT_YOURS'], ['item-gone', null, 'BANK_GONE'], ['item-1', { link_token: 'link-phone' }, 'BANK_SIGN_IN_OFF']]) {
    const data = signInData(); data.linkToken = linkToken;
    const { connection } = await setup(data, { openBankWindow: async () => assert.fail('opened') });
    await assert.rejects(connection.signInToBank(id), { code });
    assert.notEqual(safeMessage({ code }), safeMessage({ code: 'SOMETHING_ELSE' }));
    connection.dispose();
  }
});
test('signing out while the bank window is open ends it and frees the connection', async () => {
  let signal; const { connection } = await setup(signInData(), { openBankWindow: (_, options) => { signal = options.signal; return new Promise(resolve => signal.addEventListener('abort', () => resolve('closed'))); } });
  const pending = assert.rejects(connection.signInToBank('item-1'), { code: 'SESSION_CHANGED' });
  while (!signal) await new Promise(resolve => setTimeout(resolve, 1));
  await connection.signOut(); await pending; assert.equal(signal.aborted, true);
  connection.dispose();
});
const soloOwner = () => { const data = fixture(); data.household.members.length = 1; data.household.pending_invites = []; data.household.pending_invite_count = 0; return data; };
const posts = server => server.requests.filter(row => row.method === 'POST' && /household\/(invite|leave)$/.test(row.path));
test('inviting sends one cleaned-up email and returns the link to share', async () => {
  const { server, connection } = await setup(soloOwner());
  assert.deepEqual(await connection.invite('  New@Example.com '), { email: 'new@example.com', link: 'https://averlen.app/invite/?code=CANDOR-ABCD-2345-WXYZ-6789', emailed: true });
  assert.deepEqual(posts(server).map(row => [row.path, row.body]), [['/api/household/invite', { email: 'new@example.com' }]]);
  connection.dispose();
});
test('an invite whose email failed still returns the link and says so', async () => {
  const data = soloOwner(); data.householdPost = async () => ({ status: 201, body: { invite_token: 'CANDOR-ABCD-2345-WXYZ-6789', email_delivery: 'failed' } });
  const { connection } = await setup(data);
  assert.equal((await connection.invite('new@example.com')).emailed, false);
  connection.dispose();
});
test('an invite that can’t work is refused before anything is sent', async () => {
  const waiting = soloOwner(); waiting.household.pending_invite_count = 1;
  const member = fixture({ owner: false });
  for (const [data, email, code] of [[soloOwner(), 'nope', 'INVITE_EMAIL'], [soloOwner(), 'TEST@example.com', 'INVITE_SELF'], [fixture(), 'new@example.com', 'HOUSEHOLD_FULL'], [waiting, 'new@example.com', 'INVITE_PENDING'], [member, 'new@example.com', 'NOT_OWNER']]) {
    const { server, connection } = await setup(data);
    await assert.rejects(connection.invite(email), { code });
    assert.equal(posts(server).length, 0);
    assert.notEqual(safeMessage({ code }), safeMessage({ code: 'SOMETHING_ELSE' }));
    connection.dispose();
  }
});
test('each failed invite says why and is never sent twice', async () => {
  for (const [reply, code] of [[{ lost: true }, 'INVITE_UNCONFIRMED'], [{ status: 500, body: { error: 'Failed.' } }, 'INVITE_UNCONFIRMED'], [{ status: 201, body: { invite_token: 'https://evil.example' } }, 'INVITE_UNCONFIRMED'],
    [{ status: 402, body: { code: 'SUBSCRIPTION_REQUIRED', error: 'Plan.' } }, 'INVITE_PLAN'], [{ status: 429, body: { error: 'Too many.' } }, 'INVITE_LIMIT'], [{ status: 409, body: { error: 'Pending.' } }, 'HOUSEHOLD_CHANGED'], [{ status: 409, body: { code: 'HOUSEHOLD_BUSY', error: 'Busy.' } }, 'HOUSEHOLD_BUSY']]) {
    const data = soloOwner(); data.householdPost = async () => reply;
    const { server, connection } = await setup(data);
    await assert.rejects(connection.invite('new@example.com'), { code });
    assert.equal(posts(server).length, 1);
    assert.notEqual(safeMessage({ code }), safeMessage({ code: 'SOMETHING_ELSE' }));
    connection.dispose();
  }
});
test('leaving confirms identity, rechecks with a fresh token, then leaves once', async () => {
  const { auth, server, connection } = await setup(fixture({ owner: false }));
  await connection.leaveHousehold('sample-password');
  assert.deepEqual(server.requests.slice(-2).map(row => [row.path, row.method]), [['/api/household', 'GET'], ['/api/household/leave', 'POST']]);
  assert.ok(auth.calls.indexOf('fresh-token') > auth.calls.indexOf('reauthenticate'));
  connection.dispose();
});
test('an owner, or someone whose household changed, can’t leave from here', async () => {
  const moved = fixture({ owner: false }); moved.household.household.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  for (const [data, code] of [[fixture(), 'LEAVE_TRANSFER_FIRST'], [soloOwner(), 'LEAVE_TRANSFER_FIRST'], [moved, 'HOUSEHOLD_CHANGED']]) {
    const { server, connection } = await setup(data);
    await assert.rejects(connection.leaveHousehold('sample-password'), { code });
    assert.equal(posts(server).length, 0);
    connection.dispose();
  }
});
test('leaving is not sent when confirming identity fails', async () => {
  const { auth, server, connection } = await setup(fixture({ owner: false }));
  auth.beforeReauthenticate = async () => { throw { code: 'auth/wrong-password' }; };
  await assert.rejects(connection.leaveHousehold('nope'), { code: 'auth/wrong-password' });
  assert.equal(posts(server).length, 0);
  connection.dispose();
});
test('a lost or failed leave reports what the server shows, and is never sent twice', async () => {
  for (const [reply, left, code] of [[{ lost: true }, true, null], [{ status: 500, body: { error: 'Failed.' } }, true, null], [{ lost: true }, false, 'LEAVE_UNCONFIRMED'], [{ status: 502, body: {} }, false, 'LEAVE_UNCONFIRMED'],
    [{ status: 500, body: { error: 'Failed.' } }, false, 'REQUEST_FAILED'], [{ status: 400, body: { code: 'TRANSFER_OWNERSHIP_FIRST', error: 'Transfer.' } }, false, 'LEAVE_TRANSFER_FIRST'], [{ status: 403, body: { code: 'REAUTH_REQUIRED', error: 'Sign in.' } }, false, 'REAUTH_REQUIRED']]) {
    const data = fixture({ owner: false });
    data.householdPost = async () => { if (left) data.household.household.id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'; return reply; };
    const { server, connection } = await setup(data);
    if (code) await assert.rejects(connection.leaveHousehold('sample-password'), { code }); else await connection.leaveHousehold('sample-password');
    assert.equal(posts(server).length, 1);
    connection.dispose();
  }
});
test('cancelling an invite sends one DELETE for that invite', async () => {
  const { server, connection } = await setup();
  await connection.cancelInvite(invite);
  assert.deepEqual(server.requests.at(-1).path, `/api/household/invite/${invite}`);
  assert.equal(server.requests.at(-1).method, 'DELETE');
  connection.dispose();
});

test('conversation only sends bounded earlier questions, excluding answer objects and invalid entries', async () => {
  const { server, connection } = await setup();
  const history = [...Array.from({length:22},(_,i)=> '  Turn '+i+' '), {answer:'private'}, '', 'x'.repeat(301)];
  await connection.ask('And the month before?', {history, previous:'legacy',revision:'r1'});
  const {body} = server.requests.at(-1);
  assert.deepEqual(body.history, ['Turn 21']);
  assert.equal(body.previous_question, undefined);
  assert.equal(body.revision, 'r1');
  connection.dispose();
});

test('only a boolean brevity flag is added, never earlier details or refusal counts', async()=>{
  const {server,connection}=await setup();
  await connection.ask('Amount?',{brief:true,refusals:2,details:['Private breakdown']});
  assert.equal(server.requests.at(-1).body.brief,true);
  assert.equal(server.requests.at(-1).body.refusals,undefined);
  assert.equal(server.requests.at(-1).body.details,undefined);
  await connection.ask('One sentence?',{concise:true});
  assert.equal(server.requests.at(-1).body.concise,true);
  assert.equal(server.requests.at(-1).body.brief,undefined);
  await connection.ask('Total?',{brief:'private',refusals:['private']});
  assert.equal(server.requests.at(-1).body.brief,undefined);
  assert.equal(server.requests.at(-1).body.refusals,undefined);
  connection.dispose();
});

test('context is opaque, bounded and returned only when explicitly supplied by the page', async () => {
  const data = fixture();
  let response = { answer: 'Which month?', outcome: 'clarify', context: 'demo_SIG-123' };
  data.ask = () => ({ status: 200, body: response });
  const { server, connection } = await setup(data);
  const first = await connection.ask('What was spent?');
  assert.equal(first.outcome, 'clarify');
  assert.equal(first.context, 'demo_SIG-123');
  response = { answer: 'Recorded total', outcome: 'answered' };
  const second = await connection.ask('July', { context: first.context, history: ['1','2','3','4','5'] });
  assert.equal(second.context, '');
  assert.equal(second.outcome, 'answered');
  assert.equal(server.requests.at(-1).body.context, first.context);
  assert.deepEqual(server.requests.at(-1).body.history, ['2','3','4','5']);
  await connection.ask('New conversation', { previous: 'legacy' });
  assert.equal(server.requests.at(-1).body.context, undefined);
  assert.equal(server.requests.at(-1).body.previous_question, undefined);
  for (const context of ['not a token', 'x'.repeat(4097), { answer:'private' }, ['private'], 123]) {
    response = { answer:'Label', outcome:'private', context };
    const result = await connection.ask('Question', { context });
    assert.equal(server.requests.at(-1).body.context, undefined);
    assert.equal(result.context, '');
    assert.equal(result.outcome, '');
  }
  connection.dispose();
});

test('only complete plain-text calculation details for an answer are retained', async () => {
  const data = fixture();
  let reply = { answer: 'Total', outcome: 'answered', details: [' One ', 'Two'] };
  data.ask = () => ({ status: 200, body: reply });
  const { connection } = await setup(data);
  const read = async () => (await connection.ask('Question')).details;
  assert.deepEqual(await read(), ['One', 'Two']);
  reply.details = Array(12).fill('x'.repeat(300));
  assert.deepEqual(await read(), reply.details);
  for (const details of [undefined, null, [], 'One', ['One', 2], ['One', ' '], [{}], ['x'.repeat(301)], Array(13).fill('One')]) {
    reply.details = details;
    assert.deepEqual(await read(), []);
  }
  reply.details = ['One'];
  for (const outcome of ['advice','clarify','off_topic','failed',undefined]) {
    reply.outcome = outcome;
    assert.deepEqual(await read(), []);
  }
  connection.dispose();
});

test('editable lookup drafts are bounded, require a valid context and never travel implicitly',async()=>{
  const data=fixture();
  const question='Show my income from “Local Works” for October 2026?';
  const reply={answer:'Displayed',context:'valid_test_token',outcome:'answered',editQuestion:question};
  data.ask=()=>({status:200,body:reply});
  const {server,connection}=await setup(data);
  const read=async()=>(await connection.ask('October?')).editQuestion;
  assert.equal(await read(),question);
  for(const value of ['a'.repeat(301),['hidden'],'two\nlines',false]){
    reply.editQuestion=value;
    assert.equal(await read(),'');
  }
  reply.editQuestion=question;
  reply.context='';
  assert.equal(await read(),'');
  assert.ok(!JSON.stringify(server.requests).includes('Local Works'));
  connection.dispose();
});

test('planning shortcuts accept only supported steps on successful answers', async () => {
  const data = fixture();
  const reply = { answer: 'Example', outcome: 'answered', nextStep: 'retirement' };
  data.ask = () => ({ status: 200, body: reply });
  const { connection } = await setup(data);
  const read = async () => (await connection.ask('Planning')).nextStep;
  assert.equal(await read(), 'retirement');
  reply.nextStep = 'cash_flow';
  assert.equal(await read(), 'cash_flow');
  for (const value of ['arbitrary', ['retirement'], false, null]) {
    reply.nextStep = value;
    assert.equal(await read(), undefined);
  }
  reply.nextStep = 'retirement';
  reply.outcome = 'advice';
  assert.equal(await read(), undefined);
  connection.dispose();
});


test('loan conflict retries disjoint edits once and rejects same-loan conflicts',async()=>{
  const pref_key='candor_debt_loans',id='11111111-1111-4111-8111-111111111111';
  const car={id:'22222222-2222-4222-8222-222222222222',name:'Car',kind:'auto',originalPrincipal:20000,annualInterestRate:5,
    termMonths:60,monthlyPayment:500,startDate:0,createdAt:0,updatedAt:0};
  const boat={...car,id:'33333333-3333-4333-8333-333333333333',name:'Boat',monthlyPayment:200};
  for (const clash of [false,true]) {
    const data=fixture(), household_id=data.profile.household.id;
    const base={id,household_id,pref_key,pref_value:{v:[car,boat]},version:1};
    data.payload.changes.user_preferences=[base];
    const remote={...base,version:2,pref_value:{v:[clash?{...car,name:'changed'}:car,{...boat,monthlyPayment:250}]}};
    let count=0;
    data.settingsPush=body=>{
      count++;
      const [row]=body.changes.user_preferences;
      if (count===1) return {accepted:[],rejected:[{id,reason:'stale_version',server_version:remote}]};
      assert.equal(row.base_version,2);
      assert.deepEqual(row.data.pref_value.v.map(l=>l.monthlyPayment),[600,250]);
      data.payload.changes.user_preferences=[{...base,version:3,pref_value:row.data.pref_value}];
      return {accepted:[{id,op:'upsert',version:3}],rejected:[]};
    };
    const {events,connection}=await setup(data);
    const row={id,op:'upsert',base_version:1,data:{pref_key,pref_value:{v:[{...car,monthlyPayment:600},boat]}}};
    const save=connection.saveSettings(events.at(-1).data,{changes:{user_preferences:[row]}});
    if (clash) await assert.rejects(save,e=>e.code==='SAVE_CONFLICT'); else await save;
    assert.equal(count,clash ? 1 : 2);
    const saved = events.at(-1).data;
    assert.deepEqual(saved.plans.loans.map(loan => loan.monthlyPayment), clash ? [500,200] : [600,250]);
    assert.equal(saved.settings.user_preferences[0].version, clash ? 1 : 3);
    connection.dispose();
  }
});

test('settings edits match a fresh load, reuse receipt versions, and never refetch the transaction history', async () => {
  const {change,restoreData,keys} = await import('../../preview/settings.js');
  const {normalizeSnapshot} = await import('../data.js');
  const data=fixture(), tables=data.payload.changes, household_id=data.profile.household.id;
  Object.assign(tables.categories[0], {version:3});
  tables.categories.find(row=>row.id==='investments').default_slug='investments';
  tables.transactions.push({...tables.transactions[0], id:'broker', category_id:'investments'});
  tables.transactions.push({...tables.transactions.at(-1), id:'archived', is_deleted:true, version:4, amount:'-4.56'});
  tables.transactions.push({...tables.transactions[0], id:'unknown', category_id:null, is_deleted:true, version:5});
  let version=20;
  data.settingsPush=({changes})=>{
    const accepted=[];
    for (const [table,edits] of Object.entries(changes)) {
      for (const edit of edits) {
        const list=tables[table] ||= [];
        const prior=list.find(row=>row.id===edit.id);
        assert.equal(edit.base_version,prior?.version??0);
        const next = edit.data ? {...edit.data, household_id} : {...prior,is_deleted:true};
        next.version=++version;
        // The sync endpoint orders records by ascending version.
        if (prior) list.splice(list.indexOf(prior),1);
        list.push(next);
        accepted.push({id:edit.id, op:edit.op, version:String(version)});
      }
    }
    return {accepted:accepted.reverse(),rejected:[]};
  };
  const {events,connection,server}=await setup(data);
  const live=events.at(-1).data;
  const save=async (table,...edits)=>{
    await connection.saveSettings(live,{changes:{[table]:await Promise.all(edits)}});
    const fresh=normalizeSnapshot(data.profile,data.billing,data.payload);
    for (const key of ['categories','transactions','plans']) assert.deepEqual(live[key],fresh[key]);
    assert.deepEqual(live.settings.preferences,fresh.settings.preferences);
  };
  const pref=(pref_key,v)=>change('user_preferences',live.settings.user_preferences.find(p=>p.pref_key===pref_key),{pref_key,pref_value:{v}});
  await save('categories',change('categories',live.settings.categories[0],{name:'Food',color_hex:'123456',sort_order:0}));
  const rule={merchant_name:'cafe',category_id:'groceries'};
  await save('merchant_rules',change('merchant_rules',null,rule));
  await save('merchant_rules',change('merchant_rules',live.settings.merchant_rules[0],null));
  assert.ok(live.settings.merchant_rules[0].is_deleted);
  await save('merchant_rules',change('merchant_rules',live.settings.merchant_rules[0],rule));
  assert.equal(live.settings.merchant_rules.length,1);
  assert.equal(live.settings.merchant_rules[0].is_deleted,false);
  await save('user_preferences',pref(keys.trends,['TX-1','ARCHIVED']),pref(keys.investments,true),pref(keys.cash,'GROCERIES'));
  for (const row of live.settings.transactions) await save('transactions',change('transactions',row,restoreData(row)));
  await save('user_preferences',pref(keys.trends,[]),pref(keys.investments,false));
  await save('user_preferences',pref('candor_retirement_income_v1',{age:69}));
  assert.equal(server.requests.filter(r=>r.path==='/api/sync/pull').length,1);
  assert.equal(events.filter(e=>e.phase==='ready').length,1);
  connection.dispose();
});

test('a membership change prevents a pending save before writing and clears the previous dashboard', async () => {
  const data=fixture(), {events,connection,server}=await setup(data);
  data.profile.members.push({id:'new-member'});
  await assert.rejects(connection.saveSettings(events.at(-1).data,{name:'New Name'}), {code:'HOUSEHOLD_CHANGED'});
  assert.equal(events.at(-1).phase,'error');
  assert.equal(server.requests.some(request=>request.method==='PATCH'),false);
  connection.dispose();
});
