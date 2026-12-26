import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLoans,loanDay,loanDate,loanResult,targetPayment,payoffScenario,debtPortfolio,resolveLoans} from './planning.js';
const vectors=JSON.parse(readFileSync(new URL('./debt-payoff-fixtures.json',import.meta.url)));
const near=(a,b)=>assert.ok(Math.abs(a-b)<.005, a+' vs '+b);
const now=loanDate(20250115);
const loan={id:'12345678-1234-4567-8890-123456789abc',name:'Loan',kind:'auto',startDay:20250115,startDate:0,createdAt:0,updatedAt:0,originalPrincipal:300000,termMonths:360,annualInterestRate:6,monthlyPayment:0};
test('same calendar, final payment and target vectors as Swift',()=>{
  for (const [start,asOf,originalPrincipal,annualInterestRate,termMonths,monthlyPayment,balance,months,due,interest,target] of vectors) {
    const b=loanResult({startDate:loanDate(start),originalPrincipal,annualInterestRate,termMonths,monthlyPayment},loanDate(asOf));
    assert.equal(b.review,null);near(b.currentBalance,balance);near(b.interestRemaining,interest);
    assert.equal(b.monthsRemaining,months);assert.equal(loanDay(b.payoffDate),due);
    near(targetPayment(b,b.payoffDate),target);
    if (monthlyPayment===300) near(b.lastPayment,100);
  }
});
test('date a balance once, retain real cents and avoid projected history',()=>{
  const [l]=parseLoans([{...loan,currentBalanceOverride:300000,balanceDay:20250115}]);
  const b=loanResult(l,loanDate(20260115));
  near(b.currentBalance,296315.96); assert.equal(b.monthsRemaining,348);
  assert.equal(loanResult({...l,currentBalanceOverride:.01},now).isPaidOff,false);
  assert.ok(loanResult({...l,balanceDay:null},now).review);
  assert.ok(loanResult({...l,termMonths:12,monthlyPayment:1},loanDate(20260115)).review);
  const s=payoffScenario(loanResult(l,now),{extraMonthly:250,lumpSum:10000},now);
  assert.equal(s.monthsSaved,113);near(s.interestSaved,132180.57);
  assert.equal(targetPayment(b,loanDate(20260116)),null);
});
test('validate synced rows and deduplicate accounts without overwriting manual balances',()=>{
  for (const invalid of [{annualInterestRate:null},{currentBalanceOverride:-1},{monthlyPayment:null},{balanceDay:20250229},{startDate:1e22}])
    assert.equal(parseLoans([{...loan,...invalid}]).length,0);
  const [l]=parseLoans([{...loan,connectedAccountId:'one',followBank:true}]);
  const bank={type:'loan',id:'one',currency:'USD',balance:0};
  const closed=resolveLoans([l],[bank],now);
  assert.equal(debtPortfolio(closed,now).monthlyTotal,0);
  assert.equal(debtPortfolio(closed,now).loanCount,0);
  for (const bad of [{missingBalance:true},{currency:'EUR'}]) assert.ok(debtPortfolio(resolveLoans([l],[{...bank,...bad}],now),now).incomplete);
  const manual=resolveLoans([{...l,followBank:false}],[bank],now);
  assert.equal(loanResult(manual[0],now).currentBalance,300000);
  // A turned-off account takes its loan along, unless the balance is kept by hand.
  assert.ok(debtPortfolio(resolveLoans([l],[],now),now).incomplete);
  assert.deepEqual(resolveLoans([l],[],now,[{id:'one'}]),[]);
  assert.equal(resolveLoans([{...l,followBank:false}],[],now,[{id:'one'}]).length,1);
  const p=debtPortfolio([l,{...l,id:'duplicate'}],now);
  assert.equal(p.totalBalance,300000);assert.ok(p.incomplete);assert.equal(p.debtFreeDate,null);
});
test('non-amortizing and horizon plans have no invented savings',()=>{
  for(const monthlyPayment of [100,101]){
    const b=loanResult({...loan,startDate:now,originalPrincipal:100000,annualInterestRate:1.2,monthlyPayment},now);
    assert.ok(b.neverPaysOff || b.horizonExceeded);
    const s=payoffScenario(b,{extraMonthly:100},now);
    assert.equal(s.comparable,false); assert.ok(s.months>0 && s.months<1200);
  }
});


import {mergeLoanEdits} from './planning.js';
test('household loan conflicts merge disjoint edits and stop a same-ID edit or deletion',()=>{
  const other={...loan,id:'12345678-1234-4567-8890-123456789abd',name:'Boat'};
  const local={...loan,monthlyPayment:600}, remote={...other,monthlyPayment:250};
  assert.deepEqual(mergeLoanEdits([loan,other],[local,other],[loan,remote]),[local,remote]);
  assert.equal(mergeLoanEdits([loan],[local],[]),null);
  assert.equal(mergeLoanEdits([loan],[],[local]),null);
  assert.equal(mergeLoanEdits([loan],[local],[{...loan,name:'new'}]),null);
  assert.equal(mergeLoanEdits([loan],[local],[loan,loan]),null);
  assert.deepEqual(mergeLoanEdits([loan,other],[loan],[local,other]),[local]);
});
