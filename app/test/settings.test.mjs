import test from 'node:test';
import assert from 'node:assert/strict';
import { createConnection } from '../connection.js';
import { normalizeSnapshot } from '../data.js';
import { fixture, fakeAuth, fakeServer } from './fixtures.mjs';
import { merchantKey, change, restoreData, keys } from '../../preview/settings.js';

test('iOS-compatible merchant keys, preference IDs and optimistic versions', async () => {
  assert.equal(merchantKey('SQ *Corner Shop #3456 LLC'), 'corner shop');
  assert.equal(merchantKey('Apple Card', true), 'apple card');
  const data = { pref_key: keys.cash, pref_value: { v: 'TEST' } };
  const first = await change('user_preferences', null, data);
  assert.equal(first.id, 'CEB7E9F8-DC54-460C-BF66-503B0865AAF8');
  assert.equal(first.base_version, 0);
  const edit = await change('user_preferences', { id:first.id, version:'45' }, data);
  assert.equal(edit.base_version, 45);
  await assert.rejects(change('user_preferences', { id:first.id }, data));
});

test('Recently Deleted excludes purged records and restores original amounts and flags', async () => {
  const { profile, billing, payload } = fixture();
  const [row, purged] = payload.changes.transactions;
  Object.assign(row, { is_deleted:true, deleted_date:'2026-10-28', source:'plaid', plaid_id:'id', amount:'-33.40', version:42 });
  purged.is_deleted = true;
  payload.changes.transaction_purges.push({ id:purged.id });
  const { settings, transactions } = normalizeSnapshot(profile, billing, payload);
  assert.equal(transactions.length, 0);
  assert.deepEqual(settings.transactions.map(r => r.id), [row.id]);
  const restore = await change('transactions', row, restoreData(row));
  assert.equal(restore.data.amount, '-33.40');
  assert.equal(restore.data.is_deleted, false);
  assert.equal(restore.data.deleted_date, null);
  assert.equal(restore.data.category_id, row.category_id);
  assert.equal(restore.data.plaid_id, 'id');
  assert.equal(restore.data.household_id, undefined);
  await assert.rejects(change('transactions', { ...row, is_deleted:false }, null, true));
});

async function session(data, reply) {
  const auth = fakeAuth(), server = fakeServer(data), events = [], writes = [];
  let ready;
  const loaded = new Promise(resolve => { ready = resolve; });
  const connection = createConnection({
    auth, baseUrl:'https://backend.example', deviceId:async () => 'device',
    onState:event => { events.push(event); if (event.phase === 'ready') ready(event.data); },
    fetchImpl: async (url, options) => {
      if (!url.includes('/api/sync/') || options.method !== 'POST') return server.fetchImpl(url, options);
      writes.push({ path:new URL(url).pathname, body:JSON.parse(options.body) });
      return Response.json(reply);
    },
  });
  auth.switchUser('test');
  return { connection, snapshot:await loaded, events, writes };
}

test('changed household and expired plan block financial writes', async () => {
  for (const hasAccess of [true,false]) {
    const data = fixture({ hasAccess });
    const { connection, snapshot, writes } = await session(data);
    if (hasAccess) data.profile.household.id = 'different';
    await assert.rejects(connection.saveSettings(snapshot, { changes:{ categories:[] } }),
      { code:hasAccess ? 'HOUSEHOLD_CHANGED' : 'PLAN_REQUIRED' });
    assert.equal(writes.length, 0);
    connection.dispose();
  }
});

test('provider deletion requires household-bound request and explicit server receipt', async () => {
  const data = fixture(), row = data.payload.changes.transactions[0];
  Object.assign(row, { version:3, is_deleted:true, plaid_id:'synthetic', plaid_item_id:'bank' });
  const edit = await change('transactions', row, null, true);
  const { connection, snapshot, writes } = await session(data, {
    accepted:[{ id:row.id, op:'delete', purged:true }], rejected:[],
  });
  await assert.rejects(connection.saveSettings(snapshot, { changes:{ transactions:[edit] } }), { code:'SAVE_CONFLICT' });
  assert.equal(writes[0].path, '/api/sync/provider-purges');
  assert.equal(writes[0].body.expected_household_id, snapshot.householdId);
  assert.equal(edit.purge_protocol, 2);
  assert.equal(edit.base_version, 3);
  connection.dispose();
});

test('a partial save is never reported as success', async () => {
  const { connection, snapshot, events } = await session(fixture(), {
    accepted:[{ id:'a', op:'upsert' }], rejected:[{ id:'b', reason:'stale_version' }],
  });
  const changes = { user_preferences:['a','b'].map(id => ({ id, op:'upsert' })) };
  await assert.rejects(connection.saveSettings(snapshot, { changes }), { code:'SAVE_CONFLICT' });
  assert.equal(events.filter(e => e.phase === 'ready').length, 1);
  connection.dispose();
});
