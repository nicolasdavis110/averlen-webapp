import test from 'node:test';
import assert from 'node:assert/strict';
import { createIdleGuard, IDLE_TIMEOUT_MS, ACTIVITY_KEY } from '../idle.js';
import { createConnection } from '../connection.js';
import { fakeAuth, fakeServer } from './fixtures.mjs';

function memoryStorage() {
  const map = new Map();
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k), map };
}
const initial = 1_700_000_000_000; // a real-looking epoch, so initial - timeout stays positive
const part = n => IDLE_TIMEOUT_MS * n / 30; // n thirtieths of the timeout
const tick = () => new Promise(resolve => setImmediate(resolve));
function clock(storage = memoryStorage()) {
  let now = initial, expired = 0;
  const activity = { storage, now: () => now };
  const idle = createIdleGuard({ ...activity, onExpire: () => expired++ });
  return { idle, storage, activity, advance(ms) { now += ms; }, expired: () => expired };
}

test('only a successful login starts the clock and only a timestamp is stored', () => {
  const { idle, storage } = clock();
  idle.touch();
  assert.equal(storage.map.size, 0);
  idle.start(true);
  assert.deepEqual([...storage.map], [[ACTIVITY_KEY, String(initial)]]);
  idle.end();
  assert.equal(storage.map.size, 0);
});

test('at the timeout the first click locks once and later activity cannot restart a session', () => {
  const { idle, advance, expired, storage } = clock();
  idle.start(true);
  advance(IDLE_TIMEOUT_MS - 1); assert.equal(idle.check(), false);
  advance(1); idle.touch(); idle.touch(); idle.check();
  assert.equal(expired(), 1); assert.equal(storage.map.size, 0);
  assert.equal(idle.start(true), true);
});

test('a timer expires an inactive open tab without waiting for interaction', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: initial });
  let expired = 0;
  const guard = createIdleGuard({ storage: memoryStorage(), onExpire: () => expired++ });
  guard.start(true);
  t.mock.timers.tick(IDLE_TIMEOUT_MS - 1);
  assert.equal(expired, 0);
  t.mock.timers.tick(1);
  assert.equal(expired, 1);
});

test('real activity keeps the session alive across tabs, reopening alone cannot extend it', () => {
  const { idle, activity, advance } = clock();
  idle.start(true);
  for (let i = 0; i < 10; i++) { advance(part(20)); idle.touch(); assert.equal(idle.check(), false); }
  advance(part(25));
  const other = createIdleGuard({ ...activity, onExpire() {} });
  assert.equal(other.start(), true);
  other.touch();
  advance(part(10)); assert.equal(idle.check(), false);
  other.stop(); assert.equal(other.start(), true);
  advance(part(20)); assert.equal(other.check(), true);
  idle.stop();
});

test('blocked storage allows only a fresh in-tab login and still times out after sleep', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const { idle, advance, expired } = clock(blocked);
  assert.equal(idle.start(), false);
  assert.equal(idle.start(true), true);
  advance(IDLE_TIMEOUT_MS + 5000); idle.touch();
  assert.equal(expired(), 2);
});

function setup(t, { auth = fakeAuth(), server = fakeServer(), timer = clock() } = {}) {
  const phases = [];
  const connection = createConnection({ auth, activity: timer.activity, fetchImpl: server.fetchImpl,
    baseUrl: 'https://backend.example', deviceId: async () => 'device', onState: event => phases.push(event.phase) });
  t.after(() => connection.dispose());
  return { auth, server, connection, phases, ...timer };
}

test('restored auth with missing, malformed, future or expired activity never requests records', async t => {
  for (const stamp of [null, 'garbage', '-1', '1e7', '0', initial + 1, initial - IDLE_TIMEOUT_MS]) {
    const auth = fakeAuth(), timer = clock();
    auth.switchUser('returning');
    if (stamp != null) timer.storage.setItem(ACTIVITY_KEY, String(stamp));
    const { server, phases } = setup(t, { auth, timer });
    await tick();
    assert.deepEqual(auth.calls, ['sign-out']);
    assert.equal(server.requests.length, 0);
    assert.deepEqual([...new Set(phases)], ['signed-out']);
  }
});

test('a recently used account survives a restart and expires on its original deadline', async t => {
  const auth = fakeAuth(), timer = clock();
  auth.switchUser('returning');
  timer.storage.setItem(ACTIVITY_KEY, String(initial - IDLE_TIMEOUT_MS + 5000));
  const { connection, phases } = setup(t, { auth, timer });
  await tick(); assert.equal(phases.at(-1), 'ready');
  timer.advance(5000); connection.checkIdle();
  assert.equal(phases.at(-1), 'signed-out');
});

test('expired startup stays locked on Firebase failure, including retries and auth echoes', async t => {
  const auth = fakeAuth();
  auth.switchUser('returning');
  auth.signOut = async () => { throw new Error('offline'); };
  const { server, phases, connection, storage } = setup(t, { auth });
  await tick();
  connection.activity(); auth.switchUser('returning'); await connection.refresh();
  await assert.rejects(connection.signIn('test@example.com', 'wrong'));
  assert.equal(storage.map.size, 0);
  assert.equal(server.requests.length, 0);
  assert.equal(phases.at(-1), 'signed-out');
  await connection.signIn('test@example.com', 'sample-password'); await tick();
  assert.equal(phases.at(-1), 'ready');
  assert.equal(server.requests.filter(r => r.path === '/api/auth/me').length, 1);
});

test('sign-out clears immediately even if Firebase stalls and rejects, then Apple can sign in', async t => {
  const { auth, server, connection, advance, phases, storage } = setup(t);
  await connection.signInApple(); await tick();
  assert.equal(phases.at(-1), 'ready');
  const count = server.requests.length;
  let fail;
  auth.signOut = () => new Promise((_, reject) => { fail = reject; });
  advance(IDLE_TIMEOUT_MS + 1); connection.activity();
  assert.equal(phases.at(-1), 'signed-out'); assert.equal(storage.map.size, 0);
  fail(new Error('unavailable')); await tick();
  await connection.refresh();
  await assert.rejects(connection.exportData('sample-password'), { code: 'SESSION_CHANGED' });
  assert.equal(server.requests.length, count);
  await connection.signInApple(); await tick();
  assert.equal(phases.at(-1), 'ready');
});

test('a delayed financial response cannot repopulate the screen after timeout', async t => {
  const server = fakeServer(), fetch = server.fetchImpl;
  let release, signal;
  server.fetchImpl = async (url, options) => {
    if (url.includes('/api/sync/pull')) {
      signal = options.signal;
      await new Promise(resolve => { release = resolve; });
    }
    return fetch(url, options);
  };
  const { connection, phases, advance } = setup(t, { server });
  await connection.signInApple(); await tick();
  advance(IDLE_TIMEOUT_MS); connection.checkIdle();
  assert.equal(signal.aborted, true);
  release(); await tick();
  assert.ok(!phases.includes('ready')); assert.equal(phases.at(-1), 'signed-out');
});

test('page restoration checks the deadline before making any new request', async t => {
  const { connection, phases, server, advance } = setup(t);
  await connection.signInApple(); await tick();
  connection.suspend();
  const count = server.requests.length;
  assert.equal(phases.at(-1), 'loading');
  advance(IDLE_TIMEOUT_MS); await connection.refresh(); await tick();
  assert.equal(phases.at(-1), 'signed-out'); assert.equal(server.requests.length, count);
});

test('same-tab refresh retains the timer with storage disabled, but a new page cannot restore it', async t => {
  const timer = clock(null);
  const { auth, connection, phases } = setup(t, { timer });
  await connection.signInApple(); await tick();
  timer.advance(IDLE_TIMEOUT_MS - 1);
  await connection.refresh();
  assert.equal(phases.at(-1), 'ready');
  connection.dispose();
  const next = setup(t, { auth, timer: clock(null) });
  await tick();
  assert.equal(next.phases.at(-1), 'signed-out');
  assert.equal(next.server.requests.length, 0);
});

test('a suspended page restored after sign-out finishes must show a signed-out view', async t => {
  const { auth, connection, phases } = setup(t);
  await connection.signInApple(); await tick();
  let finish;
  auth.signOut = () => new Promise(resolve => { finish = () => { auth.switchUser(); resolve(); }; });
  const logout = connection.signOut();
  connection.suspend();
  finish(); await logout;
  await connection.refresh();
  assert.equal(phases.at(-1), 'signed-out');
});

test('clearing activity in another tab locks the current page without another request', async t => {
  const { connection, storage, phases, server } = setup(t);
  await connection.signInApple(); await tick();
  const count = server.requests.length;
  storage.removeItem(ACTIVITY_KEY);
  connection.checkIdle();
  assert.equal(phases.at(-1), 'signed-out');
  assert.equal(server.requests.length, count);
});
