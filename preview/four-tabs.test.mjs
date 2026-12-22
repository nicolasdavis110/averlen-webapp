import test from 'node:test';
import assert from 'node:assert/strict';
import { activityMatches, chargeSummary, trendsComparison, monthChange, attentionStory, totals, wealthWindow, defaultWealthRange, monthlySeries } from './model.js';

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
  const result = attentionStory(rows,'2026-12',today);
  assert.equal(result.id,'groceries');
  assert.equal(result.delta,-56000);
  assert.equal(monthChange(rows,'2026-12',today).delta,-51500);
  assert.equal(attentionStory([day('2026-11-02',60000),day('2026-12-02',4500,{category:'shopping'})],'2026-12',today).current,0);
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
