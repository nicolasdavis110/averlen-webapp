// Keep the schema, scenario order, payment timing and limits in step
// with RetirementIncome.swift. All money values are in today's USD.
export const incomeKey = 'candor_retirement_income_v1';
export const kinds = ['Home', 'Vehicle', 'Travel', 'Family', 'Care', 'Other'];
export const planMonth = date => date.getFullYear() * 12 + date.getMonth();
export function newIncomePlan(month) {
  return { version: 1, month, age: 65, horizon: 95, partner: false, partnerAge: 65,
    accounts: [], additional: 0, reserve: 0, legacy: 0, spending: 0, essential: 0, health: 0, housing: 0,
    payoff: 0, benefit: 0, start: 67, partnerBenefit: 0, partnerStart: 67, pension: 0, pensionStart: 65,
    indexed: false, rent: 0, other: 0, work: 0, workEnd: 70, growth: 5, inflation: 2.5, fee: 0.3, tax: 0,
    events: [], acknowledged: false };
}
const between = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
const integer = (n, lo, hi) => Number.isInteger(n) && between(n,lo,hi);
const age = n => integer(n,18,110);
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
export function planIssue(p, now) {
  if (!p || p.version !== 1 || !integer(p.month,24000,now) ||
      ![p.partner,p.indexed,p.acknowledged].every(v => typeof v === 'boolean')) return 'This plan could not be read. Refresh and check for updates.';
  if (![p.age,p.horizon,p.partnerAge,p.start,p.partnerStart,p.pensionStart,p.workEnd].every(age) ||
      (p.payoff !== 0 && !age(p.payoff)) || p.horizon <= p.age) return 'Check ages and the plan’s end age.';
  if (now - p.month >= (p.horizon-p.age)*12) return 'Your plan has reached its end age. Update your ages and extend the plan.';
  if (![p.additional,p.reserve,p.legacy,p.spending,p.essential,p.health,p.housing,p.benefit,p.partnerBenefit,
    p.pension,p.rent,p.other,p.work].every(n => between(n,0,1e9))) return 'Enter nonnegative amounts up to $1 billion.';
  if (!(p.spending > 0 && p.essential <= p.spending && p.health + p.housing <= p.essential + 1e-6))
    return 'Enter total spending. Essentials must include housing and healthcare and fit within that total.';
  if (!between(p.growth,-10,20) || !between(p.inflation,0,15) || !between(p.fee,0,5) || !between(p.tax,0,60))
    return 'Check the return, inflation, fee and tax percentages.';
  if (!Array.isArray(p.accounts) || p.accounts.length > 500 || new Set(p.accounts).size !== p.accounts.length ||
      !p.accounts.every(id => typeof id === 'string' && id.length && id.length <= 512)) return 'Check your selected accounts.';
  if (!Array.isArray(p.events) || p.events.length > 20 || !p.events.every(e => e && typeof e.id === 'string' && uuid.test(e.id) &&
      kinds.includes(e.kind) && integer(e.age,p.age,p.horizon-1) && between(e.cost,0,1e9) && e.cost > 0) ||
      new Set(p.events.map(e => e.id.toLowerCase())).size !== p.events.length)
    return 'One-time costs need a positive amount and an age before the plan ends.';
  return null;
}
export function incomeReport(p, balance, now, shift = 0, findLimit = false) {
  if (planIssue(p,now) || !p.acknowledged || !Number.isFinite(balance) || balance < p.reserve ||
      !Number.isFinite(shift) || p.spending + shift < 0) return null;
  const elapsed = now - p.month, first = p.age + Math.floor(elapsed/12);
  const years = [], available = balance - p.reserve;
  for (let a = first; a < p.horizon; a++) {
    const offset = a - p.age, partial = a === first ? elapsed % 12 : 0;
    let income = p.rent + p.other;
    if (a >= p.start) income += p.benefit;
    if (p.partner && p.partnerAge + offset >= p.partnerStart) income += p.partnerBenefit;
    if (a >= p.pensionStart) income += p.indexed ? p.pension : p.pension / (1 + p.inflation/100) ** offset;
    if (a < p.workEnd) income += p.work;
    const reduction = p.payoff > 0 && a >= p.payoff ? p.housing : 0;
    const oneOff = partial ? 0 : p.events.filter(e => e.age === a).reduce((sum,e) => sum + e.cost,0);
    years.push({ age:a, months:12-partial, income, spending:Math.max(0,p.spending+shift-reduction), oneOff });
  }
  const gross = 1 / (1 - p.tax/100);
  function path(scenario, extra = 0) {
    let amount = available, gapAge = null;
    const balances = [amount];
    for (const [i,y] of years.entries()) {
      const rate = scenario === 2 && i < 2 ? (i === 0 ? -20 : -10) : p.growth + (scenario === 1 ? 2 : 0);
      const factor = ((1 + (rate-p.fee)/100)/(1+p.inflation/100)) ** (1/12);
      const draw = Math.max(0, y.spending+extra-y.income)*gross;
      if (gapAge == null) {
        amount -= y.oneOff * gross;
        for (let j=0; j<y.months; j++) {
          amount -= draw;
          if (amount < -1e-6) { gapAge = y.age; amount = 0; break; }
          amount = Math.max(0,amount)*factor;
        }
      }
      balances.push(amount);
    }
    return { name:['Base case','Stronger returns','Early losses'][scenario], balances, gapAge, ending:balances.at(-1) };
  }
  let limit = null;
  if (findLimit) {
    const funded = target => {
      const result = path(0,target-years[0].spending);
      return result.gapAge == null && result.ending+1e-6 >= p.legacy;
    };
    if (funded(0)) {
      let lo = 0, hi = 100_000_000_000;
      while (lo < hi) {
        const mid = Math.floor((lo+hi+1)/2);
        if (funded(mid/100)) lo = mid; else hi = mid-1;
      }
      limit = lo/100;
    }
  }
  const paths = [0,1,2].map(i => path(i));
  return { available, years, paths, limit, current:years[0], baseline:paths[0] };
}
export const incomeLabel = (scenario, horizon) => scenario.gapAge == null
  ? 'Funded through age ' + horizon : 'First shortfall at age ' + scenario.gapAge;
