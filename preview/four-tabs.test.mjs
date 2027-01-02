import test from 'node:test';
import assert from 'node:assert/strict';
import { activityMatches, shortDollars, localDay, chargeSummary, trendsComparison, monthChange, attentionStory, tooEarlyToCompare, totals, wealthWindow, defaultWealthRange, monthlySeries } from './model.js';

const day = (date, cents, extra = {}) => ({date, cents, category:'groceries', merchant:'Market', ...extra});
const today = new Date(2026,11,22,12);
const rows = [
  day('2026-10-01',1200), day('2026-11-05',66000), day('2026-11-27',30000),
  day('2026-12-11',7000),day('2026-12-12',1000,{income:true}),
  day('2026-12-13',4000,{trendExcluded:true}),
  day('2026-12-14',4500,{category:'shopping'}), day('2026-12-15',1500,{transfer:true}),
  day('2026-12-23',10000),
];
test('Home compares matching days, giving the biggest decrease priority over a smaller rise', () => {
  // Several ordinary purchases, not one bill that may still be on its way.
  const split = rows.flatMap(row => row.cents === 66000 ? [1,2,3].map(() => ({...row, cents:22000})) : [row]);
  const result = attentionStory(split,'2026-12',today);
  assert.equal(result.id,'groceries');
  assert.equal(result.delta,-56000);
  assert.equal(monthChange(rows,'2026-12',today).delta,-51500);
  assert.equal(attentionStory([day('2026-11-02',20000),day('2026-11-03',20000),day('2026-11-04',20000),day('2026-12-02',4500,{category:'shopping'})],'2026-12',today).current,0);
});
test('Home waits until day 5 to compare a month in progress', () => {
  const list = [day('2026-12-01',20000),day('2026-12-02',20000),day('2027-01-02',90000)];
  for (const [date, early] of [[1,true],[4,true],[5,false]]) {
    const now = new Date(2027,0,date,12);
    assert.equal(tooEarlyToCompare('2027-01',now),early);
    assert.equal(attentionStory(list,'2027-01',now) === null,early);
  }
  assert.equal(tooEarlyToCompare('2026-12',new Date(2027,0,1,12)),false,'a finished month compares straight away');
});
test('Home does not call a category down while last month’s big charge is still to come', () => {
  const now = new Date(2027,0,6,12), bigBill = (date, cents = 275000) => day(date,cents,{category:'utilities'});
  const story = list => attentionStory(list,'2027-01',now);
  const december = [bigBill('2026-12-01'),day('2026-12-03',6000,{category:'utilities'}),day('2026-12-02',5000)];
  assert.equal(story([...december,day('2027-01-02',5000)]),null);
  const next = story([...december,day('2027-01-02',12000)]);
  assert.equal(next.id,'groceries'); assert.equal(next.awaiting,true);
  // Posted, at a slightly different amount: a real change again.
  const posted = story([...december,bigBill('2027-01-04',265000),day('2027-01-02',5000)]);
  assert.equal(posted.id,'utilities'); assert.equal(posted.delta,-16000); assert.equal(posted.awaiting,false);
  // A finished month still reports it.
  assert.equal(attentionStory([...december,day('2027-01-02',5000)],'2027-01',new Date(2027,1,1,12)).id,'utilities');
});
test('Trends and Activity match to the cent with refunds, hidden transactions and a partial month', () => {
  const result = trendsComparison(rows,'2026-12',today,{previous:true,cutoff:22});
  assert.equal(result.drivers[0].current,6000);
  assert.equal(result.totalDelta,-55500);
  const visit = {month:'2026-12',cutoff:22,source:'trends'};
  const state = {month:'2026-12',category:'groceries',type:'spending',visit,query:''};
  const {matches,hidden}=activityMatches(rows,state);
  assert.equal(hidden,1);
  assert.equal(matches.length,2);
  assert.equal(totals(matches).spending,result.drivers[0].current);
  assert.deepEqual(chargeSummary(rows,'2026-12',22,'groceries'),{count:1,refunds:1000,average:7000,net:6000});
  assert.equal(totals(activityMatches(rows,{...state,visit:{...visit,includeHidden:true}}).matches).spending,10000);
  assert.equal(totals(activityMatches(rows,{...state,visit:{...visit,month:'2026-11'}}).matches).spending,66000);
  assert.equal(activityMatches(rows,{...state,query:'660'}).matches.length,0);
  assert.equal(activityMatches(rows,{...state,query:'660',allDates:true}).matches.length,1);
});
test('Selected historical bars keep the cutoff and compare against the correct previous month', () => {
  const result = trendsComparison(rows,'2026-11',today,{previous:true,cutoff:22});
  assert.equal(result.totalDelta,64800);
  assert.equal(result.prior,'2026-10');
  assert.equal(trendsComparison(rows,'2026-10',today,{previous:true}).available,false);
});
test('Wealth ranges start on the clamped calendar date and use the last available reading',()=>{
  const series = ['2024-03-31','2025-02-28','2025-03-01','2025-03-31'].map(date=>({date}));
  assert.deepEqual(wealthWindow(series,1),series.slice(1));
  assert.deepEqual(wealthWindow(series,12),series);
  assert.deepEqual(wealthWindow([],1),[]);
});

test('default Wealth window finds two points without overriding a manual selection', () => {
  const history = [{date:'2026-09-25'},{date:'2026-12-22'}];
  assert.equal(defaultWealthRange(history),3);
  assert.equal(wealthWindow(history,1).length,1);
  assert.equal(defaultWealthRange([{date:'2024-01-01'},history[1]]),0);
});
test('Trends distinguishes missing records from income-only months and rounds the reference once', () => {
  const data = [day('2026-09-01',1001),day('2026-11-01',2500,{income:true,category:'income'}),day('2026-12-01',1500)];
  const comparison = trendsComparison(data,'2026-12',today);
  assert.equal(comparison.count,2);
  assert.equal(comparison.reference,501);
  assert.equal(comparison.totalDelta,999);
  assert.equal(comparison.drivers[0].delta,999);
  assert.deepEqual(monthlySeries(data,'2026-12',today).bars.map(item=>item.hasData),[true,false,true,true]);
});

import {pace as spendingPace} from './model.js';
test('pace floors each category daily, including history, and reconciles refunds',()=>{
  const rows=Array.from({length:12},(_,i)=>({date:'2026-'+String(i+1).padStart(2,'0')+'-01',category:'groceries',cents:100000}));
  for (const m of ['11','12']) rows.push({date:'2026-'+m+'-02',income:true,category:'flight',cents:42000});
  const p=spendingPace(rows.reverse(),'2026-12',new Date(2026,11,22));
  assert.deepEqual([p.spent,p.typicalToday,p.projected],[100000,100000,100000]);
});

test('Activity finds amounts typed with a dollar sign or commas', () => {
  const data = [day('2026-12-01',4500),day('2026-12-02',123456),day('2026-12-03',900,{merchant:'Cafe 1,234'}),day('2026-12-04',4500,{transfer:true,merchant:'Card payment'})];
  const find = query => activityMatches(data,{month:'2026-12',query});
  for (const query of ['45.00','$45.00',' $ 45.00 ']) assert.deepEqual(find(query).matches.map(tx=>tx.cents),[4500],query);
  assert.deepEqual(find('$1,234.56').matches.map(tx=>tx.cents),[123456]);
  assert.deepEqual(find('1,234').matches.map(tx=>tx.cents),[900,123456]);
  assert.equal(find('$').matches.length,0);
  // Only transfers that fit the search count as hidden.
  assert.equal(find('cafe').transfers,0);
  assert.equal(find('card').transfers,1);
});
test('Short amounts pick their unit after rounding', () => {
  const cases = [[0,'$0'],[45.4,'$45'],[44.5,'$44'],[45.5,'$46'],[999.5,'$1K'],[999.4,'$999'],[999.6,'$1K'],[1000,'$1K'],[9999,'$10K'],[12500,'$12.5K'],[999940,'$999.9K'],[999960,'$1M'],[1100000,'$1.1M'],[-1500,'−$1.5K'],[-0.2,'$0'],[NaN,'—']];
  for (const [value,label] of cases) assert.equal(shortDollars(value),label);
});
test('An evening edit keeps its own local date', () => {
  const evening = new Date(2026,11,21,22,30);
  assert.equal(localDay(evening.toISOString()),'2026-12-21');
  assert.equal(localDay('2026-12-21'),'2026-12-21');
  assert.equal(localDay('unknown'),null);
});
