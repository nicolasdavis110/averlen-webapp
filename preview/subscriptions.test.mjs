import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeSnapshot } from '../app/data.js';
import { detectSubscriptions, subscriptionInputs, monthlyEquivalent, readChoice, cycles, advance } from './subscriptions.js';
import { fixture, householdId } from '../app/test/fixtures.mjs';

// Subscriptions is a port of RecurringDetector.detect on iOS. It was compared
// with the Swift code on 13,000 generated histories in three time zones; these
// keep the main behaviors and the live data path pinned.
const DAY = 86400000;
const ref = new Date(2026, 10, 11, 12).getTime();
const charge = (daysAgo, merchantName, amount, extra = {}) => ({ at: ref - daysAgo * DAY, merchantName, amount, isIncome: false, category: null, logo: '', ...extra });
const detect = (rows, options = {}) => detectSubscriptions(rows, { referenceAt: ref, ...options });

test('a listed brand billing monthly is a subscription at its latest price', () => {
  const items = detect([charge(70, 'Netflix', 15.49), charge(40, 'Netflix', 15.49), charge(10, 'Netflix', 17.99)]);
  assert.equal(items.length, 1);
  assert.equal(items[0].amount, 17.99);
});
test('an unknown merchant only counts when added on the iPhone', () => {
  const rows = [charge(70, 'Corner Gym', 30), charge(40, 'Corner Gym', 30), charge(10, 'Corner Gym', 30)];
  assert.equal(detect(rows).length, 0);
  assert.equal(detect(rows, { manual: ['corner gym'] }).length, 1);
});
test('"not a subscription" on the iPhone hides it', () => {
  const rows = [charge(70, 'Netflix', 15.49), charge(40, 'Netflix', 15.49), charge(10, 'Netflix', 15.49)];
  assert.equal(detect(rows, { dismissed: ['netflix'] }).length, 0);
});
test('a cancelled subscription drops off', () => {
  assert.equal(detect([charge(160, 'Netflix', 15.49), charge(130, 'Netflix', 15.49), charge(100, 'Netflix', 15.49)]).length, 0);
});
test('two plans under one merchant are two rows', () => {
  const rows = [10, 40, 70, 100].flatMap(d => [charge(d, 'APPLE.COM/BILL', 2.99), charge(d + 3, 'APPLE.COM/BILL', 9.99)]);
  assert.deepEqual(detect(rows).map(item => item.amount), [9.99, 2.99]);
});
test('a yearly plan counts at its monthly cost', () => {
  const items = detect([charge(400, 'Audible', 149.5), charge(35, 'Audible', 149.5)]);
  assert.equal(items.length, 1);
  assert.ok(Math.abs(monthlyEquivalent(items[0]) - 149.5 * 30.44 / 365) < 0.5);
});

test('synced rows: exact times, Bills & Utilities left out, transfers ignored', () => {
  const data = fixture();
  const category = (id, slug) => ({ id, household_id: householdId, name: id, default_slug: slug, icon: 'tv.fill', color_hex: 'A78BFA' });
  data.payload.changes.categories = [category('fun', 'entertainment'), category('bills', 'bills_utilities')];
  const row = (id, date, merchant, amount, categoryId, extra = {}) => ({ id, household_id: householdId, date, merchant_name: merchant, amount, category_id: categoryId, is_income: false, ...extra });
  data.payload.changes.transactions = [
    ...['2026-08-20', '2026-09-20', '2026-10-20'].map((d, i) => row(`n${i}`, `${d}T15:30:00Z`, 'Netflix', 15.49, 'fun')),
    ...['2026-08-12', '2026-09-12', '2026-10-12'].map((d, i) => row(`p${i}`, `${d}T15:30:00Z`, 'Spotify', 11.99, 'bills')),
    ...['2026-08-05', '2026-09-05', '2026-10-05'].map((d, i) => row(`t${i}`, d, 'Hulu', 7.99, 'fun', { is_internal_transfer: true })),
  ];
  const normalized = normalizeSnapshot(data.profile, data.billing, data.payload);
  assert.equal(normalized.transactions.find(tx => tx.id === 'n0').at, Date.parse('2026-08-20T15:30:00Z'));
  const items = detectSubscriptions(subscriptionInputs(normalized.transactions), {
    categories: normalized.categories, referenceAt: Date.parse('2026-11-11T18:00:00Z'), skipCategoryIds: ['bills'],
  });
  assert.deepEqual(items.map(item => [item.merchantName, item.amount, item.categoryIcon]), [['Netflix', 15.49, 'tv.fill']]);
});

test('same-price household plans, subsequent renewals and one scoped dismissal', () => {
  const rows = Array.from({length: 6}, (_,m) => [5,12].map(day =>
    ({ id: 'tx-' + day + '-' + m, merchantName: 'Spotify', at: +new Date(2026,5+m,day,12), amount: 12 }))).flat();
  const referenceAt = +new Date(2026,10,30);
  const plans = detect(rows, { referenceAt });
  assert.deepEqual(plans.map(p => monthlyEquivalent(p)), [12,12]);
  const key = 'avp1:tx-5-4:30:20261105:123';
  const kept = detect(rows, { referenceAt, dismissed: [key] });
  assert.equal(kept.length,1);
  assert.ok(kept[0].ids.every(id => id.startsWith('tx-12-')));
  assert.equal(detect(rows, { referenceAt, manual: [key] })[0].nextAt, +new Date(2026,11,5));
});
test('missed renewals and unknown brands stay outside active totals', () => {
  const weekly = [17,24,31,38,45].map(d => charge(d,'Spotify',12));
  assert.equal(detect(weekly).length,0);
  assert.equal(detect(weekly,{ includeReview:true })[0].status,'overdue');
  assert.equal(detect(weekly,{ includeReview:true, incomplete:true })[0].status,'possible');
  const repeat = name => [5,35,65,95].map(d => charge(d,name,15));
  assert.equal(detect(repeat('Unlisted Space'),{ includeReview:true })[0].status,'possible');
  assert.equal(detect(repeat('Verizon'),{ includeReview:true }).length,0);
  assert.equal(detect([charge(8,'Audible',129),charge(373,'Audible',119)],{includeReview:true})[0].status,'possible');
  assert.equal(detect([charge(2,'Spotify',10),charge(4,'Spotify',20)]).length,0);
});
test('calendar clamp, validation, manual activation and newest decision', () => {
  const key = 'avp1:afab10fd-5ad0-48ad-9ebf-c29c8a9ceb07:365:20271101:123';
  assert.equal(readChoice(key.replace('20271101','20270229')), null);
  assert.equal(advance(+new Date(2024,0,31),cycles[2]), +new Date(2024,1,29));
  assert.equal(advance(+new Date(2024,1,29),cycles[6]), +new Date(2025,1,28));
  const rows = [charge(10,'Studio',120,{id:readChoice(key).anchor.toUpperCase(),category:'bills'})];
  assert.equal(monthlyEquivalent(detect(rows,{manual:[key],skipCategoryIds:['bills']})[0]),10);
  assert.equal(detect(rows,{manual:[key],dismissed:[key.replace(':123',':124')]}).length,0);
});
test('two overlapping accounts stay separate, a replaced card stays one plan', () => {
  const repeat = (account,start) => [start,start+30,start+60,start+90].map(d => charge(d,'Spotify',15,{account,id:account+d}));
  assert.equal(detect([...repeat('a',1),...repeat('b',1)]).length,2);
  assert.equal(detect([...repeat('a',1),...repeat('b',121)]).length,1);
});

test('a few similar purchases among many are not review prompts', () => {
  const visits = [4,34,64].map(d => charge(d,'Local Shop',12));
  for (let i = 1; i <= 8; i++) visits.push(charge(i,'Local Shop',i));
  assert.deepEqual(detect(visits, {includeReview:true}),[]);
});
test('one duplicate and a missed month do not create extra plans', () => {
  const rows = [4,34,34,64,94,124,154].map(d => charge(d,'Netflix',15));
  assert.equal(detect(rows)[0].ids.length,6);
  const changed = [4,34,94,124,154,184].map(d => charge(d,'Spotify',d >= 94 ? 12 : 11));
  assert.equal(detect(changed,{includeReview:true}).length,1);
});


import {planForecast} from './subscriptions.js';
test('Coming up honors plan dismissal and rescheduling without claiming its sibling',()=>{
  const rows=[8,9,10,11,12].flatMap(m=>[5,15].map(day=>({id:'id'+m+'-'+day,
    at:+new Date(2026,m-1,day,12),merchantName:'Netflix',amount:15.49,account:'one'})));
  const now=+new Date(2026,11,22),key='avp1:id12-5:30:20270112:1';
  const hidden=planForecast(rows,{dismissed:[key]},now);
  assert.equal(hidden.claimed.size,5);
  assert.equal(hidden.claimed.has('id12-15'),false);
  assert.deepEqual(hidden.events,[]);
  const edited=planForecast(rows,{manual:[key]},now);
  assert.deepEqual(edited.events.map(e=>e.at),[+new Date(2027,0,12)]);
});
test('ambiguous same-day pairs, a duplicate and shifted monthly plans need review',()=>{
  const detectDays=days=>detectSubscriptions(days.map((md,id)=>({id,merchantName:'Netflix',amount:15.49,
    at:+new Date(2026,Math.floor(md/100)-1,md%100,12),account:'one'})),{referenceAt:+new Date(2026,11,22),includeReview:true});
  for (const dates of [[805,805,905,905,1005,1005,1105,1105,1205,1205],[905,1005,1105,1105,1205],[801,815,901,915,1001,1015,1031,1115,1201,1215]]) {
    assert.deepEqual(detectDays(dates).map(x=>x.status),['possible']);
  }
  assert.equal(detectDays([910,924,1008,1022,1105,1119,1203,1217])[0].status,'active');
});
