import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { currentPlanning, retirementBalances, swiftDate, parseRetirementPlan, retirementProjection, retirementEligibleBalance, demoRetirementPlan, parseLoans, loanResult, payoffScenario, debtPortfolio, parseOwnership, ownershipLens, RETIREMENT } from './planning.js';

// Swift fixtures. Student history begins at the dated balance in build 92.
// Inputs and outputs recorded by compiling the iPhone app's own
// RetirementProjection.swift and DebtCalculator.swift (Swift JSON encoding).
const golden = JSON.parse(readFileSync(new URL('./planning.fixtures.json', import.meta.url), 'utf8'));
const now = swiftDate(golden.now);
const close = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-6 * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);

test('retirement projection matches the iPhone app', () => {
  for (const [i, c] of golden.plans.entries()) {
    const result = retirementProjection(parseRetirementPlan({disclaimerAcknowledgedAt:c.plan.updatedAt,...c.plan}), c.balance);
    close(result.projectedBalance, c.projected, `${i} projected`); close(result.requiredNestEgg, c.required, `${i} required`);
    close(result.gap, c.gap, `${i} gap`); assert.equal(result.status, c.status);
    assert.equal(result.laterRetirementAge, c.later); assert.equal(result.earlierRetirementAge, c.earlier);
    close(result.breakdown.socialSecurity, c.ss, `${i} ss`); close(result.breakdown.healthcare, c.health, `${i} health`); close(result.breakdown.education, c.edu, `${i} edu`);
  }
});
test('pension math matches the iPhone app', () => {
  // Recorded by ios-safety-tests/retirement-pension.py with PENSION_FIXTURES set.
  assert.ok(golden.pensions.length > 30);
  for (const [i, c] of golden.pensions.entries()) {
    const raw = { disclaimerAcknowledgedAt: c.plan.updatedAt, ...c.plan }, result = retirementProjection(parseRetirementPlan(raw), 0);
    close(result.requiredNestEgg, c.required, i+' required'); close(result.breakdown.pension, c.pension, i+' pension');
    close(result.breakdown.socialSecurity, c.ss, i+' ss'); assert.equal(result.status, c.status);
  }
  const raw = { disclaimerAcknowledgedAt: 1, ...golden.pensions[0].plan };
  assert.equal(parseRetirementPlan({ ...raw, pension: undefined }).pension, null);
  for (const patch of [{ annualAmount: -1 }, { startAge: 5 }, { indexed: 'yes' }]) assert.equal(parseRetirementPlan({ ...raw, pension: { ...raw.pension, ...patch } }), null);
});
test('demo retirement plan is on track like the app demo', () => {
  assert.equal(retirementProjection(demoRetirementPlan(), RETIREMENT.demoBalance).status, 'onTrack');
});
test('loan math and payoff scenarios match the iPhone app', () => {
  const loans = parseLoans(golden.loans.map(c => c.loan));
  assert.equal(loans.length, golden.loans.length);
  for (const [i, c] of golden.loans.entries()) {
    const base = loanResult(loans[i], now);
    close(base.currentBalance, c.balance, `${i} balance`); close(base.payment, c.payment, `${i} payment`); assert.equal(base.monthsElapsed, c.elapsed);
    assert.equal(base.monthsRemaining, c.months); close(base.interestRemaining, c.interest, `${i} interest`); close(base.interestPaid, c.paid, `${i} paid`); assert.equal(base.neverPaysOff, c.never);
    const extra = payoffScenario(base, { extraMonthly: c.loan.savedExtraMonthlyPayment ?? 100 }, now), lump = payoffScenario(base, { lumpSum: c.loan.savedLumpSumPayment ?? 5000 }, now);
    assert.equal(extra.months, c.extraMonths); close(extra.interestSaved, c.extraSaved, `${i} extra`);
    assert.equal(lump.months, c.lumpMonths); close(lump.interestSaved, c.lumpSaved, `${i} lump`);
  }
  const portfolio = debtPortfolio(loans.slice(0, 3), now);
  close(portfolio.totalBalance, golden.portfolio.balance, 'portfolio'); close(portfolio.totalInterest, golden.portfolio.interest, 'portfolio interest');
  close((portfolio.debtFreeDate - Date.UTC(2001, 0, 1)) / 1000, golden.portfolio.free, 'debt free');
});
test('invalid saved plans and loans are not guessed at', () => {
  assert.equal(parseRetirementPlan({ currentAge: 40, targetRetirementAge: 30, targetAnnualSpending: 1 }), null);
  assert.equal(parseRetirementPlan('nope'), null);
  assert.deepEqual(parseLoans([{ name: 'x', originalPrincipal: 0, termMonths: 12, startDate: 1 }, null]), []);
});
test('retirement balance counts the same accounts as the app', () => {
  const plan = { ...demoRetirementPlan(), accountOverrides: { 'ACC-SAV': false, 'acc-chk': true } };
  const total = retirementEligibleBalance(plan, {
    bankAccounts: [
      { id: 'inv', type: 'investment', balance: 1000 }, { id: 'acc-sav', type: 'depository', subtype: 'savings', balance: 500 },
      { id: 'ACC-CHK', type: 'depository', subtype: 'checking', balance: 200 }, { id: 'hsa', type: 'depository', subtype: 'hsa', balance: 50 },
      { id: 'eur', type: 'investment', balance: 999, currency: 'EUR' }, { id: 'card', type: 'credit', balance: 300 },
    ],
    manualAccounts: [{ id: 'm1', asset: true, icon: 'chart.line.uptrend.xyaxis', cents: 10000 }, { id: 'm2', asset: true, icon: 'house.fill', cents: 99900 }],
  });
  assert.equal(total, 1000 + 500 + 50 + 100);
});
test('reject malformed inputs and surface liquidity, balance and annual review issues',()=>{
  const raw=golden.plans[0].plan;
  for(const patch of [{socialSecurity:undefined},{includesPartner:true},{realGrowthRateOverride:.5},{disclaimerAcknowledgedAt:null},
    {socialSecurity:{custom:{startAge:55,annualAmount:1000}}}])assert.equal(parseRetirementPlan({...raw,...patch}),null);
  const a={id:'CaseX',type:'investment',balance:100000};
  assert.deepEqual(retirementBalances({...raw,accountOverrides:{casex:false}},{bankAccounts:[a,a]}),{total:100000,incomplete:true});
  // One the person turned off is left out on purpose; any other missing one still counts as missing.
  const picked=accountOverrides=>retirementBalances({...raw,accountOverrides},{bankAccounts:[a],accountsOff:[{id:'sav'}]});
  assert.deepEqual(picked({sav:true}),{total:100000,incomplete:false});
  assert.deepEqual(picked({sav:true,gone:true}),{total:100000,incomplete:true});
  const kid={id:'413B5AB3-DF19-4831-B462-8F6A3F2C9C9F',currentAge:18,educationCost:120000};
  const r=retirementProjection(parseRetirementPlan({...raw,currentAge:30,annualSalary:140000,contributionPercent:20,kids:[kid]}),0);
  assert.deepEqual([r.status,r.firstUnfundedAge,r.unfundedAmount],['offTrack',30,120000]);
  const date=swiftDate(raw.updatedAt), m=date.getFullYear()*12+date.getMonth();
  const aged=currentPlanning({...raw,ageMonth:m,kids:[kid]},m+36);
  assert.ok(aged.issue);
  assert.equal(aged.plan.currentAge,raw.currentAge+3);
  assert.equal(aged.plan.kids[0].currentAge,21);
});
test('ownership lens shows each partner their own side', () => {
  const split = parseOwnership({ isEnabled: true, mode: 'custom', anchorUserId: 'USER-A', defaultPercent: 70, perAccount: { 'acct-1': 40 } });
  assert.equal(ownershipLens(split, 'user-a').percentFor('ACCT-1'), 40);
  assert.equal(ownershipLens(split, 'user-b').percentFor('acct-1'), 60);
  assert.equal(ownershipLens(split, 'user-b').percentFor('other'), 30);
  assert.equal(ownershipLens(split, null).active, false);
  assert.equal(ownershipLens(split, null).percentFor('other'), 100);
  assert.equal(ownershipLens(parseOwnership({ isEnabled: true, mode: 'even' }), null).percentFor('x'), 50);
  assert.equal(parseOwnership({ isEnabled: false }), null);
});
