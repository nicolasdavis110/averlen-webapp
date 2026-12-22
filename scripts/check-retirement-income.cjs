// Synthetic UI checks. Intercept every request, including the signed-in fixture.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
async function check(browser,width,colorScheme,live) {
  const page = await browser.newPage({viewport:{width,height:844},colorScheme,serviceWorkers:'block'});
  page.setDefaultTimeout(4500);
  const errors = [], origin = 'http://127.0.0.1:49391';
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if (url.origin!==origin) return route.abort();
    if (url.pathname==='/') return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'index.html'),'utf8').replace(/app\/bootstrap.js\?v=\w+/,'app/test/qa.js')});
    if (!/\.(css|js|mjs|svg|png|html)$/.test(url.pathname)) return route.abort();
    return route.fulfill({path:path.join(root,url.pathname)});
  });
  try {
    await page.goto(origin+(live?'/?plans':'/preview/index.html'));
    if(live) await page.click('#apple-signin');
    async function layout(name) {
      await page.waitForSelector(`html[data-page="${name}"] main .card`);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1),name+' overflow');
      if (process.env.UX_SHOTS && !live) await page.screenshot({fullPage:width >= 1000, path:path.join(process.env.UX_SHOTS,`${name}-${width}-${colorScheme}.png`)});
    }
    const go = name => page.click(`#navigation a[href="#${name}"]`);
    await layout('home');
    await go('wealth');
    await layout('wealth');
    const stage = sel => page.click('[data-action="'+sel+'-stage"]');
    const open = () => page.click('.retirement-choice [data-action="retirement"]');
    const next = () => page.click('#income-survey [type="submit"]');
    const fill = async fields => {
      for(const [k,v] of Object.entries(fields)) await page.fill('#ri-'+k,String(v));
    };
    await stage('living');
    await open();
    await fill({age:68,horizon:96});
    await page.check('[data-flag=partner]');
    await fill({partnerAge:65});
    await next();
    if (live) {
      const choices = await page.locator('#income-survey .ri-toggle').allTextContents();
      assert.ok(choices.some(line=>line.includes('Checking')));
      assert.ok(!choices.some(line=>line.includes('Card')));
      await page.locator('.ri-toggle').filter({hasText:'Checking'}).locator('input').check();
    }
    await fill({additional:680000,reserve:30000});
    if (live) assert.match(await page.innerText('#ri-balance'), /652,500\.50/);
    await next();
    await fill({benefit:2450,partnerBenefit:1120,partnerStart:67,pension:1400,work:300,workEnd:72});
    await next();
    await fill({spending:5400,essential:3000,housing:1000,payoff:74,health:700});
    await next();
    await page.click('#ri-add');
    await page.fill('[data-key=cost]','18000');
    await fill({legacy:25000});
    await next();
    await next();
    assert.match(await page.innerText('#income-survey [role=alert]'),/acknowledge/);
    await page.check('[data-flag=acknowledged]');
    await next();
    await page.waitForSelector('#income-lines svg');
    assert.equal(await page.locator('.income-case').count(),3);
    assert.match(await page.innerText('.income-detail'),/Partner benefit/);
    assert.match(await page.innerText('.income-detail'),/Housing payment ends/);
    if (!live) assert.match(await page.innerText('.income-detail'),/Recorded spending/);
    const baseline=await page.innerText('#income-scenarios');
    if(process.env.UX_SHOTS) {
      await page.locator('#income-lines').screenshot({path:path.join(process.env.UX_SHOTS,'lines-'+width+'.png')});
    }
    const chart = await page.locator('#income-lines svg').boundingBox();
    assert.ok(chart.width > 200 && chart.height > 70, 'chart rendered at dashboard size');
    await page.locator('#income-lines svg').click();
    assert.equal(await page.inputValue('#income-age'),'82');
    await page.press('#income-range','End');
    await page.press('#income-age','Home');
    assert.notEqual(await page.innerText('#income-scenarios'),baseline);
    await page.click('#income-reset');
    assert.equal(await page.innerText('#income-scenarios'),baseline);
    assert.ok(await page.locator('#detail').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'income dialog overflow');
    if(process.env.UX_SHOTS) await page.screenshot({path:path.join(process.env.UX_SHOTS,'income-'+width+'.png')});
    await page.click('[data-action="income-edit"]');
    assert.equal(await page.inputValue('#ri-age'),'68');
    await next();
    if (live) assert.equal(await page.locator('.ri-toggle').filter({hasText:'Checking'}).locator('input').isChecked(),true);
    await next(); await next();
    await fill({spending:5500});
    await next();await next();await next();
    await page.waitForSelector('#income-lines svg');
    await page.click('#close-dialog');
    await stage('planning');
    await page.waitForSelector('.retirement-choice .plan-card:not(.income-card)');
    await stage('living');
    assert.match(await page.innerText('.income-card'),/5,500/);
    await layout('wealth');
    if(process.env.UX_SHOTS) await page.locator('.retirement-choice').screenshot({path:path.join(process.env.UX_SHOTS,'card-'+width+'.png')});
    await open();
    await page.click('[data-action="income-edit"]');
    await fill({age:75});
    await page.click('#close-dialog');
    await open();
    await page.click('[data-action="income-edit"]');
    assert.equal(await page.inputValue('#ri-age'),'68');
    await page.click('#close-dialog');
    assert.deepEqual(errors,[]);
    console.log('Passed',width,colorScheme,live?'fixture':'sample');
  } finally {
    if(errors.length) console.error(errors);
    await page.close();
  }
}
(async()=>{
 const browser = await chromium.launch({...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),headless:true});
 try {
   for(const width of [390,1280,320]) await check(browser,width,width === 320 ? 'dark' : 'light',false);
   for(const width of [390,1280]) await check(browser,width,'light',true);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
