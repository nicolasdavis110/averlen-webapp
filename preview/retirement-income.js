// Keep the schema, scenario order, payment timing and limits in step
// with RetirementIncome.swift. All money values are in today's USD.
export const incomeKey = 'candor_retirement_income_v1';
export const kinds = ['Home', 'Vehicle', 'Travel', 'Family', 'Care', 'Other'];
export const planMonth = date => date.getFullYear() * 12 + date.getMonth();
export function newIncomePlan(month) {
  return { version: 2, month, age: 65, horizon: 95, partner: false, partnerAge: 65,
    accounts: [], additional: 0, reserve: 0, legacy: 0, spending: 0, essential: 0, health: 0, housing: 0,
    payoff: 0, benefit: 0, start: 67, partnerBenefit: 0, partnerStart: 67, pension: 0, pensionStart: 65,
    indexed: false, rent: 0, other: 0, work: 0, workEnd: 70, growth: 5, inflation: 2.5, fee: 0.3, tax: 0,
    events: [], acknowledged: false };
}
const between = (n, lo, hi) => Number.isFinite(n) && n >= lo && n <= hi;
const integer = (n, lo, hi) => Number.isInteger(n) && between(n,lo,hi);
const age = n => integer(n,18,110);
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
export const dueMonth = (p,e) => p.month + (e.age-p.age)*12 + (e.monthOffset ?? 0);
export const ageAt = (p,now) => p.age + Math.floor((now-p.month)/12);
export const monthLabel = m => (m%12+1)+'/'+Math.floor(m/12);
export const realRate = p => ((100+p.growth-p.fee)/(100+p.inflation)-1)*100;
export function planIssue(p, now, structureOnly=false) {
  if (!p || ![1,2].includes(p.version) || !integer(p.month,24000,now) ||
      !integer(p.priceMonth ?? p.month,p.month,now) || !integer(p.reviewedMonth ?? p.month,p.month,now) ||
      ![p.partner,p.indexed,p.acknowledged].every(v => typeof v === 'boolean')) return 'This plan could not be read. Refresh and check for updates.';
  if (![p.age,p.horizon,p.partnerAge,p.start,p.partnerStart,p.pensionStart,p.workEnd].every(age) ||
      (p.payoff !== 0 && !age(p.payoff)) || p.horizon <= p.age) return 'Check ages and the plan’s end age.';
  if (!structureOnly && now - p.month >= (p.horizon-p.age)*12) return 'Your plan has reached its end age. Update your ages and extend the plan.';
  if (![p.additional,p.reserve,p.legacy,p.spending,p.essential,p.health,p.housing,p.benefit,p.partnerBenefit,
    p.pension,p.rent,p.other,p.work].every(n => between(n,0,1e9))) return 'Enter nonnegative amounts up to $1 billion.';
  if (!(p.spending > 0 && p.essential <= p.spending && p.health + p.housing <= p.essential + 1e-6))
    return 'Enter total spending. Essentials must include housing and healthcare and fit within that total.';
  if (!between(p.growth,-10,20) || !between(p.inflation,0,15) || !between(p.fee,0,5) || !between(p.tax,0,60))
    return 'Check the return, inflation, fee and tax percentages.';
  if (!Array.isArray(p.accounts) || p.accounts.length > 500 || new Set(p.accounts).size !== p.accounts.length ||
      !p.accounts.every(id => typeof id === 'string' && id.length && id.length <= 512)) return 'Check your selected accounts.';
  if (!Array.isArray(p.events) || p.events.length > 20 || !p.events.every(e => e && typeof e.id === 'string' && uuid.test(e.id) &&
      kinds.includes(e.kind) && integer(e.monthOffset ?? 0,0,11) && (e.paid == null || typeof e.paid === "boolean") && integer(e.age,p.age,p.horizon-1) && between(e.cost,0,1e9) && e.cost > 0) ||
      new Set(p.events.map(e => e.id.toLowerCase())).size !== p.events.length)
    return 'One-time costs need a positive amount and an age before the plan ends.';
  if (structureOnly) return null;
  if ((p.benefit && !integer(p.start,62,70)) || (p.partner && p.partnerBenefit && !integer(p.partnerStart,62,70)))
    return 'Use a Social Security retirement claim age from 62 to 70 or enter other benefits separately.';
  if (p.events.some(e=>!e.paid && dueMonth(p,e)<now)) return 'A cost is overdue. Confirm it was paid or move its due month.';
  return null;
}
export function reviewReason(p,now,manual) {
  const issue=planIssue(p,now);
  if(issue)return issue;
  const elapsed=now-(p.reviewedMonth ?? p.month);
  if ((manual || p.additional>0) && elapsed>0) return 'Confirm current manual savings and reserve before relying on this forecast.';
  return elapsed>=12 ? 'Annual check-in due. Confirm ages, income and spending in today’s dollars.' : null;
}
// Preserve anniversary dates and keep the saved copy untouched until confirmation.
export function currentPlan(source,now) {
  const p={...source}, basis=p.priceMonth ?? p.month;
  const factor=(1+p.inflation/100)**((now-basis)/12);
  // Keep half-cent ties stable across Darwin pow and browser exponentiation.
  const cents=x=>{
    const c=x*100;
    return Math.round(c+8*Number.EPSILON*Math.abs(c))/100;
  };
  if (basis!==now) {
    for (const key of ['spending','essential','health','housing','benefit','partnerBenefit','rent','work','other','reserve','legacy'])
      p[key]=cents(p[key]*factor);
    p.essential=Math.max(p.essential,cents(p.health+p.housing));
    p.spending=Math.max(p.spending,p.essential);
    if(p.indexed)p.pension=cents(p.pension*factor);
    p.events=p.events.map(e=>e.paid?e:{...e,cost:cents(e.cost*factor)});
  }
  if (p.payoff && ageAt(p,now)>=p.payoff) {
    p.spending=Math.max(0,cents(p.spending-p.housing));
    p.essential=Math.max(0,cents(p.essential-p.housing));
    p.housing=0; p.payoff=0;
  }
  p.priceMonth=now;
  return p;
}
export function incomeReport(p, balance, now, shift = 0, findLimit = false) {
  if (planIssue(p,now) || !p.acknowledged || !Number.isFinite(balance) ||
      !Number.isFinite(shift)) return null;
  p=currentPlan(p,now);
  if (balance<p.reserve || p.spending+shift<0) return null;
  const elapsed = now - p.month, first = p.age + Math.floor(elapsed/12);
  const years = [], available = balance - p.reserve;
  for (let a = first; a < p.horizon; a++) {
    const offset = a - p.age, partial = a === first ? elapsed % 12 : 0;
    let income = p.rent + p.other;
    if (a >= p.start) income += p.benefit;
    if (p.partner && p.partnerAge + offset >= p.partnerStart) income += p.partnerBenefit;
    if (a >= p.pensionStart) income += p.indexed ? p.pension : p.pension / (1 + p.inflation/100) ** (Math.max(0,offset*12-elapsed)/12);
    if (a < p.workEnd) income += p.work;
    const reduction = p.payoff > 0 && a >= p.payoff ? p.housing : 0;
    const oneOff = p.events.filter(e => !e.paid && e.age === a).reduce((sum,e) => sum + e.cost,0);
    years.push({ age:a, months:12-partial, income, spending:Math.max(0,p.spending+shift-reduction), oneOff });
  }
  const gross = 1 / (1 - p.tax/100);
  const factors=[p.growth,p.growth+2,-20,-10].map(r=>((100+r-p.fee)/(100+p.inflation))**(1/12));
  const inflation=(1+p.inflation/100)**(1/12);
  const flows=[];
  for(const y of years) {
    let income=y.income, fixed=!p.indexed && y.age>=p.pensionStart ? p.pension/(1+p.inflation/100)**(flows.length/12) : 0;
    for(let j=0;j<y.months;j++) {
      const cost=y.oneOff ? p.events.reduce((n,e)=>n+(!e.paid && dueMonth(p,e)===now+flows.length ? e.cost : 0),0) : 0;
      flows.push({income,cost});
      income-=fixed-fixed/inflation;
      fixed/=inflation;
    }
  }
  function path(scenario, extra = 0) {
    let amount = available, gapAge = null, monthsCovered=0;
    const balances = [amount];
    for (const y of years) {
      if (gapAge == null) {
        for (let j=0; j<y.months; j++) {
          const flow=flows[monthsCovered];
          amount -= (Math.max(0,y.spending+extra-flow.income)+flow.cost)*gross;
          if (amount < -1e-6) { gapAge = y.age; amount = 0; break; }
          const index=scenario===2 ? (monthsCovered<12?2:monthsCovered<24?3:0) : scenario;
          amount = Math.max(0,amount)*factors[index];
          monthsCovered++;
        }
      }
      balances.push(amount);
    }
    return { name:['Base case','Stronger returns','Early losses'][scenario], balances, gapAge, monthsCovered, ending:balances.at(-1) };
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
  ? 'Funded to age ' + horizon : 'First shortfall at age ' + scenario.gapAge;
