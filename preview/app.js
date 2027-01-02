import { keys, change, restoreData, merchantKey } from './settings.js?v=75b2344bc7';
import { bankAccountCents, debtShareRatio, categories, accounts, localDateKey, addMonths, makeDemo, forMonth, totals, categoryTotals, makeWealthHistory, deletionPolicy, monthChange, attentionStory, tooEarlyToCompare, pace, trendsComparison, wellRecorded, monthlySeries, spendingTrendLine, flowOf, activityMatches, shortDollars, localDay, chargeSummary, wealthWindow, defaultWealthRange } from './model.js?v=75b2344bc7';
import { generate as moneyAhead, clearMerchantMatches, moneyAheadInputs, webTransactions, dayNumber, dayKey } from './money-ahead.js?v=75b2344bc7';
import { planForecast, detectSubscriptions, subscriptionInputs, monthlyEquivalent, cycles, advance, readChoice } from './subscriptions.js?v=75b2344bc7';
import { monthReport, reportMonth, reportCardMonth } from './report.js?v=75b2344bc7';
import { contextFor, replyOptions, forgetConversation, IDLE_MS, MAX_TURNS } from './conversation.js?v=75b2344bc7';
import { ASK_NOTICE_VERSION, ASK_NOTICE_HTML } from './ask-notice.js?v=75b2344bc7';
import { WEEKLY_NOTICE_VERSION, WEEKLY_NOTICE_HTML, weekFromHash, weekName, clockName } from './weekly-email.js?v=75b2344bc7';
import { RETIREMENT, demoRetirementPlan, currentPlanning, retirementProjection, retirementBalances, statusLabel, parseLoans, resolveLoans, loanDay, loanDate, monthsElapsed, targetPayment, addMonthsTo, demoLoans, loanResult, payoffScenario, debtPortfolio, loanKindName, parseOwnership, ownershipLens } from './planning.js?v=75b2344bc7';

import { incomeKey, newIncomePlan, planMonth, kinds, planIssue, incomeReport, incomeLabel, currentPlan, ageAt, realRate, monthLabel as incomeMonth, dueMonth, reviewReason } from './retirement-income.js?v=75b2344bc7';

const paths = {
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
  activity: '<path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h.01M3 12h.01M3 18h.01"/>',
  trends: '<path d="M3 3v18h18M6 16l5-6 4 3 6-9"/>',
  wealth: '<path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7M2 20h20"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  cart: '<path d="M2 3h3l3 12h11l3-8H6M9 20h.01M18 20h.01"/>',
  utensils: '<path d="M5 3v6q0 3 3 3t3-3V3M8 3v18M20 21V3q-5 1-5 9h5"/>',
  car: '<path d="m5 7 2-4h10l2 4 2 4v8H3v-8ZM3 11h18M7 15h.01M17 15h.01M5 19v2M19 19v2"/>',
  play: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="m10 8 6 4-6 4Z"/>',
  bag: '<path d="M4 7h16l1 14H3ZM8 8V6a4 4 0 0 1 8 0v2"/>',
  repeat: '<path d="m17 2 4 4-4 4M21 6H7a4 4 0 0 0-4 4M7 22l-4-4 4-4M3 18h14a4 4 0 0 0 4-4"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7Z"/>',
  income: '<path d="M12 3v18M16 7H9a3 3 0 0 0 0 6h6a3 3 0 0 1 0 6H6"/>',
  arrowIn: '<path d="M18 6 6 18M6 6v12h12"/>',
  arrowOut: '<path d="M6 18 18 6M6 6h12v12"/>',
  settings: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1"/>',
  ask: '<path d="M6 18H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-8l-5 4z"/><path d="M9.5 8a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2m0 2.5v.1"/>',
  moon: '<path d="M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12Z"/>',
  bank: '<path d="m2 8 10-6 10 6ZM3 21h18M5 10v8M10 10v8M14 10v8M19 10v8"/>',
  spark: '<path d="m12 3 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  plusCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  minusCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>',
  xCircle: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  down: '<path d="M3 3v18h18M6 8l5 5 4-3 6 7"/>',
  person: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z"/>',
  doc: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  gift: '<rect x="3" y="8" width="18" height="5" rx="1"/><path d="M5 13v8h14v-8M12 8v13M12 8C9 8 7 4 9.5 3.5S12 8 12 8s.5-5 2.5-4.5S15 8 12 8"/>',
  family: '<circle cx="7" cy="5" r="2"/><circle cx="17" cy="5" r="2"/><circle cx="12" cy="11" r="1.6"/><path d="M5 21v-6l-1-5h6l-1 5v6M15 21v-6l-1-5h6l-1 5v6M11 21v-4h2v4"/>',
  fuel: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10M14 9l3 2v7a1.5 1.5 0 0 0 3 0V8l-3-3"/>',
  wrench: '<path d="M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5a4 4 0 0 0-2-2Z"/><path d="m4 4 5 5M3 7l2-2"/>',
  personOne: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  heart: '<path d="M12 20s-7-4.5-9-9a4.5 4.5 0 0 1 9-3 4.5 4.5 0 0 1 9 3c-2 4.5-9 9-9 9Z"/>',
  plane: '<path d="M10 14 3 12l1-2 7 1 4-6 2 1-2 6 5 2v2l-6-1-3 5h-2l1-5Z"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>',
  cap: '<path d="m2 9 10-5 10 5-10 5Z"/><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6"/>',
  paw: '<circle cx="6" cy="10" r="2"/><circle cx="18" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><path d="M12 12c-3 0-6 4-6 6.5S8 21 12 19.5c4 1.5 6 1 6-1S15 12 12 12Z"/>',
  dumbbell: '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  cup: '<path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5ZM17 11h1.5a2.5 2.5 0 0 1 0 5H17M3 22h16M8 2v4M12 2v4"/>',
  tag: '<path d="M3 12V3h9l9 9-9 9Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.5v.1"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.bank}</svg>`;
const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
// Whole dollars, like Double.asRoundedCurrency on iOS: NumberFormatter's
// default half-even rounding, and cents only for amounts under $1.
const wholeCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0, roundingMode: 'halfEven' });
const minus = text => text.replace(/^-/, '−');
const money = cents => minus(Math.abs(cents) >= 100 || cents === 0 ? wholeCurrency.format(cents / 100) : currency.format(cents / 100));
// Exact amounts where the app uses asCurrency (transaction detail, chart scrubbing).
const exactMoney = cents => minus(currency.format(cents / 100));
const roundMoney = money;
const compact = cents => Math.abs(cents) >= 99950 ? shortDollars(cents / 100) : roundMoney(cents);
const longMonth = month => new Date(`${month}-01T12:00:00`).toLocaleDateString('en-US', { month: 'long' });
const dateLabel = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const fullDate = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const monthLabel = month => new Date(`${month}-01T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const shortMonth = month => new Date(`${month}-01T12:00:00`).toLocaleDateString('en-US', { month: 'short' });
// A tab can stay open past midnight, or into a new month. These are
// refreshed by refreshClock() on every render, so "today", month to date and
// pace never stay stuck on the day the page loaded.
let today = new Date();
let asOf = localDateKey(today);
let currentMonth = asOf.slice(0, 7);
const isLivePage = document.documentElement.dataset.mode === 'live';
const demoCategories = categories.map(category => ({ ...category }));
let liveConnection = null, liveConfiguration = null;
let liveMessage = () => 'Could not finish this request. Please try again.';
const rows = makeDemo(today);
// The sample's retirement balance and Debt payoff loans also appear as
// accounts, so Wealth, Retirement and Debt payoff describe one household.
const sampleAccounts = () => {
  const manual = (id, name, cents, type, asset) => ({ id, name, cents, type, asset, manual: true, institution: 'Manual', mask: '' });
  return [
    ...accounts.map(account => ({ ...account })),
    manual('sample-401k', '401(k)', RETIREMENT.demoBalance * 100, 'Investments', true),
    manual('sample-home', 'Home', 41200000, 'Other Assets', true),
    manual('sample-car', 'Car', 1850000, 'Other Assets', true),
    ...demoLoans(today).map(loan => manual(`sample-${loan.id}`, loan.name, Math.round(loanResult(loan, today).currentBalance * 100), 'Loans', false)),
  ];
};
const wealthAccounts = sampleAccounts();
const demoDebt = wealthAccounts.filter(account => !account.asset).reduce((total, account) => total + account.cents, 0);
const wealthHistory = makeWealthHistory(today, wealthAccounts.reduce((sum, account) => sum + (account.asset ? account.cents : -account.cents), 0))
  .map((point, index, series) => {
    // The sample household pays down $25 a week. Live accounts use saved snapshots.
    const liabilities = demoDebt + (series.length - index - 1) * 2500;
    return { ...point, liabilities, assets: point.cents + liabilities };
  });
function savedTheme() { try { const value = localStorage.getItem('averlen.theme'); return ['light', 'dark'].includes(value) ? value : null; } catch { return null; } }
const samplePlanning = () => ({ livingMode: null, sampleIncome: null, retirement: demoRetirementPlan(), retirementBalance: RETIREMENT.demoBalance, loans: demoLoans(today), debtExtra: 200, split: false, share: 50, lens: 'household' });
const months = [...new Set(rows.map(tx => tx.date.slice(0, 7)))].sort().reverse();
// The sample opens straight into the sample account; only the live page starts signed out.
// Question bar. Held in page memory only: never written to storage, and wiped
// with the rest of the records on sign-out or reload.
// busy: a question is being answered; saving: a choice is being saved (Turn
// off still works while busy). revision: the household's approval the page
// last read, sent with each question. stopped: what happened to a question
// that was stopped, kept on screen until the next question or turning on.
const freshAsk = () => ({ turns: [], expires: 0, draft: '', question: '', answer: '', laid: null, details: [], context: '', editQuestion: '', nextStep: '', outcome: '', warnings: [], error: '', notice: '', stopped: '', busy: false, saving: false, capped: false, resetsAt: '', off: false, consent: 'unknown', checked: false, available: false, roster: '', decision: '', revision: '', savedOn: false, seq: 0, focus: '' });
// The weekly email choice. choice: the server's last answer, null until it comes.
const freshWeekly = () => ({ choice: null, loading: false, saving: false, error: '', seq: 0 });
// Transactions a bank took back, waiting for this person to keep or remove them.
const freshWithdrawn = () => ({ ids: [], seq: 0 });
const resetDashboard = () => ({ visit: null, allDates: false, historyRange: null, compareAverage: false, trendAnchor: null, driver: null });
const state = { ...resetDashboard(), ask: freshAsk(), weekly: freshWeekly(), withdrawn: freshWithdrawn(), route: 'login', session: !isLivePage, liveData: null, phase: 'signed-out', liveError: null, liveDeleted: false, month: currentMonth, query: '', category: '', type: '', ...samplePlanning(), deletedPreview: false, theme: savedTheme() || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') };
const main = document.querySelector('#main');
const dialog = document.querySelector('#detail');
const catFor = id => categories.find(cat => cat.id === id) || { name: 'Uncategorized', color: '#6C6E73', icon: 'bag' };
const homeCutoff = () => state.month === currentMonth ? today.getDate() : 31;
const selectedRows = () => forMonth(rows, state.month, homeCutoff());
const signedMoney = cents => (cents > 0 ? '+' : cents < 0 ? '−' : '') + exactMoney(Math.abs(cents));
function periodName(month, cutoff) {
  const [year, number] = month.split('-').map(Number);
  return cutoff < 31 ? `${shortMonth(month)} 1–${Math.min(cutoff, new Date(year, number, 0).getDate())}, ${year}` : monthLabel(month);
}
const announce = message => { document.querySelector('#announcement').textContent = message; };
const empty = message => `<div class="empty">${esc(message)}</div>`;

// SF Symbol names stored by the iPhone app, mapped to this page's icons.
const sfIcons = { 'house.fill': 'home', 'creditcard.fill': 'card', 'cart.fill': 'cart', 'bag.fill': 'bag', 'fork.knife': 'utensils', 'gift.fill': 'gift', 'chart.line.uptrend.xyaxis': 'trends', 'bolt.fill': 'bolt', 'figure.2.and.child.holdinghands': 'family', 'fuelpump.fill': 'fuel', 'wrench.and.screwdriver.fill': 'wrench', 'person.fill': 'personOne', 'heart.fill': 'heart', 'tv.fill': 'play', airplane: 'plane', 'car.fill': 'car', 'arrow.down.circle.fill': 'income', iphone: 'phone', 'graduationcap.fill': 'cap', 'pawprint.fill': 'paw', 'dumbbell.fill': 'dumbbell', 'music.note': 'music', 'cup.and.saucer.fill': 'cup', 'tag.fill': 'tag', 'arrow.left.arrow.right': 'repeat', 'dollarsign.circle.fill': 'income', 'questionmark.circle': 'question' };
// A merchant logo sits over the category icon, which stays as the fallback
// until the image loads (and if it fails), as in TransactionRowView.
function catIcon(cat, logo = '') { return `<span class="category-icon" style="--category-color:${cat.color}">${icon(sfIcons[cat.icon] || cat.icon)}${logo ? `<img class="merchant-logo" src="${esc(logo)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</span>`; }
document.addEventListener('load', event => { if (event.target.classList?.contains('merchant-logo')) event.target.parentElement.classList.add('logo-loaded'); }, true);
document.addEventListener('error', event => { if (event.target.classList?.contains('merchant-logo')) event.target.remove(); }, true);
// The icon for a group of charges: the newest one's category, and the newest
// logo among them, because Plaid sometimes sends a charge without one.
function merchantIcon(ids) {
  const wanted = new Set(ids);
  const found = rows.filter(row => wanted.has(row.id)).sort((a, b) => b.date.localeCompare(a.date));
  return catIcon(catFor(found[0]?.category), found.find(row => row.logo)?.logo);
}
function txRow(tx, detailed = false) {
  const cat = catFor(tx.category);
  return `<button class="tx-row" data-tx="${esc(tx.id)}" aria-label="${esc(tx.merchant)}, ${money(tx.cents)}, ${esc(cat.name)}, ${dateLabel(tx.date)}">${catIcon(cat, tx.logo)}<span><span class="merchant">${esc(tx.merchant)}</span><span class="tx-meta">${detailed ? `<span class="meta-category">${esc(cat.name)}</span>${tx.transfer ? '<span class="meta-note">Transfer, not in totals</span>' : tx.excluded ? '<span class="meta-note">Excluded from totals</span>' : ''}` : `${dateLabel(tx.date)} · ${esc(cat.name)}`}</span></span>${detailed ? `<span class="table-category">${esc(cat.name)}</span>` : ''}<span class="tx-amount ${tx.income ? 'positive' : ''}">${tx.income ? '+' : '−'}${detailed ? exactMoney(tx.cents) : money(tx.cents)}</span></button>`;
}
function categoryList(data, limit = 7) {
  const cats = categoryTotals(data).slice(0, limit);
  const total = totals(data).spending;
  return cats.map(cat => {
    const share = total ? Math.round(cat.cents / total * 100) : 0;
    return `<button class="category-row" data-category="${esc(cat.id)}" style="--category-color:${cat.color}">${catIcon(cat)}<span><span class="category-name">${esc(cat.name)}</span><span class="category-track" style="display:block"><span class="category-fill" style="display:block;width:${share}%"></span></span></span><span><span class="category-amount">${money(cat.cents)}</span><span class="category-share" style="display:block">${share}%</span></span></button>`;
  }).join('') || empty('No spending in this month.');
}
function header(title, subtitle = '', action = '') {
  return `<div class="section-heading"><div><h2>${esc(title)}</h2>${subtitle ? `<p class="card-subtitle">${esc(subtitle)}</p>` : ''}</div>${action}</div>`;
}
function summary(data, { compact: tight = false } = {}) {
  const sum = totals(data);
  return `<div class="summary-strip${tight ? ' tight' : ''}">${[['Income', sum.income, 'arrowIn'], ['Spending', sum.spending, 'arrowOut'], [tight ? 'Net' : 'Net cash flow', sum.net, 'trends']].map(([name, cents, symbol]) => `<div class="card"><div class="stat-label">${icon(symbol)}${name}</div><div class="stat-value ${name === 'Net cash flow' && cents >= 0 ? 'positive' : ''}">${money(cents)}</div></div>`).join('')}</div>`;
}
function paceChart(result) {
  const { length, day, current, typical } = result;
  const top = Math.max(...current, ...(typical || []), 10000);
  const step = 10 ** Math.floor(Math.log10(top / 2)), ceiling = Math.ceil(top / step / 2) * step * 2;
  const x = i => (i + 1) / length * 500, y = cents => 160 - cents / ceiling * 150;
  const path = values => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const line = `0,160 ${path(current)}`;
  const ticks = [0, ceiling / 2, ceiling];
  const days = [1, 8, 15, 22, length];
  const label = state.liveData ? '' : 'sample ';
  // HTML axis labels stay crisp at every width; only the SVG plot stretches.
  return `<div class="pace-plot"><div class="pace-y-axis" aria-hidden="true">${ticks.map(t => `<span style="top:${y(t) / 1.6}%">${compact(t)}</span>`).join('')}</div><svg class="chart pace-chart" viewBox="0 0 500 160" preserveAspectRatio="none" role="img" aria-label="Cumulative ${label}spending: ${money(result.spent)} through day ${day}${typical ? `, typical ${money(result.typicalToday)} by this day` : ''}"><defs><linearGradient id="pace-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--chart)" stop-opacity=".12"/><stop offset="100%" stop-color="var(--chart)" stop-opacity="0"/></linearGradient></defs>${ticks.map(t => `<line class="gridline" x1="0" x2="500" y1="${y(t)}" y2="${y(t)}"/>`).join('')}${typical ? `<polyline class="typical-line" points="0,160 ${path(typical)}"/>` : ''}<polygon points="${line} ${x(current.length - 1).toFixed(1)},160" fill="url(#pace-fill)"/><polyline points="${line}" class="spending-line"/><circle class="pace-dot" cx="${x(current.length - 1)}" cy="${y(current.at(-1) || 0)}" r="3.5"/></svg><div class="pace-x-axis" aria-hidden="true">${days.map(d => `<span style="left:${d / length * 100}%">${d}</span>`).join('')}</div></div>${typical ? '<div class="chart-legend"><span><i class="swatch solid"></i>This month</span><span><i class="swatch dashed"></i>Typical history</span></div>' : ''}`;
}

// MARK: Coming up (MoneyAheadSection / MoneyAheadViews on iOS)
let comingUpCache = { key: '', report: null };
function comingUpReport() {
  const live = state.liveData;
  const key = [asOf, rows.length, live ? live.householdId : 'sample', rows.map(row => row.category).join()].join('|');
  if (live && comingUpCache.key === key && comingUpCache.liveData === live) return comingUpCache.report;
  const decisions = live ? live.plans?.recurring || {} : samplePlans;
  const {claimed, events} = planForecast(subscriptionInputs(rows), decisions, Date.now());
  const inputs = moneyAheadInputs(webTransactions(rows.filter(row=>!claimed.has(row.id)),
    { categoryOf: id => categories.find(cat => cat.id === id), flowOf }), decisions);
  const report = moneyAhead(inputs, dayNumber(asOf));
  for (const {at,...event} of events) report.events.push({...event, date:dayNumber(localDateKey(new Date(at)))});
  report.events.sort((a,b)=>a.date-b.date);
  comingUpCache = { key, liveData: live, report };
  return report;
}
// Older builds persisted transaction IDs and amounts. Remove only that key,
// including on signed-out and preview visits, and never rewrite it.
const legacyDismissals = 'averlen.comingUpDismissals';
function purgeLegacyDismissals() {
  try { localStorage.removeItem(legacyDismissals); } catch { /* Storage unavailable. Retry on the next visit. */ }
}
purgeLegacyDismissals();
window.addEventListener('storage', event => {
  if (event.key === legacyDismissals && event.newValue != null) purgeLegacyDismissals();
});
const dismissedChanges = new Set();
function comingUpVisible() {
  const report = comingUpReport();
  const hidden = dismissedChanges;
  return { events: report.events, changes: report.changes.filter(change => !hidden.has(change.id)), hasHidden: report.changes.some(change => hidden.has(change.id)) };
}
const exactDollars = amount => exactMoney(Math.round(amount * 100));
const dayDate = n => dateLabel(dayKey(n));
function comingUpTotals(events) {
  const figure = (label, list, positive) => `<div><div class="stat-label">${label}</div><div class="coming-up-figure${list.length ? positive ? ' positive' : '' : ' quiet'}">${list.length ? dollars(list.reduce((sum, event) => sum + event.amount, 0)) : 'Not estimated'}</div></div>`;
  return `<div class="coming-up-totals">${figure('Estimated bills', events.filter(event => !event.isIncome), false)}${figure('Estimated income', events.filter(event => event.isIncome), true)}</div>`;
}
function comingUpCard() {
  const report = comingUpVisible();
  const first = report.events.find(event => !event.isIncome) || report.events[0];
  const count = report.changes.length;
  return `<button class="card home-coming-up" data-action="coming-up" aria-label="Coming up. Opens estimated bills, income, and recent changes">
    <span class="coming-up-heading"><span><strong>Coming up</strong><small>From today · Next 30 days</small></span><span class="chevron" aria-hidden="true">›</span></span>
    ${first ? `<span class="coming-up-next">${merchantIcon(first.transactionIDs)}<span>Next estimated ${first.isIncome ? "income" : "bill"} · ${dayDate(first.date)} · ${esc(first.merchant)}, ${dollars(first.amount)}</span></span>${comingUpTotals(report.events)}` : '<span class="subtle coming-up-empty">Your next bills and income will appear as regular patterns emerge.</span>'}
    ${count ? `<span class="coming-up-review">${icon('search')}${count === 1 ? '1 change to review' : `${count} changes to review`}</span>` : ''}
  </button>`;
}
const changeTitle = change => ({
  amount: `Latest ${change.isIncome ? 'deposit' : 'charge'} is ${change.amount > (change.previousAmount ?? 0) ? 'higher' : 'lower'}`,
  possibleDuplicate: 'Two similar charges close together', renewal: 'Annual renewal may be coming up',
  stopped: change.isIncome ? 'Haven’t seen this deposit lately' : 'Haven’t seen this charge lately', newDeposit: 'New regular deposit',
}[change.reason]);
function changeDetail(change) {
  const amount = exactDollars(change.amount), on = dayDate(change.date);
  return {
    amount: `${exactDollars(change.previousAmount ?? 0)} previously → ${amount} on ${on}. This could reflect a price change or a billing adjustment.`,
    possibleDuplicate: `Two recorded charges of ${amount} within three days. They may be separate purchases—review before taking action.`,
    renewal: `Around ${on}, based on the last two annual charges. Last recorded amount: ${amount}.`,
    stopped: `Last recorded: ${amount} on ${on}.${change.isIncome ? ' It may have changed name or moved to another account.' : ' It may have been cancelled or moved to another account.'}`,
    newDeposit: `Deposits about two weeks apart, most recently ${amount} on ${on}.`,
  }[change.reason];
}
function showComingUp(tab = state.comingUpTab || 'upcoming') {
  state.comingUpTab = tab;
  const report = comingUpVisible();
  const live = Boolean(state.liveData);
  const tabs = `<div class="segmented coming-up-tabs" role="group" aria-label="View">${[['upcoming', 'Upcoming'], ['changes', 'Changes']].map(([value, label]) => `<button data-coming-up-tab="${value}" aria-pressed="${tab === value}">${label}</button>`).join('')}</div>`;
  let body;
  if (tab === 'upcoming') {
    const days = [...new Set(report.events.map(event => event.date))];
    body = `<div class="coming-up-summary">${comingUpTotals(report.events)}<p class="note">Based on recorded patterns, not confirmed bills or deposits. Dates and amounts may vary. These totals don’t include everyday spending.</p></div>${days.length ? days.map(day => `<div class="coming-up-day"><h3 class="day-header">${new Date(`${dayKey(day)}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h3>${report.events.filter(event => event.date === day).map(event => `<button class="coming-up-row" data-coming-up-history="${esc(event.id)}">${merchantIcon(event.transactionIDs)}<span><span class="merchant">${esc(event.merchant)}</span><small>${event.isIncome ? 'Estimated income' : event.isAnnual ? 'Estimated annual renewal' : 'Estimated bill'}</small></span><strong class="${event.isIncome ? 'positive' : ''}">${event.isIncome ? '+' : ''}${dollars(event.amount)}</strong></button>`).join('')}</div>`).join('') : `<div class="coming-up-empty-card"><strong>No clear patterns coming up</strong><p class="note">Regular bills usually need three recorded payments, and new pay needs two. An empty timeline doesn’t mean nothing is due.</p></div>`}`;
  } else {
    body = `<p class="subtle">Recent price and pay changes, charges that stopped, possible duplicates, and annual renewals in the next 30 days. Select any finding to see its recorded transactions.</p>${report.changes.length ? report.changes.map(change => `<div class="coming-up-change"><button class="coming-up-change-open" data-coming-up-history="${esc(change.id)}">${merchantIcon(change.transactionIDs)}<span><span class="coming-up-change-title">${esc(changeTitle(change))}</span><strong>${esc(change.merchant)}</strong><small>${esc(changeDetail(change))}</small></span></button>${live ? `<button class="text-button muted-button" data-coming-up-dismiss="${esc(change.id)}" aria-label="Dismiss finding for ${esc(change.merchant)}">Dismiss this finding</button>` : ''}</div>`).join('') : `<div class="coming-up-empty-card"><strong>Nothing new to review</strong><p class="note">We’ll surface a finding when there’s a clear recurring pattern to compare.</p></div>`}${report.hasHidden && live ? '<button class="text-button" data-coming-up-restore>Restore dismissed findings</button><p class="note">Dismissals last until you reload this page or sign out.</p>' : ''}`;
  }
  openDialog('Coming up', `${tabs}<div class="coming-up-body">${body}</div>`);
}
function showComingUpHistory(id) {
  const report = comingUpReport();
  const item = report.events.find(event => event.id === id) || report.changes.find(change => change.id === id);
  if (!item) { showComingUp(); return; }
  const found = item.transactionIDs.map(txId => rows.find(row => row.id === txId)).filter(Boolean).sort((a, b) => b.date.localeCompare(a.date));
  openDialog(item.merchant, `<button class="text-button" data-coming-up-back>← Coming up</button><p class="subtle">Recorded transactions behind this estimate or change.</p><div class="transaction-list">${found.map(tx => txRow(tx)).join('') || empty('These transactions are no longer available.')}</div>`);
}

// MARK: Subscriptions (recurringSection / recurringDetailsSheet in HomeView on iOS)
let samplePlans = { manual: [], dismissed: [] };
let subscriptionsCache = { key: '', items: [] };
const planMoney = value => exactMoney(Math.round(value * 100));
const planDate = at => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const planTotal = items => items.reduce((sum, item) => sum + monthlyEquivalent(item), 0);
function subscriptionReport(month = state.month) {
  const live = state.liveData;
  const key = [month, asOf, rows.length, rows.map(row => row.category + !!row.deleted).join()].join('|');
  if (subscriptionsCache.key === key && subscriptionsCache.liveData === live) return subscriptionsCache;
  const start = new Date(month + '-01T00:00:00');
  const referenceAt = month === currentMonth ? Date.now() : +new Date(start.getFullYear(), start.getMonth() + 1, 1) - 1;
  const inputs = subscriptionInputs(rows);
  const incomplete = !!(live?.banksUnavailable || live?.skippedTransactions || live?.recordsUnavailable);
  const detect = at => detectSubscriptions(inputs, { categories, referenceAt: at, includeReview: true, incomplete,
    ...(live ? live.plans?.recurring : samplePlans), skipCategoryIds: categories.filter(c => c.id === 'utilities').map(c => c.id) });
  const items = detect(referenceAt);
  const active = items.filter(p => p.status === 'active').sort((a,b) => a.nextAt - b.nextAt);
  const total = planTotal(active);
  const changes = [];
  if (!incomplete && inputs.some(row => row.at < +start)) {
    const previous = detect(+start - 1).filter(p => p.status === 'active');
    const delta = total - planTotal(previous);
    changes.push(Math.abs(delta) < .005 ? 'Unchanged from last month' :
      `${planMoney(Math.abs(delta))} ${delta > 0 ? 'more' : 'less'} than last month`);
    const drivers = [];
    for (const p of active) {
      const ids = new Set(p.ids), index = previous.findIndex(old => old.ids.some(id => ids.has(id)));
      const cost = monthlyEquivalent(p);
      if (index < 0) drivers.push([cost, `${p.merchantName} · now tracked at ${planMoney(cost)}/mo`]);
      else {
        const old = monthlyEquivalent(previous.splice(index, 1)[0]);
        if (Math.abs(old - cost) >= .005) drivers.push([Math.abs(old - cost), `${p.merchantName} · ${planMoney(old)} → ${planMoney(cost)}/mo`]);
      }
    }
    for (const p of previous) drivers.push([monthlyEquivalent(p), `${p.merchantName} · ${planMoney(monthlyEquivalent(p))}/mo left the estimate`]);
    changes.push(...drivers.sort((a,b) => b[0] - a[0]).map(pair => pair[1]));
  }
  subscriptionsCache = { key, liveData: live, items, active, total, changes };
  return subscriptionsCache;
}
function subscriptionsCard() {
  const { items, active, total, changes } = subscriptionReport();
  if (!items.length) return '';
  const review = items.length - active.length;
  const next = active.find(p => p.nextAt >= +new Date(asOf + 'T00:00:00')) || active[0];
  return `<button class="card home-subscriptions" data-action="subscriptions">
    <span class="subscriptions-icon">${icon('repeat')}</span>
    <span class="subscriptions-copy"><strong>Subscriptions</strong><small class="subscriptions-count">${active.length} active · ${planMoney(total * 12)}/year estimated</small></span>
    <span class="subscriptions-side"><strong>${planMoney(total)}/mo ›</strong></span>
    <span class="subscriptions-notes">${review ? `<b>${review} to review · outside the total</b>` : ''}
    ${changes.slice(0,2).map(line => `<span>${esc(line)}</span>`).join('')}
    ${next ? `<span class="plan-next">${merchantIcon(next.ids)}<span>Expected ${planDate(next.nextAt)} · ${esc(next.merchantName)} · ${planMoney(next.amount)}</span></span>` : ''}</span>
  </button>`;
}
function canEditPlan() {
  return !isLivePage || (state.liveData?.billing?.hasAccess && !state.liveData.recordsUnavailable);
}
// A save belongs to the signed-in session, not to the lifetime of its dialog.
// Keep Close and Escape available, and move feedback with the current view.
const saveNotice = document.createElement('div');
saveNotice.className = 'save-notice';
let saveNoticeTimer;
const savingChanges = () => saveNotice.dataset.state === 'saving';
function clearSaveNotice() {
  clearTimeout(saveNoticeTimer);
  saveNotice.remove();
  saveNotice.replaceChildren();
  delete saveNotice.dataset.state;
  updateSaveControls();
}
function placeSaveNotice() {
  if (!saveNotice.dataset.state) return;
  const parent = dialog.open ? dialog : document.body;
  if (saveNotice.parentElement !== parent) parent.insertBefore(saveNotice, dialog.open ? dialog.querySelector('#dialog-body') : null);
}
function saveFeedback(status, message) {
  clearTimeout(saveNoticeTimer);
  saveNotice.dataset.state = status;
  updateSaveControls();
  saveNotice.setAttribute('role', status === 'error' ? 'alert' : 'status');
  placeSaveNotice();
  saveNotice.innerHTML = (savingChanges() ? '<span class="spinner" aria-hidden="true"></span>' :
    status === 'saved' ? icon('check') : '') + `<span>${esc(message)}</span>`;
  if (status === 'saved') saveNoticeTimer = setTimeout(clearSaveNotice, 5000);
  if (status === 'error') {
    const dismiss = document.createElement('button');
    dismiss.className = 'text-button';
    dismiss.textContent = 'Dismiss';
    dismiss.onclick = clearSaveNotice;
    saveNotice.append(dismiss);
  }
}
// Only one versioned write can be in flight. Prevent a second editor from
// starting with stale values, including other loans in the same dialog.
function updateSaveControls() {
  if (!savingChanges()) {
    for (const button of document.querySelectorAll('[data-wait-for-save]')) {
      button.disabled = false;
      delete button.dataset.waitForSave;
    }
    return;
  }
  const selectors = ['[data-plan-edit]', '[data-plan-tx]', '[data-setting]', '[data-edit-loan]', '[data-add-loan]',
    '[data-action="debt"]', '[data-action="retirement"]', '[data-action="income-edit"]',
    '[data-remove-member]', '[data-action="delete-account"]', '[data-withdrawn-keep]', '[data-withdrawn-remove]'];
  for (const button of document.querySelectorAll(selectors.join(','))) {
    if (!button.disabled) { button.disabled = true; button.dataset.waitForSave = ''; }
  }
}

function showButtonProgress(button, message) {
  const label = button.textContent;
  button.setAttribute('aria-busy', 'true');
  button.textContent = message;
  return () => {
    button.removeAttribute('aria-busy');
    button.textContent = label;
  };
}

async function saveEditor(form, live, prepare, message, applySample) {
  if (savingChanges() || !dialog.open || !form.isConnected || live !== state.liveData) return false;
  const error = form.querySelector('[role=alert]');
  error.textContent = '';
  const active = () => dialog.open && form.isConnected;
  const controls = [...dialog.querySelectorAll('#dialog-body :is(button, input, select, textarea):enabled')];
  const submit = form.querySelector('button.primary, button.danger:not([type=button])');
  const deleting = submit.textContent === 'Delete forever';
  controls.forEach(control => control.disabled = true);
  const finish = showButtonProgress(submit, deleting ? 'Deleting…' : 'Saving…');
  saveFeedback('saving', deleting ? 'Deleting transaction…' : 'Saving changes…');
  try {
    const request = await prepare();
    if (live !== state.liveData) return false;
    if (typeof request === 'string') {
      if (active()) { clearSaveNotice(); error.textContent = request; }
      else saveFeedback('error', request);
      return false;
    }
    if (live) await liveConnection.saveSettings(live, request);
    else applySample(request);
  } catch (err) {
    if (live !== state.liveData) return false;
    const problem = err.code === 'SAVE_CONFLICT'
      ? 'Some changes weren’t accepted. Reload records to review the latest version.'
      : err.code === 'REQUEST_BUSY' ? liveMessage(err)
      : 'Couldn’t confirm your changes. Reload to check what was saved.';
    if (active()) {
      clearSaveNotice();
      error.textContent = problem;
      if (live && !form.querySelector('[data-action="reload-live"]')) {
        error.insertAdjacentHTML('afterend', '<button type="button" class="button" data-action="reload-live">Reload records</button>');
      }
      error.scrollIntoView({ block: 'nearest' });
    } else saveFeedback('error', problem);
    return false;
  } finally {
    finish();
    controls.forEach(control => control.disabled = false);
  }
  if (live !== state.liveData) return false;
  saveFeedback('saved', message);
  return true;
}

// Reuse the current view and scroll position. A session reset would discard
// the question history, draft, filters and charts for an unrelated edit.
function refreshEditedRecords(live, section) {
  if (section === 'profile') {
    const name = live.profile.user.display_name;
    document.querySelector('.profile strong').textContent = name;
    document.querySelector('.profile .avatar').textContent = initialsFor(name);
    if (state.route === 'settings') settings();
    if (state.route === 'account') account();
    return;
  }
  if (!['categories','expenses','trends','deleted'].includes(section)) return;
  categories.splice(0, categories.length, ...live.categories);
  rows.length = 0;
  for (const row of live.transactions) rows.push(row);
  if (section === 'deleted') {
    months.length = 0;
    months.push(...new Set([currentMonth, ...rows.map(row => row.date.slice(0, 7))]));
    months.sort().reverse();
    updateMonths();
  }
  subscriptionsCache.key = comingUpCache.key = '';
  if (['home','trends','activity','wealth'].includes(state.route)) render();
}

function showSubscriptions() {
  const { items, active, total, changes } = subscriptionReport();
  function section(title, plans) {
    if (!plans.length) return '';
    return `<h3>${title}</h3>${plans.map(p => `<div class="plan-row">${merchantIcon(p.ids)}
      <div><strong>${esc(p.merchantName)}</strong><strong>${planMoney(p.amount)}</strong></div>
      <small>${p.cycle.label} · ${planMoney(monthlyEquivalent(p))}/mo · ${p.reason}</small>
      <small>Last ${planDate(p.lastAt)} · Expected ${planDate(p.nextAt)}</small>
      <div>${canEditPlan() ? `<button class="text-button" data-plan-edit="${esc(p.id)}">${p.status === 'active' ? 'Edit plan' : 'Review'}</button>` : ''}
      <button class="text-button" data-subscription="${esc(p.id)}">View charges (${p.ids.length})</button></div></div>`).join('')}`;
  }
  openDialog('Subscriptions', `<div class="subscriptions-summary"><div><strong>${active.length} active</strong><small>${planMoney(total * 12)}/year estimated</small></div><strong>${planMoney(total)}/mo</strong></div>
    ${changes.map(line => `<p class="note">${esc(line)}</p>`).join('')}
    <p class="note">Only active plans count. Estimates spread the latest charge across the billing period. Renewal dates can vary.</p>
    ${section('Possible subscriptions', items.filter(p => p.status === 'possible'))}
    ${section('Possibly ended', items.filter(p => p.status === 'overdue'))}
    ${section('Active · by expected renewal', active)}${items.length ? '' : empty('No subscriptions detected.')}`);
}
function trackButton(tx) {
  if (!canEditPlan() || tx.deleted || tx.excluded || tx.transfer || tx.income || (tx.signedCents ?? tx.cents) <= 0 ||
      tx.date > asOf || !String(tx.merchantName ?? tx.merchant).trim()) return '';
  const tracked = subscriptionReport(currentMonth).items.find(p => p.ids.includes(tx.id));
  return `<button class="button" data-plan-tx="${esc(tx.id)}">${tracked ? 'Review subscription' : 'Mark as subscription'}</button>`;
}
function editPlan(id, fromTx) {
  if (savingChanges()) return;
  clearSaveNotice();
  const live = state.liveData;
  const tx = rows.find(row => row.id === id);
  if (!tx || !canEditPlan() || (fromTx && !trackButton(tx))) return;
  const item = subscriptionReport(fromTx ? currentMonth : state.month).items.find(p => p.ids.includes(id));
  if (!item && !fromTx) return;
  const original = subscriptionInputs([tx])[0];
  const plan = item || { id, ids: [id], amount: original.amount, lastAt: original.at, merchantName: tx.merchant, cycle: cycles[2],
    nextAt: advance(original.at, cycles[2]) };
  const future = at => [asOf, localDateKey(new Date(at))].sort()[1];
  openDialog(plan.merchantName, `<form id="subscription-editor">
    <p class="subtle">${planMoney(plan.amount)} · Last charge ${planDate(plan.lastAt)} · ${plan.ids.length} matched</p>
    <div class="form-field"><label for="plan-cycle">Frequency</label><select id="plan-cycle">${cycles.map(c =>
      `<option value="${c.value}" ${c.value === plan.cycle.value ? 'selected' : ''}>${c.label}</option>`).join('')}</select></div>
    <div class="form-field"><label for="plan-date">Next renewal</label><input type="date" required min="${asOf}" max="9999-12-31" value="${future(plan.nextAt)}" id="plan-date"></div>
    <p id="plan-equivalent" class="subtle"></p>
    <p class="note">Changes apply only to this plan. Tracking won’t cancel a service or edit transactions.${live ? ' Your household shares this estimate.' : ' Sample changes reset on reload.'}</p>
    <p role="alert" class="form-error"></p><div class="button-row">
    <button type="submit" class="button primary">${plan.status === 'overdue' ? 'Still active' : 'Confirm subscription'}</button>
    ${item ? `<button type="submit" class="button" value="hide" formnovalidate>${plan.status === 'possible' ? 'Not a subscription' : 'Stop tracking'}</button>` : ''}
    ${fromTx ? '' : '<button type="button" class="text-button" data-action="subscriptions">Back</button>'}</div></form>`);
  const form = document.querySelector('#subscription-editor'), frequency = form.querySelector('#plan-cycle'), date = form.querySelector('#plan-date');
  const cycle = () => cycles.find(c => c.value === +frequency.value);
  const update = () => { form.querySelector('#plan-equivalent').textContent = planMoney(plan.amount * cycle().periods / 12) + ' monthly equivalent'; };
  frequency.onchange = () => { date.value = future(advance(plan.lastAt, cycle())); update(); };
  update();
  form.onsubmit = async event => {
    event.preventDefault();
    if (savingChanges() || !dialog.open || !form.isConnected || live !== state.liveData) return;
    const hide = event.submitter?.value === 'hide';
    const ids = new Set(plan.ids.map(value => value.toLowerCase()));
    const previous = live ? (live.settings.recurring_overrides || []).filter(row => !row.is_deleted) :
      [...samplePlans.manual, ...samplePlans.dismissed].map(merchant_key => ({ merchant_key }));
    const old = previous.filter(row => ids.has(readChoice(row.merchant_key)?.anchor));
    const revision = old.reduce((n, row) => Math.max(n, readChoice(row.merchant_key).revision + 1), Date.now());
    const day = (hide ? future(plan.nextAt) : date.value).replaceAll('-', '');
    const key = `avp1:${plan.id.toLowerCase()}:${cycle().value}:${day}:${revision}`;
    const error = form.querySelector('[role=alert]');
    if (!readChoice(key)) { error.textContent = 'Check this plan and renewal date.'; return; }
    const name = plan.merchantName;
    saveFeedback('saving', `Saving your choice for ${name}…`);
    if (fromTx) dialog.close();
    else showSubscriptions();
    try {
      if (live) {
        const create = await change('recurring_overrides', null, { merchant_key: key, override_type: hide ? 'dismissed' : 'manual' });
        const remove = await Promise.all(old.map(row => change('recurring_overrides', row, null)));
        if (state.liveData !== live) return;
        await liveConnection.saveSettings(live, { changes: { recurring_overrides: [create, ...remove] } });
        if (state.liveData !== live) return;
      } else {
        for (const list of ['manual', 'dismissed']) samplePlans[list] = samplePlans[list].filter(k => !ids.has(readChoice(k)?.anchor));
        samplePlans[hide ? 'dismissed' : 'manual'].push(key);
      }
    } catch {
      if (state.liveData !== live) return;
      saveFeedback('error', `Couldn’t confirm your choice for ${name}. Reload to check what was saved.`);
      return;
    }
    subscriptionsCache.key = comingUpCache.key = '';
    const confirmation = hide ? (plan.status === 'possible' ? 'Marked as not a subscription' : 'Tracking stopped') :
      (plan.status === 'overdue' ? 'Confirmed active' : 'Subscription confirmed');
    saveFeedback('saved', `${name} · ${confirmation}`);
    if (state.route === 'home') home();
    if (dialog.open && dialog.querySelector('.subscriptions-summary')) showSubscriptions();
    const track = dialog.querySelector('[data-plan-tx]');
    if (track) track.outerHTML = trackButton(rows.find(row => row.id === track.dataset.planTx));
  };
}

const ASK_EXAMPLES = [
  'What did I spend on groceries last month?',
  'Where did my income come from last month?',
  'Show my biggest purchases this month.',
  'Compare spending over the last two full months.',
  'How much did I have left last month?',
];
const askAvailable = () => Boolean(isLivePage && liveConfiguration?.questionsEnabled && state.liveData?.billing?.hasAccess && liveConnection?.ask);
// The server sends the exact reset time; without it, the next UTC month start.
const nextUtcMonth = (at = new Date()) => new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth() + 1, 1)).toISOString();
const allowanceText = resetsAt => new Date(resetsAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
let askResetTimer = null;
function lockUntil(resetsAt) {
  const a = state.ask;
  Object.assign(a, { capped: true, resetsAt: resetsAt || nextUtcMonth() });
  scheduleAskUnlock();
}
// Unlock on time even if the tab is left open and untouched. Browsers can't
// wait more than about 24 days in one timer, so long waits go in daily steps.
function scheduleAskUnlock() {
  clearTimeout(askResetTimer);
  const a = state.ask;
  if (!a.capped || !a.resetsAt) return;
  const wait = Date.parse(a.resetsAt) - Date.now() + 1000;
  if (!Number.isFinite(wait)) return;
  askResetTimer = setTimeout(() => (Date.now() >= Date.parse(a.resetsAt) ? redrawAsk() : scheduleAskUnlock()), Math.max(1000, Math.min(wait, 86_400_000)));
}
// A tab left open past the reset shouldn't stay locked.
function refreshAskLimit() {
  const a = state.ask;
  if (a.capped && a.resetsAt && Date.now() >= Date.parse(a.resetsAt)) Object.assign(a, { capped: false, resetsAt: '', notice: '', error: '' });
}
// consent: the server's answer for this person and household. 'unknown' (not
// asked yet), 'loading', 'error' (couldn't check: never shown as off),
// 'needed' (off: show the notice), 'off' (off, notice dismissed with Not now
// or after turning off), 'waiting' (on for this person, not yet for everyone),
// 'on', 'stale' (the page's notice is out of date: reload) or 'unavailable'
// (no AI questions on this server). Nothing typed is sent until 'on'.
const consentState = result => result.agreed ? (result.householdReady ? 'on' : 'waiting') : 'needed';
const askOn = a => a.consent === 'on' && a.available;
const askAgreed = a => a.consent === 'on' || a.consent === 'waiting';
// Hidden until the first check, and for a household this server doesn't offer
// AI questions to (a pilot) when the person has nothing to turn off, so those
// households see no card and no Settings row at all.
const askHiddenHere = a => !a.checked || (a.consent !== 'error' && !a.available && !a.savedOn && !askAgreed(a) && !a.busy && !a.stopped);
const askLocked = a => a.busy || a.saving || a.capped || a.off || !askOn(a);
// The choice can be seen and turned off whenever the page is signed in, with
// or without a plan, with the question bar switched off on the server, and
// even with this page's own question bar switch off (a rollback). Settings
// lists it when the bar is on here and the server offers it to this household,
// the person has a saved yes to turn off,
// or the page couldn't check (turning off is offered then too). With no
// records loaded at all, the error screen offers turning off instead.
const askChoiceReachable = () => Boolean(isLivePage && state.liveData && liveConnection?.askConsent);
const askChoiceListed = () => askChoiceReachable() && state.ask.consent !== 'unavailable'
  && Boolean((liveConfiguration?.questionsEnabled && state.ask.available) || state.ask.savedOn || askAgreed(state.ask) || state.ask.consent === 'error');
// Not now: kept for this tab, person and household, so a refresh or coming
// back to the tab doesn't bring the notice back. Only "Turn on AI questions" does.
const notNowKey = () => `averlen.ask-not-now.${state.liveData?.profile?.household?.id || ''}.${state.liveData?.profile?.user?.id || ''}`;
const notNow = () => { try { return sessionStorage.getItem(notNowKey()) === '1'; } catch { return false; } };
const setNotNow = value => { try { if (value) sessionStorage.setItem(notNowKey(), '1'); else sessionStorage.removeItem(notNowKey()); } catch { /* this visit only */ } };
const askExamplesHtml = a => askOn(a) && !a.busy && !a.answer && !a.error && !askLocked(a)
  ? ASK_EXAMPLES.map(text => `<button type="button" class="ask-example" data-ask-example="${esc(text)}">${esc(text)}</button>`).join('') : '';
const askErrorHtml = a => a.error ? `<p class="ask-error">${esc(a.error)}</p>` : '';
// Shown apart from everything else, so a later status check can't replace it.
const askStoppedHtml = a => a.stopped ? `<p class="ask-error ask-stopped">${esc(a.stopped)}</p>` : '';
// The parts shared by the popup and Settings: everything about the choice.
const askChoiceHtml = (a, where) => `${askStoppedHtml(a)}${askChoiceBody(a, where)}`;
function askChoiceBody(a, where) {
  if (a.saving) return '<p class="ask-working"><span class="spinner" aria-hidden="true"></span>Saving your choice…</p>';
  if (a.consent === 'loading' || a.consent === 'unknown') return '<p class="ask-working"><span class="spinner" aria-hidden="true"></span>Checking AI questions…</p>';
  if (a.consent === 'error') return `<div class="ask-off"><p>Couldn’t check whether AI questions are on. You can still turn them off.</p><button type="button" class="button" data-ask-consent="refresh">Try again</button></div>${askErrorHtml(a)}`;
  if (a.consent === 'unavailable') return '<div class="ask-off"><p>AI questions aren’t available right now.</p></div>';
  if (a.consent === 'stale') return `<div class="ask-off"><p>Reload to see the current AI question terms.</p><button type="button" class="button" data-ask-consent="reload">Reload</button></div>`;
  const canTurnOn = askAvailable() && a.available;
  // A yes saved before someone joined or left, or before the notice changed,
  // no longer counts; it can still be turned off for the record.
  const why = a.savedOn ? '<p class="note">Your earlier yes no longer counts, because someone joined or left your household or how AI questions work changed. Nothing is sent until you turn them on again.</p>' : '';
  if (where === 'settings' && !canTurnOn) {
    const status = a.consent === 'on' ? 'Everyone in your household has agreed.' : a.consent === 'waiting' ? 'You’ve agreed. Others in your household haven’t yet.' : 'AI questions are off for you.';
    const reason = state.liveData?.billing?.hasAccess ? 'AI questions aren’t available here right now.' : 'Asking questions requires an active Averlen plan.';
    return `<div class="ask-off"><p>${status} ${reason}</p>${askAgreed(a) ? '' : why}</div>${askErrorHtml(a)}`;
  }
  if (a.consent === 'waiting') return `<div class="ask-off"><p>Your choice is saved. AI questions will work once everyone in your household turns them on. It’s optional for them too.</p><button type="button" class="button" data-ask-consent="refresh">Check again</button></div>${askErrorHtml(a)}`;
  if (a.consent === 'on' && where === 'settings') return `<div class="ask-off"><p>AI questions are on for everyone in your household.</p></div>${askErrorHtml(a)}`;
  if (a.consent === 'needed' && canTurnOn && where === 'popup') return `${why}${ASK_NOTICE_HTML}${askErrorHtml(a)}`;
  if (a.consent === 'needed' || a.consent === 'off') {
    const turnOn = !canTurnOn ? '' : where === 'popup' ? '<button type="button" class="button" data-ask-consent="show">Turn on AI questions</button>' : '<p class="note">You can turn them on from the Ask Averlen icon at the top of any page.</p>';
    return `<div class="ask-off"><p>AI questions are off for you.</p>${why}${turnOn}</div>${askErrorHtml(a)}`;
  }
  return '';
}
// The answer laid out from the server's lines: the first sentence larger,
// list rows with the amount on the right, notes small. The lines belong to
// the answer they came with (a.laid.answer); any other answer, or none sent,
// is shown as its plain text.
function askAnswerHtml(a) {
  const blocks = a.laid?.answer === a.answer ? a.laid.blocks : null;
  if (!blocks) return `<p class="ask-answer">${esc(a.answer)}</p>`;
  let lead = true;
  const block = lines => {
    let html = '', rows = '';
    const flush = () => { if (rows) html += `<ul class="ask-rows">${rows}</ul>`; rows = ''; };
    for (const line of lines) {
      if (line.t === 'row') {
        rows += `<li><span class="ask-row-name">${esc(line.name)}${line.detail ? `<span class="ask-row-detail">${esc(line.detail)}</span>` : ''}</span><span class="ask-row-value">${esc(line.value)}</span></li>`;
        continue;
      }
      flush();
      if (line.t === 'head') html += `<p class="ask-list-head">${esc(line.text)}</p>`;
      else if (line.t === 'note') html += `<p class="ask-line-note">${esc(line.text)}</p>`;
      else { html += `<p class="${lead ? 'ask-lead' : 'ask-line'}">${esc(line.text)}</p>`; lead = false; }
    }
    flush();
    return `<div class="ask-block">${html}</div>`;
  };
  return `<div class="ask-answer ask-laid">${blocks.map(block).join('')}</div>`;
}
let conversationTimer;
function expireConversation() {
  const a = state.ask;
  if (!a.expires || Date.now() < a.expires) return;
  if (a.busy) { ++a.seq; liveConnection?.cancelAsk(); a.busy = false; }
  forgetConversation(a);
  redrawAsk();
}
function touchConversation(a) {
  clearTimeout(conversationTimer);
  a.expires = Date.now() + IDLE_MS;
  conversationTimer = setTimeout(expireConversation, IDLE_MS);
}
document.addEventListener('visibilitychange', expireConversation);
window.addEventListener('pageshow', expireConversation);
window.addEventListener('pagehide', () => {
  if (!state.ask.expires) return;
  state.ask.expires = Date.now();
  expireConversation();
});
function askResultHtml(turn) {
  const warnings = turn.warnings.map(text => `<p class="ask-warning">${esc(text)}</p>`).join('');
  const details = turn.outcome === 'answered' && turn.details.length
    ? `<details class="ask-calculation"><summary>How this was calculated</summary>${turn.details.map(line => `<p>${esc(line)}</p>`).join('')}</details>`
    : '';
  return `<div class="ask-result"><p class="ask-question">${esc(turn.question)}</p>${askAnswerHtml(turn)}${warnings}${details}</div>`;
}
function askStatusHtml(a) {
  if (a.consent !== 'on' || a.saving) return askChoiceHtml(a, 'popup');
  if (!a.available) return `${askStoppedHtml(a)}<div class="ask-off"><p>The question bar is switched off right now.</p></div>`;
  if (a.off) return `${askStoppedHtml(a)}${askErrorHtml(a)}`;
  const earlier = a.answer ? a.turns.slice(0, -1) : a.turns;
  const history = earlier.length ? `<details class="ask-history"><summary>Earlier in this conversation (${earlier.length})</summary>${earlier.map(askResultHtml).join('')}</details>` : '';
  const result = a.busy
    ? `<div class="ask-result"><p class="ask-question">${esc(a.question)}</p><p class="ask-working"><span class="spinner" aria-hidden="true"></span>Working on your question…</p></div>`
    : a.answer ? askResultHtml(a) : '';
  // Clear: done with this answer (or message). Only the page forgets it; nothing is sent.
  const edit = a.answer && a.editQuestion && !askLocked(a)
    ? `<button type="button" class="ask-turn-off" data-ask-edit ${a.draft ? 'disabled' : ''}>Edit last lookup</button>` : '';
  let step = '';
  if (a.answer && a.nextStep === 'retirement') {
    step = '<button type="button" class="ask-example" data-action="retirement">Open retirement plan</button>';
  } else if (a.answer && a.nextStep === 'cash_flow' && !askLocked(a)) {
    step = `<button type="button" class="ask-example" data-ask-cash-flow ${a.draft ? 'disabled' : ''}>Draft a cash flow question</button>`;
  }
  const clear = !a.busy && (a.answer || a.error || a.stopped)
    ? `<div class="ask-clear-row">${edit}<button type="button" class="ask-turn-off" data-ask-clear>Clear conversation</button></div>` : '';
  return `${askStoppedHtml(a)}${history}${result}${step}${askErrorHtml(a)}${a.notice ? `<p class="ask-notice">${esc(a.notice)}</p>` : ''}${clear}`;
}
// Turning off is offered whenever it could matter: on, waiting, a saved yes
// that no longer counts, when the page couldn't check, and while a question
// is being answered (it stops the question). Only a save in progress hides it.
const askOffHtml = a => (askAgreed(a) || a.savedOn || a.consent === 'error' || a.busy) && !a.saving ? '<button type="button" class="ask-turn-off" data-ask-consent="off">Turn off AI questions</button>' : '';
const askLauncher = document.querySelector('#ask-open');
if (askLauncher) askLauncher.innerHTML = icon('ask');
function updateAskLauncher() {
  if (!askLauncher) return;
  askLauncher.hidden = !askAvailable() || state.route === 'login' || state.ask.consent === 'unavailable' || askHiddenHere(state.ask);
}
function openAsk() {
  if (!askLauncher || askLauncher.hidden) return;
  expireConversation();
  const a = state.ask;
  refreshAskLimit();
  openDialog('Ask Averlen', `<div class="ask-card" id="ask-card">
    <form class="ask-form" id="ask-form" novalidate hidden><label id="ask-label" class="sr-only" for="ask-input">Ask about your money</label>
    <p class="ask-note" id="ask-note">AI can make mistakes. Check figures before relying on them. This is general information only. Claude may receive recent questions, request details and summaries of income, spending and cash flow. Clear the conversation to start fresh.</p>
    <div class="ask-row"><input id="ask-input" type="text" maxlength="300" enterkeyhint="send" autocomplete="off" spellcheck="false" aria-describedby="ask-note" placeholder="${askPlaceholder(a)}" ${a.busy ? 'readonly' : ''} ${a.capped || a.off ? 'disabled' : ''}><button class="button primary" type="submit" ${askLocked(a) ? 'disabled' : ''}>${a.busy ? 'Asking…' : 'Ask'}</button></div></form>
    <div class="ask-examples" id="ask-examples" aria-label="Example questions. Choosing one asks it straight away."></div>
    <div class="ask-status" id="ask-status" role="status" aria-live="polite"></div>
    <div class="ask-footer" id="ask-footer"></div>
  </div>`);
  dialog.scrollTop = 0;
  a.focus = askOn(a) ? 'input' : '';
  redrawAsk();
  void loadAskConsent({ quiet: true });
}

// Group the archived notice paragraphs without editing the versioned wording.
// A new dialog or household decision always requires a fresh review.
function prepareAskTerms(card, a) {
  const notice = card.querySelector('.ask-consent');
  if (!notice) return;
  if (notice.review && notice.review.roster === a.roster && notice.review.decision === a.decision) return;
  notice.review = { roster: a.roster, decision: a.decision };
  const yes = notice.querySelector('[data-ask-consent="yes"]');
  yes.disabled = true;
  let terms = notice.querySelector('details');
  if (!terms) {
    const paragraphs = notice.querySelectorAll('p:not(.ask-consent-title)');
    notice.querySelector('.ask-consent-title').insertAdjacentHTML('afterend', `
      <p>Claude can explain your household’s income, spending and cash flow using totals and monthly summaries. Averlen keeps transaction rows and account balances private from Claude. Everyone in your household must agree.</p>
      <details><summary>Read AI question terms</summary></details>
      <label class="ask-agree"><input type="checkbox" autocomplete="off" disabled> I agree to the AI question terms</label>`);
    terms = notice.querySelector('details');
    terms.append(...paragraphs);
  }
  const checkbox = notice.querySelector('input');
  terms.open = checkbox.checked = false;
  checkbox.disabled = true;
  terms.ontoggle = () => { if (terms.open) checkbox.disabled = false; };
  checkbox.onchange = () => { yes.disabled = checkbox.disabled || !checkbox.checked; };
}

const aiChoiceDialogHtml = () => `<div id="ai-choice" role="status" aria-live="polite">${askChoiceHtml(state.ask, 'settings')}</div><div class="ask-footer" id="ai-choice-footer">${askOffHtml(state.ask)}</div>`;
function openAiChoice() {
  openDialog('AI questions', aiChoiceDialogHtml());
  // Always read it again: another device may have changed it.
  void loadAskConsent({ quiet: !['unknown', 'error'].includes(state.ask.consent) });
}
// Updates the card (and the Settings dialog) in place, so the text box keeps
// focus and the status area stays mounted for screen readers to announce what
// changed.
// Replaces a part only when what it shows changed, so a quiet check that finds
// nothing new doesn't make screen readers announce the same text again.
function setAskHtml(element, html) {
  if (!element || element.askHtml === html) return;
  element.innerHTML = html; element.askHtml = html;
}
const askPlaceholder = a => a.outcome === 'clarify' ? 'Add a detail' : a.turns.length ? 'Ask a follow-up' : 'Ask a question';
function redrawAsk() {
  // A refresh replaces buttons; put focus back on the same one if it's still there.
  const focused = document.activeElement?.dataset?.askConsent;
  const refocus = () => { if (focused && !document.activeElement?.dataset?.askConsent) document.querySelector(`[data-ask-consent="${focused}"]`)?.focus({ preventScroll: true }); };
  const choice = document.querySelector('#ai-choice');
  if (choice) { setAskHtml(choice, askChoiceHtml(state.ask, 'settings')); setAskHtml(document.querySelector('#ai-choice-footer'), askOffHtml(state.ask)); refocus(); }
  // Settings lists the choice only when there's one to see: redraw it if that changed.
  if (state.route === 'settings' && Boolean(document.querySelector('[data-action="ai-questions"]')) !== askChoiceListed()) settings();
  updateAskLauncher();
  const card = dialog.querySelector('#ask-card');
  if (!card || !dialog.open) return;
  if (askLauncher.hidden) { dialog.close(); return; }
  refreshAskLimit();
  const a = state.ask, form = card.querySelector('#ask-form'), input = card.querySelector('#ask-input'), button = card.querySelector('#ask-form button[type="submit"]');
  form.hidden = !askOn(a);
  input.readOnly = a.busy;
  input.placeholder = askPlaceholder(a);
  input.disabled = a.capped || a.off;
  if (input.value !== a.draft) input.value = a.draft;
  button.disabled = askLocked(a);
  button.textContent = a.busy ? 'Asking…' : 'Ask';
  setAskHtml(card.querySelector('#ask-examples'), askExamplesHtml(a));
  setAskHtml(card.querySelector('#ask-status'), askStatusHtml(a));
  prepareAskTerms(card, a);
  setAskHtml(card.querySelector('#ask-footer'), askOffHtml(a));
  refocus();
  // Focus follows the choice: the notice's heading when it appears, the
  // question box once it's turned on, the turn-on button once it's off.
  const focus = a.focus; a.focus = '';
  if (focus === 'notice') card.querySelector('#ask-consent-title')?.focus();
  if (focus === 'input') input.focus({ preventScroll: true });
  if (focus === 'off') card.querySelector('[data-ask-consent="show"]')?.focus({ preventScroll: true });
}
// Applies the server's answer about this person's choice.
function applyConsent(a, result) {
  const was = { consent: a.consent, revision: a.revision, agreed: askAgreed(a) };
  // Don't carry new history into an older server or show terms for a
  // different release. A saved choice can still be withdrawn from here.
  let consent = result.noticeVersion === ASK_NOTICE_VERSION ? consentState(result) : 'stale';
  if (consent === 'on' && !result.revision) consent = 'error';
  if (consent === 'needed' && notNow()) consent = 'off';
  const revision = consent === 'on' ? result.revision || '' : '';
  Object.assign(a, { consent, checked: true, available: result.available, roster: result.roster, decision: result.decision, revision, savedOn: result.savedOn || result.agreed });
  // What was typed or shown under the household's earlier choices goes, as
  // turning it off here does: when anyone's choice changed (even off and on
  // again between two checks), when it stopped being on for everyone, or when
  // this person's own choice went off.
  if (!result.available || (was.revision && revision !== was.revision) || (was.consent === 'on' && consent !== 'on') || (was.agreed && !askAgreed(a))) {
    forgetConversation(a);
    Object.assign(a, { error: '', notice: '' });
  }
}
// Reads the person's choice from the server. Each read or change takes a new
// number, so an older reply arriving late never overwrites a newer one.
// quiet: refresh without showing "Checking…" (the page already shows a state).
async function loadAskConsent({ quiet = false } = {}) {
  const a = state.ask, connection = liveConnection, data = state.liveData;
  if (!askChoiceReachable() || a.busy || a.saving || a.consent === 'loading') return;
  const seq = ++a.seq;
  if (!quiet) { a.consent = 'loading'; redrawAsk(); }
  try {
    const result = await connection.askConsent();
    if (state.liveData !== data || a.seq !== seq) return;
    applyConsent(a, result);
  } catch (error) {
    if (state.liveData !== data || a.seq !== seq || error.code === 'SESSION_CHANGED') return;
    // Unknown is never shown as off: the server may still have it on.
    if (error.code === 'AI_QUESTIONS_OFF') {
      forgetConversation(a);
      Object.assign(a, { consent: 'unavailable', checked: true, revision: '' });
    } else {
      if (['HOUSEHOLD_CHANGED', 'NOT_REGISTERED', 'SUBSCRIPTION_REQUIRED'].includes(error.code)) {
        forgetConversation(a);
        a.revision = '';
      }
      // A failed consent check already has a retry message. QUESTION_FAILED
      // is shared with the answer route, even if no one asked a question.
      Object.assign(a, { consent: 'error', checked: true, error: error.code === 'QUESTION_FAILED' ? '' : liveMessage(error) });
    }
  } finally {
    if (state.liveData === data && a.seq === seq) redrawAsk();
  }
}
async function chooseAskConsent(agreed) {
  const a = state.ask, connection = liveConnection, data = state.liveData;
  if (a.saving || !askChoiceReachable() || (agreed && (a.busy || !askAvailable()))) return;
  // A new number also drops a question still being answered, whatever it returns.
  const seq = ++a.seq;
  if (!agreed && a.busy) {
    connection.cancelAsk?.();
    Object.assign(a, { busy: false, stopped: 'You turned off AI questions, so we stopped your question. It had already been sent, so some details may have reached Anthropic.' });
  }
  // Turning off clears what was typed and shown at once, before the save.
  if (!agreed) forgetConversation(a);
  Object.assign(a, { saving: true, error: '', notice: '' });
  redrawAsk();
  try {
    const result = await connection.setAskConsent(agreed, ASK_NOTICE_VERSION, a.roster, a.decision);
    if (state.liveData !== data) return;
    applyConsent(a, result);
    if (agreed) Object.assign(a, { stopped: '', focus: a.consent === 'on' ? 'input' : '' });
    // The server's reply is read back after the save: off is confirmed.
    else if (a.consent !== 'stale') Object.assign(a, { consent: 'off', savedOn: false, revision: '', focus: 'off' });
  } catch (error) {
    if (state.liveData !== data || error.code === 'SESSION_CHANGED') return;
    a.error = error.code === 'QUESTION_FAILED' ? 'We couldn’t confirm your choice. Check its status and try again if needed.' : liveMessage(error);
    // The page's notice is older than the server's: only a reload shows the new one.
    if (error.code === 'AI_NOTICE_CHANGED') a.consent = 'stale';
    // Anything else (the household changed, a lost reply): read what the
    // server actually saved, rather than guess.
    else a.consent = 'unknown';
  } finally {
    if (state.liveData === data) a.saving = false;
    if (state.liveData === data && a.seq === seq) { redrawAsk(); if (a.consent === 'unknown') void loadAskConsent({ quiet: true }); }
  }
}
// MARK: Weekly email
// Settings lists it once the server offers it to this household, and for as
// long as the person has it on, so it can always be turned off.
const weeklyReachable = () => Boolean(isLivePage && state.liveData && liveConnection?.weeklyEmail);
const weeklyListed = () => weeklyReachable() && Boolean(state.weekly.choice?.available || state.weekly.choice?.enabled);
function weeklyHtml() {
  const { choice, loading, saving, error } = state.weekly;
  if (saving) return '<p class="ask-working"><span class="spinner" aria-hidden="true"></span>Saving your choice…</p>';
  if (loading) return '<p class="ask-working"><span class="spinner" aria-hidden="true"></span>Checking your weekly email…</p>';
  const failed = error ? `<p class="form-error" role="alert">${esc(error)}</p>` : '';
  const button = (action, label, kind = '') => `<div class="button-row"><button type="button" class="button ${kind}" data-action="${action}">${label}</button></div>`;
  if (!choice) return `${failed}${button('weekly-retry', 'Try again')}`;
  const hasPlan = state.liveData?.billing?.hasAccess;
  if (choice.enabled) {
    const email = state.liveData?.profile?.user?.email;
    const paused = !hasPlan ? 'It isn’t being sent right now, because your household has no active Averlen plan.' : !choice.available ? 'It isn’t being sent right now.' : '';
    // On, but agreed to older wording: it keeps coming without the newer parts.
    const newer = !paused && choice.agreedVersion && choice.agreedVersion !== WEEKLY_NOTICE_VERSION && choice.noticeVersion === WEEKLY_NOTICE_VERSION
      ? `<div class="weekly-notice"><p><strong>The weekly email can now show more.</strong> Yours leaves out the month’s cash flow and large balance changes until you agree to this:</p>${WEEKLY_NOTICE_HTML}</div>` : '';
    return `<p><strong>The weekly email is on.</strong> ${paused || `It arrives on Wednesday mornings${choice.timeZone ? ` (${esc(clockName(choice.timeZone))})` : ''}${email ? `, at ${esc(email)}` : ''}.`}</p>${paused ? '' : '<p class="note">No email is sent for a week with no transactions, or when a bank hasn’t updated in time.</p>'}${newer}${failed}${newer ? button('weekly-on', 'Add the new parts', 'primary') : ''}${button('weekly-off', 'Turn off')}`;
  }
  if (!choice.available) return `<p>The weekly email is off. It isn’t available right now.</p>${failed}`;
  if (!hasPlan) return `<p>The weekly email is off. It needs an active Averlen plan.</p>${failed}`;
  if (choice.noticeVersion !== WEEKLY_NOTICE_VERSION) return `<p>Reload to see how the weekly email works now.</p>${failed}${button('reload-page', 'Reload')}`;
  return `<div class="weekly-notice">${WEEKLY_NOTICE_HTML}</div>${failed}${button('weekly-on', 'Turn on weekly email', 'primary')}`;
}
function redrawWeekly() {
  const body = dialog.open && dialog.querySelector('#weekly-email');
  if (body) {
    const focused = body.contains(document.activeElement);
    setAskHtml(body, weeklyHtml());
    if (focused && !body.contains(document.activeElement)) (body.querySelector('button') || body).focus({ preventScroll: true });
  }
  if (state.route === 'settings' && Boolean(document.querySelector('[data-action="weekly-email"]')) !== weeklyListed()) settings();
}
function openWeekly() {
  openDialog('Weekly email', '<div id="weekly-email" role="status" aria-live="polite" tabindex="-1"></div>');
  redrawWeekly();
  void loadWeekly(); // another device or the unsubscribe link may have changed it
}
// Each read or change takes a new number, so an older reply never wins.
async function loadWeekly() {
  const w = state.weekly;
  if (!weeklyReachable() || w.saving) return;
  const seq = ++w.seq;
  w.loading = !w.choice; w.error = ''; redrawWeekly();
  try {
    const choice = await liveConnection.weeklyEmail();
    if (state.weekly === w && w.seq === seq) w.choice = choice;
  } catch (error) { if (w.seq === seq) w.error = liveMessage(error); }
  finally { if (state.weekly === w && w.seq === seq) { w.loading = false; redrawWeekly(); } }
}
async function saveWeekly(on) {
  const w = state.weekly;
  if (!weeklyReachable() || w.saving) return;
  const seq = ++w.seq;
  Object.assign(w, { saving: true, loading: false, error: '' }); redrawWeekly();
  let failure = '';
  try { w.choice = await liveConnection.weeklyEmail(on ? WEEKLY_NOTICE_VERSION : null); }
  catch (error) {
    failure = liveMessage(error);
    // The reply may have been lost after the save, so read what was saved.
    try { w.choice = await liveConnection.weeklyEmail(); } catch { w.choice = null; }
    if (w.choice?.enabled === on) failure = '';
  }
  if (state.weekly !== w || w.seq !== seq) return;
  Object.assign(w, { saving: false, error: failure }); redrawWeekly();
}
async function submitQuestion() {
  expireConversation();
  const a = state.ask, connection = liveConnection, data = state.liveData;
  const question = a.draft.replace(/\s+/g, ' ').trim();
  refreshAskLimit();
  if (askLocked(a) || !askAvailable()) return;
  if (!question) { Object.assign(a, { error: 'Type a question first.', notice: '' }); redrawAsk(); return; }
  // A new number: an older status check finishing meanwhile is ignored, and
  // turning off (which takes the next number) drops whatever this returns.
  const seq = ++a.seq;
  const current = () => state.liveData === data && a.seq === seq;
  Object.assign(a, { busy: true, question, answer: '', editQuestion: '', nextStep: '', outcome: '', warnings: [], details: [], error: '', notice: '', stopped: '' });
  redrawAsk();
  try {
    touchConversation(a);
    const history = contextFor(a.turns);
    const { brief, concise, preferBrief } = replyOptions(a.turns, question);
    const result = await connection.ask(question, { revision: a.revision, context: a.context, history, brief, concise });
    // Signed out, switched account, reloaded or turned off meanwhile: drop the answer.
    if (!current()) return;
    if (Date.now() >= a.expires) { expireConversation(); return; }
    // Retain only the latest token, including a missing one. A refusal or a
    // new subject must never resurrect the previous financial scope.
    Object.assign(a, {
      context: result.context, editQuestion: result.editQuestion, nextStep: result.nextStep, outcome: result.outcome, answer: result.answer, details: result.details,
      laid: result.blocks ? { answer: result.answer, blocks: result.blocks } : null, warnings: result.warnings, draft: '',
    });
    a.turns.push({ question, preferBrief, outcome: a.outcome, details: a.details, answer: a.answer, warnings: a.warnings, laid: a.laid });
    if (a.turns.length > MAX_TURNS) a.turns.shift();
    if (result.capReached) { lockUntil(result.resetsAt); a.notice = `That was the last question for this month. Questions come back ${allowanceText(a.resetsAt)}.`; }
  } catch (error) {
    if (!current() || error.code === 'SESSION_CHANGED') return;
    // Choices changed somewhere else: the question, what was typed and the
    // last answer all go, and the page reads the choices again before anything
    // more can be asked. The note says whether anything reached Anthropic.
    const stop = text => { forgetConversation(a); a.revision = ''; a.stopped = text; };
    if (error.code === 'AI_CONSENT_REQUIRED') { stop('That question wasn’t sent to Anthropic, because AI questions aren’t on for you any more.'); a.consent = 'unknown'; return; }
    if (error.code === 'AI_PARTNER_CONSENT_REQUIRED') { stop('That question wasn’t sent to Anthropic, because not everyone in your household has AI questions on.'); a.consent = 'waiting'; return; }
    if (error.code === 'AI_SHARING_CHANGED') {
      stop(error.mayHaveSent === false
        ? 'Sharing changed since this page last checked, so we stopped this question before anything was sent to Anthropic.'
        : 'Sharing changed, so we stopped this question. Some details may already have reached Anthropic.');
      a.consent = 'unknown';
      return;
    }
    a.error = liveMessage(error);
    // Any other failure after the question left: say if it may have reached
    // Anthropic (no reply at all counts as may have).
    if (error.mayHaveSent === true) a.stopped = 'Some details of this question may already have reached Anthropic before it stopped.';
    if (error.code === 'MONTHLY_QUESTION_LIMIT') { lockUntil(error.resetsAt); a.error = `You've used this month's questions. They come back ${allowanceText(a.resetsAt)}.`; }
    // A household change means this page's records are someone else's view:
    // nothing more is asked until it reloads.
    if (['AI_QUESTIONS_OFF', 'SUBSCRIPTION_REQUIRED', 'NOT_REGISTERED', 'HOUSEHOLD_CHANGED'].includes(error.code)) { forgetConversation(a); a.off = true; }
  } finally {
    if (current()) { a.busy = false; redrawAsk(); if (a.consent === 'unknown') void loadAskConsent(); }
  }
}
function home() {
  // General explanations remain available without transactions.
  if (state.liveData && !rows.length) { main.innerHTML = '<section class="card account-gate"><h2>No saved transactions yet</h2><p class="note">Open the iPhone or iPad app and let it sync. Then reload your saved records here.</p><button class="button" data-action="reload-live">Reload saved records</button></section>'; return; }
  const data = selectedRows();
  const sum = totals(data);
  const change = data.length ? monthChange(rows, state.month, today) : null;
  const story = change ? attentionStory(rows, state.month, today) : null;
  const leadRows = story && !story.previous ? data.filter(tx => tx.category === story.id) : [];
  const merchant = leadRows.length === 1 ? leadRows[0].merchant : null;
  const paced = pace(rows, state.month, today);
  const purchases = data.filter(tx => !tx.income).length;
  const vsTypical = paced.typicalToday != null ? paced.spent - paced.typicalToday : null;
  const direction = cents => cents > 0 ? 'rose' : 'fell';
  const rest = story ? change.delta - story.delta : 0;
  const prior = addMonths(state.month, -1);
  const early = tooEarlyToCompare(state.month, today);
  const badge = change && early ? `<span class="subtle">Too early to compare with ${longMonth(prior)}</span>` : change ? `<span class="delta-pill">${change.delta === 0 ? 'Unchanged' : money(Math.abs(change.delta)) + (change.delta > 0 ? ' more' : ' less')} vs ${periodName(prior, homeCutoff())}</span>` : '<span class="subtle">' + (data.length ? 'Not enough prior-month data' : 'No transactions this month') + '</span>';
  const comparisonBars = change && !early ? `<div class="period-bars">${[[state.month,sum.spending],[prior,change.before]].map(([month,cents]) => `<span>${shortMonth(month)}</span><div><i style="width:${100*cents/Math.max(change.before,sum.spending,1)}%"></i></div><strong>${money(cents)}</strong>`).join('')}</div>` : '';
  const insight = story ? `<button class="attention home-attention" data-category="${esc(story.id)}" data-period="${story.current ? state.month : prior}">
    ${catIcon(story)}<span class="attention-copy"><strong>${esc(story.name)} ${direction(story.delta)} ${money(Math.abs(story.delta))}${merchant ? ' at ' + esc(merchant) : ''}</strong>
    <small>${story.offset ? `${esc(story.offset.name)} ${direction(story.offset.delta)} ${money(Math.abs(story.offset.delta))} over the same period.` :
      !story.awaiting && Math.abs(rest) >= 100 ? `Everything else was ${money(Math.abs(rest))} ${rest > 0 ? 'higher' : 'lower'} combined.` : `${money(story.current)} vs ${money(story.previous)} last month`}</small></span><span aria-hidden="true">›</span></button>` : '';
  const allocation = categoryTotals(data);
  main.innerHTML = `${withdrawnCard()}${monthlyReportCard()}<div class="home-layout${story ? '' : ' no-attention'}${allocation.length < 5 ? ' compact-breakdown' : ''}">
    <section class="card home-overview">
      <div class="overview-heading"><div class="overline">Spent in ${longMonth(state.month)}</div><span class="period-tag">${state.month === currentMonth ? 'Month to date' : monthLabel(state.month)}</span></div>
      <div class="hero-number">${money(sum.spending)}</div>
      <div class="overview-context">${badge}<span class="subtle">${purchases} ${state.liveData ? '' : 'sample '}purchase${purchases === 1 ? '' : 's'}</span></div>
      ${comparisonBars}${insight}
      <div class="stats overview-stats"><div class="stat-tile"><div class="stat-label">${icon('arrowIn')}Income</div><div class="stat-value">${money(sum.income)}</div></div><div class="stat-tile"><div class="stat-label">${icon('trends')}Net cash flow</div><div class="stat-value ${sum.net >= 0 ? 'positive' : ''}">${sum.net >= 0 ? '+' : '−'}${money(Math.abs(sum.net))}</div></div></div>
    </section>
    ${state.month === currentMonth ? comingUpCard() : ""}
    <section class="card home-categories">${header('Spending breakdown', 'A closer look at where it went')}
      ${sum.spending ? `<div class="allocation-bar" aria-hidden="true">${allocation.map(cat => `<span style="--category-color:${cat.color};flex:${cat.cents}"></span>`).join('')}</div>` : ''}
      <div class="category-list">${categoryList(data)}</div>
      <a class="card-link" href="#activity">Explore your activity <span aria-hidden="true">↗</span></a>
    </section>
    ${state.month !== currentMonth ? comingUpCard() : ""}
    ${subscriptionsCard()}
    <section class="card home-pace">
      <div class="pace-heading"><div><h2>Monthly pace</h2><p class="card-subtitle">${vsTypical != null && Math.abs(vsTypical) >= 100 ? `${roundMoney(Math.abs(vsTypical))} ${vsTypical > 0 ? 'above' : 'below'} typical through day ${paced.day}` : `Cumulative spending through day ${paced.day}`}</p></div>${paced.projected != null ? `<div class="projected"><span>Projected</span><strong>${compact(paced.projected)}</strong></div>` : ''}</div>
      ${paceChart(paced)}
    </section>
    <section class="card home-recent">${header('Recent activity', 'The details behind your month', '<a class="text-button" href="#activity">View all <span aria-hidden="true">↗</span></a>')}<div class="transaction-list">${data.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(tx => txRow(tx)).join('') || empty('No transactions in this month.')}</div></section>
  </div>`;
}
function activity() {
  const visit = state.visit;
  const back = visit ? `<a href="#${visit.source}" class="text-button">← Back to ${visit.source === 'trends' ? 'Trends' : 'Home'}</a>` : '';
  main.innerHTML = `<div class="activity-scope">${back}<button class="text-button" id="search-dates"></button><button class="text-button" id="activity-hidden" hidden></button>${visit ? '<button class="text-button" id="exit-visit">Clear filters</button>' : ''}</div><div class="filters"><div class="search-wrap">${icon('search')}<label class="sr-only" for="search">Search transactions</label><input id="search" type="search" placeholder="Search transactions…" value="${esc(state.query)}" autocomplete="off"></div><label class="sr-only" for="category-filter">Category</label><select id="category-filter"><option value="">All categories</option>${categories.map(cat => `<option value="${esc(cat.id)}" ${state.category === cat.id ? 'selected' : ''}>${esc(cat.name)}</option>`).join('')}</select><label class="sr-only" for="type-filter">Transaction type</label><select id="type-filter"><option value="">All activity</option><option value="spending" ${state.type === 'spending' ? 'selected' : ''}>Spending</option><option value="income" ${state.type === 'income' ? 'selected' : ''}>Income</option><option value="transfers" ${state.type === 'transfers' ? 'selected' : ''}>Transfers</option></select></div><section class="card activity"><p class="result-count" id="result-count" role="status"></p><div class="table-header"><span>Transaction</span><span>Category</span><span class="right">Amount</span></div><div id="activity-rows"></div></section>${visit?.week ? '<p class="note" id="week-note">Everyday spending and regular bills together, as in your weekly email. Charges that posted after it was sent are here too, so this can differ a little.</p>' : ''}`;
  document.querySelector('#exit-visit')?.addEventListener('click', clearActivity);
  document.querySelector('#search-dates').addEventListener('click', () => { state.allDates = !state.allDates; activityRows(); });
  document.querySelector('#activity-hidden').addEventListener('click', () => { if (visit) visit.includeHidden = !visit.includeHidden; activityRows(); });
  document.querySelector('#search').addEventListener('input', event => { state.query = event.target.value; activityRows(); });
  document.querySelector('#category-filter').addEventListener('change', event => { state.category = event.target.value; activityRows(); });
  document.querySelector('#type-filter').addEventListener('change', event => { state.type = event.target.value; activityRows(); });
  const skipped = state.liveData?.skippedTransactions || 0;
  if (skipped) main.insertAdjacentHTML('beforeend', `<p class="note">${skipped === 1 ? '1 saved transaction couldn’t be read and isn’t shown here. It’s' : `${skipped} saved transactions couldn’t be read and aren’t shown here. They’re`} still in the app on your iPhone or iPad.</p>`);
  activityRows();
}
function clearActivity() {
  Object.assign(state, { query: '', category: '', type: '', visit: null, allDates: false });
  render();
}
function activityRows() {
  const { matches: data, hidden, transfers } = activityMatches(rows, state);
  const { visit, allDates } = state;
  const period = visit?.week ? weekName(visit.week) : periodName(visit?.month || state.month, visit?.cutoff ?? 31);
  document.querySelector('#month').hidden = !!visit || allDates;
  document.querySelector('#search-dates').hidden = !!visit?.planIDs;
  document.querySelector('#search-dates').textContent = allDates ? `Return to ${period}` : 'Search all dates';
  const toggle = document.querySelector('#activity-hidden');
  toggle.hidden = !hidden && !visit?.includeHidden;
  toggle.textContent = visit?.includeHidden ? 'Use Trends filters' : `Show hidden (${hidden})`;
  const total = totals(data);
  const only = flow => data.length > 0 && data.every(tx => flowOf(tx) === flow);
  const amount = state.type === 'transfers' ? '' : only('excluded') ? ' · Not counted in spending' : state.type === 'income' || only('income') ? ` · ${exactMoney(total.income)} income` : ` · ${exactMoney(total.spending)} spent`;
  const scope = visit?.planIDs ? ' · Subscription charges' : visit?.source === 'trends' || visit?.week ? (visit.includeHidden ? ' · Including hidden charges' : ' · Counted in Trends') : '';
  document.querySelector('#result-count').textContent = `${data.length} ${state.liveData ? '' : 'sample '}transaction${data.length === 1 ? '' : 's'}${amount} · ${allDates ? 'All dates' : period}${scope}${transfers ? ` · ${transfers} transfer${transfers === 1 ? '' : 's'} hidden` : ''}`;
  const weekNote = document.querySelector('#week-note');
  if (weekNote) weekNote.hidden = Boolean(allDates || state.query || state.category || state.type !== 'spending');
  const groups = new Map();
  for (const tx of data) {
    if (!groups.has(tx.date)) groups.set(tx.date,[]);
    groups.get(tx.date).push(tx);
  }
  document.querySelector('#activity-rows').innerHTML = [...groups].map(([date, group]) => {
    const label = new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', ...(allDates ? { year: 'numeric' } : {}) });
    return `<div class="day-group"><div class="day-header"><span>${label}</span><span>${group.length} transaction${group.length === 1 ? '' : 's'}</span></div>${group.map(tx => txRow(tx, true)).join('')}</div>`;
  }).join('') || `${empty('No transactions match these filters.')}<button class="text-button" id="clear-filters">Clear filters</button>`;
  document.querySelector('#clear-filters')?.addEventListener('click', clearActivity);
}
// The bars are HTML, so the line is measured from them once they're laid out,
// and redrawn when the chart changes size. Monotone curve, like the iPhone.
let trendLineObserver = null;
function drawTrendLine(points, max) {
  trendLineObserver?.disconnect(); trendLineObserver = null;
  const bars = main.querySelector('.bars'), svg = bars?.querySelector('.trend-line');
  if (!svg || !points.length) return;
  const draw = () => {
    const box = bars.getBoundingClientRect();
    if (!box.width) return; // Already off the page.
    const plot = parseFloat(getComputedStyle(bars).getPropertyValue('--plot')) || 213;
    const xy = points.map(point => {
      const button = bars.querySelector(`.bar-button[data-month="${point.month}"]`);
      if (!button) return null;
      const rect = button.getBoundingClientRect();
      return [rect.left + rect.width / 2 - box.left, rect.bottom - box.top - plot * (point.value / max)];
    }).filter(Boolean);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = xy.length > 1 ? `<path d="${monotonePath(xy)}"/>` : xy.length ? `<circle cx="${xy[0][0]}" cy="${xy[0][1]}" r="2.5"/>` : '';
  };
  draw();
  if ('ResizeObserver' in window) { trendLineObserver = new ResizeObserver(draw); trendLineObserver.observe(bars); }
}
// Fritsch–Carlson monotone cubic: never overshoots between points.
function monotonePath(points) {
  const n = points.length, dx = [], slope = [], tangent = [];
  for (let i = 0; i < n - 1; i++) { dx[i] = points[i + 1][0] - points[i][0]; slope[i] = (points[i + 1][1] - points[i][1]) / dx[i]; }
  tangent[0] = slope[0]; tangent[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) tangent[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) { tangent[i] = 0; tangent[i + 1] = 0; continue; }
    const a = tangent[i] / slope[i], b = tangent[i + 1] / slope[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); tangent[i] = t * a * slope[i]; tangent[i + 1] = t * b * slope[i]; }
  }
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${(points[i][0] + h).toFixed(1)},${(points[i][1] + tangent[i] * h).toFixed(1)} ${(points[i + 1][0] - h).toFixed(1)},${(points[i + 1][1] - tangent[i + 1] * h).toFixed(1)} ${points[i + 1][0].toFixed(1)},${points[i + 1][1].toFixed(1)}`;
  }
  return d;
}
function trends() {
  const trendRows = rows.filter(row => !row.trendExcluded);
  // A chart tap keeps the comparison window fixed. A month picker change
  // starts a new window ending in that month.
  const anchor = state.trendAnchor || state.month;
  const cutoff = anchor === currentMonth ? today.getDate() : 31;
  // The monthly report's "usual". A month in progress has too few days to judge
  // how well the others were recorded.
  const recorded = wellRecorded(forMonth(trendRows, state.month));
  const baseline = state.compareAverage && anchor !== currentMonth ? history => { const kept = recorded(history); return kept.length ? kept : history; } : undefined;
  const comparison = trendsComparison(trendRows, state.month, today, { cutoff, previous: !state.compareAverage, baseline });
  const series = monthlySeries(trendRows, anchor, today);
  series.typical = comparison.reference;
  const isCurrent = anchor === currentMonth;
  // 3-month trend line (TrendLine.swift), drawn only over months that have a bar.
  const trend = spendingTrendLine(trendRows, anchor, today).filter(point => series.bars.some(bar => bar.month === point.month));
  const max = Math.max(...series.bars.map(bar => bar.spending), ...trend.map(point => point.value), series.typical || 0, 1);
  const selected = series.bars.find(bar => bar.month === state.month);
  const basis = state.compareAverage ? `average of ${comparison.count} prior ${comparison.count === 1 ? 'month' : 'months'}` : periodName(addMonths(state.month,-1), cutoff);
  const summaryLine = comparison.available ? `${signedMoney(comparison.totalDelta)} vs ${basis}` : 'No comparable history for this period.';
  const active = comparison.drivers.find(item => item.id === state.driver) || comparison.drivers[0];
  const maximum = Math.abs(comparison.drivers[0]?.delta || 1);
  const drivers = comparison.drivers.map(cat => {
    const width = 50 * Math.abs(cat.delta) / maximum;
    return `<button class="change-row" data-driver="${esc(cat.id)}" aria-pressed="${active === cat}">${catIcon(cat)}<span><strong>${esc(cat.name)}</strong><span class="driver-track"><span style="margin-left:${cat.delta < 0 ? 50 - width : 50}%;width:${width}%"></span></span></span><span class="change-amount">${signedMoney(cat.delta)}</span></button>`;
  }).join('');
  const rest = comparison.totalDelta - comparison.drivers.reduce((n,c) => n + c.delta, 0);
  const other = rest ? `<div class="definition"><span>Everything else</span><strong>${signedMoney(rest)}</strong></div>` : '';
  const evidence = (month, data) => {
    const enabled = data.count || data.refunds;
    const average = data.count ? ` · ${exactMoney(data.average)} avg` : '';
    const refunds = data.refunds ? ` · ${exactMoney(data.refunds)} refunded` : '';
    return `<button class="proof-row" ${enabled ? '' : 'disabled'} data-category="${esc(active.id)}" data-period="${month}" data-cutoff="${cutoff}"><span>${periodName(month,cutoff)}<small>${data.count} ${data.count === 1 ? 'charge' : 'charges'}${average}${refunds}</small></span><strong>${exactMoney(data.net)} ${enabled ? '›' : ''}</strong></button>`;
  };
  let detail = '';
  if (active) {
    const now = chargeSummary(trendRows, state.month, cutoff, active.id);
    const prior = chargeSummary(trendRows, comparison.prior, cutoff, active.id);
    const count = Math.abs(now.count - prior.count);
    const frequency = !state.compareAverage && now.count && prior.count && count
      ? `<p class="card-subtitle">${count} ${now.count > prior.count ? 'more' : 'fewer'} ${count === 1 ? 'charge' : 'charges'} · ${now.average === prior.average ? 'same average' : exactMoney(Math.abs(now.average-prior.average)) + (now.average > prior.average ? ' more' : ' less') + ' per charge'}</p>` : '';
    const last = state.compareAverage && !now.count ? [...series.bars].reverse().find(b => b.month < state.month && chargeSummary(trendRows,b.month,cutoff,active.id).count) : null;
    const previousEvidence = last ? evidence(last.month, chargeSummary(trendRows,last.month,cutoff,active.id)) : '';
    const reference = state.compareAverage ? `<p class="subtle">Usual spending · ${exactMoney(active.typical)}</p>` : evidence(comparison.prior, prior);
    detail = `<div class="change-detail"><h3>${esc(active.name)}</h3>${frequency}${evidence(state.month, now)}${reference}${previousEvidence}</div>`;
  }
  main.innerHTML = `<div class="grid"><section class="card"><div class="section-heading"><div><h2>Spending over time</h2><p class="card-subtitle">${isCurrent ? `Through day ${series.cutoff} of each month` : 'Spending by month'}</p></div><div class="projected"><strong>${selected && forMonth(trendRows,state.month,cutoff).length ? compact(selected.spending) : 'No data'}</strong><span>${monthLabel(state.month)}</span></div></div><div class="bars${state.month !== currentMonth ? ' has-selection' : ''}" style="--t:${series.typical ? (series.typical / max).toFixed(3) : 0}">${series.typical ? '<span class="typical-rule" aria-hidden="true"></span>' : ''}${trend.length ? `<svg class="trend-line" role="img" aria-label="3-month trend: ${esc(trend.map(point => `${shortMonth(point.month)} ${compact(Math.round(point.value))}`).join(', '))}"></svg>` : ''}${series.bars.map(bar => `<div class="bar-group"><button aria-pressed="${bar.month === state.month}" class="bar-button ${bar.month === state.month ? 'selected' : ''}${bar.hasData ? '' : ' missing'}" data-month="${bar.month}" style="--h:${(bar.spending / max).toFixed(3)}" aria-label="Explore ${monthLabel(bar.month)}, ${bar.hasData ? money(bar.spending)+' spending' : 'No data'}" title="${monthLabel(bar.month)} · ${bar.hasData ? money(bar.spending) : 'No data'}"></button><span class="bar-month">${shortMonth(bar.month)}</span></div>`).join('')}</div>${trend.length || series.typical ? `<div class="chart-legend">${trend.length ? '<span><i class="swatch trend"></i>3-mo trend</span>' : ''}${series.typical ? `<span><i class="swatch dashed"></i>${compact(series.typical)} ${state.compareAverage ? 'usual' : 'previous month'}</span>` : ''}</div>` : ''}<p class="legend">Select a bar to see what changed that month.</p></section><section class="card"><h2>What changed · ${periodName(state.month,cutoff)}</h2>
    <div class="segmented dashboard-switch"><button data-basis="previous" aria-pressed="${!state.compareAverage}">Previous month</button><button data-basis="average" aria-pressed="${state.compareAverage}">Usual</button></div>
    <p class="delta-summary" role="status">${esc(summaryLine)}</p>
    ${drivers}${other}${detail}</section><section class="card report-card full"><div class="insight-icon">${icon('activity')}</div><div><h2>Your ${longMonth(reportMonth(state.month, today))} report</h2><p class="subtle">What stood out that month, and what is worth a second look.</p></div><button class="button" data-action="monthly-report">Open report →</button></section></div>`;
  drawTrendLine(trend, max);
  main.querySelectorAll('[data-driver],[data-basis]').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.driver) state.driver = button.dataset.driver;
    else state.compareAverage = button.dataset.basis === 'average';
    trends();
    [...main.querySelectorAll('[data-driver],[data-basis]')].find(el => el.dataset.driver === button.dataset.driver && el.dataset.basis === button.dataset.basis)?.focus({ preventScroll:true });
  }));
}
// ── Wealth (mirrors WealthView.swift: hero, Progress, Next steps, Accounts) ──
const compactDollars = shortDollars;
const dollars = value => roundMoney(Math.round(value * 100));
const monthYear = date => date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
const isoMonthYear = iso => monthYear(new Date(`${iso}T12:00:00`));
const chevron = '<span class="row-chevron" aria-hidden="true">›</span>';
const groupOrder = [['Cash', true, 'cash'], ['Investments', true, 'trends'], ['Credit Cards', false, 'card'], ['Loans', false, 'bank'], ['Other Assets', true, 'plusCircle'], ['Other Liabilities', false, 'minusCircle']];
const bankGroup = { depository: 'Cash', investment: 'Investments', credit: 'Credit Cards', loan: 'Loans' };
// Manual accounts are grouped by the icon chosen in the app, as on iOS.
function manualGroup(account) {
  if (!state.liveData && groupOrder.some(([title]) => title === account.type)) return account.type;
  if (account.asset) return account.icon === 'dollarsign.circle.fill' ? 'Cash' : account.icon === 'chart.line.uptrend.xyaxis' ? 'Investments' : 'Other Assets';
  return account.icon === 'creditcard.fill' ? 'Credit Cards' : ['house.fill', 'car.fill', 'graduationcap.fill'].includes(account.icon) ? 'Loans' : 'Other Liabilities';
}
function wealthModel() {
  const live = state.liveData;
  const nicknames = live?.plans.nicknames || {};
  const nickname = id => { const key = Object.keys(nicknames).find(candidate => candidate.toLowerCase() === String(id).toLowerCase()); const value = key && nicknames[key]; return typeof value === 'string' && value.trim() ? value.trim() : null; };
  const banks = live ? live.bankAccounts : wealthAccounts.filter(account => !account.manual).map(account => ({ id: account.id, name: account.name, institution: account.institution, mask: account.mask, type: account.asset ? 'depository' : 'credit', subtype: account.asset ? (account.id === 'savings' ? 'savings' : 'checking') : 'credit card', balance: account.cents / 100, asset: account.asset }));
  const current = live ? live.billing.hasAccess && !live.banksUnavailable : true;
  const split = live ? parseOwnership(live.plans.ownership) : state.split ? { mode: state.share === 50 ? 'even' : 'custom', anchorUserId: null, defaultPercent: state.share, perAccount: {} } : null;
  const lens = ownershipLens(split, live?.profile.user.id ?? null);
  // Without fresh bank balances the per-account shares can't be applied.
  const mine = lens.active && current && state.lens === 'mine';
  const entries = [
    ...banks.map(account => ({ id: account.id, name: nickname(account.id) || account.name, originalName: account.name, detail: `${account.institution}${account.mask ? ` · ••${account.mask}` : ''}`, group: bankGroup[account.type], asset: account.asset, cents: bankAccountCents(account), manual: false, subtype: account.subtype })),
    ...wealthAccounts.filter(account => account.manual).map(account => ({ id: account.id, name: nickname(account.id) || account.name, originalName: account.name, detail: 'Added manually', group: manualGroup(account), asset: account.asset, cents: account.cents, manual: true, updatedAt: account.updatedAt })),
  ].map(entry => { const percent = mine ? lens.percentFor(entry.id) : 100; return { ...entry, percent, shareCents: Math.round(entry.cents * percent / 100) }; });
  const sum = (list, key) => list.reduce((total, entry) => total + entry[key], 0);
  const assetEntries = entries.filter(entry => entry.asset), liabilityEntries = entries.filter(entry => !entry.asset);
  const household = { assets: sum(assetEntries, 'cents') };
  const shown = { assets: sum(assetEntries, 'shareCents'), liabilities: sum(liabilityEntries, 'shareCents') };
  // Snapshots store household totals only, so history uses today's blended
  // asset and liability shares (the app's approximation; today is exact).
  const fallback = lens.defaultPercent / 100;
  const assetRatio = !mine ? 1 : Math.abs(household.assets) > 1 ? shown.assets / household.assets : fallback;
  const liabilityRatio = !mine ? 1 : debtShareRatio(liabilityEntries, fallback);
  const byDate = new Map(wealthHistory.map(point => {
    if (point.assets == null || point.liabilities == null) return [point.date, { date: point.date, cents: Math.round(point.cents * assetRatio) }];
    const assets = Math.round(point.assets * assetRatio), liabilities = Math.round(point.liabilities * liabilityRatio);
    return [point.date, { date: point.date, cents: assets - liabilities, assets, liabilities }];
  }));
  if (current) byDate.set(asOf, { date: asOf, ...shown, cents: shown.assets - shown.liabilities });
  const allPoints = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  const historyRange = state.historyRange ?? defaultWealthRange(allPoints);
  const points = wealthWindow(allPoints, historyRange);
  const groups = groupOrder.map(([title, asset, glyph]) => ({ title, asset, glyph, accounts: entries.filter(entry => entry.group === title && (entry.manual || Math.abs(entry.cents) >= 1)) })).filter(group => group.accounts.length);
  const latest = points.at(-1);
  const totals = current ? shown : { assets: latest?.assets ?? 0, liabilities: latest?.liabilities ?? 0 };
  const change = points.length >= 2 ? { cents: points.at(-1).cents - points[0].cents, percent: points[0].cents >= 10000 && latest.cents > 0 && latest.cents < 11 * points[0].cents ? (points.at(-1).cents - points[0].cents) / Math.abs(points[0].cents) * 100 : null, start: points[0].date } : null;
  return { live, current, lens, mine, entries, groups, allPoints, points, historyRange, change, totals, net: current ? shown.assets - shown.liabilities : latest?.cents ?? 0, tracked: groups.reduce((count, group) => count + group.accounts.length, 0), latest };
}
function changeBadge(change) {
  const recent = (today - new Date(`${change.start}T12:00:00`)) / 864e5 < 90;
  const flat = Math.abs(change.cents) < 50, up = change.cents > 0, since = recent ? dateLabel(change.start) : isoMonthYear(change.start);
  return `<span class="change-badge ${flat ? 'flat' : up ? 'up' : 'down'}">${flat ? '=' : up ? '↗' : '↘'} ${flat ? `Steady since ${since}` : `${up ? 'Up' : 'Down'} ${roundMoney(Math.abs(change.cents))} since ${since}`}</span>`;
}
function changeChip(change) {
  const flat = Math.abs(change.cents) < 50, up = change.cents > 0;
  const label = flat ? 'Steady' : change.percent != null && Math.abs(change.percent) >= 0.5 ? `${up ? '+' : '−'}${Math.round(Math.min(Math.abs(change.percent), 999))}%` : `${up ? '+' : '−'}${compactDollars(Math.abs(change.cents) / 100)}`;
  return `<span class="change-chip ${flat ? 'flat' : up ? 'up' : 'down'}">${label}</span>`;
}
function historyChart(points) {
  const values = points.map(point => point.cents), min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max((max - min) * .12, 5000), low = min - pad, high = max + pad;
  const first = new Date(`${points[0].date}T12:00:00`).getTime(), span = Math.max(new Date(`${points.at(-1).date}T12:00:00`).getTime() - first, 1);
  const x = point => (new Date(`${point.date}T12:00:00`).getTime() - first) / span * 600, y = cents => 170 - (cents - low) / (high - low) * 155;
  const line = points.map(point => `${x(point).toFixed(1)},${y(point.cents).toFixed(1)}`).join(' ');
  const multiYear = points[0].date.slice(0, 4) !== points.at(-1).date.slice(0, 4);
  const axis = [...new Set([0, Math.floor(points.length / 2), points.length - 1])].map(i => new Date(`${points[i].date}T12:00:00`).toLocaleDateString('en-US', multiYear ? { month: 'short', year: '2-digit' } : { month: 'short', day: 'numeric' }));
  const zero = min < 0 && max > 0 ? `<line class="zero-rule" x1="0" x2="600" y1="${y(0)}" y2="${y(0)}"/>` : '';
  const last = points.at(-1);
  return `<div class="history-wrap"><svg class="chart history-chart" viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label="Net worth history from ${money(points[0].cents)} to ${money(last.cents)}" data-points='${esc(JSON.stringify(points.map(point => [point.date, point.cents, +x(point).toFixed(1), +y(point.cents).toFixed(1)])))}'><defs><linearGradient id="wealth-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--green)" stop-opacity=".22"/><stop offset="1" stop-color="var(--green)" stop-opacity="0"/></linearGradient></defs>${[15, 92, 170].map(level => `<line class="gridline" x1="0" x2="600" y1="${level}" y2="${level}"/>`).join('')}${zero}<polygon class="history-area" points="0,180 ${line} 600,180"/><polyline class="history-line" points="${line}"/><line class="scrub-rule" x1="0" x2="0" y1="0" y2="180" hidden/></svg><span class="history-dot" style="left:${x(last) / 6}%;top:${y(last.cents) / 1.8}%"></span></div><div class="chart-axis">${axis.map(label => `<span>${label}</span>`).join('')}</div>`;
}
// Hover/touch scrubbing swaps the card title for the point's value, as on iOS.
function attachHistoryScrub() {
  const svg = main.querySelector('.history-chart'); if (!svg) return;
  const points = JSON.parse(svg.dataset.points), title = main.querySelector('#history-title'), resting = title.innerHTML;
  const dot = main.querySelector('.history-dot'), rule = svg.querySelector('.scrub-rule'), restingDot = dot.getAttribute('style');
  const move = event => {
    const box = svg.getBoundingClientRect(), position = (event.clientX - box.left) / box.width * 600;
    const point = points.reduce((best, candidate) => Math.abs(candidate[2] - position) < Math.abs(best[2] - position) ? candidate : best);
    title.innerHTML = `<strong class="scrub-value">${exactMoney(point[1])}</strong><span class="card-subtitle">${new Date(`${point[0]}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>`;
    rule.hidden = false; rule.setAttribute('x1', point[2]); rule.setAttribute('x2', point[2]);
    dot.style.left = `${point[2] / 6}%`; dot.style.top = `${point[3] / 1.8}%`;
  };
  const leave = () => { title.innerHTML = resting; rule.hidden = true; dot.setAttribute('style', restingDot); };
  svg.addEventListener('pointermove', move); svg.addEventListener('pointerdown', move); svg.addEventListener('pointerleave', leave); svg.addEventListener('pointercancel', leave);
}
function retirementModel() {
  const live = state.liveData;
  if (!live) return { plan: state.retirement, balance: state.retirementBalance, result: retirementProjection(state.retirement, state.retirementBalance) };
  const {plan,issue}=currentPlanning(live.plans.retirement,planMonth(today));
  if (!plan) return { plan: null, unreadable: live.plans.retirement != null };
  const {total:balance,incomplete}=retirementBalances(plan,{bankAccounts:live.bankAccounts,manualAccounts:wealthAccounts,accountsOff:live.accountsOff});
  if (issue || incomplete || !live.billing.hasAccess || live.banksUnavailable)
    return {plan,issue:issue || 'Check for missing, duplicate or unavailable USD balances before using this projection.'};
  return { plan, balance, result: retirementProjection(plan, balance) };
}
function debtLoans() {
  const live=state.liveData;
  return live ? resolveLoans(parseLoans(live.plans.loans),live.bankAccounts,live.bankReadAt ? new Date(live.bankReadAt) : null,live.accountsOff) : state.loans;
}
function invalidLoans() {
  const raw=state.liveData?.plans.loans;
  return raw!=null && (!Array.isArray(raw) || raw.length!==parseLoans(raw).length);
}
function trackedPortfolio(loans) {
  const portfolio=debtPortfolio(loans,today);
  if (invalidLoans()) portfolio.incomplete=true;
  return portfolio;
}
const gapHeadline = gap => gap > 0 ? `${compactDollars(Math.abs(gap))} ahead of goal` : gap < 0 ? `${compactDollars(Math.abs(gap))} behind goal` : 'Right on goal';
const statusIcon = { onTrack: 'check', needsAttention: 'alert', offTrack: 'xCircle' };
function debtSubline(portfolio) {
  if (portfolio.incomplete) return "Review tracked loans";
  if (!portfolio.loanCount) return "All tracked loans paid off";
  if (portfolio.debtFreeDate) return `Tracked loans paid off by ${monthYear(portfolio.debtFreeDate)}`;
  if (portfolio.anyNeverPaysOff) return 'A payment is too low to reach payoff';
  if (portfolio.anyHorizonExceeded) return 'Payoff exceeds the 100-year estimate';
  return `${compactDollars(portfolio.totalInterest)} in interest remaining`;
}
function planningCards() {
  const retirement = retirementModel(), loans = debtLoans();
  const retirementCard = retirement.result
    ? `<button class="plan-card" data-action="retirement"><span class="plan-icon status-${retirement.result.status}">${icon(statusIcon[retirement.result.status])}</span><span><small class="plan-kicker">Retirement · <b class="status-${retirement.result.status}">${statusLabel[retirement.result.status]}</b></small><strong>${planningHeadline(retirement.result)}</strong><small>Projected ${compactDollars(retirement.result.projectedBalance)} ${retirement.plan.includesPartner ? 'when you turn' : 'at age'} ${retirement.result.laterRetirementAge}</small></span>${chevron}</button>`
    : `<button class="plan-card" data-action="retirement"><span class="plan-icon">${icon('trends')}</span><span><strong>${retirement.issue || retirement.unreadable ? 'Review retirement plan':'Plan your retirement'}</strong><small>${retirement.issue || (retirement.unreadable ? 'Open Retirement in the iPhone or iPad app to review your saved plan.' : 'Answer a short survey in the iPhone or iPad app to see if you’re on track.')}</small></span>${chevron}</button>`;
  const portfolio = loans.length || invalidLoans() ? trackedPortfolio(loans) : null;
  const debtCard = portfolio
    ? `<button class="plan-card" data-action="debt"><span class="plan-icon">${icon('down')}</span><span><small class="plan-kicker">Debt Payoff · ${portfolio.loanCount === 1 ? '1 loan' : `${portfolio.loanCount} loans`}</small><strong>${portfolio.incomplete ? "Check balances" : compactDollars(portfolio.totalBalance)+" owed"}</strong><small>${debtSubline(portfolio)}</small></span>${chevron}</button>`
    : `<button class="plan-card" data-action="debt"><span class="plan-icon">${icon('down')}</span><span><strong>Simulate your debt payoff</strong><small>Add a loan to see interest paid and how to pay it off faster.</small></span>${chevron}</button>`;
  return retirementSwitch(retirementCard) + debtCard;
}
function wealth() {
  const model = wealthModel(), { lens, mine } = model;
  const title = mine ? 'Your net worth' : lens.active ? 'Household net worth' : 'Net worth';
  const notice = model.live && !model.current
    ? `<section class="card notice-card full"><span class="plan-icon status-needsAttention">${icon('alert')}</span><div><strong>${model.live.billing.hasAccess ? 'Bank balances couldn’t be refreshed' : 'Bank balances need an active plan'}</strong><p class="subtle">${model.latest ? `Showing your last saved net worth from ${dateLabel(model.latest.date)}. ` : ''}${model.live.billing.hasAccess ? 'Try reloading in a moment.' : 'Your saved history and manual accounts are still here.'}</p></div>${model.live.billing.hasAccess ? '<button class="button" data-action="reload-live">Reload</button>' : ''}</section>`
    : '';
  const hero = `<section class="card hero wealth-hero full"><div class="wealth-hero-top"><div><div class="overline">${title.toUpperCase()}</div><small class="subtle">${model.tracked ? `Across ${model.tracked} tracked account${model.tracked === 1 ? '' : 's'}` : 'No tracked accounts yet'}</small></div><button class="share-pill" data-action="ownership">${icon('percent')}${lens.label}</button></div>${lens.active && model.current ? `<div class="segmented lens-toggle" aria-label="Ownership view"><button data-lens="household" aria-pressed="${!mine}">Household</button><button data-lens="mine" aria-pressed="${mine}">Your share</button></div>` : ''}<div class="hero-number">${model.current || model.latest ? roundMoney(model.net) : '—'}</div>${model.change && model.current ? changeBadge(model.change) : `<span class="change-badge flat">${model.points.length > 1 ? 'Showing saved balances' : model.allPoints.length > 1 ? 'Choose a longer range to compare balances' : 'A second snapshot will show your progress'}</span>`}<div class="metric-pills"><div class="metric-pill asset"><span>↗ Assets</span><strong>${compactDollars(model.totals.assets / 100)}</strong></div><div class="metric-pill liability"><span>↘ Liabilities</span><strong>${compactDollars(model.totals.liabilities / 100)}</strong></div></div></section>`;
  const start = model.points[0], end = model.latest;
  const range = `<div class="segmented dashboard-switch" aria-label="Net worth range">${[[1,'1 month'],[3,'3 months'],[12,'1 year'],[0,'All']].map(([months,name]) => `<button data-range="${months}" aria-pressed="${months === model.historyRange}">${name}</button>`).join('')}</div>`;
  let movement = '';
  if (model.change && start.assets != null && end.assets != null) {
    const assets = end.assets - start.assets, reduction = start.liabilities - end.liabilities;
    const line = (label,change) => `<div class="definition"><span>${label}</span><strong>${signedMoney(change)}</strong></div>`;
    movement = `<div class="change-detail"><h3>Effect on net worth</h3>${line(assets === 0 ? 'Assets steady' : assets > 0 ? 'Assets rose' : 'Assets fell', assets)}${line(reduction === 0 ? 'Debt steady' : reduction > 0 ? 'Debt fell' : 'Debt rose', reduction)}${line('Net change',model.change.cents)}</div>`;
  }
  const date = iso => new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
  const progress = model.allPoints.length >= 2
    ? `<section class="card full history-card">${range}${model.change ? `<div class="section-heading"><div id="history-title"><h2>Net worth history</h2><p class="card-subtitle">${date(start.date)} – ${date(end.date)}</p></div>${changeChip(model.change)}</div>${historyChart(model.points)}${mine ? '<p class="note">Estimated history using your current ownership shares.</p>' : ''}${movement}` : '<p class="note">Only one balance in this period. Choose a longer range to compare.</p>'}</section>`
    : `<section class="card full"><p class="subtle">History starts with two balance dates.</p></section>`;
  const ledger = model.groups.length
    ? `<section class="card ledger full">${[true, false].map(asset => model.groups.filter(group => group.asset === asset)).filter(side => side.length).map(side => `<div class="ledger-side">${side.map(group => `<div class="ledger-group ${group.asset ? 'asset' : 'liability'}"><div class="ledger-head">${icon(group.glyph)}<span>${group.title}</span><strong>${roundMoney(group.accounts.reduce((total, account) => total + account.shareCents, 0))}</strong></div>${group.accounts.map(account => `<button class="ledger-row" data-account="${esc(account.id)}"><span class="ledger-icon">${icon(group.glyph)}</span><span class="ledger-name">${esc(account.name)}</span><strong>${roundMoney(account.shareCents)}</strong>${chevron}</button>`).join('')}</div>`).join('')}</div>`).join('')}</section>`
    : `<section class="card notice-card full"><span class="plan-icon">${icon('bank')}</span><div><strong>No accounts yet</strong><p class="subtle">${model.live ? 'Connect a bank or add a manual account in the iPhone or iPad app.' : 'Add a manual account to start your picture.'}</p></div></section>`;
  // Overview and Next steps sit beside the history, with every account below, so
  // the chart's height never depends on how many accounts there are. One column
  // always keeps Next steps last.
  const nextSteps = `<div class="section-label next-steps">NEXT STEPS</div><div class="plan-cards next-steps">${planningCards()}</div>`;
  main.innerHTML = `<div class="wealth-layout"><div class="wealth-column"><div class="section-label">OVERVIEW</div>${hero}${notice}${nextSteps}</div><div class="wealth-column"><div class="section-label">PROGRESS</div>${progress}</div><div class="wealth-column wealth-accounts"><div class="accounts-heading"><div class="section-label">ACCOUNTS${model.tracked ? `<small>${model.tracked} tracked</small>` : ''}</div>${model.live ? '' : '<button class="button" data-action="add-account">+ Add manual account</button>'}</div>${ledger}</div></div>`;
  main.querySelectorAll('[data-range]').forEach(button => button.addEventListener('click', () => {
    state.historyRange = Number(button.dataset.range);
    wealth();
    main.querySelector('[data-range][aria-pressed="true"]')?.focus({preventScroll:true});
  }));
  attachHistoryScrub();
  updateSaveControls();
}
function showAccount(id) {
  const model = wealthModel(), account = model.entries.find(entry => entry.id === id);
  if (!account) return;
  if (account.manual && !state.liveData) { showManualAccount(wealthAccounts.find(row => row.id === id)); return; }
  const share = model.lens.active && model.current ? model.lens.percentFor(account.id) : 100;
  const updated = account.updatedAt && localDay(account.updatedAt);
  openDialog(account.name, `<p class="subtle">${esc(account.detail)}</p><div class="dialog-value">${roundMoney(account.cents)}</div>${account.name !== account.originalName ? `<div class="definition"><span>Bank name</span><strong>${esc(account.originalName)}</strong></div>` : ''}<div class="definition"><span>Group</span><strong>${esc(account.group)}</strong></div><div class="definition"><span>Net worth</span><strong>${account.asset ? 'Asset' : 'Liability'}</strong></div>${share < 100 ? `<div class="definition"><span>Your ${Math.round(share)}%</span><strong>${roundMoney(Math.round(account.cents * share / 100))}</strong></div>` : ''}${updated ? `<div class="definition"><span>Last updated</span><strong>${fullDate(updated)}</strong></div>` : ''}<p class="note">${state.liveData ? 'Rename, edit, or remove accounts in the iPhone or iPad app.' : 'This is a synthetic account; no bank is connected.'}</p>`);
}
function showOwnership() {
  const model = wealthModel(), { lens } = model;
  if (state.liveData) {
    const body = lens.active
      ? `<p class="subtle">Your household uses ${lens.label === '50% share' ? 'an even 50/50 split' : 'a split set account by account'}. “Your share” applies your percentage to every balance; Household shows the full picture. Both are true.</p>${model.current ? model.entries.filter(entry => entry.manual || Math.abs(entry.cents) >= 1).map(entry => `<div class="definition"><span>${esc(entry.name)}</span><strong>${Math.round(lens.percentFor(entry.id))}%</strong></div>`).join('') : '<p class="note">Account percentages appear when bank balances are available.</p>'}`
      : `<p class="subtle">Show your share of the household picture, account by account. ${parseOwnership(state.liveData.plans.ownership) ? 'Your household’s split is waiting for your household details. Open Wealth in the iPhone or iPad app once to finish setting it up.' : 'Set up an ownership split from Wealth in the iPhone or iPad app.'}</p>`;
    openDialog('Ownership split', `${body}<p class="note">Splits are a display lens. They never change balances or history, and changes are made in the iPhone or iPad app.</p>`);
    return;
  }
  openDialog('Ownership split', `<p class="subtle">Show your share of the household picture. This is a display view; it does not change balances or history.</p><form id="ownership-form"><label class="toggle-row"><input type="checkbox" id="ownership-enabled" ${state.split ? 'checked' : ''}><span>Split ownership with a partner</span></label>${formField('ownership-share', 'Your share of each account (%)', state.share, { min: 0, max: 100, step: 1 })}<p class="note">In the app you can also set a different share for each account. Your partner automatically sees the other side.</p><button class="button primary" type="submit">Save sample split</button></form>`);
  document.querySelector('#ownership-form').addEventListener('submit', event => {
    event.preventDefault();
    state.split = document.querySelector('#ownership-enabled').checked; state.share = Math.min(100, Math.max(0, Math.round(Number(document.querySelector('#ownership-share').value) || 0)));
    state.lens = state.split ? 'mine' : 'household'; dialog.close(); wealth(); announce(state.split ? 'Showing your share.' : 'Ownership split turned off.');
  });
}
function planningHeadline(r) {
  return r.firstUnfundedAge==null ? gapHeadline(r.gap) : compactDollars(r.unfundedAmount)+' short at age '+r.firstUnfundedAge;
}
function retirementDialogBody(model) {
  const { plan, result } = model, b = result.breakdown;
  const top = Math.max(result.requiredNestEgg, ...result.points.map(point => point.balance), 1);
  const x = i => i / Math.max(result.points.length - 1, 1) * 600, y = value => 170 - value / top * 155;
  const line = result.points.map((point, i) => `${x(i).toFixed(1)},${y(point.balance).toFixed(1)}`).join(' ');
  const chart = `<svg class="chart projection-chart" viewBox="0 0 600 180" preserveAspectRatio="none" role="img" aria-label="Projected savings from ${dollars(result.points[0].balance)} at age ${result.points[0].age} to ${dollars(result.projectedBalance)} at age ${result.laterRetirementAge}; goal ${dollars(result.requiredNestEgg)}"><line class="goal-line" x1="0" x2="600" y1="${y(result.requiredNestEgg)}" y2="${y(result.requiredNestEgg)}"/><polygon class="history-area" points="0,180 ${line} 600,180"/><polyline class="history-line" points="${line}"/></svg><div class="chart-axis"><span>Age ${result.points[0].age}</span><span>Goal ${compactDollars(result.requiredNestEgg)}</span><span>Age ${result.laterRetirementAge}</span></div>`;
  const row = (label, value, sign = '') => value > 0.5 ? `<div class="definition"><span>${label}</span><strong>${sign}${dollars(value)}</strong></div>` : '';
  return `<div class="retirement-status status-${result.status}"><span class="plan-icon status-${result.status}">${icon(statusIcon[result.status])}</span><div><small>${statusLabel[result.status]}</small><strong>${planningHeadline(result)}</strong>${result.firstUnfundedAge!=null?'<p>Savings cannot cover an education or healthcare payment when due.</p>':''}</div></div><div class="stats"><div><div class="stat-label">Projected at ${result.laterRetirementAge}</div><div class="stat-value">${compactDollars(result.projectedBalance)}</div></div><div><div class="stat-label">Your goal</div><div class="stat-value">${compactDollars(result.requiredNestEgg)}</div></div></div>${chart}<h3 class="dialog-subhead">How it adds up</h3>${row('Today’s savings grow to', b.currentBalance)}${row('Contributions add', b.contributions)}<p>Gross savings before education and healthcare costs. These costs are included in the goal.</p>${row('Spending before benefits', b.spending+b.socialSecurity+b.pension)}${row('Social Security reduction', b.socialSecurity, '−')}${row('Pension reduction', b.pension, '−')}${row('Education costs', b.education)}${row('Healthcare before Medicare', b.healthcare)}${row('Total required at retirement',result.requiredNestEgg)}<h3 class="dialog-subhead">Your plan</h3><div class="definition"><span>Retirement savings today</span><strong>${dollars(model.balance)}</strong></div><div class="definition"><span>Age · retire at</span><strong>${plan.currentAge} · ${plan.targetRetirementAge}${plan.includesPartner && plan.spouseCurrentAge != null ? ` (partner ${plan.spouseCurrentAge} · ${plan.spouseTargetRetirementAge})` : ''}</strong></div><div class="definition"><span>Salary · contribution</span><strong>${dollars(plan.annualSalary)} · ${plan.contributionPercent}%</strong></div><div class="definition"><span>Yearly spending in retirement</span><strong>${dollars(plan.targetAnnualSpending)}</strong></div>${plan.pension?.amount > 0 ? `<div class="definition"><span>${plan.includesPartner ? 'Household pension' : 'Pension'}</span><strong>${dollars(plan.pension.amount)}/year from ${plan.includesPartner ? 'your ' : ''}age ${plan.pension.startAge}, ${plan.pension.indexed ? 'rising with inflation' : 'fixed, losing 2% of its buying power a year'}</strong></div>` : ''}`;
}
// Retirement income uses an independent household preference. Keep sample
// drafts in memory and clear them with the rest of the dashboard.
function incomeAccounts() {
  const live = state.liveData, map = new Map();
  const overrides = retirementModel().plan?.accountOverrides || {};
  const banks = live ? live.bankAccounts : wealthAccounts.filter(a => !a.manual && a.asset)
    .map(a => ({ ...a, type:'depository', subtype:a.id, balance:a.cents/100 }));
  for (const a of banks) {
    if (!['investment','depository'].includes(a.type) || (a.currency && a.currency.trim().toUpperCase() !== 'USD') ||
        a.missingBalance || !Number.isFinite(a.balance) || map.has(a.id)) continue;
    const fallback = a.type === 'investment' || ['savings','hsa','money market'].includes((a.subtype || '').toLowerCase());
    map.set(a.id, { id:a.id, name:a.name + (a.mask ? ' ••' + a.mask : ''), value:Math.max(0,a.balance),
      selected: Object.hasOwn(overrides,a.id) ? overrides[a.id] === true : fallback });
  }
  for (const a of wealthAccounts.filter(a => a.manual && a.asset)) {
    const id = live ? a.id.toUpperCase() : a.id;
    if (map.has(id) || !Number.isFinite(a.cents)) continue;
    const fallback = a.icon === 'chart.line.uptrend.xyaxis' || a.id === 'sample-401k';
    map.set(id,{ id, name:a.name + ' · Manual', value:Math.max(0,a.cents/100),
      selected: Object.hasOwn(overrides,id) ? overrides[id] === true : fallback });
  }
  const seen=new Set();
  for(const id of [...banks.map(a=>a.id),...wealthAccounts.filter(a=>a.manual && a.asset).map(a=>live?a.id.toUpperCase():a.id)]) {
    if(seen.has(id))map.delete(id);
    seen.add(id);
  }
  return map;
}
function recordedAverage() {
  const live = state.liveData;
  if (live && (live.banksUnavailable || live.skippedTransactions || !live.billing.hasAccess || live.recordsUnavailable)) return null;
  const key = n => localDateKey(new Date(today.getFullYear(),today.getMonth()-n,1)).slice(0,7);
  if (!rows.some(r => !r.deleted && r.date.slice(0,7) < key(6))) return null;
  const investments = new Set(categories.filter(c => c.slug === 'investments').map(c => c.id));
  const eligible = rows.filter(r => !investments.has(r.category));
  let sum = 0;
  for (let i=1; i<=6; i++) {
    const amount = totals(forMonth(eligible,key(i))).spending;
    if (!(amount > 0)) return null;
    sum += amount;
  }
  return Math.round(sum/6)/100;
}
function savedIncome() {
  return state.liveData ? state.liveData.settings.preferences[incomeKey] : state.sampleIncome;
}
const livingMode = () => state.livingMode ?? (savedIncome() != null);
function initialIncome(accounts, average) {
  const p = newIncomePlan(planMonth(today)), old = retirementModel().plan;
  if (old && state.liveData) {
    p.age = old.currentAge;
    p.horizon = Math.max(95,p.age+5);
    p.partner = old.includesPartner;
    p.partnerAge = old.spouseCurrentAge ?? p.age;
    const raw = state.liveData.plans.retirement;
    if (raw.socialSecurity?.custom) {
      p.benefit = Math.round(old.socialSecurity.amount/12*100)/100;
      p.start = old.socialSecurity.startAge;
    }
    if (raw.spouseSocialSecurity?.custom) {
      p.partnerBenefit = Math.round(old.spouseSocialSecurity.amount/12*100)/100;
      p.partnerStart = old.spouseSocialSecurity.startAge;
    }
    if (old.pension?.amount > 0) {
      p.pension = Math.round(old.pension.amount/12*100)/100;
      p.pensionStart = old.pension.startAge;
      p.indexed = old.pension.indexed;
    }
  }
  p.spending = average ?? Math.round((old?.targetAnnualSpending || 0)/12*100)/100;
  p.accounts = [...accounts.values()].filter(a => a.selected).map(a => a.id);
  return p;
}
function incomeSnapshot() {
  const raw = savedIncome(), now = planMonth(today);
  if (raw == null) return {};
  const bad=planIssue(raw,now,true);
  if (bad) return {issue:bad};
  const p=currentPlan(raw,now),accounts=incomeAccounts();
  if (p.accounts.some(id => !accounts.has(id))) return { p, issue:'Selected balances are missing or duplicated. Review accounts before using this projection.' };
  const manualIDs=new Set(wealthAccounts.filter(a=>a.manual).map(a=>a.id.toUpperCase()));
  const issue=reviewReason(raw,now,p.accounts.some(id=>manualIDs.has(id)));
  if(issue)return {p,issue};
  const balance = p.accounts.reduce((sum,id) => sum + accounts.get(id).value, p.additional);
  const report = incomeReport(p,balance,now,0,true);
  if (!report) return { p, issue:'Review savings, your reserve and assumptions before using this projection.' };
  return { p,report,balance,partial:!!state.liveData?.banksUnavailable };
}
function retirementSwitch(planning) {
  const living = livingMode();
  return `<div class="retirement-choice"><div role="group" aria-label="Retirement stage" class="retirement-tabs">
    <button aria-pressed="${!living}" data-action="planning-stage">Planning for retirement</button>
    <button aria-pressed="${living}" data-action="living-stage">Living in retirement</button></div>
    ${living ? incomeCard(incomeSnapshot()) : planning}</div>`;
}
function setStage(living) {
  state.livingMode = living;
  wealth();
  document.querySelector(living ? '[data-action="living-stage"]' : '[data-action="planning-stage"]')?.focus({preventScroll:true});
}
// The Wealth card matches Retirement and Debt payoff: icon, one headline, one
// line. The amounts behind it are in the dialog.
function incomeCard({p,report,issue,partial}) {
  const card = (glyph,copy,extra='') => `<button class="plan-card income-card" data-action="retirement">${glyph}<span>${copy}</span>${chevron}${extra}</button>`;
  if (!report) return card(`<span class="plan-icon${issue ? ' status-needsAttention' : ''}">${icon(issue ? 'alert' : 'calendar')}</span>`,
    `<strong>${issue ? 'Review retirement income' : 'How long could your savings last?'}</strong><small>${esc(issue || 'Estimate monthly withdrawals and test difficult markets.')}</small>`);
  return card(`<span class="plan-icon">${icon('calendar')}</span>`,
    `<small class="plan-kicker">Retirement income · Base estimate</small><strong>${incomeLabel(report.baseline,p.horizon)}</strong><small>${incomeSpace(report)}</small>`,
    `<span class="income-cover">${incomeCoverage(report.current)}${report.limit!=null && report.limit<p.essential ? `<small>Essentials exceed the limit by ${planMoney(p.essential-report.limit)}/mo</small>` : ''}${partial ? '<small>Bank updates incomplete</small>' : ''}</span>`);
}
function incomeCoverage(y) {
  const coverage = y.spending ? Math.min(100,Math.round(y.income/y.spending*100)) : 100;
  return `<progress max="100" value="${coverage}" aria-label="Monthly spending covered by income"></progress>
    <small>${coverage}% of monthly spending covered by income</small>`;
}
function incomeSpace(report) {
  if (report.limit == null) return 'One-time costs or legacy goal exceed projected resources.';
  const diff = report.limit-report.current.spending;
  return planMoney(Math.abs(diff))+'/mo '+(diff >= 0 ? 'of estimated flexibility' : 'above the modeled limit');
}
function incomeDuration(months) {
  const years = Math.floor(months/12), rest = months%12;
  return !years ? rest+' mo' : rest ? `${years} yr ${rest} mo` : years+' yr';
}
function incomeSummary({p,report,partial}) {
  const y = report.current;
  return `<span class="income-copy"><small class="plan-kicker">Retirement income · Base estimate</small>
    <strong>${incomeLabel(report.baseline,p.horizon)}</strong>
    <small>${incomeDuration(report.baseline.monthsCovered)} from now · ${incomeMonth(planMonth(today)+report.baseline.monthsCovered)}${partial ? ' · Bank updates incomplete' : ''}</small>
    ${incomeCoverage(y)}
    <span class="income-figures"><span>Spending <b>${planMoney(y.spending)}</b></span><span>Income <b>${planMoney(y.income)}</b></span>
    <span>Gross withdrawal <b>${planMoney(Math.max(0,y.spending-y.income)/(1-p.tax/100))}</b></span></span>
    ${p.legacy ? '<small>Legacy goal '+(report.baseline.gapAge==null && report.baseline.ending+1e-6>=p.legacy?'met in base case':'not funded')+'</small>':''}
    ${report.limit!=null && report.limit<p.essential?'<small>Essentials exceed the limit by '+planMoney(p.essential-(report.limit??0))+'/mo</small>':''}
    <small class="income-space${report.limit != null && report.limit >= y.spending ? ' positive' : ''}">${incomeSpace(report)}</small></span>`;
}
const incomeRow = (name,value) => `<div class="income-row"><span>${esc(name)}</span><b>${planMoney(value)}</b></div>`;
function incomeTimeline(p, report) {
  return report.years.map((y,i) => {
    const titles = [];
    if (!i) titles.push('Today');
    if (y.age === p.start && p.benefit) titles.push('Social Security');
    if (p.partner && y.age-p.age+p.partnerAge === p.partnerStart && p.partnerBenefit) titles.push('Partner benefit');
    if (y.age === p.pensionStart && p.pension) titles.push('Pension starts');
    if (y.age === p.workEnd && p.work) titles.push('Work income ends');
    if (y.age === p.payoff && p.housing) titles.push('Housing payment ends');
    if (y.oneOff) titles.push('One-time costs');
    if (!titles.length) return '';
    return `<li><b>Age ${y.age} · ${titles.join(', ')}</b><small>${dollars(y.income)} income · ${dollars(y.spending)} spending per month</small>
      ${p.events.filter(e => !e.paid && e.age === y.age && y.oneOff).map(e => incomeRow(e.kind+' · '+incomeMonth(dueMonth(p,e)),e.cost)).join('')}</li>`;
  }).join('') + `<li>Age ${p.horizon} · Plan ends</li>`;
}
function incomeExplorer(p, report, balance) {
  const age = report.current.age, slider = dialog.querySelector('#income-range'), scrub = dialog.querySelector('#income-age');
  const colors = ['var(--green)','#5188d9','#dc8a39'];
  function update() {
    const point = Number(scrub.value), spending = Number(slider.value);
    const test = incomeReport(p,balance,planMonth(today),spending-report.current.spending);
    if (!test) return;
    const max = Math.max(1,...test.paths.flatMap(path=>path.balances));
    const x = i => 10+i*480/(p.horizon-age);
    dialog.querySelector('#income-spend').textContent = planMoney(spending)+'/mo';
    dialog.querySelector('#income-age-value').textContent = 'Age '+point;
    dialog.querySelector('#income-lines').innerHTML = `<svg viewBox="0 0 500 187" role="img" aria-label="Projected savings through age ${p.horizon}">
      ${[12,92,172].map(y=>`<path d="M10 ${y}H490" stroke="var(--line)"/>`).join('')}
      ${test.paths.map((s,k)=>`<polyline fill="none" stroke="${colors[k]}" stroke-width="3" points="${s.balances.slice(0,(s.gapAge??p.horizon)-age+1).map((v,i)=>x(i)+','+(172-v/max*160)).join(' ')}"/>`).join('')}
      <path d="M${x(point-age)} 5v172" stroke="var(--muted)" stroke-dasharray="4 3"/>
      ${test.paths.map((s,k)=>point>(s.gapAge??p.horizon)?'':`<circle cx="${x(point-age)}" cy="${172-s.balances[point-age]/max*160}" r="5" fill="${colors[k]}" stroke="var(--card)"/>`).join('')}</svg>
      <div class="income-axis"><span>Age ${age}</span><span>${dollars(max)} peak</span><span>Age ${p.horizon}</span></div>`;
    dialog.querySelector('#income-scenarios').innerHTML = test.paths.map((path,i)=>
      `<div class="income-case" style="border-color:${colors[i]}"><div class="income-row"><b>${path.name}</b><b>${point>(path.gapAge??p.horizon)?'Forecast stopped':dollars(path.balances[point-age])}</b></div>
      <small>${incomeLabel(path,p.horizon)}</small></div>`).join('') +
      incomeRow('Available after reserve',test.available)+(test.baseline.gapAge==null?incomeRow('Base balance at '+p.horizon,test.baseline.ending):'')+incomeRow('Legacy goal',p.legacy)+
      (test.baseline.ending+1e-6 < p.legacy ? '<p class="note">This scenario falls short of the legacy goal.</p>' : '');
  }
  const plot = dialog.querySelector('#income-lines');
  const explore = e => {
    const rect = plot.querySelector('svg').getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 500 - 10) / 480;
    scrub.value = Math.round(age + Math.max(0, Math.min(1, x)) * (p.horizon - age));
    update();
  };
  plot.onpointerdown = e => { plot.setPointerCapture(e.pointerId); explore(e); };
  plot.onpointermove = e => { if (plot.hasPointerCapture(e.pointerId)) explore(e); };
  slider.oninput = scrub.oninput = update;
  dialog.querySelector('#income-reset').onclick = () => { slider.value = report.current.spending; scrub.value = p.horizon; update(); };
  update();
}
function showIncome() {
  const model = incomeSnapshot(), {p,report,balance,issue} = model;
  const editable = canEditPlan() && (!issue || p);
  const edit = editable ? `<button class="button ${report ? '' : 'primary'}" data-action="income-edit">${p ? 'Edit income plan' : 'Set up retirement income'}</button>` : '';
  if (!report) {
    if (!issue && editable) { editIncome(); return; }
    openDialog('Retirement income',`<p class="subtle">${esc(issue || 'An active Averlen plan is needed to save an income plan.')}</p>${edit}`);
    return;
  }
  const y = report.current, essentials = Math.max(0,p.essential-(p.spending-y.spending));
  const ss = (y.age >= p.start ? p.benefit : 0)+(p.partner && p.partnerAge+y.age-p.age >= p.partnerStart ? p.partnerBenefit : 0);
  const work = y.age < p.workEnd ? p.work : 0;
  const avg = recordedAverage(), check = avg && incomeReport(p,balance,planMonth(today),avg-y.spending);
  const funding = Math.max(y.income,y.spending);
  const sourceRow = (name,value) => incomeRow(name+' · '+(funding ? Math.round(value/funding*100) : 0)+'%',value);
  openDialog('Retirement income',`<div class="income-detail"><div class="income-card">${incomeSummary(model)}</div>${edit}
    <h3>Monthly check-in</h3><p>${check ? `Recorded spending averaged ${planMoney(avg)}/mo over six full months, ${Math.abs(avg-y.spending)<.005 ? 'in line with your plan' : planMoney(Math.abs(avg-y.spending)) + (avg > y.spending ? ' above plan' : ' below plan')}. If that continues · ${incomeLabel(check.baseline,p.horizon)}.` :
    'A comparison appears with six full months of recorded spending and complete bank updates.'}</p>
    <small>Check for missing or one-time charges. Transfers and investment activity are excluded.</small>
    <h3>Where it comes from</h3>${sourceRow('Social Security',ss)}${sourceRow('Pension',Math.max(0,y.income-ss-work-p.rent-p.other))}
    ${sourceRow('Rental and other income',p.rent+p.other)}${sourceRow('Work',work)}${sourceRow('Savings after tax',Math.max(0,y.spending-y.income))}
    ${y.income>y.spending ? incomeRow('Income left over',y.income-y.spending) : ''}
    <small>Shares of monthly funds, including any surplus.</small>
    <hr>${incomeRow('Essentials',essentials)}${incomeRow('Healthcare included',p.health)}${incomeRow('Flexible spending',y.spending-essentials)}
    <p>${essentials ? `Income covers ${Math.min(100,Math.round(y.income/essentials*100))}% of essentials.` : 'Add essentials to check coverage.'}</p>
    <h3>Explore spending</h3>${report.limit == null ? '' : incomeRow('Base monthly limit',report.limit)}<label for="income-range" class="income-row">Monthly scenario <b id="income-spend"></b></label>
    <input id="income-range" type="range" step="any" min="${essentials}" max="${y.spending+Math.max(500,y.spending*.6)}" value="${y.spending}">
    <div id="income-lines"></div><label for="income-age" class="income-row">Projected savings <b id="income-age-value"></b></label>
    <input id="income-age" type="range" min="${y.age}" max="${p.horizon}" value="${p.horizon}">
    <div id="income-scenarios"></div><button class="text-button" id="income-reset">Reset to plan</button>
    <small>Only this chart and its balances change. Your saved spending stays the same.</small>
    <h3>Your timeline</h3><ol>${incomeTimeline(p,report)}</ol>
    <h3>How it’s estimated</h3>
    <p>Real return ${realRate(p).toFixed(2)}% after inflation and fees. Annual return ${p.growth}%, inflation ${p.inflation}%, fees ${p.fee}% and effective withdrawal tax ${p.tax}%. Stronger returns add 2 percentage points. Early losses assume −20% then −10% for 12 months each from now before returning to base.</p>
    <p>The limit targets the start of the selected age and legacy in the base case. Spending is drawn at the beginning of each month. A shortfall is the first age when savings cannot cover a payment. Forecasts stop there. Surplus income is not reinvested. No survivor changes or future tax rules are assumed.</p>
    <small>Illustrations in today’s dollars. Estimates are not financial advice.</small></div>`);
  incomeExplorer(p,report,balance);
}
function editIncome() {
  if (!canEditPlan()) return;
  const live = state.liveData, accounts = incomeAccounts(), average = recordedAverage();
  const source = savedIncome();
  const now=planMonth(today);
  if (source != null && planIssue(source,now,true)) return;
  const p = source ? currentPlan(structuredClone(source),now) : initialIncome(accounts,average);
  const review=source && (source.reviewedMonth ?? source.month)<now;
  p.priceMonth=now; p.reviewedMonth=now; p.version=2;
  if(!p.benefit && (p.start<62 || p.start>70))p.start=67;
  if(!p.partnerBenefit && (p.partnerStart<62 || p.partnerStart>70))p.partnerStart=67;
  const imported=!source && (p.benefit>0 || (p.partner && p.partnerBenefit>0) || p.pension>0);
  let confirmed=false, netConfirmed=false;
  const steps = ['Your household','Your savings','Monthly income','Monthly spending','Future costs','Review assumptions'];
  const money = (key,label,min=0,max=1e9,step='any') => `<div class="form-field"><label for="ri-${key}">${esc(label)}</label>
    <input id="ri-${key}" type="number" required data-number="${key}" min="${min}" max="${max}" step="${step}" value="${p[key]}"></div>`;
  const age = (key,label) => money(key,label,18,110,1);
  const check = (key,label) => `<label class="ri-toggle"><input data-flag="${key}" type="checkbox" ${p[key]?'checked':''}>${esc(label)}</label>`;
  const balance = () => p.accounts.reduce((s,id)=>s+(accounts.get(id)?.value || 0),p.additional);
  function contents(n) {
    switch (n) {
    case 0: return `<p>Start · ${p.month%12+1}/${Math.floor(p.month/12)}. Other ages refer to you unless marked partner.</p>
      ${review?`<p>Now age ${ageAt(p,now)}. Ages advance on the plan anniversary. Spending · ${planMoney(source.spending)} saved → ${planMoney(p.spending)} today. Uses assumed inflation and removes ended payments. Confirm ages and review essentials after payoff. Other savings · ${planMoney(source.additional)} saved in ${incomeMonth(source.reviewedMonth??source.month)}. Update from your latest statement.</p>`:''}
      <div class="form-grid">${age('age','Your age at plan start')}${age('horizon','Plan to age')}</div>
      ${check('partner','Include a partner')}<div id="ri-partner" ${p.partner?'':'hidden'}>${age('partnerAge','Partner’s age at start')}</div>
      <p>${live?'Your household shares this plan.':'Sample data resets on reload.'} Review the starting figures from your existing plan, spending and accounts. Your planning answers stay separate.</p>`;
    case 1: return `<p>Choose accessible USD savings. Count each asset once. Omit your home and any money already counted.</p>
      ${live?.banksUnavailable?'<p class="preview-note">Bank balances may be incomplete.</p>':''}
      ${[...accounts.values()].map((a,i)=>`<label class="ri-toggle"><input type="checkbox" data-account="${i}" ${p.accounts.includes(a.id)?'checked':''}><span>${esc(a.name)} · ${planMoney(a.value)}</span></label>`).join('')}
      ${p.accounts.some(id=>!accounts.has(id))?'<p>Selected balances are missing. Try refreshing or exclude unavailable accounts.</p><button id="ri-exclude" type="button" class="text-button">Exclude unavailable accounts</button>':''}
      <div class="form-grid">${money('additional','Other savings')}${money('reserve','Emergency reserve')}</div><div id="ri-balance"></div>
      ${review?`<label class="ri-toggle"><input type="checkbox" id="ri-confirm" ${confirmed?'checked':''} required> I checked current balances, other savings and reserve</label>`:''}
      <p>The reserve stays outside your projection.</p>`;
    case 2: return `<p>Enter take-home amounts excluding withdrawals. Income keeps pace with inflation except a fixed pension. Enter a fixed pension at its nominal amount. Check imported annual estimates divided by 12 for tax and other deductions. Enter other benefit types under other income.</p>
      <div class="form-grid">${money('benefit','Social Security')}${money('start','Retirement claim age',62,70,1)}${ageAt(p,now)>=62?'<button type="button" id="ri-now" class="text-button ri-claim">Receiving now</button>':''}
      ${p.partner?money('partnerBenefit','Partner Social Security')+money('partnerStart','Partner claim age',62,70,1)+(p.partnerAge+Math.floor((now-p.month)/12)>=62?'<button type="button" id="ri-pnow" class="text-button ri-claim">Partner receiving now</button>':''):''}
      ${money('pension','Household pension')}${age('pensionStart','Pension starts at age')}</div>${check('indexed','Pension keeps up with inflation')}
      ${imported?`<label class="ri-toggle"><input type="checkbox" id="ri-net" ${netConfirmed?'checked':''} required> I checked the imported amounts after deductions</label>`:''}
      <div class="form-grid">${money('rent','Net rental income')}${money('other','Other ongoing income')}${money('work','Work income')}${age('workEnd','Work ends at age')}</div>`;
    case 3: return `${average?`<button class="text-button" type="button" id="ri-average">Use recorded average · ${planMoney(average)}</button><p>Last six full months excluding investments and transfers. Check for missing or unusual charges.</p>`:''}
      <div class="form-grid">${money('spending','Total monthly spending')}${money('essential','Of that, essentials')}</div>
      <div id="ri-flex"></div><p>Already included in essentials</p>
      <div class="form-grid">${money('health','Healthcare')}${money('housing','Housing payment')}</div>
      ${money('payoff','Payment ends at age (0 if ongoing)',0,110,1)}
      <p>Only enter housing costs that stop at payoff. Keep maintenance, property taxes and insurance in ongoing expenses.</p>`;
    case 4: return `<p>Include one-time costs paid from savings once in the chosen month. Mark paid only after the balance reflects the payment. Omit costs in your monthly amount.</p>
      ${p.events.map((e,i)=>`<fieldset class="ri-event"><legend>One-time cost ${i+1}</legend>
        <select aria-label="Purpose" data-event="${i}" data-key="kind">${kinds.map(k=>`<option ${e.kind===k?'selected':''}>${k}</option>`).join('')}</select>
        <div class="form-grid"><label class="form-field">Age<input type="number" data-event="${i}" data-key="age" min="${p.age}" max="${p.horizon-1}" value="${e.age}" required></label>
        <label class="form-field">Amount<input type="number" data-event="${i}" data-key="cost" min=".01" max="1000000000" step="any" value="${e.cost}" required></label></div>
        <label class="form-field">Due month<select data-event="${i}" data-key="monthOffset">${Array.from({length:12},(_,j)=>`<option value="${j}" ${(e.monthOffset??0)===j?'selected':''}>${incomeMonth(p.month+(e.age-p.age)*12+j)}</option>`).join('')}</select></label>
        <label class="ri-toggle"><input type="checkbox" data-event="${i}" data-key="paid" ${e.paid?'checked':''}> Already paid</label>
        <button class="text-button" type="button" data-remove-event="${i}">Remove cost</button></fieldset>`).join('')}
      ${p.events.length<20?'<button class="text-button" type="button" id="ri-add">Add a one-time cost</button>':''}
      ${money('legacy','Legacy goal at end age')}`;
    default: return `<p>Annual percentages for illustration. Tax applies to withdrawals including one-time costs. Use zero for savings already net of tax.</p>
      <div class="form-grid">${money('growth','Return before costs (%)',-10,20)}${money('inflation','Inflation (%)',0,15)}
      ${money('fee','Investment fees (%)',0,5)}${money('tax','Withdrawal tax (%)',0,60)}</div>
      ${incomeRow('Available after reserve',balance()-p.reserve)}${incomeRow('Monthly spending',p.spending)}
      ${check('acknowledged','I understand this is an estimate, not financial advice.')}<div id="ri-result"></div>`;
    }
  }
  function step(n) {
    openDialog('Retirement income',`<form id="income-survey"><progress max="6" value="${n+1}" aria-label="Setup progress"></progress>
      <small>Step ${n+1} of 6 · Today’s US dollars</small><h3>${steps[n]}</h3>${contents(n)}
      <p class="form-error" role="alert"></p><div class="button-row">${n?'<button type="button" class="button" id="ri-back">Back</button>':''}
      <button class="button primary" type="submit">${n===5?'Save income plan':'Continue'}</button></div></form>`);
    dialog.scrollTop = 0;
    const form = dialog.querySelector('#income-survey'), error = form.querySelector('[role="alert"]');
    const bind = (selector,fn) => { const control = form.querySelector(selector); if (control) control.onclick = fn; };
    const refresh = () => {
      if (n===1) form.querySelector('#ri-balance').innerHTML = incomeRow('Available',balance()-p.reserve);
      if (n===3) form.querySelector('#ri-flex').innerHTML = incomeRow('Flexible',p.spending-p.essential);
      if (n===5) {
        const r = incomeReport(p,balance(),planMonth(today));
        form.querySelector('#ri-result').textContent = Number.isFinite(realRate(p)) ? 'Real return after fees and inflation · '+realRate(p).toFixed(2)+'%. '+(r?incomeLabel(r.baseline,p.horizon):'') : '';
      }
    };
    function update(e) {
      const el = e.target, d = el.dataset;
      if (d.number) p[d.number] = el.valueAsNumber;
      if (d.flag) {
        p[d.flag] = el.checked;
        if (d.flag === 'partner') {
          form.querySelector('#ri-partner').hidden = !el.checked;
          const field = form.querySelector('#ri-partnerAge');
          if (!el.checked && !field.validity.valid) { field.value = 65; p.partnerAge = 65; }
        }
      }
      if (d.account != null) {
        const id = [...accounts.keys()][+d.account];
        p.accounts = p.accounts.filter(v => v !== id);
        if (el.checked) p.accounts.push(id);
      }
      if(el.id==='ri-net')netConfirmed=el.checked;
      if(el.id==='ri-confirm')confirmed=el.checked;
      if (d.event != null) {
        const item=p.events[+d.event];
        item[d.key]=d.key==='kind'?el.value:d.key==='paid'?el.checked:d.key==='monthOffset'?Number(el.value):el.valueAsNumber;
        if(d.key==='age')Array.from(el.closest('fieldset').querySelector('[data-key=monthOffset]').options).forEach((o,j)=>o.textContent=incomeMonth(p.month+(item.age-p.age)*12+j));
      }
      error.textContent = '';
      refresh();
    }
    form.oninput = update;
    form.onchange = update;
    refresh();
    bind('#ri-now',()=>{p.start=Math.min(70,ageAt(p,now));form.querySelector('#ri-start').value=p.start;});
    bind('#ri-pnow',()=>{p.partnerStart=Math.min(70,p.partnerAge+Math.floor((now-p.month)/12));form.querySelector('#ri-partnerStart').value=p.partnerStart;});
    bind('#ri-back',()=>step(n-1));
    bind('#ri-exclude',()=>{p.accounts=p.accounts.filter(id=>accounts.has(id));step(n);});
    bind('#ri-average',()=>{p.spending=average;form.querySelector('#ri-spending').value=average;refresh();});
    bind('#ri-add',()=>{
      const age=Math.min(p.horizon-1,ageAt(p,now)+5);
      p.events.push({id:crypto.randomUUID().toUpperCase(),kind:'Home',age,monthOffset:age===ageAt(p,now)?(now-p.month)%12:0,cost:0});
      step(n);
    });
    form.querySelectorAll('[data-remove-event]').forEach(b=>{b.onclick=()=>{p.events.splice(+b.dataset.removeEvent,1);step(n);};});
    form.onsubmit = async event => {
      event.preventDefault();
      if (dialog.dataset.busy || live !== state.liveData || !form.isConnected) return;
      if (n===0 && p.age+Math.floor((planMonth(today)-p.month)/12)>=p.horizon) { error.textContent='Choose an end age after your current age.'; return; }
      if (n===1 && (p.reserve>balance() || p.accounts.some(id=>!accounts.has(id)))) { error.textContent='Review your reserve and missing balances.'; return; }
      if (n===3 && p.payoff && p.payoff<=ageAt(p,now)) {error.textContent='Choose a future payoff age or remove payments already ended.';return;}
      if (n===4 && p.events.some(e=>!e.paid && dueMonth(p,e)<now)) {error.textContent='Move overdue costs to this month or later, or mark them paid.';return;}
      if (n===3 && (p.spending<=0 || p.essential>p.spending || p.health+p.housing>p.essential+1e-6 || (p.payoff && p.payoff<18))) {
        error.textContent='Check spending and payoff age. Essential costs include housing and healthcare and must fit within total spending.';return;
      }
      if (n<5) { step(n+1); return; }
      if(planMonth(new Date())!==now) {error.textContent='The month changed. Reopen your plan to review current amounts.';return;}
      const issue=planIssue(p,planMonth(today));
      if (issue || !p.acknowledged) { error.textContent=issue || 'Please acknowledge the estimate.';return; }
      const saved = await saveEditor(form, live, async () => {
        if (!live) return;
        const old = live.settings.user_preferences.find(row => row.pref_key === incomeKey);
        const edit = await change('user_preferences', old, { pref_key:incomeKey, pref_value:{v:p} });
        return { changes:{ user_preferences:[edit] } };
      }, 'Retirement income plan saved.', () => { state.sampleIncome = structuredClone(p); });
      if (!saved) return;
      if (dialog.open && form.isConnected) {
        state.livingMode = true;
        showIncome();
        dialog.scrollTop = 0;
      }
      if (state.route === 'wealth') wealth();
    };
  }
  step(0);
}

function showRetirement() {
  if (livingMode()) { showIncome(); return; }
  const model = retirementModel();
  if (state.liveData) {
    if (!model.result) { openDialog('Plan your retirement', `<p class="subtle">${model.issue || (model.unreadable ? 'Your saved plan needs a quick review in the iPhone or iPad app before it can be shown here.' : 'Answer a short survey in the iPhone or iPad app to see whether you’re on track. Your plan will appear here once it syncs.')}</p>`); return; }
    openDialog('Retirement', `${retirementDialogBody(model)}<p class="note">Today’s dollars, ${Math.round(model.plan.realGrowthRate * 1000) / 10}% annual real growth, fixed 4% spending benchmark and $50,000 buffer. ${model.plan.includesPartner?'Assumes income covers living costs until both retire. ':''}Living uses a return before fees and inflation. Its default is about 2.15% real. Check take-home benefits when switching. Taxes, fees and variable returns are excluded here. Edit your plan in the iPhone or iPad app.</p>`);
    return;
  }
  const plan = state.retirement;
  openDialog('Retirement', `${retirementDialogBody(model)}<h3 class="dialog-subhead">Try different numbers</h3><form id="retirement-form"><div class="form-grid">${formField('age', 'Current age', plan.currentAge, { min: 18, max: 89, step: 1 })}${formField('retirement-age', 'Retire at', plan.targetRetirementAge, { min: 19, max: 90, step: 1 })}${formField('retirement-balance', 'Retirement savings ($)', state.retirementBalance)}${formField('salary', 'Yearly salary ($)', plan.annualSalary)}${formField('contribution', 'Contribution (%)', plan.contributionPercent, { min: 0, max: 50, step: '.5' })}${formField('spending', 'Yearly spending in retirement ($)', plan.targetAnnualSpending, { min: 1 })}</div><p class="form-error" id="retirement-error" role="alert"></p><button class="button primary" type="submit">Update projection</button></form><p class="note">Sample plan using the app’s model: today’s dollars, 5% yearly growth after inflation, IRS contribution limits, Social Security from 67, and the 4% rule. An estimate, not a guarantee.</p>`);
  document.querySelector('#retirement-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget, read = name => Number(form.elements.namedItem(name).value);
    const next = { ...plan, currentAge: read('age'), targetRetirementAge: read('retirement-age'), annualSalary: read('salary'), contributionPercent: read('contribution'), targetAnnualSpending: read('spending') };
    const balance = read('retirement-balance');
    const valid = Number.isInteger(next.currentAge) && Number.isInteger(next.targetRetirementAge) && next.currentAge >= 18 && next.targetRetirementAge > next.currentAge && next.targetRetirementAge <= 90
      && [balance, next.annualSalary, next.targetAnnualSpending].every(value => Number.isFinite(value) && value >= 0 && value <= 1e9) && next.targetAnnualSpending > 0 && next.contributionPercent >= 0 && next.contributionPercent <= 50;
    if (!valid) { document.querySelector('#retirement-error').textContent = 'Check the ages and amounts. Retirement must come after your current age, by 90.'; return; }
    state.retirement = next; state.retirementBalance = balance; wealth(); showRetirement(); announce('Sample projection updated.');
  });
}
const debtMoney = n => exactMoney(Math.round(n*100));
const debtDate = d => d.toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric'});
const dateFromInput = value => loanDate(Number(value.replaceAll('-','')));
const swiftTime = date => (date.getTime()-Date.UTC(2001,0,1))/1000;
const debtField = (name,label,value='',type='number',attrs='') =>
  `<label class="form-field">${label}<input name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="0" step=".01" max="999999999.99"':''} ${attrs}></label>`;
const debtLine = (label,value) => `<div class="definition"><span>${label}</span><strong>${value}</strong></div>`;

async function saveLoanEdit(form,live,index,patch) {
  const saved = await saveEditor(form, live, async () => {
    if (!live) return;
    const raw = live.plans.loans ?? [], key = 'candor_debt_loans';
    if (!Array.isArray(raw) || raw.length !== parseLoans(raw).length || index > raw.length) throw Error();
    const next = raw.slice();
    next[index] = { ...next[index], ...patch, updatedAt:swiftTime(new Date()) };
    if (parseLoans(next).length !== next.length) throw Error();
    const matches = live.settings.user_preferences.filter(row => row.pref_key === key);
    if (matches.length > 1) throw Error();
    const edit = await change('user_preferences', matches[0], { pref_key:key, pref_value:{v:next} });
    return { changes:{user_preferences:[edit]} };
  }, 'Saved to Debt Payoff.', () => { state.loans[index] = { ...state.loans[index], ...patch }; });
  if (!saved) return;
  if (state.route === 'wealth') wealth();
  if (dialog.open && form.isConnected) { showDebt(); dialog.scrollTop = 0; }
}

function editLoan(live,index,l) {
  const bank=live?.bankAccounts.find(a=>a.id===l?.connectedAccountId && a.type==='loan');
  const available=bank && !bank.missingBalance && bank.currency==='USD' && live.bankReadAt &&
    Number.isFinite(bank.balance) && Math.abs(bank.balance)<=2*l.originalPrincipal &&
    loanDay(new Date(live.bankReadAt))>=(l.balanceDay || 0) &&
    live.bankAccounts.filter(a=>a.id===l.connectedAccountId && a.type==='loan').length===1;
  const needsBank=l?.connectedAccountId && l.followBank!==false && !available;
  const start=l?.startDate || today;
  const stamp=loanDate(l?.balanceDay) || today;
  const originalDue=loanDate(l?.dueDay);
  const upcoming=originalDue ? addMonthsTo(originalDue,originalDue>stamp ? 0 : monthsElapsed(originalDue,stamp,1200)+1) : null;
  openDialog(l?'Review loan':'Add a loan',`<form id="debt-edit" class="debt-editor">
    ${debtField('title','Loan name',l?.name || '','text','required maxlength="120"')}
    <label class="form-field">Loan type<select name="kind">${['mortgage','auto','student','personal','other'].map(k=>`<option value="${k}" ${k===l?.kind?'selected':''}>${loanKindName(k)}</option>`).join('')}</select></label>
    <div class="form-grid">${debtField('principal','Original amount ($)',l?.originalPrincipal ?? '','number','required')}
    <label class="form-field">Loan interest rate (%)<input name="rate" type="number" required min="0" max="100" step="any" value="${l?.annualInterestRate ?? ''}"></label>
    <label class="form-field">Term in months<input name="term" type="number" required min="1" max="1200" step="1" value="${l?.termMonths ?? ''}"></label>
    ${debtField('start','Start date',localDateKey(start),'date',`required max="${asOf}"`)}</div>
    ${debtField('payment','Monthly principal and interest ($)',l?.monthlyPayment || '')}
    <p class="note">Exclude fees, taxes and insurance. Leave blank to estimate the standard payment from the full term and loan rate.</p>
    ${needsBank?`<p class="note">Bank unavailable. Your last saved balance is below. Refresh to continue following the bank, or switch to manual tracking.</p>
      <label class="toggle-row"><input type="checkbox" name="manual">Switch to a manual balance</label>`:''}
    ${available?`<label class="toggle-row"><input type="checkbox" name="follow" ${l.followBank?'checked':''}>Use the latest bank balance</label>`:''}
    ${l?.currentBalanceOverride!=null && !l.balanceDay ? '<p class="note">This balance has no date. Check the amount and date before saving.</p>' : ''}
    <div class="form-grid">${debtField('balance','Current balance ($)',l?.currentBalanceOverride ?? '')}
    ${debtField('asof','Balance as of',localDateKey(stamp),'date',`max="${asOf}"`)}
    ${debtField('due','Next payment (optional)',upcoming?localDateKey(upcoming):'','date')}</div>
    <p class="note">Include payments through the balance date. Enter zero if paid off. Without a balance, manual loans use the original monthly schedule.</p>
    <label class="toggle-row"><input required type="checkbox">I checked the USD amounts, dates and fixed-rate terms.</label>
    <p class="form-error" role="alert"></p>
    <div class="button-row"><button class="button primary">Save loan</button><button type="button" class="button" data-back>Cancel</button></div>
    </form>`);
  const form=dialog.querySelector('#debt-edit'), f=form.elements;
  form.querySelector('[data-back]').onclick=showDebt;
  function syncBank() {
    f.balance.disabled=f.asof.disabled=!!f.follow?.checked || (needsBank && !f.manual?.checked);
    if (f.follow?.checked) {
      f.balance.value=Math.abs(bank.balance); f.asof.value=localDateKey(new Date(live.bankReadAt));
    }
  }
  if (f.follow) f.follow.onchange=syncBank;
  if (f.manual) f.manual.onchange=syncBank;
  syncBank();
  form.onsubmit=async event=>{
    event.preventDefault();
    const error=msg=>form.querySelector('[role=alert]').textContent=msg;
    if (needsBank && !f.manual?.checked) return error('No changes saved. Refresh the bank or explicitly switch to manual tracking.');
    const balance=f.balance.value==='' ? null : Number(f.balance.value), principal=Number(f.principal.value);
    const start=dateFromInput(f.start.value), stamp=dateFromInput(f.asof.value), due=dateFromInput(f.due.value);
    if (!f.title.value.trim() || principal<=0 || !start || !loanDate(loanDay(start))) return error('Check the name, loan amount and date.');
    if (bank?.currency && bank.currency!=='USD') return error('Only USD loans are supported.');
    if (l?.connectedAccountId && balance==null) return error('Enter a confirmed USD balance for this connected loan.');
    if (balance!=null && (!stamp || stamp<start || balance>2*principal)) return error('Check the current balance and its date.');
    if (due && (balance==null || (balance>0 && due<=stamp))) return error('Enter a balance and a payment date after the balance date.');
    const patch={name:f.title.value.trim(),kind:f.kind.value,originalPrincipal:principal,termMonths:Number(f.term.value),
      annualInterestRate:Number(f.rate.value),monthlyPayment:Number(f.payment.value),startDate:swiftTime(start),startDay:loanDay(start),
      currentBalanceOverride:balance,balanceDay:balance==null?null:loanDay(stamp),dueDay:due && balance>0?loanDay(upcoming && loanDay(due)===loanDay(upcoming) ? originalDue : due):null,followBank:f.manual?.checked ? false : (f.follow?.checked ?? l?.followBank ?? false)};
    if (!l) Object.assign(patch,{id:crypto.randomUUID().toUpperCase(),createdAt:swiftTime(new Date())});
    await saveLoanEdit(form,live,index,patch);
  };
}

function showDebt() {
  const live=state.liveData, loans=debtLoans(), portfolio=trackedPortfolio(loans);
  const malformed=invalidLoans();
  const editable=!malformed && (!live || (live.billing.hasAccess && !live.recordsUnavailable));
  const cards=loans.map((l,i)=>({l,i,b:loanResult(l,today)}));
  const closed=cards.filter(({b})=>!b.review && b.isPaidOff);
  const active=cards.filter(({b})=>b.review || !b.isPaidOff);
  function card({l,i,b}) {
    const amount=b.review ? 'Review' : debtMoney(b.currentBalance);
    const edit=editable && live ? `<button class="button" data-edit-loan="${i}">Edit loan</button>`:'';
    const head=`<div class="loan-head"><div><strong>${esc(l.name)}</strong><small>${loanKindName(l.kind)} · ${l.annualInterestRate}% interest</small></div><strong>${amount}</strong></div>`;
    if (b.review || b.isPaidOff) return `<section class="loan-card">${head}<p class="subtle">${esc(b.review || 'Paid off')}</p>${edit}</section>`;
    const status=b.neverPaysOff ? 'Payment must exceed monthly interest' : b.horizonExceeded ? 'Beyond 100 years' : monthYear(b.payoffDate);
    const stamp=loanDate(l.balanceDay), goal=loanDate(l.targetDay);
    const x=l.savedExtraMonthlyPayment || 0, y=l.savedLumpSumPayment || 0;
    const mode=l.comparison || (y ? (x ? 'choose':'once') : 'monthly');
    return `<section class="loan-card">${head}
      <small class="subtle">${stamp ? `${l.followBank?'Bank balance retrieved':'Entered balance as of'} ${debtDate(stamp)} · later payments estimated${l.followBank ? '. Recent payments may still be pending.' : ''}` : 'Estimated from original schedule'}</small>
      ${debtLine(b.usedComputedPayment?'Est. monthly payment':'Monthly payment',debtMoney(b.payment))}
      ${debtLine('Next payment',debtDate(addMonthsTo(b.anchor,b.nextIndex)))}
      ${debtLine('Payoff',status)}
      ${debtLine('Interest remaining',b.neverPaysOff || b.horizonExceeded ? 'Unavailable' : debtMoney(b.interestRemaining))}
      ${b.neverPaysOff || b.horizonExceeded ? '' : debtLine('Est. final payment',debtMoney(b.lastPayment))}
      <details class="debt-tools" ${x || y || l.targetDay || active.length===1 ? 'open':''}><summary>Compare payments &amp; set a payoff date</summary>
      <form class="debt-editor" data-loan="${i}">
      <label class="form-field">Strategy<select name="mode">
      ${[['choose','Choose which amounts to include'],['monthly','Monthly'],['once','One-time'],['both','Both']].filter(([k])=>k!=='choose'||mode==='choose').map(([k,label])=>`<option value="${k}" ${k===mode?'selected':''}>${label}</option>`).join('')}</select></label>
      <div class="form-grid">${debtField('extra','Extra per month ($)',x||'') }${debtField('lump','Pay now ($)',y||'')}</div>
      <button type="button" class="button" data-full>Try full payoff</button>
      <div class="success-note" data-impact aria-live="polite"></div>
      ${debtField('goal','Payoff date (optional)',goal ? localDateKey(goal) : '','date',`min="${asOf}"`)}
      <div data-target aria-live="polite"></div><button type="button" class="button" data-use>Try this payment</button>
      <p class="form-error" role="alert"></p>
      ${editable ? '<button class="button primary" type="submit">Save comparison</button>':''}
      </form></details>${edit}</section>`;
  }
  openDialog('Debt payoff',`${malformed?'<p class="preview-note">Some saved loans could not be read. Changes and totals are paused.</p>':''}
    ${loans.length?`<div class="stats debt-stats">${[['Owed',portfolio.totalBalance],['Monthly',portfolio.monthlyTotal]].map(([label,n])=>`<div><div class="stat-label">${label}</div><div class="stat-value">${portfolio.incomplete?'—':compactDollars(n)}</div></div>`).join('')}</div><p class="subtle">${debtSubline(portfolio)}.</p>`:'<p class="subtle">Add a fixed-rate installment loan to estimate payoff and interest.</p>'}
    ${active.map(card).join('')}
    ${closed.length?`<details class="debt-tools"><summary>Paid off (${closed.length})</summary>${closed.map(card).join('')}</details>`:''}
    ${live && editable?'<button class="button" data-add-loan>Add a loan</button>':''}
    <p class="note">Fixed rate, monthly interest and no fees. Extra payments go to principal. Your comparison never makes payments or changes the balance. Check the actual payoff with your lender.</p>`);
  const add=dialog.querySelector('[data-add-loan]');
  if (add) add.onclick=()=>editLoan(live,loans.length,null);
  for (const button of dialog.querySelectorAll('[data-edit-loan]')) {
    const index=Number(button.dataset.editLoan);
    button.onclick=()=>editLoan(live,index,loans[index]);
  }
  for (const form of dialog.querySelectorAll('[data-loan]')) {
    const index=Number(form.dataset.loan), b=cards[index].b, f=form.elements;
    const full=form.querySelector('[data-full]'), use=form.querySelector('[data-use]');
    const impact=form.querySelector('[data-impact]'), target=form.querySelector('[data-target]');
    function update() {
      const mode=f.mode.value;
      f.extra.disabled=f.extra.parentNode.hidden=!['monthly','both'].includes(mode);
      f.lump.disabled=f.lump.parentNode.hidden=full.hidden=!['once','both'].includes(mode);
      const extra=f.extra.disabled?0:Number(f.extra.value), lump=f.lump.disabled?0:Math.min(b.currentBalance,Number(f.lump.value));
      const s=payoffScenario(b,{extraMonthly:extra,lumpSum:lump},today);
      const goal=dateFromInput(f.goal.value), payment=goal ? targetPayment(b,goal) : null;
      target.innerHTML=!f.goal.value?'':payment==null?'Choose a date from the next payment through 100 years.':
        debtLine('Monthly payment needed',debtMoney(payment))+'<small>From the next payment, without a lump sum.</small>';
      use.hidden=payment==null || payment<=b.payment;
      use.onclick=()=>{ f.mode.value='monthly'; f.extra.value=(Math.ceil((payment-b.payment)*100)/100).toFixed(2); update(); };
      const valid=f.extra.validity.valid && f.lump.validity.valid && mode!=='choose';
      impact.textContent=!valid?'Choose a strategy and check the amounts.' : !extra && !lump ? 'Enter an amount to see the effect.' :
        s.neverPaysOff?'This payment cannot reduce the balance.' : s.horizonExceeded?'Payoff still exceeds 100 years.' :
        [lump?`${debtMoney(lump)} applied now`:'',extra && s.months?`${debtMoney(b.payment+extra)}/month`:'',
         s.months?`Paid off by ${monthYear(s.payoffDate)}`:'Paid off today',
         s.comparable ? `${s.monthsSaved} month${s.monthsSaved===1?'':'s'} sooner · ${debtMoney(s.interestSaved)} less interest` : `${debtMoney(s.interest)} estimated interest`].filter(Boolean).join(' · ');
      const save=form.querySelector('.primary');
      const canSave=valid && (!f.goal.value || payment!=null);
      if (save) save.disabled=!canSave;
      return canSave ? {comparison:mode,savedExtraMonthlyPayment:extra,savedLumpSumPayment:Math.ceil(lump*100-1e-8)/100,targetDay:goal ? loanDay(goal) : null} : null;
    }
    full.onclick=()=>{ f.lump.value=(Math.ceil(b.currentBalance*100-1e-8)/100).toFixed(2); update(); };
    form.oninput=update;
    form.onsubmit=event=>{ event.preventDefault(); const patch=update(); if (editable && patch) saveLoanEdit(form,live,index,patch); };
    update();
  }
}
const initialsFor = name => String(name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || 'A';
// ── Settings (mirrors SettingsView.swift's profile card and sections) ──
function planBadge(billing) {
  if (!billing) return { glyph: 'spark', label: 'Sample account' };
  if (billing.hasAccess && billing.isPurchaser === false) return { glyph: 'person', label: 'Household plan' };
  if (billing.hasAccess && billing.trialEndsAt && new Date(billing.trialEndsAt) > today) return { glyph: 'clock', label: 'Free Trial' };
  if (billing.hasAccess) return { glyph: 'check', label: /annual|year/i.test(billing.productId || '') ? 'Annual' : 'Monthly' };
  return { glyph: 'spark', label: 'No active plan' };
}
const settingsRow = (glyph, title, subtitle, attributes) => `<${attributes.startsWith('href') ? 'a' : 'button'} class="settings-row" ${attributes}><span class="settings-icon">${icon(glyph)}</span><span><strong>${title}</strong><small>${subtitle}</small></span>${chevron}</${attributes.startsWith('href') ? 'a' : 'button'}>`;
const originalCategories = categories.map(c => ({ ...c }));
function freshSampleSettings() {
  return {
    name: 'Sample account', preferences: {}, user_preferences: [], merchant_rules: [], transaction_rules: [],
    transactions: [{ id: 'sample-deleted', version: 1, is_deleted: true, deleted_date: localDateKey(today),
      display: { id: 'sample-deleted', merchant: 'Corner Café', date: localDateKey(today), cents: 825, category: 'restaurants', income: false, transfer: false } }],
    categories: originalCategories.map((c, sort_order) => ({ ...c, version: 1, sort_order, is_default: true, color_hex: c.color.slice(1) })),
  };
}
let sampleSettings = freshSampleSettings();
function applySampleSettings({ name, changes }) {
  if (name) sampleSettings.name = name;
  for (const [table, edits] of Object.entries(changes || {})) {
    for (const edit of edits) {
      if (table === 'transactions' && edit.data) rows.unshift(sampleSettings.transactions.find(row => row.id === edit.id).display);
      sampleSettings[table] = sampleSettings[table].filter(item => item.id !== edit.id);
      if (edit.data && table !== 'transactions') sampleSettings[table].push({ ...edit.data, version: edit.base_version + 1 });
      if (table === 'user_preferences') sampleSettings.preferences[edit.data.pref_key] = edit.data.pref_value.v;
    }
  }
  categories.splice(0, categories.length, ...sampleSettings.categories.sort((a,b) => a.sort_order - b.sort_order)
    .map(c => ({ ...c, income: c.id === 'income', color: '#' + c.color_hex, excluded: c.is_excluded })));
  const hidden = new Set(sampleSettings.preferences[keys.trends] || []);
  for (const row of rows) {
    row.trendExcluded = hidden.has(row.id);
    row.excluded = categories.find(c => c.id === row.category)?.excluded;
  }
  dialog.close();
  render();
}

function editSettings(section) {
  if (savingChanges()) return;
  clearSaveNotice();
  const live = state.liveData;
  if (isLivePage && !live) return;
  if (live?.recordsUnavailable && section !== 'profile') {
    openDialog('Records unavailable', '<p class="note">Reload your records before changing these settings.</p><button class="button" data-action="reload-live">Reload records</button>');
    return;
  }
  const store = live ? live.settings : sampleSettings;
  const prefs = store.preferences;
  const active = table => store[table].filter(row => !row.is_deleted);
  const choices = categories.filter(c => c.id !== 'uncategorized');
  const field = (label, input) => `<div class="form-field"><label>${label}${input}</label></div>`;
  const input = (label, key, value, max) => field(label, `<input name="${key}" required maxlength="${max}" pattern=".*\\S.*" value="${esc(value || '')}">`);
  const select = (label, key, value, options = choices) => field(label, `<select name="${key}" required><option value="">Choose a category</option>${options.map(c => `<option value="${esc(c.id)}" ${c.id === value ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>`);
  const toggle = (label, key, checked) => `<label class="setting-toggle"><input type="checkbox" name="${key}" ${checked ? 'checked' : ''}>${label}</label>`;
  const preference = (pref_key, v) => change('user_preferences', store.user_preferences.find(p => p.pref_key === pref_key), { pref_key, pref_value: { v } });
  const single = async (table, row, data, purge) => ({ changes: { [table]: [await change(table, row, data, purge)] } });
  function editor(title, body, submit, label = 'Save changes', remove = null) {
    openDialog(title, `<form id="settings-editor">${body}<p role="alert" class="form-error"></p><div class="button-row"><button class="button ${label === 'Delete forever' ? 'danger' : 'primary'}">${label}</button>${remove ? '<button type="button" class="button danger" id="remove-setting">Remove rule</button>' : ''}</div></form>`);
    const form = dialog.querySelector('form');
    if (live && section !== 'profile' && !live.billing.hasAccess) {
      form.querySelector('.button-row').innerHTML = '<p class="note">An active plan is needed to make changes. Manage or restore your plan in the iPhone or iPad app.</p>';
      for (const control of form.elements) control.disabled = true;
      form.onsubmit = event => event.preventDefault();
      return form;
    }
    if (remove) form.querySelector('#remove-setting').onclick = () => editor('Remove rule?', '<p class="note">Future transactions will stop using this rule. Past categories will stay the same.</p>', remove, 'Remove rule');
    form.onsubmit = async event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const messages = {
        profile: 'Profile name saved.', categories: 'Category saved.', expenses: 'Expense settings saved.',
        merchant_rules: label !== 'Remove rule' ? 'Merchant rule saved.' : 'Merchant rule removed.',
        transaction_rules: label !== 'Remove rule' ? 'Transaction rule saved.' : 'Transaction rule removed.',
        trends: label === 'Show in Trends' ? 'Transaction shown in Trends.' : 'Transaction hidden from Trends.',
        deleted: label === 'Delete forever' ? 'Transaction permanently deleted.' : 'Transaction restored.',
      };
      const saved = await saveEditor(form, live, () => submit(values), messages[section], applySampleSettings);
      if (!saved || !live) return;
      if (dialog.open && form.isConnected) dialog.close();
      refreshEditedRecords(live, section);
      if (section === 'deleted') void loadWithdrawn(); // a restored one may need a decision again
    };
    return form;
  }
  function list(title, note, items, describe, choose, add = '') {
    openDialog(title, `<p class="subtle">${note}</p>${add ? `<button class="button primary" id="new-setting">${add}</button>` : ''}${items.length ? field('Search', '<input type="search" id="setting-search" placeholder="Filter this list">') : ''}<div class="setting-list"></div>`);
    if (add) dialog.querySelector('#new-setting').onclick = () => choose();
    const container = dialog.querySelector('.setting-list');
    const search = dialog.querySelector('#setting-search');
    const entries = items.map(item => ({ item, labels: describe(item) }));
    function draw(limit = 100) {
      const query = search?.value.trim().toLowerCase() || '';
      const matches = entries.filter(entry => entry.labels.join(' ').toLowerCase().includes(query));
      container.replaceChildren();
      for (const { item, labels: [heading, detail] } of matches.slice(0, limit)) {
        const button = document.createElement('button');
        button.className = 'setting-item';
        button.innerHTML = `<span><strong>${esc(heading)}</strong><small>${esc(detail)}</small></span>${chevron}`;
        button.onclick = () => choose(item);
        container.append(button);
      }
      if (!matches.length) container.insertAdjacentHTML('beforeend', `<p class="note">${items.length ? 'No matches.' : 'Nothing here yet.'}</p>`);
      if (matches.length > limit) {
        const more = document.createElement('button');
        more.className = 'button';
        more.textContent = 'Show more';
        more.onclick = () => {
          const top = container.scrollTop;
          draw(limit + 100);
          container.scrollTop = top;
          container.children[limit].focus({ preventScroll: true });
        };
        container.append(more);
      }
    }
    if (search) search.oninput = () => draw();
    draw();
  }
  if (section === 'profile') {
    editor('Profile name', '<p class="subtle">Your household can see this name.</p>' + input('Display name', 'name', live ? live.profile.user.display_name : store.name, 200), v => ({ name: v.name.trim() }));
  } else if (section === 'categories') {
    list('Categories', 'Choose a category to edit its name and color across your household.', choices,
      c => [c.name, c.transfer ? 'Transfers' : c.income ? 'Income' : c.excluded ? 'Excluded from totals' : 'Spending'], c => {
        const old = store.categories.find(row => row.id === c?.id);
        editor(c ? 'Edit category' : 'New category', input('Category name', 'name', c?.name, 100) +
          field('Color', `<input type="color" name="color" value="${c?.color || '#35795a'}">`), v => {
          const name = v.name.trim();
          if (categories.some(other => other !== c && other.name.toLowerCase() === name.toLowerCase())) return 'This category already exists.';
          return single('categories', old, { name, color_hex: v.color.slice(1), icon: old?.icon || 'tag.fill',
            sort_order: old?.sort_order ?? Math.max(-1, ...active('categories').map(row => row.sort_order || 0)) + 1,
            is_default: !!old?.is_default, default_slug: old?.default_slug || null, is_excluded: !!old?.is_excluded });
        });
      }, 'Add category');
  } else if (section === 'merchant_rules' || section === 'transaction_rules') {
    const merchant = section === 'merchant_rules';
    const types = { any: 'Any amount', exactly: 'Exactly', greaterThan: 'More than', lessThan: 'Less than', between: 'Between' };
    const condition = rule => rule?.amount_condition || { type: 'any' };
    list(merchant ? 'Merchant rules' : 'Transaction rules', 'Rules categorize new household transactions on import. Past transactions keep their categories.', active(section),
      rule => {
        const a = condition(rule);
        const amount = a.type === 'between' ? `Between $${a.min} and $${a.max}` : types[a.type] + (a.type === 'any' ? '' : ' $' + a.value);
        return [merchant ? rule.merchant_name : rule.keyword, (merchant ? '' : amount + ' · ') + (choices.find(c => c.id === rule.category_id)?.name || 'Choose category')];
      }, rule => {
        const a = condition(rule);
        const amountField = (key, label, value) => field(label, `<input name="${key}" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(value ?? '')}">`);
        const form = editor(merchant ? 'Merchant rule' : 'Transaction rule',
          (merchant && rule ? `<strong>${esc(rule.merchant_name)}</strong>` : input(merchant ? 'Merchant name' : 'Words in the merchant name', 'match', rule?.keyword, 500)) +
          (merchant ? '<p class="note" id="merchant-match"></p>' : field('Amount condition', `<select name="type">${Object.entries(types).map(([id, label]) => `<option value="${id}" ${id === a.type ? 'selected' : ''}>${label}</option>`).join('')}</select>`) +
            amountField('low', 'Amount ($)', a.min ?? a.value) + amountField('high', 'Upper amount ($)', a.max)) +
          select('Assign category', 'category', rule?.category_id), v => {
            const category_id = v.category;
            if (merchant) {
              const merchant_name = rule?.merchant_name || merchantKey(v.match, choices.find(c => c.id === category_id)?.transfer);
              const old = store[section].find(r => r.merchant_name === merchant_name);
              if (!rule && old && !old.is_deleted) return 'This merchant already has a rule. Edit the existing rule instead.';
              return single(section, old, { merchant_name, category_id });
            }
            const keyword = v.match.trim(), type = v.type;
            if (type === 'between' && +v.high < +v.low) return 'The upper amount must be at least the lower amount.';
            const amount_condition = type === 'any' ? { type } : type === 'between' ? { type, min: +v.low, max: +v.high } : { type, value: +v.low };
            if (active(section).some(r => r !== rule && r.keyword.trim().toLowerCase() === keyword.toLowerCase() && Object.entries(amount_condition).every(([k,val]) => condition(r)[k] === val))) return 'This keyword and amount already have a rule.';
            return single(section, rule, { keyword, amount_condition, category_id });
          }, 'Save rule', rule && (() => single(section, rule, null)));
        if (!merchant) {
          const update = () => {
            for (const key of ['low','high']) {
              const node = form.elements[key];
              node.required = key === 'low' ? form.elements.type.value !== 'any' : form.elements.type.value === 'between';
              node.closest('.form-field').hidden = !node.required;
            }
          };
          form.elements.type.onchange = update;
          update();
        } else if (!rule) form.oninput = () => {
          const key = merchantKey(form.elements.match.value, choices.find(c => c.id === form.elements.category.value)?.transfer);
          form.querySelector('#merchant-match').textContent = key ? 'Matches merchant name “' + key + '” after bank details are removed.' : '';
        };
      }, 'Add rule');
  } else if (section === 'expenses') {
    const options = choices.filter(c => !c.transfer && !c.income);
    const selected = key => options.find(c => c.id === String(prefs[key]).toLowerCase())?.id || options.find(c => c.slug === 'personal')?.id || (!live && options[0]?.id);
    editor('Expense handling', '<p class="subtle">Choose household defaults for new payments. Your rules take priority.</p>' +
      (options.length ? select('Payments to people · Venmo, Zelle, Cash App', 'people', selected(keys.people), options) +
      select('Cash withdrawals · ATM', 'cash', selected(keys.cash), options) : '') +
      toggle('Count investments as spending', 'investments', prefs[keys.investments]), async v => {
        const edits = [];
        for (const key of ['people', 'cash']) if (v[key] && v[key] !== selected(keys[key])) edits.push(preference(keys[key], live ? v[key].toUpperCase() : v[key]));
        if (!!v.investments !== !!prefs[keys.investments]) edits.push(preference(keys.investments, !!v.investments));
        if (!edits.length) return 'These settings are already saved.';
        return { changes: { user_preferences: await Promise.all(edits) } };
      }).querySelectorAll('select').forEach(node => { if (!node.value) node.required = false; });
  } else if (section === 'trends') {
    const ids = new Set((prefs[keys.trends] || []).map(id => String(id).toLowerCase()));
    list('Trends exclusions', 'Hide a transaction from household Trends or show it again. It stays in Activity and Home.',
      rows.filter(tx => !tx.transfer && !tx.excluded).sort((a,b) => Number(b.trendExcluded) - Number(a.trendExcluded) || b.date.localeCompare(a.date)),
      tx => [tx.merchant, `${tx.date} · ${exactMoney(tx.cents)} · ${tx.trendExcluded ? 'Hidden' : 'Visible'}`],
      tx => editor(tx.trendExcluded ? 'Show in Trends?' : 'Hide from Trends?', `<p>${esc(tx.merchant)} · ${esc(tx.date)} · ${exactMoney(tx.cents)}</p>`, async () => {
        const next = new Set(ids);
        if (tx.trendExcluded) next.delete(tx.id.toLowerCase()); else next.add(tx.id.toLowerCase());
        return { changes: { user_preferences: [await preference(keys.trends, [...next].map(id => live ? id.toUpperCase() : id))] } };
      }, tx.trendExcluded ? 'Show in Trends' : 'Hide from Trends'));
  } else if (section === 'deleted') {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    list('Recently Deleted', 'Recover transactions during the 30-day recovery window. Permanent deletion affects the whole household.', store.transactions.filter(row => !(Date.parse(row.deleted_date) < cutoff)),
      ({ display: tx, deleted_date }) => [tx.merchant, `${tx.date} · ${exactMoney(tx.cents)} · Deleted ${deleted_date?.slice(0,10) || 'recently'}`], row => {
        const detail = `<p>${esc(row.display.merchant)} · ${esc(row.display.date)} · ${exactMoney(row.display.cents)}</p>`;
        const form = editor('Recover transaction', detail + '<button type="button" class="button danger" id="purge-setting">Delete forever…</button>',
          () => single('transactions', row, restoreData(row)), 'Restore transaction');
        form.querySelector('#purge-setting').onclick = () => editor('Delete forever?', detail + '<p class="note">This transaction will be permanently removed for everyone in your household. You can’t undo this.</p>',
          () => single('transactions', row, null, true), 'Delete forever');
      });
  }
}

function settings() {
  const live = state.liveData, profile = live?.profile;
  const name = live ? profile.user.display_name || 'Add your name' : sampleSettings.name;
  const initials = initialsFor(name);
  const badge = planBadge(live?.billing);
  const setting = (key, icon, label, detail) => settingsRow(icon, label, detail, `data-setting="${key}"`);
  const banks = live ? live.bankNames : ['First Horizon', 'Apex Card'];
  main.innerHTML = `<div class="settings-stack"><button class="card profile-card" data-action="manage-account"><span class="avatar" aria-hidden="true">${esc(initials)}</span><span><strong>${esc(name)}</strong><small>Account, plan, and household</small><span class="plan-badge">${icon(badge.glyph)}${badge.label}</span></span>${chevron}</button>
<div class="settings-columns"><div class="settings-column"><div class="section-label">PROFILE &amp; APPEARANCE</div><section class="card settings-card">${setting('profile', 'family', 'Profile name', 'Change the name your household sees')}${settingsRow(state.theme === 'light' ? 'moon' : 'sun', 'Appearance', `${state.theme === 'light' ? 'Light' : 'Dark'} · choose how Averlen looks in this browser`, 'data-theme-action')}</section>
<div class="section-label">HOUSEHOLD</div><section class="card settings-card">${settingsRow('family', 'Household', live ? `${profile.members.length} member${profile.members.length === 1 ? '' : 's'} · ${profile.household.is_owner ? profile.members.length > 1 ? 'see who’s in it or remove someone' : 'invite your partner' : 'see who’s in it or leave'}` : 'Sample account · solo household', 'data-action="household"')}</section>
<div class="section-label">MONEY &amp; DATA</div><section class="card settings-card">${settingsRow('bank', 'Connected banks', live?.banksToSignIn.some(bank => bank.canManage) ? `${esc(live.banksToSignIn.find(bank => bank.canManage).name)} needs you to sign in again` : live && live.banksUnavailable ? 'Balances couldn’t load right now · see or disconnect your banks' : live && !live.billing.hasAccess ? 'See or disconnect your banks' : banks.length ? `${banks.length} connected · ${esc(banks.slice(0, 2).join(', '))}${banks.length > 2 ? '…' : ''}` : 'No banks connected', 'data-action="banks-info"')}${setting('deleted', 'repeat', 'Recently Deleted', 'Restore a transaction or delete it forever')}${settingsRow('arrowOut', 'Export your data', 'Download a portable copy of your saved records', 'data-action="manage-account"')}${live ? '' : settingsRow('repeat', 'Reset sample changes', 'Restore the original transactions, accounts, and plans', 'data-action="reset-sample"')}</section>
<div class="section-label account-label">ACCOUNT &amp; PRIVACY</div><section class="card settings-card">${settingsRow('shield', 'Saved data & account', 'Review your plan and saved data', 'data-action="manage-account"')}${askChoiceListed() ? settingsRow('spark', 'AI questions', 'See whether they’re on, or turn them off', 'data-action="ai-questions"') : ''}${weeklyListed() ? settingsRow('calendar', 'Weekly email', 'Your week’s spending, sent on Wednesday mornings', 'data-action="weekly-email"') : ''}</section>
</div>
<div class="settings-column"><div class="section-label transaction-label">TRANSACTIONS</div><section class="card settings-card">
${setting('categories', 'activity', 'Categories', 'Add categories or edit their names and colors')}
${setting('merchant_rules', 'bank', 'Merchant rules', 'Assign a category to a merchant')}
${setting('transaction_rules', 'repeat', 'Transaction rules', 'Match keywords and amounts')}
${setting('expenses', 'settings', 'Expense handling', 'Payments to people, cash withdrawals, and investments')}
${setting('trends', 'trends', 'Trends exclusions', 'Hide or show transactions in Trends')}</section>
<div class="section-label">SUPPORT</div><section class="card settings-card">${settingsRow('doc', 'Privacy policy', 'See how Averlen handles your information', 'href="https://averlen.app/privacy.html" target="_blank" rel="noopener"')}${settingsRow('doc', 'Terms of service', 'Review the terms for using Averlen', 'href="https://averlen.app/terms.html" target="_blank" rel="noopener"')}${settingsRow('spark', 'Help & feedback', 'Share an idea or tell us what is not working', 'href="https://averlen.app/support.html" target="_blank" rel="noopener"')}${settingsRow('activity', live ? 'About web access' : 'About this preview', live ? 'What the website can and can’t do' : 'How the sample preview works', 'data-action="about"')}</section>
</div><div class="settings-end"><section class="card settings-card">${settingsRow('shield', 'Delete account', 'Review what will be permanently removed', 'data-action="delete-account"')}</section>
<button class="button sign-out" data-action="logout">Sign out</button><p class="settings-footer">${live ? 'Averlen for the web' : 'Averlen web preview · Sample data, resets on reload'}</p></div></div></div>`;
  updateSaveControls();
}
// Household: who is in it; for the owner, inviting a partner, removing them or
// cancelling an invite; for a partner, leaving. Read fresh from the server each
// time it opens. Joining and transferring ownership stay in the iPhone or iPad app.
async function showHousehold() {
  if (!state.liveData || !liveConnection) { openDialog('Household', '<p class="subtle">The sample account is a solo household. In your own account, this lists the people in your household.</p>'); return; }
  openDialog('Household', '<p class="subtle" role="status">Loading your household…</p>');
  const loading = dialog.querySelector('#dialog-body > p');
  let household;
  try { household = await liveConnection.household(); }
  catch (error) { if (loading.isConnected && dialog.open) openDialog('Household', `<p class="form-error" role="alert">${esc(liveMessage(error))}</p><div class="button-row"><button class="button" data-action="household">Try again</button></div>`); return; }
  if (!loading.isConnected || !dialog.open) return;
  const joined = value => { const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : `Joined ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`; };
  const memberRow = m => `<div class="definition household-member"><span><strong>${esc(m.name || m.email || 'Member')}${m.isYou ? ' (you)' : ''}</strong><small class="subtle">${[m.isOwner ? 'Owner' : 'Member', joined(m.joinedAt)].filter(Boolean).map(esc).join(' · ')}</small></span>${household.youOwn && !m.isYou ? `<button class="button danger small" data-remove-member="${esc(m.id)}">Remove</button>` : ''}</div>`;
  const expires = value => { const date = new Date(value); return Number.isNaN(date.getTime()) ? '' : ` · expires ${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`; };
  const inviteRow = i => `<div class="definition"><span><strong>${esc(i.email || 'Invite')}</strong><small class="subtle">Not used yet${esc(expires(i.expiresAt))}</small></span><button class="button small" data-cancel-invite="${esc(i.id)}">Cancel invite</button></div>`;
  const invites = household.youOwn ? household.invites : [];
  const full = household.members.length > 1, hasPlan = state.liveData.billing.hasAccess;
  const canInvite = household.youOwn && !full && !household.inviteCount && hasPlan;
  const note = !household.youOwn ? 'Only the owner can invite or remove people.'
    : full ? 'A household holds two people. To leave it yourself, transfer ownership in the iPhone or iPad app first.'
      : household.inviteCount ? 'To invite someone else, cancel this invite first.'
        : hasPlan ? 'You and your partner share banks, transactions and plans in one household.' : 'Inviting someone needs an active Averlen plan. Manage your plan in the iPhone or iPad app.';
  const action = canInvite ? '<div class="button-row"><button class="button primary" id="invite-partner">Invite your partner</button></div>'
    : !household.youOwn && full ? '<div class="button-row"><button class="button danger" id="leave-household">Leave household</button></div>' : '';
  openDialog('Household', `<p class="subtle">${esc(household.name || 'Your household')} · ${household.members.length} member${household.members.length === 1 ? '' : 's'}</p>${household.members.map(memberRow).join('')}${invites.length ? `<div class="section-label">PENDING INVITES</div>${invites.map(inviteRow).join('')}` : !household.youOwn && household.inviteCount ? `<p class="note">${household.inviteCount} invite${household.inviteCount === 1 ? '' : 's'} pending.</p>` : ''}<p class="note">${note}</p>${action}<p id="household-error" role="alert" class="form-error"></p>`);
  dialog.querySelector('#invite-partner')?.addEventListener('click', invitePartner);
  dialog.querySelector('#leave-household')?.addEventListener('click', () => confirmLeaveHousehold(household));
  dialog.querySelectorAll('[data-remove-member]').forEach(button => button.addEventListener('click', () => confirmRemoveMember(household.members.find(m => m.id === button.dataset.removeMember))));
  dialog.querySelectorAll('[data-cancel-invite]').forEach(button => button.addEventListener('click', async () => {
    button.disabled = true;
    const finish = showButtonProgress(button, 'Cancelling…');
    try { await liveConnection.cancelInvite(button.dataset.cancelInvite); if (!button.isConnected || !dialog.open) return; if (!savingChanges()) saveFeedback('saved', 'Invite cancelled.'); void showHousehold(); }
    catch (error) { button.disabled = false; finish(); const target = button.isConnected && document.querySelector('#household-error'); if (target) target.textContent = liveMessage(error); }
  }));
}
function invitePartner() {
  if (!savingChanges()) clearSaveNotice(); // an earlier "Invite cancelled" would read as this invite's
  openDialog('Invite your partner', `<p class="subtle">They’ll see your shared banks, transactions, balances and plans, including past ones, and you’ll see the banks they connect.</p><form id="invite-form"><div class="form-field"><label for="invite-email">Their email</label><input id="invite-email" type="email" autocomplete="off" maxlength="320" placeholder="name@example.com" required></div><p class="note">Use the email they sign in to Averlen with. The invite works for 7 days, and they accept it in the iPhone or iPad app.</p><p id="invite-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button primary">Send invite</button><button type="button" class="button" id="cancel-invite-form">Cancel</button></div></form>`);
  const form = dialog.querySelector('#invite-form');
  form.querySelector('#invite-email').focus();
  form.querySelector('#cancel-invite-form').addEventListener('click', () => { void showHousehold(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]'), cancel = form.querySelector('#cancel-invite-form'), field = form.querySelector('#invite-email'), close = document.querySelector('#close-dialog');
    button.disabled = true; cancel.disabled = true; field.disabled = true; close.disabled = true; dialog.dataset.busy = 'true';
    form.querySelector('#invite-error').textContent = '';
    const finish = showButtonProgress(button, 'Sending…');
    const unlock = () => { delete dialog.dataset.busy; close.disabled = false; };
    try {
      const invite = await liveConnection.invite(field.value);
      unlock();
      if (form.isConnected) showInviteLink(invite);
    } catch (error) {
      unlock();
      if (!form.isConnected) return;
      finish(); button.disabled = false; cancel.disabled = false; field.disabled = false;
      form.querySelector('#invite-error').textContent = liveMessage(error);
    }
  });
}
// The server gives out the link once, so it's only here until this closes.
function showInviteLink(invite) {
  openDialog(invite.emailed ? 'Invite sent' : 'Invite ready to share', `<p class="subtle" role="status">${invite.emailed ? `We emailed an invite to ${esc(invite.email)}. You can also share this link yourself.` : `The invite is ready, but the email to ${esc(invite.email)} couldn’t be sent. Copy this link and send it to them.`}</p><div class="form-field"><label for="invite-link">Invite link</label><div class="copy-row"><input id="invite-link" readonly value="${esc(invite.link)}"><button type="button" class="button primary" id="copy-invite">Copy link</button></div></div><p class="note">Only share it with your partner. This link won’t be shown again, but you can cancel the invite and send a new one.</p><div class="button-row"><button type="button" class="button" id="invite-done">Done</button></div>`);
  const field = dialog.querySelector('#invite-link'), copy = dialog.querySelector('#copy-invite');
  field.addEventListener('focus', () => field.select());
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(invite.link); copy.textContent = 'Copied'; announce('Invite link copied.'); }
    catch { field.focus(); field.select(); copy.textContent = 'Press copy on your keyboard'; }
  });
  dialog.querySelector('#invite-done').addEventListener('click', () => { void showHousehold(); });
}
function confirmLeaveHousehold(household) {
  const owner = household.members.find(m => m.isOwner), who = owner?.name || 'your partner';
  const usesPassword = liveConnection.provider() === 'password';
  openDialog('Leave this household?', `<p class="subtle">You’ll move to a new household of your own. The banks you connected and their transactions go with you.</p><ul class="plain-list"><li>You’ll stop seeing ${esc(who)}’s banks and transactions, and they’ll stop seeing yours.</li><li>Manual accounts, net worth history and category rules stay with ${esc(who)}.</li><li>If ${esc(who)} pays for Averlen, you’ll need your own plan.</li></ul><p class="note">If you made changes on your iPhone or iPad, open Averlen there first so they finish saving. To come back, you’ll need a new invite.</p><form id="leave-form">${usesPassword ? '<div class="form-field"><label for="confirm-password">Confirm your Averlen password</label><input id="confirm-password" type="password" autocomplete="current-password" required></div>' : '<p class="note">Apple will ask you to confirm your identity.</p>'}<p id="leave-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button danger">Leave household</button><button type="button" class="button" id="cancel-leave">Cancel</button></div></form>`);
  const form = dialog.querySelector('#leave-form');
  form.querySelector('#cancel-leave').addEventListener('click', () => { void showHousehold(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const field = form.querySelector('#confirm-password'), password = field?.value || ''; if (field) field.value = '';
    const button = form.querySelector('[type=submit]'), cancel = form.querySelector('#cancel-leave'), close = document.querySelector('#close-dialog');
    button.disabled = true; cancel.disabled = true; close.disabled = true; dialog.dataset.busy = 'true';
    form.querySelector('#leave-error').textContent = '';
    const finish = showButtonProgress(button, 'Leaving…');
    const unlock = () => { delete dialog.dataset.busy; close.disabled = false; };
    try {
      await liveConnection.leaveHousehold(password);
      unlock();
      // Reloading the records redraws the page (and closes this dialog), so
      // say it once the reload is done.
      openDialog('You left the household', '<p class="subtle" role="status">You’re in a household of your own now. Reloading your records…</p>');
      try { await liveConnection.refresh(); } catch { /* the page shows its own load error */ }
      if (state.phase === 'ready') openDialog('You left the household', '<p class="subtle">You’re in a household of your own now, with the banks you connected and their transactions.</p>');
      announce('You left the household.');
    } catch (error) {
      unlock();
      if (!form.isConnected) return;
      finish(); button.disabled = false; cancel.disabled = false;
      form.querySelector('#leave-error').textContent = liveMessage(error);
    }
  });
}
function confirmRemoveMember(member) {
  if (!member) return;
  const who = member.name || member.email || 'this person';
  const usesPassword = liveConnection.provider() === 'password';
  openDialog(`Remove ${who}?`, `<p class="subtle">${esc(who)} will be moved to a household of their own. They’ll stop seeing your shared banks, transactions and plans, and you’ll stop seeing anything they connected. You can invite them again later.</p><p class="note">Removing someone turns AI questions off for your household until you turn them on again.</p><form id="remove-member-form">${usesPassword ? '<div class="form-field"><label for="confirm-password">Confirm your Averlen password</label><input id="confirm-password" type="password" autocomplete="current-password" required></div>' : '<p class="note">Apple will ask you to confirm your identity.</p>'}<p id="remove-member-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button danger">Remove ${esc(who)}</button><button type="button" class="button" id="cancel-remove-member">Cancel</button></div></form>`);
  document.querySelector('#cancel-remove-member').addEventListener('click', () => { void showHousehold(); });
  document.querySelector('#remove-member-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget;
    const field = form.querySelector('#confirm-password'), password = field?.value || ''; if (field) field.value = '';
    const button = form.querySelector('[type=submit]'), cancel = form.querySelector('#cancel-remove-member'), close = document.querySelector('#close-dialog');
    button.disabled = true; cancel.disabled = true; close.disabled = true; dialog.dataset.busy = 'true';
    const finish = showButtonProgress(button, 'Removing member…');
    try {
      await liveConnection.removeMember(member.id, password);
      delete dialog.dataset.busy; close.disabled = false;
      // Reloading the records redraws the page (and closes this dialog), so
      // say it once the reload is done.
      openDialog('Removed', `<p class="subtle" role="status">${esc(who)} is no longer in your household. Reloading your records…</p>`);
      try { await liveConnection.refresh(); } catch { /* the page shows its own load error */ }
      if (state.phase === 'ready') openDialog('Removed', `<p class="subtle">${esc(who)} is no longer in your household.</p><p class="note">To use AI questions again, select Ask Averlen at the top of the page.</p>`);
      announce(`${who} was removed from your household.`);
    } catch (error) {
      finish();
      const target = document.querySelector('#remove-member-error'); if (target) target.textContent = liveMessage(error);
      button.disabled = false; cancel.disabled = false; close.disabled = false; delete dialog.dataset.busy;
    }
  });
}
// Connected banks: read fresh from the server each time it opens, so a bank
// whose balances couldn't load is still listed. Connecting a new bank stays in
// the iPhone or iPad app for now.
async function showBanks() {
  const live = state.liveData;
  if (!live || !liveConnection) { openDialog('Connected banks', '<p class="subtle">The sample connects to two fictional institutions, First Horizon and Apex Card. No real bank is connected in this preview.</p>'); return; }
  openDialog('Connected banks', '<p class="subtle" role="status">Loading your banks…</p>');
  const loading = dialog.querySelector('#dialog-body > p');
  let banks;
  try { banks = await liveConnection.banks(); }
  catch (error) { if (loading.isConnected && dialog.open) openDialog('Connected banks', `<p class="form-error" role="alert">${esc(liveMessage(error))}</p><div class="button-row"><button class="button" data-action="banks-info">Try again</button></div>`); return; }
  if (!loading.isConnected || !dialog.open) return;
  const accountName = account => `${esc(account.name)}${account.mask ? ` ••${esc(account.mask)}` : ''}`;
  // On and off accounts in one list, so each button knows its account.
  const switchable = [...live.bankAccounts.map(account => ({ ...account, off: false })), ...live.accountsOff.map(account => ({ ...account, off: true }))];
  const accountRow = (account, bank) => {
    const button = bank.canManage && live.canSwitchAccounts ? `<button class="button small" data-switch-account="${switchable.indexOf(account)}" aria-label="Turn ${account.off ? 'on' : 'off'} ${accountName(account)}">Turn ${account.off ? 'on' : 'off'}</button>` : '';
    return `<div class="definition bank-account"><span>${accountName(account)}<small class="subtle">${account.off ? 'Off · doesn’t count toward anything' : esc(bankGroup[account.type])}</small></span>${button}</div>`;
  };
  const toSignIn = new Set(live.banksToSignIn.map(bank => bank.id));
  const signInRow = (bank, index) => `<div class="definition"><span>${bank.canManage ? 'This bank needs you to sign in again.' : 'Your partner needs to sign in to this bank again.'}</span>${bank.canManage ? `<button class="button primary small" data-bank-sign-in="${index}" aria-label="Sign in to ${esc(bank.name)} again">Sign in again</button>` : ''}</div>`;
  const bankSection = (bank, index) => {
    const label = bank.canManage ? `<button class="button danger small" data-disconnect-bank="${index}" aria-label="Disconnect ${esc(bank.name)}">Disconnect</button>` : '<small class="subtle">Connected by your partner</small>';
    return `<div class="bank-heading"><h3 class="dialog-subhead">${esc(bank.name)}</h3>${label}</div>${toSignIn.has(bank.id) ? signInRow(bank, index) : ''}${switchable.filter(account => account.itemId === bank.id).map(account => accountRow(account, bank)).join('')}`;
  };
  const partners = banks.some(bank => !bank.canManage);
  openDialog('Connected banks', `${live.banksUnavailable && banks.length ? '<p class="preview-note">Bank balances couldn’t be loaded right now, so accounts aren’t listed. Your saved records are unaffected.</p>' : ''}${banks.length ? banks.map(bankSection).join('') : '<p class="subtle">No banks are connected to your household.</p>'}<p class="note">${partners ? 'Only the person who connected a bank can change it. ' : ''}To connect another bank, use the iPhone or iPad app.</p><p id="bank-error" role="alert" class="form-error"></p>`);
  dialog.querySelectorAll('[data-bank-sign-in]').forEach(button => button.addEventListener('click', () => { void signInToBank(banks[Number(button.dataset.bankSignIn)], button); }));
  dialog.querySelectorAll('[data-switch-account]').forEach(button => button.addEventListener('click', () => {
    const account = switchable[Number(button.dataset.switchAccount)];
    confirmSwitchAccount(banks.find(bank => bank.id === account.itemId), account);
  }));
  dialog.querySelectorAll('[data-disconnect-bank]').forEach(button => button.addEventListener('click', () => confirmDisconnectBank(banks[Number(button.dataset.disconnectBank)])));
}
// Plaid's window opens on top of the page, so our own dialog has to close
// first: while a dialog is open, nothing outside it can be used.
async function signInToBank(bank, button) {
  const close = document.querySelector('#close-dialog'), body = dialog.querySelector('#dialog-body');
  const buttons = [close, ...body.querySelectorAll('button')], live = state.liveData;
  buttons.forEach(item => { item.disabled = true; }); dialog.dataset.busy = 'true';
  body.querySelector('#bank-error').textContent = '';
  const finish = showButtonProgress(button, 'Opening…');
  const unlock = () => { close.disabled = false; delete dialog.dataset.busy; };
  try {
    const signedIn = await liveConnection.signInToBank(bank.id, { onOpen() { unlock(); dialog.close(); } });
    unlock();
    if (!signedIn) { if (live === state.liveData) void showBanks(); return; }
    openDialog('Signed in', `<p class="subtle" role="status">You’re signed in to ${esc(bank.name)} again. Reloading your records…</p>`);
    try { await liveConnection.refresh(); } catch { /* the page shows its own load error */ }
    if (state.phase === 'ready') openDialog('Signed in', `<p class="subtle">You’re signed in to ${esc(bank.name)} again.</p><p class="note">Transactions you missed can take up to a day to appear.</p>`);
    announce(`Signed in to ${bank.name} again.`);
  } catch (error) {
    unlock();
    // Signed out or switched account meanwhile: that page speaks for itself.
    if (live !== state.liveData) return;
    if (dialog.open && button.isConnected) { finish(); buttons.forEach(item => { item.disabled = false; }); }
    else await showBanks();
    const target = dialog.querySelector('#bank-error'); if (target) target.textContent = liveMessage(error);
  }
}
// For banks that share every account or none: leaves one account out of Averlen
// while the rest of the bank stays connected.
function confirmSwitchAccount(bank, account) {
  if (!bank || !account) return;
  const off = !account.off, name = `${account.name}${account.mask ? ` ••${account.mask}` : ''}`, done = off ? 'off' : 'on';
  const details = off ? `<p class="subtle">Its balance will stop counting in your net worth and plans, and new transactions from it won’t come in. This applies to your whole household. Your other ${esc(bank.name)} accounts stay as they are. If it’s part of your retirement plan or debt payoff, it’s left out there too.</p>
    <fieldset class="account-choice"><legend>What about transactions already in Averlen?</legend>
    <label><input type="radio" name="past" value="remove" required><span><strong>Remove them</strong><small>They stop counting in spending and trends. Notes and category changes on them are lost, even if you turn the account on again.</small></span></label>
    <label><input type="radio" name="past" value="keep" required><span><strong>Keep them</strong><small>Past spending and trends stay the same.</small></span></label></fieldset>
    <p class="note">Your bank still shares this account with Averlen’s bank provider, Plaid. To stop that, disconnect the whole bank. Net worth from earlier days and transactions you added from a file aren’t changed.</p>`
    : '<p class="subtle">Its balance will count again, and Averlen will add back the transactions your bank still has, up to about two years.</p>';
  openDialog(`Turn ${done} ${name}?`, `${details}<form id="switch-account-form"><p id="switch-account-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button ${off ? 'danger' : 'primary'}">Turn ${done}</button><button type="button" class="button" id="cancel-switch-account">Cancel</button></div></form>`);
  const form = document.querySelector('#switch-account-form'), choices = [...dialog.querySelectorAll('[name="past"]')];
  // The choices sit above the form's buttons but belong to it.
  choices.forEach(input => input.setAttribute('form', form.id));
  document.querySelector('#cancel-switch-account').addEventListener('click', () => { void showBanks(); });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('[type=submit]'), close = document.querySelector('#close-dialog'), live = state.liveData;
    if (button.disabled) return;
    const removeTransactions = choices.find(input => input.checked)?.value === 'remove';
    const controls = [button, close, form.querySelector('#cancel-switch-account'), ...choices];
    controls.forEach(control => { control.disabled = true; }); dialog.dataset.busy = 'true';
    form.querySelector('#switch-account-error').textContent = '';
    const finish = showButtonProgress(button, `Turning ${done}…`);
    try {
      const { count } = await liveConnection.switchAccount(bank.id, account.id, { off, removeTransactions });
      delete dialog.dataset.busy; close.disabled = false;
      const title = `Account turned ${done}`;
      openDialog(title, `<p class="subtle" role="status">${esc(name)} is ${done}. Reloading your records…</p>`);
      try { await liveConnection.refresh(); } catch { /* the page shows its own load error */ }
      const rows = count ? ` ${count.toLocaleString()} transaction${count === 1 ? ' was' : 's were'} ${off ? 'removed' : 'added back'}.` : '';
      if (state.phase === 'ready') openDialog(title, `<p class="subtle">${esc(name)} is ${done}${off ? ' and no longer counts toward your balances' : ' and counts again'}.${rows}</p><p class="note">${off ? 'You can turn it on again in Settings, under Connected banks. ' : ''}The iPhone or iPad app catches up the next time it syncs.</p>`);
      announce(`${name} was turned ${done}.`);
    } catch (error) {
      delete dialog.dataset.busy; close.disabled = false;
      // Signed out or switched account meanwhile: that page speaks for itself.
      if (!form.isConnected || live !== state.liveData) return;
      finish(); controls.forEach(control => { control.disabled = false; });
      form.querySelector('#switch-account-error').textContent = liveMessage(error);
    }
  });
}
function confirmDisconnectBank(bank) {
  if (!bank) return;
  openDialog(`Disconnect ${bank.name}?`, `<p class="subtle">Averlen will stop getting new transactions and balances from ${esc(bank.name)}. Transactions already saved will stay.</p><p class="note">Its accounts will no longer count in your net worth, and plans that use them may need updating. To connect it again, you’ll need the iPhone or iPad app.</p><form id="disconnect-bank-form"><p id="disconnect-bank-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button danger">Disconnect</button><button type="button" class="button" id="cancel-disconnect-bank">Cancel</button></div></form>`);
  document.querySelector('#cancel-disconnect-bank').addEventListener('click', () => { void showBanks(); });
  document.querySelector('#disconnect-bank-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget;
    const button = form.querySelector('[type=submit]'), cancel = form.querySelector('#cancel-disconnect-bank'), close = document.querySelector('#close-dialog');
    if (button.disabled) return;
    button.disabled = true; cancel.disabled = true; close.disabled = true; dialog.dataset.busy = 'true';
    form.querySelector('#disconnect-bank-error').textContent = '';
    const finish = showButtonProgress(button, 'Disconnecting…');
    try {
      await liveConnection.disconnectBank(bank.id);
      delete dialog.dataset.busy; close.disabled = false;
      // Reloading the records redraws the page (and closes this dialog), so
      // say it once the reload is done.
      openDialog('Bank disconnected', `<p class="subtle" role="status">${esc(bank.name)} is disconnected. Reloading your records…</p>`);
      try { await liveConnection.refresh(); } catch { /* the page shows its own load error */ }
      if (state.phase === 'ready') openDialog('Bank disconnected', `<p class="subtle">${esc(bank.name)} is disconnected. Its saved transactions are still in Averlen.</p>`);
      announce(`${bank.name} was disconnected.`);
    } catch (error) {
      delete dialog.dataset.busy; close.disabled = false;
      if (!form.isConnected) return;
      finish(); button.disabled = false; cancel.disabled = false;
      form.querySelector('#disconnect-bank-error').textContent = liveMessage(error);
    }
  });
}

function resetSample() {
  clearSaveNotice();
  samplePlans = { manual: [], dismissed: [] };
  subscriptionsCache.key = '';
  sampleSettings = freshSampleSettings();
  categories.splice(0, categories.length, ...originalCategories.map(c => ({ ...c })));
  rows.splice(0, rows.length, ...makeDemo(today));
  wealthAccounts.splice(0, wealthAccounts.length, ...sampleAccounts());
  Object.assign(state, samplePlanning()); state.query = ''; state.category = ''; state.type = '';
}
function authStory() {
  return `<section class="auth-story"><a href="#login" class="brand"><span class="averlen-mark" aria-hidden="true"></span><span>Averlen</span></a><div class="auth-story-copy"><span class="overline">A LITTLE CLARITY GOES A LONG WAY</span><h2>Your money.<br>In perspective.</h2><p>Understand today. Make room for tomorrow.<br>Your financial picture, all in one place.</p></div><div class="perspective-art" aria-hidden="true"><div class="perspective-orbit orbit-one"></div><div class="perspective-orbit orbit-two"></div><div class="perspective-orbit orbit-three"></div><div class="perspective-center"><span>THE BIGGER PICTURE</span><strong>Room to<br>move forward.</strong><svg viewBox="0 0 300 100"><path class="art-baseline" d="M0 84H300"/><path class="art-line" d="M0 80C30 80 30 58 58 61S95 75 120 49S145 66 175 34S212 50 240 24S270 24 300 5"/><circle cx="300" cy="5" r="5"/></svg><small>Spend with awareness. Plan with perspective.</small></div></div><div class="auth-story-footer"><span>${icon('activity')}Know your spending</span><span>${icon('wealth')}See your progress</span></div></section>`;
}
function login() {
  if (isLivePage) { liveLogin(); return; }
  main.innerHTML = `<div class="auth-shell">${authStory()}<section class="auth-form card"><span class="overline">YOUR AVERLEN ACCOUNT</span><h1>Welcome back.</h1><p class="subtle">A clearer view starts here.</p>${state.deletedPreview ? '<p class="success-note" role="status">Deletion preview complete. The sample session was cleared. No real account or bank connection was changed.</p>' : ''}<div class="preview-note">You’re exploring a sample. Choose “Explore sample account” below to take a look around.</div><button class="button apple-button" disabled>Continue with Apple</button><div class="auth-divider">or use email</div><label for="login-email">Email</label><input id="login-email" type="email" placeholder="you@example.com" disabled autocomplete="off"><label for="login-password">Password</label><input id="login-password" type="password" placeholder="Your password" disabled autocomplete="off"><div class="login-assistance"><button class="text-button" data-action="reset-password-info">Forgot password?</button></div><button class="button" disabled>Sign in</button><button class="button primary" data-action="start-demo">Explore sample account →</button><p class="note">Already use Averlen on iPhone or iPad? The live web version will use your existing account. No additional account is needed.</p><div class="auth-links"><a href="#account">Saved data & account</a><a href="https://averlen.app/support.html">Support</a><button class="text-button" data-theme-action>Appearance</button></div></section></div>`;
}
function account() {
  if (state.liveData) { liveAccount(); return; }
  if (isLivePage) {
    main.innerHTML = '<section class="card account-gate"><h2>Saved data & account</h2><p class="note">Sign in to view saved records, export your information, or delete your Averlen account. These controls remain available without an active plan.</p><div class="button-row"><a class="button primary" href="#login">Sign in to your account</a><a class="button" href="../preview/">Explore sample preview</a></div></section>'; return;
  }
  if (!state.session) {
    main.innerHTML = `<section class="card account-gate">${header('Saved data & account')}<p class="subtle">Sign in to view saved records, export your data, or delete your Averlen account. These options should remain available when a subscription expires.</p><p class="note">Live sign-in is not connected in this preview. Explore the sample account to try the account-management flow.</p><div class="button-row"><button class="button primary" data-action="start-demo-account">Explore sample account</button><a class="button" href="#login">Back to sign-in</a></div></section>`;
    return;
  }
  main.innerHTML = `<p class="intro">You’re in control of your account and saved information.</p><div class="grid"><section class="card">${header('Your account', 'Sample account · solo household')}<div class="definition"><span>Household role</span><strong>Owner · 1 member</strong></div><div class="definition"><span>Account access</span><strong>Preview only</strong></div><div class="button-row"><button class="button" data-action="export-sample">Export sample data</button><button class="button" data-action="logout">Sign out</button></div><p class="note">Viewing, exporting, and deleting an account remain accessible even without an active plan.</p></section><section class="card">${header('Subscription')}<p class="subtle">Subscriptions purchased through Apple are managed with Apple. Deleting an Averlen account does not cancel its App Store subscription.</p><div class="button-row"><a href="https://apps.apple.com/account/subscriptions" class="button" target="_blank" rel="noopener">Manage Apple subscription ↗</a></div></section><section class="card danger-zone full">${header('Delete account', 'This preview lets you explore the confirmation steps')}<p class="subtle">Real deletion must verify your identity, disconnect your bank connections, and remove your account’s data. A shared household owner must transfer ownership first so their partner’s account and data remain available.</p><div class="button-row"><button class="button danger" data-action="delete-account">Preview account deletion</button></div></section></div>`;
}
// Returns true when the calendar day changed since the last call. A person
// viewing the current month follows it into the new month; a person looking
// back at an older month stays there.
function refreshClock() {
  const now = new Date();
  const key = localDateKey(now);
  today = now;
  if (key === asOf) return false;
  const month = key.slice(0, 7);
  const followed = state.month === currentMonth;
  asOf = key;
  if (month !== currentMonth) {
    currentMonth = month;
    if (!months.includes(month)) { months.push(month); months.sort().reverse(); }
    if (followed) { state.month = month; state.trendAnchor = null; state.driver = null; }
    updateMonths();
  }
  return true;
}
function render() {
  refreshClock();
  const titles = { login: 'Sign in', home: 'Home', activity: 'Activity', trends: 'Trends', wealth: 'Wealth', settings: 'Settings', account: 'Your account' };
  document.querySelector('.layout').classList.toggle('auth-mode', state.route === 'login');
  document.querySelector('#page-title').textContent = titles[state.route];
  const descriptions = { home: 'Your month, in perspective.', activity: 'Every transaction. A clearer picture.', trends: 'See the patterns behind your spending.', wealth: 'Your progress today. Your possibilities tomorrow.', settings: 'Make Averlen feel like yours.', account: 'Your account, your data, your control.' };
  document.querySelector('#page-subtitle').textContent = ['account','settings'].includes(state.route) ? descriptions[state.route] : '';
  document.documentElement.dataset.page = state.route;
  document.title = `${titles[state.route]} · Averlen${isLivePage ? '' : ' web preview'}`;
  document.querySelector('#navigation').innerHTML = ['home', 'activity', 'trends', 'wealth'].map(key => `<a href="#${key}" ${state.route === key ? 'aria-current="page"' : ''}>${icon(key)}<span>${titles[key]}</span></a>`).join('');
  document.querySelector('#settings-link').innerHTML = `${icon('settings')}Settings`;
  if (state.route === 'settings') document.querySelector('#settings-link').setAttribute('aria-current', 'page');
  else document.querySelector('#settings-link').removeAttribute('aria-current');
  updateThemeControl();
  updateAskLauncher();
  document.querySelector('#account-settings').innerHTML = icon('settings');
  document.querySelector('#month').hidden = ['login', 'wealth', 'settings', 'account'].includes(state.route);
  if (isLivePage && ['loading', 'error'].includes(state.phase)) { liveStatus(); return; }
  if (state.liveData?.recordsUnavailable && ['home', 'activity', 'trends', 'wealth'].includes(state.route)) {
    main.innerHTML = '<section class="card account-gate"><h2>Your saved records could not be loaded</h2><p class="note">Your account controls are still available. Try reloading your records, or continue to account management.</p><div class="button-row"><button class="button primary" data-action="reload-live">Reload records</button><button class="button" data-action="manage-account">Manage account</button></div></section>'; return;
  }
  ({ login, home, activity, trends, wealth, settings, account }[state.route])();
  updateSaveControls();
}
function updateThemeControl() {
  const toggle = document.querySelector('#theme-toggle');
  if (!toggle) return;
  toggle.innerHTML = icon(state.theme === 'light' ? 'moon' : 'sun');
  toggle.setAttribute('aria-label', `Switch to ${state.theme === 'light' ? 'dark' : 'light'} appearance`);
}
function setTheme() {
  document.documentElement.dataset.theme = state.theme;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = state.theme === 'dark' ? '#101714' : '#f5f6f3';
  updateThemeControl();
  try { localStorage.setItem('averlen.theme', state.theme); } catch { /* per-browser convenience only */ }
}
function openDialog(title, body) {
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-body').innerHTML = body;
  if (!dialog.open) dialog.showModal();
  else document.querySelector('#close-dialog').focus();
  placeSaveNotice();
  updateSaveControls();
}
function openAbout() {
  if (isLivePage) { openDialog('Averlen on the web', '<p class="subtle">Your saved Averlen records are available here using your existing account. Manage categories, rules, and deleted transactions in Settings. You can also manage your AI sharing choice, ask questions where available, export records and request account deletion. In Settings you can disconnect a bank, or sign in to one again when it asks. Connecting new banks and entering transactions remain in the iPhone or iPad app.</p><p class="note">Account deletion and data export use the same server permissions as the app and require you to confirm your identity.</p>'); return; }
  openDialog('Averlen for the web', `<p class="subtle">Explore Home, Activity, Trends, Wealth, and account management using synthetic data. Sample changes reset on reload.</p><p class="note">Live sign-in, bank access, and actual account deletion are not connected. The login screen and deletion sequence demonstrate those flows without asking for real credentials.</p><div class="button-row">${state.session ? '<a href="#settings" class="button">Preview settings</a><a href="#account" class="button">Account management</a>' : '<button class="button primary" data-action="start-demo">Explore sample account</button>'}</div>`);
}

function formField(id, label, value, { min = 0, max = 1000000000, step = '.01', type = 'number' } = {}) {
  return `<div class="form-field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="${type}" value="${esc(value)}" min="${min}" max="${max}" step="${step}" required></div>`;
}
function showManualAccount(account = null) {
  const types = ['Cash', 'Investments', 'Credit Cards', 'Loans', 'Other Assets', 'Other Liabilities'];
  openDialog(account ? 'Edit manual account' : 'Add a manual account', `<p class="subtle">Add something that helps complete the sample picture.</p><form id="manual-account-form"><div class="form-field"><label for="manual-name">Account name</label><input id="manual-name" name="manual-name" maxlength="80" value="${esc(account?.name || '')}" placeholder="e.g. Home value" required></div><div class="form-grid"><div class="form-field"><label for="manual-type">Account type</label><select id="manual-type">${types.map(type => `<option ${type === account?.type ? 'selected' : ''}>${type}</option>`).join('')}</select></div>${formField('manual-balance', 'Balance ($)', (account?.cents || 0) / 100)}</div><p class="form-error" id="manual-error" role="alert"></p><div class="button-row"><button type="submit" class="button primary">${account ? 'Save sample account' : 'Add sample account'}</button>${account ? '<button type="button" class="button danger" id="remove-manual">Remove sample account</button>' : ''}</div></form><p class="note">Enter positive balances for assets and liabilities. These sample changes reset on reload and never sync to your real account.</p>`);
  document.querySelector('#manual-account-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = document.querySelector('#manual-name').value.trim(), cents = Math.round(Number(document.querySelector('#manual-balance').value) * 100), type = document.querySelector('#manual-type').value;
    if (!name || !Number.isSafeInteger(cents) || cents < 0 || cents > 100000000000) { document.querySelector('#manual-error').textContent = 'Enter a name and a valid nonnegative balance.'; return; }
    const next = { name, cents, type, asset: !['Credit Cards', 'Loans', 'Other Liabilities'].includes(type), manual: true, institution: 'Manual', mask: '' };
    if (account) Object.assign(account, next); else wealthAccounts.push({ id: `manual-${crypto.randomUUID()}`, ...next });
    dialog.close(); wealth(); announce('Sample account saved. Net worth updated.');
  });
  document.querySelector('#remove-manual')?.addEventListener('click', () => { wealthAccounts.splice(wealthAccounts.indexOf(account), 1); dialog.close(); wealth(); announce('Sample manual account removed.'); });
}
function showDeletion() {
  if (state.liveData) { liveAccountAction('delete'); return; }
  const policy = deletionPolicy({ owner: true, memberCount: 1, freshIdentity: false });
  if (policy.reason === 'transfer_ownership') { openDialog('Transfer ownership first', '<p class="subtle">A shared-household owner must transfer ownership to another member before deleting their own account. Their partner’s account and data must remain intact.</p>'); return; }
  openDialog('Delete your Averlen account?', `<p class="subtle">In the live service, deletion permanently removes your account and its data and disconnects your bank access. A partner’s account must remain intact. A small record of any AI question on/off choices is kept for two years, as the Privacy Policy explains.</p><div class="preview-note">This is a sample-only walkthrough. No real account, stored financial record, or bank connection will be deleted.</div><p class="note">Deleting your account does not cancel an App Store subscription. <a href="https://apps.apple.com/account/subscriptions" target="_blank" rel="noopener">Manage it with Apple</a> to stop future charges.</p><div class="button-row"><button class="button" id="cancel-deletion">Keep account</button><button class="button danger" id="reauth-preview">Continue deletion preview</button></div>`);
  document.querySelector('#cancel-deletion').addEventListener('click', () => dialog.close());
  document.querySelector('#reauth-preview').addEventListener('click', () => {
    openDialog('Confirm your identity', '<p class="subtle">A real deletion requires a fresh sign-in using your account’s password or Apple identity. This preview uses a sample confirmation without collecting credentials.</p><div class="button-row"><button class="button primary" id="confirm-sample-identity">Confirm sample identity</button><button class="button" id="cancel-identity">Cancel</button></div>');
    document.querySelector('#cancel-identity').addEventListener('click', () => dialog.close());
    document.querySelector('#confirm-sample-identity').addEventListener('click', () => {
      const verifiedPolicy = deletionPolicy({ owner: true, memberCount: 1, freshIdentity: true });
      if (!verifiedPolicy.allowed) return;
      openDialog('Final deletion preview', '<p class="subtle">Type DELETE to finish the walkthrough. Only this sample session will be reset.</p><label for="delete-confirmation" class="dialog-label">Type DELETE</label><input id="delete-confirmation" type="text" autocomplete="off" spellcheck="false"><div class="button-row"><button class="button danger" id="simulate-deletion" disabled>Simulate deletion</button><button class="button" id="cancel-final-deletion">Keep account</button></div>');
      document.querySelector('#cancel-final-deletion').addEventListener('click', () => dialog.close());
      document.querySelector('#delete-confirmation').addEventListener('input', event => { document.querySelector('#simulate-deletion').disabled = event.target.value !== 'DELETE'; });
      document.querySelector('#simulate-deletion').addEventListener('click', () => { resetSample(); state.session = false; state.deletedPreview = true; dialog.close(); navigate('login'); });
    });
  });
}
function exportSample() {
  if (state.liveData) { liveAccountAction('export'); return; }
  const content = JSON.stringify({ sample_data_only: true, transactions: rows, accounts: wealthAccounts }, null, 2);
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = 'averlen-sample-data.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); announce('Sample data exported.');
}
function navigate(destination) { if (dialog.open) dialog.close(); if (location.hash === `#${destination}`) route(); else location.hash = destination; }
// MARK: Monthly report (rules in report.js)
let monthlyReportCache = { key: '', report: null };
function monthlyReport(month) {
  const live = state.liveData;
  const key = [month, asOf, rows.length, rows.map(row => [row.category, +!!row.deleted, +!!row.excluded, +!!row.trendExcluded].join()).join(';')].join('|');
  if (monthlyReportCache.key === key && monthlyReportCache.liveData === live) return monthlyReportCache.report;
  const report = monthReport(rows, month, today, { plans: live ? live.plans?.recurring || {} : samplePlans,
    incomplete: Boolean(live?.banksUnavailable || live?.skippedTransactions || live?.recordsUnavailable),
    skipCategoryIds: categories.filter(c => c.id === 'utilities').map(c => c.id) });
  monthlyReportCache = { key, liveData: live, report };
  return report;
}
function reportHeadline({ month, spent, comparison, headline }) {
  const name = longMonth(month);
  if (!comparison) return { title: `${name}: ${money(spent)} spent`, why: 'There isn’t enough history yet to compare this month.' };
  const against = comparison.usual ? 'your usual month' : longMonth(comparison.prior);
  if (headline.direction === 'flat') return { title: `${name}: about the same as ${against}`, why: '' };
  const { purchase, categories: names, offset, direction } = headline;
  const elsewhere = offset ? `, partly offset by ${direction === 'more' ? 'lower' : 'higher'} spending elsewhere` : '';
  const why = purchase ? `${offset ? 'The biggest reason was' : 'Most of it was'} ${purchase.count === 1 ? `one ${money(purchase.cents)} charge` : `${money(purchase.cents)} across ${purchase.count} charges`} at ${purchase.merchant}${elsewhere}.`
    : names ? `${offset ? 'The biggest reason was' : 'Most of it was'} ${direction === 'more' ? 'higher' : 'lower'} spending on ${names.map(entry => entry === 'Uncategorized' ? 'uncategorized purchases' : entry).join(' and ')}${elsewhere}.`
    : 'It was spread across several categories.';
  return { title: `${name}: ${money(Math.abs(comparison.delta))} ${direction} than ${against}`, why };
}
const spelled = count => ['zero', 'one', 'two', 'three', 'four', 'five'][count] || String(count);
function reportFinding(item) {
  switch (item.kind) {
    case 'oneTime': return ['One-time', item.merchant, `${exactMoney(item.cents)}${item.count > 1 ? ` across ${item.count} charges` : ''} in ${item.categoryName}. Nothing this large there in ${item.fullLookback ? 'the six months before' : 'your earlier records'}.`];
    case 'creeping': return ['Creeping up', item.categoryName, `Above its earlier level ${spelled(item.months)} months in a row: ${money(item.cents)} this month${item.setAside ? ' without one-time purchases' : ''}, around ${money(item.before)} before.`];
    case 'price': return ['Price change', item.merchant, `Went ${item.cents > item.before ? 'up' : 'down'} from ${exactMoney(item.before)} to ${exactMoney(item.cents)}.`];
    case 'newSubscription': return ['New subscription', item.merchant, `${exactMoney(item.cents)} · ${item.cycle.label.toLowerCase()}, since ${dateLabel(item.since)}.`];
    case 'stopped': return ['No recent charge', item.merchant, `Last charged ${exactMoney(item.cents)} on ${dateLabel(item.last)}. It may have been cancelled.`];
    case 'duplicate': return ['Worth checking', item.merchant, `Two ${exactMoney(item.cents)} charges ${item.gap === 0 ? 'on the same day' : item.gap === 1 ? 'a day apart' : `${item.gap} days apart`}. They may be separate purchases.`];
    default: return ['First time here', item.merchant, `${exactMoney(item.cents)}${item.count > 1 ? ` across ${item.count} charges` : ''}. No earlier charges from this merchant in your records.`];
  }
}
function showMonthlyReport(month = reportMonth(state.month, today)) {
  const report = monthlyReport(month), name = longMonth(month);
  if (report.empty) { openDialog(`${monthLabel(month)} report`, empty(`No spending recorded in ${name}.`)); return; }
  const { title, why } = reportHeadline(report);
  const warning = report.incomplete ? `<p class="preview-note">Some records for ${name} may be missing, so this report may be incomplete.</p>` : '';
  const list = report.findings.map(item => {
    const [label, subject, detail] = reportFinding(item);
    const picture = item.kind === 'creeping' ? catIcon(catFor(item.category)) : merchantIcon(item.ids);
    return `<div class="coming-up-change"><button class="coming-up-change-open" data-report-finding="${esc(item.id)}" data-report-month="${month}">${picture}<span><span class="coming-up-change-title">${esc(label)}</span><strong>${esc(subject)}</strong><small>${esc(detail)}</small></span></button></div>`;
  }).join('');
  const quiet = report.incomplete ? 'Nothing stood out in the records we have.' : `Nothing unusual in ${name}.`;
  openDialog(`${monthLabel(month)} report`, `<div class="month-report">${warning}<div><h3>${esc(title)}</h3>${why ? `<p class="subtle">${esc(why)}</p>` : ''}</div>
    ${list || `<p class="month-report-quiet">${icon('check')}${esc(quiet)}</p>`}
    <button class="text-button" data-report-trends="${month}">See the full breakdown in Trends →</button></div>`);
}
function showReportFinding(month, id) {
  const item = monthlyReport(month).findings.find(finding => finding.id === id);
  if (!item) { showMonthlyReport(month); return; }
  const [label, subject] = reportFinding(item);
  const found = item.ids.map(txId => rows.find(row => row.id === txId)).filter(Boolean);
  if (item.kind !== 'creeping') found.sort((a, b) => b.date.localeCompare(a.date));
  openDialog(subject, `<button class="text-button" data-report-back="${month}">← ${longMonth(month)} report</button><p class="subtle">${esc(label)} · ${item.kind === 'creeping' ? `${longMonth(month)} transactions, largest first.` : 'The transactions behind this.'}</p><div class="transaction-list">${found.map(tx => txRow(tx)).join('')}</div>`);
}
function openReportInTrends(month) {
  const { comparison } = monthlyReport(month);
  Object.assign(state, { month, trendAnchor: null, driver: null, compareAverage: Boolean(comparison?.usual) });
  document.querySelector('#month').value = month;
  navigate('trends');
}
function monthlyReportCard() {
  const month = state.month === currentMonth ? reportCardMonth(today) : null;
  if (!month || !rows.some(row => row.date.startsWith(month))) return '';
  const report = monthlyReport(month);
  if (report.empty) return '';
  const { title } = reportHeadline(report), count = report.findings.length;
  const note = count ? `${count} ${count === 1 ? 'thing' : 'things'} stood out` : report.incomplete ? 'Some records may be missing' : 'Nothing unusual';
  return `<button class="card home-report" data-action="last-month-report"><span class="insight-icon">${icon('calendar')}</span><span><small>Your ${longMonth(month)} report</small><strong>${esc(title)}</strong><small>${note}</small></span><span class="chevron" aria-hidden="true">›</span></button>`;
}

// Transactions a bank sent and later took back. Averlen keeps them, because
// banks do this to real purchases too, and the person who connected the bank
// decides. Remove is an ordinary delete to Recently Deleted.
const withdrawnRows = () => state.withdrawn.ids.map(id => rows.find(row => row.id === id)).filter(Boolean);
function withdrawnCard() {
  const count = withdrawnRows().length;
  if (!count) return '';
  return `<button class="card home-report" data-action="withdrawn"><span class="insight-icon">${icon('alert')}</span><span><small>Withdrawn by your bank</small><strong>${count === 1 ? '1 transaction to check' : `${count} transactions to check`}</strong><small>Still counted in your totals until you decide</small></span><span class="chevron" aria-hidden="true">›</span></button>`;
}
function withdrawnHtml() {
  const list = withdrawnRows();
  if (!list.length) return '<p>Nothing left to check.</p>';
  const editable = canEditPlan();
  return `<p>Your bank sent these to Averlen, then took them back. That can happen to real purchases, so they still count in your totals. Compare them with your bank’s own app.</p>
    <p class="note">${editable ? 'Removed transactions stay in Recently Deleted, in Settings, for 30 days.' : 'An active plan is needed to keep or remove these. Manage or restore your plan in the iPhone or iPad app.'}</p>
    ${list.map(tx => `<div class="withdrawn-row">${catIcon(catFor(tx.category), tx.logo)}<span><span class="merchant">${esc(tx.merchant)}</span><small>${fullDate(tx.date)} · ${esc(catFor(tx.category).name)}</small></span><strong>${tx.income ? '+' : ''}${exactMoney(tx.cents)}</strong>
      ${editable ? `<span class="withdrawn-actions"><button class="button small" data-withdrawn-keep="${esc(tx.id)}" aria-label="Keep ${esc(tx.merchant)}, ${exactMoney(tx.cents)}">Keep</button><button class="button small" data-withdrawn-remove="${esc(tx.id)}" aria-label="Remove ${esc(tx.merchant)}, ${exactMoney(tx.cents)}">Remove</button></span>` : ''}</div>`).join('')}`;
}
function showWithdrawn() {
  openDialog('Withdrawn by your bank', `<div id="withdrawn-list" tabindex="-1">${withdrawnHtml()}</div>`);
  void loadWithdrawn(); // another device may have decided meanwhile
}
function redrawWithdrawn() {
  const body = dialog.open && dialog.querySelector('#withdrawn-list');
  if (body) {
    const focused = body.contains(document.activeElement) || document.activeElement === document.body;
    body.innerHTML = withdrawnHtml();
    if (focused) (body.querySelector('button') || body).focus({ preventScroll: true });
  }
  updateSaveControls();
}
function setWithdrawn(ids) {
  if (ids.join() === state.withdrawn.ids.join()) return;
  state.withdrawn.ids = ids;
  redrawWithdrawn();
  if (state.route === 'home') home();
}
// Each read or change takes a new number, so an older reply never wins.
async function loadWithdrawn() {
  const w = state.withdrawn;
  if (!isLivePage || !state.liveData || !liveConnection?.withdrawn) return;
  const seq = ++w.seq;
  try {
    const ids = await liveConnection.withdrawn();
    if (state.withdrawn === w && w.seq === seq) setWithdrawn(ids);
  } catch { /* the card is only a reminder, and the next visit reads it again */ }
}
async function decideWithdrawn(id, keep) {
  const live = state.liveData, w = state.withdrawn, tx = rows.find(row => row.id === id);
  if (!live || !tx || savingChanges() || !canEditPlan()) return;
  w.seq += 1;
  saveFeedback('saving', `${keep ? 'Keeping' : 'Removing'} ${tx.merchant}…`);
  const kept = ids => { saveFeedback('saved', `Kept ${tx.merchant}.`); setWithdrawn(ids); };
  try {
    if (keep) {
      const ids = await liveConnection.withdrawn(id);
      if (state.liveData === live) kept(ids);
      return;
    }
    await liveConnection.saveSettings(live, { changes: { transactions: [await change('transactions', live.savedRows.get(id), null)] } });
    if (state.liveData !== live) return;
    refreshEditedRecords(live, 'deleted');
    saveFeedback('saved', `Removed ${tx.merchant}. It’s in Recently Deleted for 30 days.`);
    setWithdrawn(w.ids.filter(other => other !== id));
  } catch (error) {
    // The reply may have been lost after the save, so read what was saved.
    const ids = keep ? await liveConnection.withdrawn().catch(() => null) : null;
    if (state.liveData !== live) return;
    if (ids && !ids.includes(id)) kept(ids);
    else saveFeedback('error', error.code === 'REQUEST_BUSY' ? liveMessage(error) :
      ids ? `Couldn’t keep ${tx.merchant}. Please try again.` : `Couldn’t confirm your choice for ${tx.merchant}. Reload to check what was saved.`);
  }
}

function clearLiveRecords() {
  clearSaveNotice();
  Object.assign(state, resetDashboard());
  comingUpCache = { key: '', report: null };
  monthlyReportCache = { key: '', report: null };
  subscriptionsCache = { key: '', items: [] };
  dismissedChanges.clear(); clearMerchantMatches();
  trendLineObserver?.disconnect(); trendLineObserver = null;
  state.comingUpTab = 'upcoming';
  clearTimeout(conversationTimer);
  state.ask = freshAsk();
  state.weekly = freshWeekly();
  state.withdrawn = freshWithdrawn();
  main.replaceChildren();
  announce('');
  document.querySelector('#dialog-title').textContent = '';
  document.querySelector('.profile strong').textContent = 'Averlen';
  document.querySelector('.profile small').textContent = 'Your account';
  document.querySelector('.profile .avatar').textContent = 'A';
  document.querySelector('#month').replaceChildren();
  rows.length = 0; categories.length = 0; wealthAccounts.length = 0; wealthHistory.length = 0; months.length = 0;
  state.liveData = null; state.session = false; state.query = ''; state.category = ''; state.type = '';
  Object.assign(state, samplePlanning());
  if (dialog.open) dialog.close();
  document.querySelector('#dialog-body').replaceChildren();
}
function updateMonths() {
  document.querySelector('#month').innerHTML = months.map(month => `<option value="${month}">${monthLabel(month)}</option>`).join('');
  document.querySelector('#month').value = state.month;
}
export function attachLiveConnection(configuration, factory, message) {
  liveConfiguration = configuration; liveMessage = message;
  clearLiveRecords();
  if (configuration.enabled && factory) {
    liveConnection = factory(event => {
      const endingSession = state.session || ['loading', 'error'].includes(state.phase);
      clearLiveRecords(); state.phase = event.phase; state.liveError = event.error || null;
      if (event.phase === 'deleted') state.liveDeleted = true;
      if (event.phase === 'deletion-unconfirmed') state.liveDeleted = 'unconfirmed';
      if (event.phase === 'ready') {
        const data = event.data;
        state.liveData = data; state.session = true;
        rows.push(...data.transactions); categories.push(...data.categories); wealthAccounts.push(...data.accounts); wealthHistory.push(...data.history);
        months.push(...new Set([currentMonth, ...rows.map(row => row.date.slice(0, 7))])); months.sort().reverse();
        if (!months.includes(state.month)) state.month = months[0];
        document.querySelector('.profile strong').textContent = data.profile.user.display_name || 'Your Averlen account';
        document.querySelector('.profile .avatar').textContent = initialsFor(data.profile.user.display_name);
        document.querySelector('.profile small').textContent = data.profile.household.name || 'Household';
        // Read the AI choice once signed in, so Settings can offer turning it
        // off even when the question box isn't shown.
        queueMicrotask(() => { if (state.ask.consent === 'unknown') void loadAskConsent({ quiet: true }); if (!state.weekly.seq) void loadWeekly(); void loadWithdrawn(); });
      }
      updateMonths();
      document.querySelector('.preview-banner>span').textContent = state.session ? 'Saved records · Web access' : 'Averlen for the web';
      // Render the login form once. A queued hashchange could otherwise
      // replace it after the user has already started typing.
      if (['deleted', 'deletion-unconfirmed'].includes(event.phase) || (event.phase === 'signed-out' && endingSession)) {
        history.replaceState(null, '', '#login');
      }
      if (state.session && ['', '#login'].includes(location.hash)) history.replaceState(null, '', '#home');
      route(true);
    });
  }
  render();
}
function liveStatus() {
  if (state.phase === 'loading') {
    main.innerHTML = '<section class="loading-state" role="status"><span class="averlen-mark" aria-hidden="true"></span><span class="spinner" aria-hidden="true"></span><h2>Opening your Averlen account…</h2><p class="subtle">Loading your saved records and balances.</p></section>';
    return;
  }
  // Turning AI questions off works even when the records can't be read.
  const askOff = liveConfiguration?.questionsEnabled && liveConnection?.setAskConsent && state.phase === 'error'
    ? '<div class="ask-footer"><button type="button" class="ask-turn-off" data-action="ask-off-anyway">Turn off AI questions</button><p class="note" id="ask-off-anyway" role="status" aria-live="polite"></p></div>' : '';
  main.innerHTML = `<section class="card account-gate"><h2>We couldn’t open your saved records</h2><p class="note">${esc(liveMessage(state.liveError))}</p><div class="button-row"><button class="button primary" data-action="reload-live">Try again</button><button class="button" data-action="logout">Sign out</button></div>${askOff}</section>`;
}
async function turnOffAskAnyway() {
  const status = document.querySelector('#ask-off-anyway');
  if (!status || status.dataset.busy === 'true') return;
  status.dataset.busy = 'true'; status.textContent = 'Saving your choice…';
  try { await liveConnection.setAskConsent(false); status.textContent = 'AI questions are off for you.'; }
  catch (error) { status.textContent = error.code === 'AI_QUESTIONS_OFF' ? 'AI questions aren’t available, so nothing is sent.' : liveMessage(error); }
  finally { status.dataset.busy = 'false'; }
}
const appStoreURL = 'https://apps.apple.com/us/app/averlen/id6792603482';
// First thing a new visitor reads: the website can't create accounts.
function webNotice() {
  return `<section class="web-notice" aria-labelledby="web-notice-title"><strong id="web-notice-title">Averlen is an iPhone and iPad app.</strong><p>Existing members can review records and manage settings here. You can also manage your AI sharing choice, ask questions where available, export your data and delete your account. Transaction entry, bank connections, and subscriptions happen in the app.</p><p><strong>New here?</strong> Create your account in the iPhone or iPad app. Available on the U.S. App Store.</p><div class="web-notice-actions"><a class="button primary" href="${appStoreURL}" target="_blank" rel="noopener">Download the app ↗</a><a class="button" href="../preview/">Explore sample preview</a></div></section>`;
}
function liveLogin() {
  const available = Boolean(liveConfiguration?.enabled && liveConnection);
  const appleAvailable = available && liveConfiguration.appleEnabled;
  main.innerHTML = `<div class="auth-shell">${authStory()}<section class="auth-form card">${webNotice()}<span class="overline">YOUR AVERLEN ACCOUNT</span><h1>Welcome back.</h1><p class="subtle">Members can sign in to view their saved records.</p>${state.liveDeleted ? `<p class="success-note" role="status">${state.liveDeleted === 'unconfirmed' ? 'We could not confirm whether deletion finished. Your session was cleared. Sign in again to check, or contact support. The website will not retry deletion automatically.' : 'Your account was deleted. Bank disconnection and remaining provider cleanup are being processed.'}</p>` : ''}${!liveConfiguration ? '<div class="preview-note" role="status">Loading sign-in…</div>' : !available ? '<div class="preview-note">Web sign-in isn’t available here right now. The sample preview still works, and the iPhone or iPad app has your full account.</div>' : ''}<button class="button apple-button" id="apple-signin" ${appleAvailable ? '' : 'disabled'}>Continue with Apple</button>${!appleAvailable && available ? '<p class="note">Apple web sign-in is still being configured. Use the iPhone or iPad app if your account uses Apple.</p>' : ''}<div class="auth-divider">or use email</div><form id="live-login-form"><div class="form-field"><label for="live-email">Email</label><input id="live-email" type="email" autocomplete="username" required ${available ? '' : 'disabled'}></div><div class="form-field"><label for="live-password">Password</label><input id="live-password" type="password" autocomplete="current-password" required ${available ? '' : 'disabled'}></div><p id="login-error" class="form-error" role="alert"></p><button type="submit" class="button primary" ${available ? '' : 'disabled'}>Sign in</button><button type="button" class="text-button" id="live-reset-password" ${available ? '' : 'disabled'}>Forgot password?</button></form><p class="note">Already a member? Use your original sign-in method. The website will not create or link accounts automatically.</p><div class="auth-links"><a href="#account">Saved data & account</a><a href="https://averlen.app/support.html">Support</a><button class="text-button" data-theme-action>Appearance</button></div></section></div>`;
  document.querySelector('#live-login-form').addEventListener('submit', async event => {
    event.preventDefault(); if (!available) return;
    const form = event.currentTarget, email = form.querySelector('#live-email').value.trim(), passwordField = form.querySelector('#live-password');
    const password = passwordField.value; passwordField.value = ''; const button = form.querySelector('[type=submit]'); button.disabled = true;
    try { state.liveDeleted = false; await liveConnection.signIn(email, password); }
    catch (error) { if (form.isConnected) form.querySelector('#login-error').textContent = liveMessage(error); }
    finally { button.disabled = false; }
  });
  document.querySelector('#apple-signin').addEventListener('click', async event => {
    if (!appleAvailable) return; const button = event.currentTarget; button.disabled = true;
    try { state.liveDeleted = false; await liveConnection.signInApple(); } catch (error) { const target = document.querySelector('#login-error'); if (target) target.textContent = liveMessage(error); } finally { button.disabled = false; }
  });
  document.querySelector('#live-reset-password').addEventListener('click', async () => {
    const email = document.querySelector('#live-email'); if (!email.reportValidity() || !email.value) { email.focus(); return; }
    try { await liveConnection.resetPassword(email.value.trim()); const target = document.querySelector('#login-error'); if (target) target.textContent = 'If a password account exists for that email, a reset link will be sent.'; }
    catch (error) { const target = document.querySelector('#login-error'); if (target) target.textContent = liveMessage(error); }
  });
}
function liveAccount() {
  const data = state.liveData, profile = data.profile;
  const blocked = profile.household.is_owner && profile.members.length > 1;
  main.innerHTML = `<p class="intro">Manage your Averlen account and saved records.</p><div class="grid"><section class="card">${header('Your account')}<div class="definition"><span>Name</span><strong>${esc(profile.user.display_name || 'Your account')}</strong></div><div class="definition"><span>Email</span><strong class="account-email">${esc(profile.user.email || 'Apple account')}</strong></div><div class="definition"><span>Household</span><strong>${esc(profile.household.name || 'Your household')}</strong></div><div class="definition"><span>Role</span><strong>${profile.household.is_owner ? 'Owner' : 'Member'} · ${profile.members.length} member${profile.members.length === 1 ? '' : 's'}</strong></div><div class="button-row"><button class="button" data-action="export-sample">Export my data</button><button class="button" data-action="logout">Sign out</button></div></section><section class="card">${header('Plan & access')}<p class="subtle">${data.billing.hasAccess ? 'Your household currently has access through its Averlen plan.' : 'An active plan was not confirmed. Your saved records, export, and account deletion remain available.'}</p><p class="note">Manage or restore purchases in the iPhone or iPad app. Deleting your account does not cancel an App Store subscription.</p><div class="button-row"><a class="button" href="https://apps.apple.com/account/subscriptions" target="_blank" rel="noopener">Manage Apple subscription ↗</a></div></section><section class="card danger-zone full">${header('Delete account')}<p class="subtle">${blocked ? 'You own a shared household. Transfer ownership to your partner in the iPhone or iPad app before deleting your account. Their account and data must stay available.' : 'Your account and its Averlen data will be permanently deleted. Your identity must be confirmed first. Bank disconnection is queued by the server as part of deletion. A small record of AI question choices can remain (no questions, answers or amounts), including your ID in another member’s record even if you never chose. Each is normally removed two years after the choice, as the Privacy Policy explains.'}</p><div class="button-row"><button class="button danger" data-action="delete-account" ${blocked ? 'disabled' : ''}>${blocked ? 'Transfer ownership first' : 'Delete my account'}</button></div></section></div>`;
}
async function liveSignOut() {
  try { await liveConnection?.signOut(); }
  catch (error) { state.phase = 'error'; state.liveError = { code: error.code }; render(); }
}
function liveAccountAction(kind) {
  const profile = state.liveData?.profile; if (!profile || !liveConnection) return;
  if (kind === 'delete' && profile.household.is_owner && profile.members.length > 1) { openDialog('Transfer ownership first', '<p class="subtle">Transfer household ownership in the iPhone or iPad app before deleting your account.</p>'); return; }
  const usesPassword = liveConnection.provider() === 'password';
  openDialog(kind === 'delete' ? 'Permanently delete your account?' : 'Export your account data', `<p class="subtle">${esc(profile.user.email || profile.user.display_name || 'Your Averlen account')}</p><p class="note">${kind === 'delete' ? 'This permanently removes your Averlen account and its data. Bank access is disconnected through server cleanup. Your partner’s account must remain available. A small record of AI question choices can remain (no questions, answers or amounts), including your ID in another member’s record even if you never chose. Each is normally removed two years after the choice, as the <a href="https://averlen.app/privacy.html" target="_blank" rel="noopener">Privacy Policy</a> explains. Deleting does not cancel an App Store subscription.' : 'Download your server-filtered records. Shared-household access does not include your partner’s private history.'}</p><form id="live-account-action">${usesPassword ? '<div class="form-field"><label for="confirm-password">Confirm your Averlen password</label><input id="confirm-password" type="password" autocomplete="current-password" required></div>' : '<p class="note">Apple will ask you to confirm your identity.</p>'}${kind === 'delete' ? '<div class="form-field"><label for="confirm-delete">Type DELETE to confirm</label><input id="confirm-delete" autocomplete="off" spellcheck="false" required pattern="DELETE"></div>' : ''}<p id="account-action-error" role="alert" class="form-error"></p><div class="button-row"><button type="submit" class="button ${kind === 'delete' ? 'danger' : 'primary'}">${kind === 'delete' ? 'Delete my account permanently' : 'Confirm and export'}</button><button type="button" class="button" id="cancel-live-action">Cancel</button></div></form>`);
  document.querySelector('#cancel-live-action').addEventListener('click', () => dialog.close());
  document.querySelector('#live-account-action').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget;
    if (kind === 'delete' && form.querySelector('#confirm-delete').value !== 'DELETE') return;
    const field = form.querySelector('#confirm-password'), password = field?.value || ''; if (field) field.value = '';
    const button = form.querySelector('[type=submit]'), cancel = form.querySelector('#cancel-live-action'), close = document.querySelector('#close-dialog');
    button.disabled = true; cancel.disabled = true; close.disabled = true; dialog.dataset.busy = 'true';
    const finish = showButtonProgress(button, kind === 'delete' ? 'Deleting account…' : 'Preparing export…');
    try {
      if (kind === 'delete') await liveConnection.deleteAccount(password);
      else { const data = await liveConnection.exportData(password); downloadJson(data, 'averlen-account-data.json'); dialog.close();
        if (!savingChanges()) saveFeedback('saved', 'Export ready. Check your downloads.'); }
    } catch (error) { const target = document.querySelector('#account-action-error'); if (target) target.textContent = liveMessage(error); }
    finally { finish(); button.disabled = false; cancel.disabled = false; close.disabled = false; delete dialog.dataset.busy; }
  });
}
function downloadJson(data, filename) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
document.querySelector('#month').innerHTML = months.map(month => `<option value="${month}">${monthLabel(month)}</option>`).join('');
document.querySelector('#month').value = state.month;
// Redraw when someone returns to a tab left open overnight.
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && refreshClock() && state.route !== 'login') render(); });
// The question allowance resets on UTC time, which needn't be a local date change.
// Back on the tab: unlock a passed reset, and check the choice again (a
// partner may have turned AI questions on or off meanwhile).
const recheckAsk = () => {
  if (document.visibilityState !== 'visible') return;
  if (['waiting', 'on', 'needed', 'off'].includes(state.ask.consent)) void loadAskConsent({ quiet: true });
  if (state.ask.capped) redrawAsk();
};
document.addEventListener('visibilitychange', recheckAsk);
window.addEventListener('focus', recheckAsk);
// A tab left in front also checks once a minute, so waiting turns into on (or
// on into off) without a click.
setInterval(() => {
  if (document.visibilityState === 'visible' && !state.ask.busy && ['waiting', 'on'].includes(state.ask.consent)) void loadAskConsent({ quiet: true });
}, 60_000);
document.querySelector('#month').addEventListener('change', event => { state.month = event.target.value; state.trendAnchor = null; state.driver = null; render(); announce(`Showing ${monthLabel(state.month)}.`); });
document.querySelector('#about-preview').addEventListener('click', openAbout);
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('cancel', event => { if (dialog.dataset.busy === 'true') event.preventDefault(); });
dialog.addEventListener('close', () => {
  placeSaveNotice();
  if (!dialog.open) dialog.querySelector('#ask-card')?.remove();
  dialog.querySelectorAll('input[type=password]').forEach(input => { input.value = ''; });
});
document.addEventListener('click', event => {
  const setting = event.target.closest('[data-setting]')?.dataset.setting;
  if (setting) { editSettings(setting); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action) {
    const actions = {
      'start-demo': () => { state.session = true; state.deletedPreview = false; const destination = state.pendingRoute || 'home'; state.pendingRoute = null; navigate(destination); },
      'start-demo-account': () => { state.session = true; state.deletedPreview = false; navigate('account'); },
      'manage-account': () => navigate('account'),
      'reload-live': () => { void liveConnection?.refresh(); },
      'ask-open': openAsk,
      'ai-questions': openAiChoice,
      'weekly-email': openWeekly, 'weekly-on': () => { void saveWeekly(true); }, 'weekly-off': () => { void saveWeekly(false); }, 'weekly-retry': () => { void loadWeekly(); }, 'reload-page': () => location.reload(),
      'ask-off-anyway': () => { void turnOffAskAnyway(); },
      'open-settings': () => navigate('settings'),
      withdrawn: showWithdrawn,
      logout: () => { if (isLivePage) { void liveSignOut(); return; } resetSample(); state.session = false; state.pendingRoute = null; state.deletedPreview = false; location.href = '../'; },
      'reset-sample': () => { if (isLivePage) { void liveConnection?.refresh(); return; } resetSample(); render(); announce('Sample changes reset.'); },
      'monthly-report': () => showMonthlyReport(), 'last-month-report': () => showMonthlyReport(reportCardMonth(today) || undefined), 'coming-up': () => showComingUp('upcoming'), subscriptions: showSubscriptions,
      'living-stage': () => setStage(true), 'planning-stage': () => setStage(false), 'income-edit': editIncome,
      retirement: showRetirement, debt: showDebt, ownership: showOwnership,
      household: () => { void showHousehold(); },
      about: openAbout, 'banks-info': () => { void showBanks(); },
      'add-account': () => showManualAccount(), 'delete-account': showDeletion, 'export-sample': exportSample,
      'reset-password-info': () => openDialog('Reset your password', '<p class="subtle">The live website will send a reset link to the email on your Averlen account. Email delivery is not connected in this preview, and no message has been sent.</p>'),
    };
    actions[action]?.();
  }
  const edit = event.target.closest('[data-plan-edit],[data-plan-tx]');
  if (edit) { editPlan(edit.dataset.planEdit || edit.dataset.planTx, edit.hasAttribute('data-plan-tx')); return; }
  const subscription = event.target.closest('[data-subscription]');
  if (subscription) {
    const plan = subscriptionReport().items.find(p => p.id === subscription.dataset.subscription);
    if (!plan) return;
    Object.assign(state, { visit: { source: 'home', planIDs: new Set(plan.ids) }, allDates: true, query: '', category: '', type: '' });
    navigate('activity');
    return;
  }
  const cashFlow = event.target.closest('[data-ask-cash-flow]');
  if (cashFlow || event.target.closest('[data-ask-edit]')) {
    expireConversation();
    const a = state.ask;
    if (askLocked(a) || a.draft) return;
    if (cashFlow ? a.nextStep !== 'cash_flow' : !a.editQuestion || !a.context) return;
    // Fill the normal composer. Only the user's next Ask sends a question.
    a.draft = cashFlow ? 'How much did I have left after expenses last month?' : a.editQuestion;
    a.focus = 'input';
    touchConversation(a);
    redrawAsk();
    document.querySelector('#ask-input')?.scrollIntoView({block:'nearest'});
    return;
  }
  if (event.target.closest('[data-ask-clear]')) {
    forgetConversation(state.ask);
    Object.assign(state.ask, { error: '', stopped: '', focus: 'input' });
    redrawAsk(); return;
  }
  const askExample = event.target.closest('[data-ask-example]');
  if (askExample) { state.ask.draft = askExample.dataset.askExample; void submitQuestion(); return; }
  const askConsent = event.target.closest('[data-ask-consent]');
  if (askConsent) {
    const choice = askConsent.dataset.askConsent;
    if (choice === 'yes') {
      if (dialog.open && state.ask.consent === 'needed' && dialog.querySelector('.ask-agree input:enabled:checked')) void chooseAskConsent(true);
    }
    else if (choice === 'off') void chooseAskConsent(false);
    // Not now hides the notice for this tab; nothing is saved or sent.
    else if (choice === 'no') { setNotNow(true); Object.assign(state.ask, { consent: 'off', error: '', focus: 'off' }); redrawAsk(); }
    else if (choice === 'show') { setNotNow(false); Object.assign(state.ask, { consent: 'needed', error: '', focus: 'notice' }); redrawAsk(); }
    else if (choice === 'refresh') { state.ask.error = ''; void loadAskConsent(); }
    else if (choice === 'reload') location.reload();
    return;
  }
  const finding = event.target.closest('[data-report-finding]');
  if (finding) { showReportFinding(finding.dataset.reportMonth, finding.dataset.reportFinding); return; }
  const reportBack = event.target.closest('[data-report-back]');
  if (reportBack) { showMonthlyReport(reportBack.dataset.reportBack); return; }
  const reportTrends = event.target.closest('[data-report-trends]');
  if (reportTrends) { openReportInTrends(reportTrends.dataset.reportTrends); return; }
  const comingUpTab = event.target.closest('[data-coming-up-tab]');
  if (comingUpTab) { showComingUp(comingUpTab.dataset.comingUpTab); return; }
  const comingUpHistory = event.target.closest('[data-coming-up-history]');
  if (comingUpHistory) { showComingUpHistory(comingUpHistory.dataset.comingUpHistory); return; }
  if (event.target.closest('[data-coming-up-back]')) { showComingUp(); return; }
  const comingUpDismiss = event.target.closest('[data-coming-up-dismiss]');
  if (comingUpDismiss && state.liveData) {
    dismissedChanges.add(comingUpDismiss.dataset.comingUpDismiss);
    showComingUp('changes'); if (state.route === 'home') home(); announce('Finding dismissed.'); return;
  }
  if (event.target.closest('[data-coming-up-restore]') && state.liveData) {
    dismissedChanges.clear();
    showComingUp('changes'); if (state.route === 'home') home(); announce('Dismissed findings restored.'); return;
  }
  const withdrawnButton = event.target.closest('[data-withdrawn-keep],[data-withdrawn-remove]');
  if (withdrawnButton) { void decideWithdrawn(withdrawnButton.dataset.withdrawnKeep || withdrawnButton.dataset.withdrawnRemove, withdrawnButton.hasAttribute('data-withdrawn-keep')); return; }
  const lens = event.target.closest('[data-lens]');
  if (lens) { state.lens = lens.dataset.lens; wealth(); }
  const category = event.target.closest('[data-category]');
  if (category) {
    if (dialog.open) dialog.close();
    state.visit = { source: state.route === 'trends' ? 'trends' : 'home', month: category.dataset.period || state.month,
      cutoff: Number(category.dataset.cutoff || homeCutoff()), includeHidden: false };
    state.allDates = false;
    state.category = category.dataset.category; state.query = ''; state.type = 'spending';
    if (location.hash === '#activity') { state.route = 'activity'; render(); }
    else location.hash = 'activity';
  }
  const txButton = event.target.closest('[data-tx]');
  if (txButton && state.liveData) { const tx = rows.find(row => row.id === txButton.dataset.tx); openDialog(tx.merchant, `<div class="dialog-merchant">${catIcon(catFor(tx.category), tx.logo)}<p class="subtle">${fullDate(tx.date)} · ${esc(catFor(tx.category).name)}</p></div><div class="dialog-value">${tx.income ? '+' : '−'}${exactMoney(tx.cents)}</div><p class="note">${esc(tx.note || '')}</p><p class="note">This saved transaction is read-only on the website. Edit it in the iPhone or iPad app.</p>${trackButton(tx)}`); return; }
  if (txButton) {
    const tx = rows.find(row => row.id === txButton.dataset.tx);
    openDialog(tx.merchant, `<div class="dialog-merchant">${catIcon(catFor(tx.category), tx.logo)}<p class="subtle">${fullDate(tx.date)} · Sample transaction</p></div><div class="dialog-value ${tx.income ? 'positive' : ''}">${tx.income ? '+' : '−'}${exactMoney(tx.cents)}</div><label for="edit-category" class="dialog-label">Category</label><select id="edit-category">${categories.filter(cat => (cat.id === 'income') === tx.income).map(cat => `<option value="${esc(cat.id)}" ${cat.id === tx.category ? 'selected' : ''}>${esc(cat.name)}</option>`).join('')}</select><p class="note">Try a different category. This changes sample data in this browser only and resets on reload.</p><div class="button-row"><button class="button primary" id="save-category">Save sample category</button>${trackButton(tx)}</div>`);
    document.querySelector('#save-category').addEventListener('click', () => { tx.category = document.querySelector('#edit-category').value; dialog.close(); render(); announce('Sample category updated.'); });
  }
  const accountButton = event.target.closest('[data-account]');
  if (accountButton) showAccount(accountButton.dataset.account);
  const monthButton = event.target.closest('[data-month]');
  if (monthButton) {
    state.driver = null;
    if (monthButton.classList.contains('bar-button')) state.trendAnchor ||= state.month;
    state.month = monthButton.dataset.month === state.month && state.trendAnchor ? state.trendAnchor : monthButton.dataset.month;
    document.querySelector('#month').value = state.month;
    render();
    main.querySelector('.bar-button.selected')?.focus({ preventScroll: true });
    announce(`Showing ${monthLabel(state.month)}.`);
  }
  if (event.target.closest('[data-theme-action]')) { state.theme = state.theme === 'light' ? 'dark' : 'light'; setTheme(); if (state.route === 'settings') settings(); }
});
// The page's CSP blocks form navigation; the question form only ever runs here.
document.addEventListener('submit', event => {
  if (event.target.id !== 'ask-form') return;
  event.preventDefault();
  void submitQuestion();
});
document.addEventListener('input', event => { if (event.target.id === 'ask-input') { if (state.ask.expires && Date.now() >= state.ask.expires) { expireConversation(); return; } state.ask.draft = event.target.value;
    const edit = dialog.querySelector('[data-ask-edit], [data-ask-cash-flow]');
    if (edit) edit.disabled = Boolean(state.ask.draft);
    touchConversation(state.ask); } });
function route(sessionChanged = false) {
  let destination = location.hash.slice(1);
  // The weekly email's button. The address keeps the week until someone is
  // signed in and their records are here to show.
  const week = weekFromHash(destination);
  if (week && !state.session) destination = 'activity';
  else if (week && !state.liveData?.recordsUnavailable) {
    Object.assign(state, { visit: { source: 'home', week, includeHidden: false }, allDates: false, query: '', category: '', type: 'spending' });
    history.replaceState(null, '', '#activity');
    destination = 'activity';
  }
  if (destination === 'main' && !sessionChanged) { main.focus(); return; }
  if (destination !== 'trends' && !(destination === 'activity' && state.visit?.source === 'trends')) state.trendAnchor = null;
  if (state.route === 'activity' && destination !== 'activity') {
    if (state.visit) Object.assign(state, { category: '', query: '', type: '', visit: null });
    state.allDates = false;
  }
  if (dialog.open) dialog.close();
  const privateRoutes = ['home', 'activity', 'trends', 'wealth', 'settings'];
  if (!state.session && privateRoutes.includes(destination)) { state.pendingRoute = destination; state.route = 'login'; }
  else state.route = ['login', 'account', ...privateRoutes].includes(destination) ? destination : state.session ? 'home' : 'login';
  render();
  // Opening Settings reads the AI choice again: another device may have changed it.
  if (state.route === 'settings' && askChoiceReachable()) void loadAskConsent({ quiet: true });
  if (state.route === 'settings') void loadWeekly();
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', () => route());
if (isLivePage) {
  clearLiveRecords(); updateMonths();
  document.querySelector('.preview-banner>span').textContent = 'Averlen for the web';
  document.querySelector('#about-preview').textContent = 'About web access';
  document.querySelector('footer').textContent = 'Averlen · Your saved financial picture';
  window.addEventListener('pagehide', () => {
    if (liveConnection) liveConnection.suspend();
    else clearLiveRecords();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) void liveConnection?.refresh(); });
}
setTheme();
route();
