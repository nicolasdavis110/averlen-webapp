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

test('subscription receipts replace only the reviewed choice and supply the next edit version without a full reload', async () => {
  const data = fixture(), household_id = data.profile.household.id;
  const old = { id:'old', merchant_key:'first', override_type:'manual', household_id, version:7 };
  const other = { ...old, id:'other', merchant_key:'other', version:8 };
  data.payload.changes.recurring_overrides = [old, other];
  const add = await change('recurring_overrides', null, { merchant_key:'replacement', override_type:'dismissed' });
  const remove = await change('recurring_overrides', old, null);
  const { connection, snapshot, events } = await session(data, {
    accepted:[{ id:remove.id, op:'delete', version:'10' }, { id:add.id, op:'upsert', version:'9' }], rejected:[],
  });
  await connection.saveSettings(snapshot, { changes:{ recurring_overrides:[add,remove] } });
  assert.deepEqual(snapshot.plans.recurring, { manual:['other'], dismissed:['replacement'] });
  const [untouched, replacement] = snapshot.settings.recurring_overrides;
  assert.deepEqual(untouched, other);
  assert.equal(replacement.household_id, household_id);
  assert.equal((await change('recurring_overrides', replacement, null)).base_version, 9);
  assert.equal(events.filter(e => e.phase === 'ready').length, 1);
  connection.dispose();
});

test('unconfirmed subscription receipts leave the existing plan and totals intact', async () => {
  for (const version of [undefined, 0, 'invalid', 2.5, true]) {
    const data = fixture();
    const add = await change('recurring_overrides', null, { merchant_key:'new', override_type:'manual' });
    const { connection, snapshot } = await session(data, {
      accepted:[{ id:add.id, op:'upsert', version }], rejected:[],
    });
    await assert.rejects(connection.saveSettings(snapshot, { changes:{ recurring_overrides:[add] } }), { code:'SAVE_UNCONFIRMED' });
    assert.deepEqual(snapshot.plans.recurring, { manual:[], dismissed:[] });
    assert.deepEqual(snapshot.settings.recurring_overrides, []);
    connection.dispose();
  }
});

test('permanent deletion removes only the confirmed row, including repeat provider purge receipts', async () => {
  for (const bank of [true,false]) {
    const data=fixture(), [row]=data.payload.changes.transactions;
    Object.assign(row,{version:9,is_deleted:true,...(bank?{plaid_id:'fixture',plaid_item_id:'bank'}:{})});
    const edit=await change('transactions',row,null,true);
    const receipt={id:row.id,op:'delete',purged:true,...(bank?{provider_purge_confirmed:true}:{version:10})};
    const {connection,snapshot}=await session(data,{accepted:[receipt],rejected:[],provider_purge_protocol:bank?2:null});
    assert.equal(snapshot.settings.transactions.length,1);
    const before=snapshot.transactions;
    await connection.saveSettings(snapshot,{changes:{transactions:[edit]}});
    assert.equal(snapshot.settings.transactions.length,0);
    assert.equal(snapshot.transactions,before);
    connection.dispose();
  }
});

test('a deleted transaction moves to Recently Deleted and can be restored without reloading', async () => {
  const data = fixture(), sent = [];
  Object.assign(data.payload.changes.transactions[0], { version: '7', category_id: null, plaid_id: 'bank-1', source: 'plaid', note: 'gift' });
  data.settingsPush = ({ changes }) => { const [edit] = changes.transactions; sent.push(edit); return { accepted: [{ id: edit.id, op: edit.op, version: edit.base_version + 1 }], rejected: [] }; };
  const auth = fakeAuth(), events = [];
  const connection = createConnection({ auth, baseUrl: 'https://backend.example', fetchImpl: fakeServer(data).fetchImpl, deviceId: async () => 'device', onState: event => events.push(event) });
  await connection.signIn('test@example.com', 'sample-password');
  for (let i = 0; i < 200 && events.at(-1)?.phase !== 'ready'; i++) await new Promise(resolve => setTimeout(resolve, 5));
  const live = events.at(-1).data, shown = live.transactions.find(row => row.id === 'tx-1');
  await connection.saveSettings(live, { changes: { transactions: [await change('transactions', live.savedRows.get('tx-1'), null)] } });
  assert.deepEqual(sent, [{ id: 'tx-1', base_version: 7, op: 'delete' }]);
  assert.deepEqual(live.transactions.map(row => row.id), ['tx-2']);
  const [deleted] = live.settings.transactions;
  assert.deepEqual([deleted.version, deleted.is_deleted, deleted.display.merchant], [8, true, 'Example market']);
  await connection.saveSettings(live, { changes: { transactions: [await change('transactions', deleted, restoreData(deleted))] } });
  assert.deepEqual([sent[1].base_version, sent[1].data.plaid_id, sent[1].data.note], [8, 'bank-1', 'gift']);
  assert.deepEqual(live.transactions.find(row => row.id === 'tx-1'), shown);
  assert.deepEqual(live.settings.transactions, []);
  // Deleting it once more uses the newest version.
  assert.equal((await change('transactions', live.savedRows.get('tx-1'), null)).base_version, 9);
  connection.dispose();
});
