// Ports of the iPhone app's planning math (RetirementProjection.swift,
// DebtCalculator.swift, OwnershipSplit.swift). Amounts are dollars, as in the
// app, so results match it to the cent. Keep the constants in step with iOS.

// Swift's default JSONEncoder writes Date as seconds since 2001-01-01.
const SWIFT_EPOCH_MS = Date.UTC(2001, 0, 1);
export const swiftDate = value => typeof value === 'number' && Number.isFinite(value) ? new Date(SWIFT_EPOCH_MS + value * 1000) : null;
const finite = (value, fallback = 0) => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const integer = (value, fallback) => Number.isInteger(value) ? value : fallback;
const sameId = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const lookup = (map, id) => {
  if (!map || typeof map !== 'object') return undefined;
  const key = Object.keys(map).find(candidate => sameId(candidate, id));
  return key === undefined ? undefined : map[key];
};

// ── Retirement ─────────────────────────────────────────────────────
export const RETIREMENT = {
  annualRealGrowthRate: 0.05, safeWithdrawalMultiplier: 25, preMedicareAge: 65,
  healthcareAnnualCostPerAdult: 20000, onTrackCushion: 50000, assumedInflation: 0.02,
  maxContributionPercent: 50, stepUpPercentPointsPerYear: 1,
  socialSecurityAmount: 23000, socialSecurityAge: 67, demoBalance: 132500,
};
const contributionCap = age => (age >= 60 && age <= 63) ? 44350 : age >= 50 ? 41100 : 32000;
const investmentIcon = 'chart.line.uptrend.xyaxis';

// Swift encodes SocialSecurityConfig as {"auto":{}}, {"disabled":{}} or
// {"custom":{"annualAmount":…,"startAge":…}}.
function socialSecurity(value) {
  if (value && typeof value === 'object') {
    if ('disabled' in value) return { enabled: false, amount: 0, startAge: RETIREMENT.socialSecurityAge };
    if (value.custom && typeof value.custom === 'object') return { enabled: true, amount: Math.max(0, finite(value.custom.annualAmount)), startAge: integer(value.custom.startAge, RETIREMENT.socialSecurityAge) };
  }
  return { enabled: true, amount: RETIREMENT.socialSecurityAmount, startAge: RETIREMENT.socialSecurityAge };
}
export function parseRetirementPlan(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const money=n=>Number.isFinite(n) && n>=0 && n<=999999999.99;
  const pct=n=>Number.isFinite(n) && n>=0 && n<=50;
  const range=(n,a,b)=>Number.isInteger(n) && n>=a && n<=b;
  const obj=v=>v && typeof v==='object' && !Array.isArray(v);
  const ss=v=>obj(v) && Object.keys(v).length===1 &&
    (obj(v.auto) || obj(v.disabled) || (obj(v.custom) && money(v.custom.annualAmount) && range(v.custom.startAge,62,70)));
  const pension=v=>obj(v) && money(v.annualAmount) && range(v.startAge,18,110) && typeof v.indexed==='boolean';
  const ages=(age,end)=>range(age,18,90) && end>age &&
    (raw.mode==='fire'?range(end,40,55):raw.mode==='traditional' && range(end,55,75));
  if(!ages(raw.currentAge,raw.targetRetirementAge) || !money(raw.annualSalary) || !pct(raw.contributionPercent) ||
    !ss(raw.socialSecurity) || typeof raw.includesPartner!=='boolean' || typeof raw.stepUpContribution!=='boolean' ||
    !money(raw.annualRaisePercent) || raw.annualRaisePercent>15 || !money(raw.targetAnnualSpending) ||
    (raw.includesPartner && (!ages(raw.spouseCurrentAge,raw.spouseTargetRetirementAge) || !money(raw.spouseAnnualSalary) ||
      !pct(raw.spouseContributionPercent) || (raw.spouseSocialSecurity!=null && !ss(raw.spouseSocialSecurity)))) ||
    (raw.pension!=null && !pension(raw.pension)) ||
    (raw.realGrowthRateOverride!=null && (!money(raw.realGrowthRateOverride) || raw.realGrowthRateOverride>.10)) ||
    (raw.healthcareAnnualCostPerAdultOverride!=null && !money(raw.healthcareAnnualCostPerAdultOverride)) ||
    !obj(raw.accountOverrides) || !Object.values(raw.accountOverrides).every(v=>typeof v==='boolean') ||
    !Array.isArray(raw.kids) || !raw.kids.every(k=>obj(k) && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(k.id) &&
      range(k.currentAge,0,25) && money(k.educationCost)) ||
    !Number.isFinite(swiftDate(raw.updatedAt)?.getTime()) || !Number.isFinite(swiftDate(raw.disclaimerAcknowledgedAt)?.getTime()) ||
    (raw.ageMonth!=null && !range(raw.ageMonth,24000,36000)) || (raw.bridgeCovered!=null && typeof raw.bridgeCovered!=='boolean')) return null;
  const plan = {
    mode: raw.mode === 'fire' ? 'fire' : 'traditional',
    currentAge: integer(raw.currentAge, NaN), targetRetirementAge: integer(raw.targetRetirementAge, NaN),
    annualSalary: finite(raw.annualSalary), contributionPercent: finite(raw.contributionPercent),
    socialSecurity: socialSecurity(raw.socialSecurity), includesPartner: raw.includesPartner === true,
    spouseCurrentAge: integer(raw.spouseCurrentAge, null), spouseTargetRetirementAge: integer(raw.spouseTargetRetirementAge, null),
    spouseAnnualSalary: finite(raw.spouseAnnualSalary), spouseContributionPercent: finite(raw.spouseContributionPercent),
    spouseSocialSecurity: raw.spouseSocialSecurity == null ? null : socialSecurity(raw.spouseSocialSecurity),
    pension: raw.pension == null ? null : { amount: raw.pension.annualAmount, startAge: raw.pension.startAge, indexed: raw.pension.indexed },
    annualRaisePercent: finite(raw.annualRaisePercent, 3), stepUpContribution: raw.stepUpContribution === true,
    targetAnnualSpending: finite(raw.targetAnnualSpending),
    kids: Array.isArray(raw.kids) ? raw.kids.filter(kid => kid && typeof kid === 'object').map(kid => ({ currentAge: integer(kid.currentAge, 0), educationCost: Math.max(0, finite(kid.educationCost)) })) : [],
    healthcareCost: raw.healthcareAnnualCostPerAdultOverride == null ? RETIREMENT.healthcareAnnualCostPerAdult : finite(raw.healthcareAnnualCostPerAdultOverride, RETIREMENT.healthcareAnnualCostPerAdult),
    realGrowthRate: raw.realGrowthRateOverride == null ? RETIREMENT.annualRealGrowthRate : finite(raw.realGrowthRateOverride, RETIREMENT.annualRealGrowthRate),
    accountOverrides: raw.accountOverrides && typeof raw.accountOverrides === 'object' ? raw.accountOverrides : {},
  };
  // A plan the app would reject is not shown rather than guessed at.
  if (!(plan.currentAge >= 18 && plan.currentAge <= 90 && plan.targetRetirementAge > plan.currentAge && plan.targetRetirementAge <= 90 && plan.targetAnnualSpending > 0)) return null;
  return plan;
}
export const demoRetirementPlan = () => parseRetirementPlan({ updatedAt:800000000,disclaimerAcknowledgedAt:800000000,mode: 'traditional', currentAge: 34, targetRetirementAge: 65, annualSalary: 85000, contributionPercent: 12, socialSecurity: { auto: {} }, includesPartner: false, annualRaisePercent: 3, stepUpContribution: true, targetAnnualSpending: 65000, kids: [], accountOverrides: {} });

export function currentPlanning(raw, now) {
  const plan=parseRetirementPlan(raw);
  if (!plan) return {plan:null};
  const date=swiftDate(raw.updatedAt), updated=date.getFullYear()*12+date.getMonth();
  const base=raw.ageMonth ?? updated;
  const years=Math.max(0,Math.floor((now-base)/12));
  plan.currentAge+=years;
  if(plan.includesPartner)plan.spouseCurrentAge+=years;
  for(const kid of plan.kids)kid.currentAge=Math.min(25,kid.currentAge+years);
  let issue=null;
  if(now-updated>=12 || updated>now || base>now || base<24000 || plan.currentAge>=plan.targetRetirementAge ||
    (plan.includesPartner && plan.spouseCurrentAge>=plan.spouseTargetRetirementAge))
    issue='Confirm current ages, savings, pay and remaining costs in the iPhone or iPad app.';
  else if(plan.includesPartner && plan.targetRetirementAge-plan.currentAge!==plan.spouseTargetRetirementAge-plan.spouseCurrentAge && !raw.bridgeCovered)
    issue='Confirm how you’ll cover costs between retirement dates in the iPhone or iPad app.';
  return {plan,issue};
}

// Mirrors RetirementPlan.retirementEligibleBalance: investment accounts and
// savings/HSA/money market by default, investment-icon manual assets, and any
// per-account choice the user made in the app.
export function retirementEligibleBalance(plan, accounts) { return retirementBalances(plan,accounts).total; }
export function retirementBalances(plan, { bankAccounts = [], manualAccounts = [], accountsOff = [] } = {}) {
  let total = 0, incomplete=false;
  const seen=new Set();
  const valid=(id,balance)=>{
    if(seen.has(id) || !Number.isFinite(balance)){incomplete=true;return false;}
    seen.add(id);return true;
  };
  for (const account of bankAccounts) {
    if (account.type !== 'investment' && account.type !== 'depository') continue;
    const override = Object.hasOwn(plan.accountOverrides,account.id) ? plan.accountOverrides[account.id] : undefined;
    const byDefault = account.type === 'investment' || ['savings', 'hsa', 'money market'].includes(String(account.subtype || '').toLowerCase());
    if (!(override ?? byDefault)) continue;
    if (account.currency && account.currency.trim().toUpperCase() !== 'USD') continue;
    if (account.missingBalance) {incomplete=true;continue;}
    if(!valid(account.id,account.balance))continue;
    if (Number.isFinite(account.balance) && account.balance > 0) total += account.balance;
  }
  for (const account of manualAccounts) {
    if (!account.asset) continue;
    const override = lookup(plan.accountOverrides, account.id);
    if (!(override ?? account.icon === investmentIcon)) continue;
    const balance = account.cents / 100;
    if (valid(account.id.toUpperCase(),balance) && balance>0) total+=balance;
  }
  // An account someone turned off is left out on purpose, not missing.
  const off=new Set(accountsOff.map(a=>a.id));
  if(Object.entries(plan.accountOverrides).some(([id,on])=>on && !seen.has(id) && !off.has(id) && !manualAccounts.some(a=>a.asset && sameId(a.id,id)))) incomplete=true;
  return {total,incomplete};
}

export function retirementProjection(plan, currentBalance) {
  const r = plan.realGrowthRate, partnered = plan.includesPartner;
  const spouseAge = partnered ? plan.spouseCurrentAge : null, spouseRetAge = partnered ? plan.spouseTargetRetirementAge : null;
  const primaryRetAge = plan.targetRetirementAge;
  const primaryYears = Math.max(0, primaryRetAge - plan.currentAge);
  const spouseYears = spouseAge != null && spouseRetAge != null ? Math.max(0, spouseRetAge - spouseAge) : 0;
  const jointYears = Math.max(primaryYears, spouseYears);
  const firstYears = spouseRetAge != null ? Math.min(primaryYears, spouseYears) : primaryYears;
  const earlierRetirementAge = spouseAge != null && spouseYears === firstYears ? spouseAge + spouseYears : plan.currentAge + firstYears;
  const realRaise = (1 + plan.annualRaisePercent / 100) / (1 + RETIREMENT.assumedInflation) - 1;
  let balance = currentBalance, primarySalary = plan.annualSalary, primaryPct = plan.contributionPercent;
  let spouseSalary = plan.spouseAnnualSalary || 0, spousePct = plan.spouseContributionPercent || 0;
  const points = [{ age: plan.currentAge, balance }];
  for (let year = 1; year <= jointYears; year++) {
    balance *= 1 + r;
    const primaryAgeThisYear = plan.currentAge + year - 1;
    if (primaryAgeThisYear < primaryRetAge) balance += Math.min(primarySalary * primaryPct / 100, contributionCap(primaryAgeThisYear));
    if (partnered && spouseAge != null && spouseRetAge != null) {
      const spouseAgeThisYear = spouseAge + year - 1;
      if (spouseAgeThisYear < spouseRetAge) balance += Math.min(spouseSalary * spousePct / 100, contributionCap(spouseAgeThisYear));
    }
    points.push({ age: plan.currentAge + year, balance });
    primarySalary *= 1 + realRaise; spouseSalary *= 1 + realRaise;
    if (plan.stepUpContribution) {
      primaryPct = Math.min(primaryPct + RETIREMENT.stepUpPercentPointsPerYear, RETIREMENT.maxContributionPercent);
      spousePct = Math.min(spousePct + RETIREMENT.stepUpPercentPointsPerYear, RETIREMENT.maxContributionPercent);
    }
  }
  const projectedBalance = balance;
  const currentBalanceFV = currentBalance * (1 + r) ** jointYears;
  const education = plan.kids.reduce((sum, kid) => {
    const delta = jointYears - Math.max(0, 18 - kid.currentAge);
    return sum + (delta >= 0 ? kid.educationCost * (1 + r) ** delta : kid.educationCost / (1 + r) ** -delta);
  }, 0);
  let healthcare = 0;
  const healthcareImpact = (yearsToRet, retAge) => {
    if (retAge >= RETIREMENT.preMedicareAge) return;
    for (let k = 0; k < RETIREMENT.preMedicareAge - retAge; k++) healthcare += plan.healthcareCost * (1 + r) ** (jointYears - (yearsToRet + k));
  };
  healthcareImpact(primaryYears, primaryRetAge);
  if (spouseRetAge != null && spouseAge != null) healthcareImpact(spouseYears, spouseRetAge);
  const activation = (startAge, age) => Math.max(0, startAge - age - jointYears);
  const streams = [];
  if (plan.socialSecurity.enabled && plan.socialSecurity.amount > 0) streams.push({ year: activation(plan.socialSecurity.startAge, plan.currentAge), amount: plan.socialSecurity.amount });
  if (partnered && spouseAge != null && plan.spouseSocialSecurity?.enabled && plan.spouseSocialSecurity.amount > 0) streams.push({ year: activation(plan.spouseSocialSecurity.startAge, spouseAge), amount: plan.spouseSocialSecurity.amount });
  streams.sort((a, b) => a.year - b.year);
  let phase0 = 0, phase1 = 0, phase1Offset = 0, phase2Offset = 0;
  if (streams.length === 1) { phase0 = streams[0].year; phase2Offset = streams[0].amount; }
  else if (streams.length >= 2) { phase0 = streams[0].year; phase1 = streams[1].year - streams[0].year; phase1Offset = streams[0].amount; phase2Offset = streams[0].amount + streams[1].amount; }
  const rate = 1 / RETIREMENT.safeWithdrawalMultiplier;
  const bridge = (spending, years, after) => years > 0 ? Math.max(0, spending) * ((1 - (1 + rate) ** -years) / rate) / (1 + rate) ** after : 0;
  const capitalAfterSS = bridge(plan.targetAnnualSpending, phase0, 0) + bridge(plan.targetAnnualSpending - phase1Offset, phase1, phase0)
    + Math.max(0, plan.targetAnnualSpending - phase2Offset) * RETIREMENT.safeWithdrawalMultiplier / (1 + rate) ** (phase0 + phase1);
  // Each year's pension at the same 4% rate, counting only spending Social
  // Security doesn't cover. A fixed pension loses 2% of buying power a year.
  let pensionOffset = 0;
  if (plan.pension?.amount > 0) {
    const firstYear = Math.max(0, plan.pension.startAge - plan.currentAge - jointYears);
    const inflation = plan.pension.indexed ? 1 : 1 + RETIREMENT.assumedInflation;
    for (let year = firstYear + 1; year <= 1000; year++) {
      const benefits = streams.reduce((sum, s) => sum + (year > s.year ? s.amount : 0), 0);
      const payment = plan.pension.amount / inflation ** (jointYears + year);
      pensionOffset += Math.min(Math.max(0, plan.targetAnnualSpending - benefits), payment) / (1 + rate) ** year;
    }
  }
  const spendingCapital = Math.max(0, capitalAfterSS - pensionOffset);
  const requiredNestEgg = spendingCapital + education + healthcare;
  const gap = projectedBalance - requiredNestEgg;
  let prior=0,firstUnfundedAge=null,unfundedAmount=0;
  for(let year=0;year<jointYears;year++){
    let due=plan.kids.reduce((n,k)=>n+(Math.max(0,18-k.currentAge)===year?k.educationCost:0),0);
    if(year>=primaryYears && plan.currentAge+year<65)due+=plan.healthcareCost;
    if(spouseAge!=null && year>=spouseYears && spouseAge+year<65)due+=plan.healthcareCost;
    const missing=prior+due-points[year].balance;
    if(missing>1e-6){firstUnfundedAge=plan.currentAge+year;unfundedAmount=missing;break;}
    prior=(prior+due)*(1+r);
  }
  const status = firstUnfundedAge!=null ? 'offTrack' : gap > RETIREMENT.onTrackCushion ? 'onTrack' : gap > -RETIREMENT.onTrackCushion ? 'needsAttention' : 'offTrack';
  return {
    projectedBalance: Math.max(0, projectedBalance), requiredNestEgg: Math.max(0, requiredNestEgg), gap, status, firstUnfundedAge, unfundedAmount,
    yearsToRetirement: jointYears, earlierRetirementAge, laterRetirementAge: plan.currentAge + jointYears, points,
    breakdown: {
      currentBalance: Math.max(0, currentBalanceFV), contributions: Math.max(0, projectedBalance - currentBalanceFV),
      spending: Math.max(0, spendingCapital), education: Math.max(0, education), healthcare: Math.max(0, healthcare),
      socialSecurity: Math.max(0, plan.targetAnnualSpending * RETIREMENT.safeWithdrawalMultiplier - capitalAfterSS),
      pension: capitalAfterSS - spendingCapital,
    },
  };
}
export const statusLabel = { onTrack: 'On Track', needsAttention: 'Needs Attention', offTrack: 'Off Track' };

// ── Debt ───────────────────────────────────────────────────────────
const MAX_MONTHS = 1200, EPSILON = 0.00499999;
const LOAN_KINDS = { mortgage: 'Mortgage', auto: 'Auto Loan', student: 'Student Loan', personal: 'Personal Loan', other: 'Other Loan' };
export const loanKindName = kind => LOAN_KINDS[kind] || LOAN_KINDS.other;
export const loanDay = d => d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();
export function loanDate(key) {
  if (!Number.isInteger(key) || key < 10000101 || key > 99991231) return null;
  const date = new Date(Math.floor(key/10000),Math.floor(key/100)%100-1,key%100,12);
  return loanDay(date) === key ? date : null;
}
const validMoney = n => Number.isFinite(n) && n >= 0 && n <= 999999999.99;
export function parseLoans(raw) {
  if (!Array.isArray(raw)) return [];
  const ids = new Set();
  return raw.flatMap(l => {
    if (!l || typeof l.id !== 'string' || !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(l.id) || ids.has(l.id.toLowerCase()) ||
        typeof l.name !== 'string' || !l.name.trim() || !Object.hasOwn(LOAN_KINDS,l.kind) ||
        !validMoney(l.originalPrincipal) || l.originalPrincipal === 0 || !validMoney(l.monthlyPayment) ||
        !Number.isFinite(l.annualInterestRate) || l.annualInterestRate < 0 || l.annualInterestRate > 100 ||
        !Number.isInteger(l.termMonths) || l.termMonths < 1 || l.termMonths > MAX_MONTHS ||
        ![l.startDate,l.createdAt,l.updatedAt].every(v=>Number.isFinite(v) && Math.abs(v)<253000000000) ||
        [l.startDay,l.balanceDay,l.dueDay,l.targetDay].some(v=>v!=null && !loanDate(v)) ||
        [l.savedExtraMonthlyPayment,l.savedLumpSumPayment].some(v=>v!=null && !validMoney(v)) ||
        (l.connectedAccountId != null && (typeof l.connectedAccountId !== 'string' || !l.connectedAccountId)) ||
        (l.comparison != null && !['monthly','once','both'].includes(l.comparison)) ||
        (l.followBank != null && typeof l.followBank !== 'boolean') ||
        (l.currentBalanceOverride != null && (!Number.isFinite(l.currentBalanceOverride) || l.currentBalanceOverride < 0 || l.currentBalanceOverride > 2*l.originalPrincipal))) return [];
    ids.add(l.id.toLowerCase());
    return [{...l, startDate:loanDate(l.startDay) || swiftDate(l.startDate), createdAt:swiftDate(l.createdAt),
      savedExtraMonthlyPayment:l.savedExtraMonthlyPayment ?? 0, savedLumpSumPayment:l.savedLumpSumPayment ?? 0}];
  });
}
// Use a view-only copy. Never sync a projected or refreshed balance as a manual entry.
// A loan that follows an account someone turned off comes back with it.
export function resolveLoans(loans, accounts, asOf, accountsOff = []) {
  const seen=new Set(), off=new Set(accountsOff.map(a=>a.id));
  return loans.filter(l=>l.followBank===false || !off.has(l.connectedAccountId)).map(l=>{
    const id=l.connectedAccountId;
    if (!id) return l;
    if (seen.has(id)) return {...l,reviewReason:'Duplicate connected loan. Review in Edit.'};
    seen.add(id);
    if (l.followBank===false) return l;
    const matches=accounts.filter(a=>a.id===id && a.type==='loan'), a=matches[0];
    if (matches.length===1 && !a.missingBalance && a.currency==='USD' && Number.isFinite(a.balance) &&
        Math.abs(a.balance)<=2*l.originalPrincipal && (l.followBank===true || a.balance===0) && asOf && loanDay(asOf)>=(l.balanceDay || 0))
      return {...l,currentBalanceOverride:Math.abs(a.balance),balanceDay:loanDay(asOf)};
    return {...l,reviewReason:l.followBank==null ? 'Review older loan terms and balance in Edit.' : 'Bank unavailable. Estimates are paused until you refresh or choose a manual balance.'};
  });
}
export function addMonthsTo(date, months) {
  const next=new Date(date);
  next.setDate(1);
  next.setMonth(next.getMonth()+months);
  next.setDate(Math.min(date.getDate(),new Date(next.getFullYear(),next.getMonth()+1,0).getDate()));
  return next;
}
export function demoLoans(now = new Date()) {
  return [
    { id: 'demo-mortgage', name: 'Home Mortgage', kind: 'mortgage', connectedAccountId: null, originalPrincipal: 335000, annualInterestRate: 6.375, termMonths: 360, monthlyPayment: 2090, startDate: addMonthsTo(now, -52), currentBalanceOverride: null, savedExtraMonthlyPayment: 0, savedLumpSumPayment: 0 },
    { id: 'demo-auto', name: 'Car Loan', kind: 'auto', connectedAccountId: null, originalPrincipal: 29500, annualInterestRate: 5.9, termMonths: 60, monthlyPayment: 569, startDate: addMonthsTo(now, -19), currentBalanceOverride: null, savedExtraMonthlyPayment: 0, savedLumpSumPayment: 0 },
  ];
}
export function amortizeLoan(balance, r, payment) {
  if (balance <= EPSILON) return { months: 0, interest: 0, neverPaysOff: false, horizonExceeded: false };
  if (!(payment > 0)) return { months: 0, interest: 0, neverPaysOff: true, horizonExceeded: false };
  if (r <= 0) {
    const months = Math.ceil((balance - EPSILON) / payment);
    return months <= MAX_MONTHS ? { months, interest: 0, neverPaysOff: false, horizonExceeded: false } : { months: MAX_MONTHS, interest: 0, neverPaysOff: false, horizonExceeded: true };
  }
  if (payment <= balance * r) return { months: 0, interest: 0, neverPaysOff: true, horizonExceeded: false };
  let remaining = balance, interest = 0, months = 0;
  while (remaining > EPSILON && months < MAX_MONTHS) {
    const charge = remaining * r;
    const principal = Math.min(payment - charge, remaining);
    remaining -= principal; interest += charge; months++;
  }
  return { months, interest, neverPaysOff: false, horizonExceeded: remaining > EPSILON };
}
function balanceAfter(payments, principal, r, payment) {
  let balance = principal, interestPaid = 0;
  for (let n = 0; n < payments && balance > EPSILON; n++) {
    const charge = Math.max(0, balance * r);
    let principalPortion = payment - charge;
    if (principalPortion <= 0) { interestPaid += payment; balance += charge - payment; continue; }
    principalPortion = Math.min(principalPortion, balance);
    balance -= principalPortion; interestPaid += charge;
  }
  return { balance: Math.max(0, balance), interestPaid };
}
const standardPayment = (principal,r,term) => {
  const denominator = -Math.expm1(-term*Math.log1p(r));
  return denominator>0 ? principal*(r/denominator) : principal/term;
};
function dueIndex(start,now) {
  const n=(now.getFullYear()-start.getFullYear())*12+now.getMonth()-start.getMonth();
  return n - Number(loanDay(addMonthsTo(start,n))>loanDay(now));
}
export function monthsElapsed(start,now,term) {
  return Math.min(Math.max(0,dueIndex(start,now)),term);
}
export function targetPayment(b,goal) {
  if (!goal || b.review || b.isPaidOff) return null;
  const n=dueIndex(b.anchor,goal)-b.nextIndex+1;
  if (n<1 || n>MAX_MONTHS) return null;
  return Math.ceil(standardPayment(b.currentBalance,b.monthlyRate,n)*100-1e-8)/100;
}
export function loanResult(loan, now = new Date()) {
  const r = loan.annualInterestRate / 1200, usedComputedPayment = !(loan.monthlyPayment > 0.009);
  const payment = usedComputedPayment ? standardPayment(loan.originalPrincipal,r,loan.termMonths) : loan.monthlyPayment;
  const start=loan.startDate, snapshot=loanDate(loan.balanceDay) || loan.createdAt || now;
  const hasBalance=loan.currentBalanceOverride!=null, due=hasBalance ? loanDate(loan.dueDay) : null, anchor=due || start;
  const nextIndex=Math.max(due ? 0 : 1,dueIndex(anchor,now)+1);
  const first=hasBalance ? Math.max(due ? 0 : 1,dueIndex(anchor,snapshot)+1) : 1;
  const amount=loan.currentBalanceOverride ?? loan.originalPrincipal;
  const history=balanceAfter(Math.max(0,Math.min(MAX_MONTHS,nextIndex-first)),amount,r,payment);
  const currentBalance=history.balance<=EPSILON ? 0 : history.balance;
  const payoff=amortizeLoan(currentBalance,r,payment), n=payoff.months;
  const lastPayment=n && !payoff.horizonExceeded ? Math.min(payment,Math.max(0,currentBalance+payoff.interest-(n-1)*payment)) : 0;
  const scheduled=monthsElapsed(start,now,loan.termMonths);
  let review=loan.reviewReason || null;
  if (hasBalance && !loan.balanceDay && amount>0) review='Confirm the balance and date in Edit.';
  if (hasBalance && (loanDay(snapshot)>loanDay(now) || loanDay(snapshot)<loanDay(start))) review='Check the balance date.';
  if (loanDay(start)>loanDay(now)) review='Check the loan start date.';
  if (usedComputedPayment && (payment<=loan.originalPrincipal*r || !Number.isFinite(payment)) && amount>0) review='Check the payment and loan term.';
  if (scheduled>=loan.termMonths && (!hasBalance || loanDay(snapshot)<loanDay(addMonthsTo(start,loan.termMonths))) &&
      (currentBalance>0 || (!hasBalance && !usedComputedPayment && balanceAfter(loan.termMonths,loan.originalPrincipal,r,payment).balance>EPSILON)))
    review='Term ended. Confirm the current balance and payment.';
  return {anchor,nextIndex,review,lastPayment,monthlyRate:r,payment,usedComputedPayment,
    monthsElapsed:!currentBalance && !hasBalance ? amortizeLoan(amount,r,payment).months : scheduled,
    currentBalance,principalPaid:Math.max(0,loan.originalPrincipal-currentBalance),interestPaid:history.interestPaid,
    monthsRemaining:n,payoffDate:n ? addMonthsTo(anchor,nextIndex+n-1) : now,interestRemaining:payoff.interest,
    neverPaysOff:payoff.neverPaysOff,horizonExceeded:payoff.horizonExceeded,isPaidOff:currentBalance===0};
}
export function payoffScenario(baseline, { extraMonthly = 0, lumpSum = 0 } = {}, now = new Date()) {
  const lump = Math.max(0, Math.min(lumpSum, baseline.currentBalance));
  const payoff = amortizeLoan(Math.max(0, baseline.currentBalance - lump), baseline.monthlyRate, baseline.payment + Math.max(0, extraMonthly));
  const comparable = !baseline.neverPaysOff && !payoff.neverPaysOff && !baseline.horizonExceeded && !payoff.horizonExceeded;
  return {
    months: payoff.months, lump, comparable, payoffDate: payoff.months ? addMonthsTo(baseline.anchor,baseline.nextIndex+payoff.months-1) : now, interest: payoff.interest,
    interestSaved: comparable ? Math.max(0, baseline.interestRemaining - payoff.interest) : 0,
    monthsSaved: comparable ? Math.max(0, baseline.monthsRemaining - payoff.months) : 0,
    neverPaysOff: payoff.neverPaysOff, horizonExceeded: payoff.horizonExceeded,
  };
}
export function debtPortfolio(loans, now = new Date()) {
  let totalBalance = 0, totalInterest = 0, monthlyTotal = 0, latest = null, anyNever = false, anyHorizon = false;
  const seen=new Set(), ids=new Set();
  let incomplete=false, loanCount=0;
  for (const loan of loans) {
    const result = loanResult(loan, now);
    if (result.review || (loan.connectedAccountId && seen.has(loan.connectedAccountId)) || ids.has(loan.id)) { incomplete=true; continue; }
    ids.add(loan.id);
    if (loan.connectedAccountId) seen.add(loan.connectedAccountId);
    if (result.isPaidOff) continue;
    loanCount++;
    totalBalance += result.currentBalance; totalInterest += result.interestRemaining; monthlyTotal += result.payment;
    if (result.neverPaysOff) anyNever = true;
    else if (result.horizonExceeded) anyHorizon = true;
    else if (!result.isPaidOff && (!latest || result.payoffDate > latest)) latest = result.payoffDate;
  }
  return { totalBalance, totalInterest, monthlyTotal, loanCount, incomplete, debtFreeDate: incomplete || anyNever || anyHorizon ? null : latest, anyNeverPaysOff: anyNever, anyHorizonExceeded: anyHorizon };
}

// ── Ownership split ────────────────────────────────────────────────
const clampPercent = value => Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;
export function parseOwnership(raw) {
  if (!raw || typeof raw !== 'object' || raw.isEnabled !== true) return null;
  return {
    mode: raw.mode === 'custom' ? 'custom' : 'even', anchorUserId: typeof raw.anchorUserId === 'string' && raw.anchorUserId ? raw.anchorUserId : null,
    defaultPercent: finite(raw.defaultPercent, 50), perAccount: raw.perAccount && typeof raw.perAccount === 'object' ? raw.perAccount : {},
  };
}
// The stored percentages belong to the partner who set them up (the anchor);
// the other partner sees the complement, so both never see the same 70%.
// Without a known current user an anchored split fails closed to 100%.
export function ownershipLens(split, currentUserId) {
  const active = Boolean(split) && (!split.anchorUserId || Boolean(currentUserId));
  const perspective = percent => !split?.anchorUserId ? percent : sameId(currentUserId, split.anchorUserId) ? percent : 100 - percent;
  const percentFor = id => {
    if (!active) return 100;
    const anchor = split.mode === 'even' ? 50 : clampPercent(lookup(split.perAccount, id) ?? split.defaultPercent);
    return perspective(anchor);
  };
  return { active, percentFor, defaultPercent: active ? perspective(clampPercent(split.defaultPercent)) : 100, label: !active ? 'Your share' : split.mode === 'even' ? '50% share' : 'Custom share' };
}


// All loans share one settings version. Compare saved records, never resolved
// bank projections. Concurrent edits to the same ID require a human choice.
export function mergeLoanEdits(base, local, remote) {
  const index = rows => new Map(rows.map(row=>[row.id.toLowerCase(),row]));
  if (![base,local,remote].every(rows=>Array.isArray(rows) && parseLoans(rows).length===rows.length)) return null;
  const same = (a,b) => a===b || (!!a && !!b &&
    [...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>a[k]===b[k]));
  const original=index(base), mine=index(local), merged=index(remote);
  for (const id of new Set([...original.keys(), ...mine.keys()])) {
    const old=original.get(id), draft=mine.get(id), saved=merged.get(id);
    if (same(old,draft) || same(saved,draft)) continue;
    if (!same(old,saved)) return null;
    if (draft) merged.set(id,draft); else merged.delete(id);
  }
  const rows=[...merged.values()], accounts=rows.map(r=>r.connectedAccountId).filter(Boolean);
  return new Set(accounts).size===accounts.length ? rows : null;
}
