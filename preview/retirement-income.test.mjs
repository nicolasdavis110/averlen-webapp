import test from 'node:test';
import assert from 'node:assert/strict';
import { incomeKey, newIncomePlan, incomeReport, planIssue, currentPlan, reviewReason } from './retirement-income.js';
import { normalizeSnapshot, normalizeBankAccounts } from '../app/data.js';
import { fixture, householdId } from '../app/test/fixtures.mjs';

const now = 24323;
const initial = () => ({...newIncomePlan(now), spending:1000, growth:0, fee:0, inflation:0, horizon:67, acknowledged:true});
const event = {id:'D8EECCB7-BB0C-4189-9B6B-D9F43EAB21E6', age:66, cost:1600, kind:'Family'};

test('precise flat-return spending limit and first uncovered month', () => {
  const p = initial(), r = incomeReport(p,24000,now,0,true);
  assert.equal(r.limit,1000);
  assert.equal(r.baseline.ending,0);
  assert.equal(r.baseline.gapAge,null);
  assert.equal(incomeReport(p,23999.99,now).baseline.gapAge,66);
  assert.equal(incomeReport(p,11999,now).baseline.gapAge,65);
  assert.equal(incomeReport(p,24000,now,50).baseline.gapAge,66);
  assert.equal(p.spending,1000);
  assert.ok(r.paths[1].ending > 0 && r.paths[2].gapAge != null);
});
test('reserve, effective tax, terminal goal and income without a withdrawal', () => {
  const p = {...initial(), reserve:2000, tax:20, legacy:2400};
  assert.equal(incomeReport(p,32000,now,0,true).limit,920);
  assert.equal(incomeReport(p,32000,now).baseline.ending,0);
  assert.equal(incomeReport(p,1000,now),null);
  assert.equal(incomeReport(p,2000,now,0,true).limit,null);
  assert.deepEqual(incomeReport({...p,rent:2000},10000,now).baseline.balances,[8000,8000,8000]);
});
test('partner age, housing, work, tax and one-time costs apply at the correct time', () => {
  const p = {...initial(), reserve:2000, tax:20, partner:true, partnerAge:61, partnerStart:62, partnerBenefit:300,
    essential:700,housing:200,payoff:66,work:100,workEnd:66,pension:200,pensionStart:66,events:[event]};
  const r = incomeReport(p,30000,now);
  assert.deepEqual(r.years.map(y=>[y.spending,y.income,y.oneOff]),[[1000,100,0],[800,500,1600]]);
  assert.equal(r.baseline.ending,8000);
  assert.equal(incomeReport(p,30000,now+13),null);
  const y = incomeReport({...p,events:[{...event,paid:true}]},30000,now+13).current;
  assert.equal(y.oneOff,0);
  assert.equal(y.months,11);
  assert.equal(incomeReport(p,30000,now+24),null);
  assert.equal(incomeReport({...p,partner:false},30000,now).years[1].income,200);
});
test('fixed pension loses real value and indexed pension stays level', () => {
  const p = {...initial(), pension:1050, inflation:5, growth:5};
  assert.equal(incomeReport(p,0,now).years[1].income,1000);
  assert.equal(incomeReport({...p,indexed:true},0,now).years[1].income,1050);
});
test('invalid or duplicate data never produces a forecast', () => {
  for (const bad of [{version:3},{month:now+1},{tax:100},{age:67},{growth:Infinity},{inflation:NaN},{fee:-1},
    {accounts:['a','a']},{accounts:[false]},{events:[event,event]},{events:[{...event,age:67}]},{events:[{...event,kind:'<script>'}]},
    {events:[{...event,cost:-50}]},{horizon:999},{essential:9999},{spending:0},{partnerAge:6},{legacy:-1},{acknowledged:false}]) {
    assert.equal(incomeReport({...initial(),...bad},50000,now),null);
  }
});
test('saved income is independent of accumulation and respects household boundaries', () => {
  const {profile,billing,payload} = fixture();
  const entry = {id:'income-1',household_id:householdId,pref_key:incomeKey,pref_value:{v:initial()},version:4};
  payload.changes.user_preferences=[entry,{...entry,id:'plan-1',pref_key:'candor_retirement_plan',pref_value:{v:{currentAge:42}}}];
  const data = normalizeSnapshot(profile,billing,payload);
  assert.equal(planIssue(data.settings.preferences[incomeKey],now),null);
  assert.equal(data.settings.user_preferences.find(p=>p.pref_key===incomeKey).version,4);
  assert.equal(data.plans.retirement.currentAge,42);
  entry.is_deleted=true;
  assert.equal(normalizeSnapshot(profile,billing,payload).settings.preferences[incomeKey],undefined);
  entry.household_id='other';
  assert.throws(()=>normalizeSnapshot(profile,billing,payload));
});
test('an unavailable bank balance remains distinguishable from zero', () => {
  const result=normalizeBankAccounts([{item:{item_id:'i'},response:{accounts:[null,0].map((current,i)=>
    ({id:String(i),type:'investment',balances:{current}}))}}]);
  assert.equal(result[0].missingBalance,true);
  assert.equal(result[1].missingBalance,undefined);
});

test('legacy payoff, confirmation, current spending and repeated edits',()=>{
  const saved={...initial(),version:1,month:now-24,horizon:95,additional:900000,spending:5000,essential:3000,housing:1500,payoff:66};
  assert.ok(reviewReason(saved,now,false));
  const p=currentPlan(saved,now);
  assert.deepEqual([p.spending,p.essential,p.housing,p.payoff],[3500,1500,0,0]);
  assert.deepEqual(currentPlan(p,now),p);
  p.reviewedMonth=now;
  assert.equal(reviewReason(p,now,false),null);
  assert.ok(reviewReason(p,now+1,false));
  const r=incomeReport({...p,spending:3500},900000,now,0,true);
  assert.deepEqual([r.baseline.gapAge,r.baseline.monthsCovered,r.limit],[88,257,2678.57]);
  assert.equal(saved.spending,5000);
});
test('stress returns last 24 months and unpaid expenses never vanish',()=>{
  const p={...initial(),month:now-11,horizon:68,other:1000};
  assert.ok(Math.abs(incomeReport(p,100000,now).paths[2].ending-72000)<1e-5);
  p.events=[{...event,age:65,cost:20000,monthOffset:11}];
  assert.equal(incomeReport(p,11000,now).baseline.monthsCovered,0);
  assert.equal(incomeReport(p,11000,now+1),null);
  p.events[0].paid=true;
  assert.equal(incomeReport(p,11000,now+1).baseline.ending,11000);
  assert.equal(incomeReport({...p,benefit:3000,start:55},11000,now),null);
});
test('real spending rebase and a fixed pension agree with current-dollar entry',()=>{
  const p={...initial(),month:now-60,horizon:95,pension:2000,spending:5000,growth:3,inflation:3};
  const r=incomeReport(p,950000,now,0,true);
  assert.equal(r.current.income,2000);
  assert.equal(r.current.spending,5796.37);
  assert.equal(r.baseline.gapAge,88);
  assert.equal(r.limit,4582.25);
});
