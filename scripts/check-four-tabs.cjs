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
    if (live) await page.selectOption('#month','2026-10');
    if (live) {
      const card = page.locator('.home-subscriptions');
      assert.match(await card.innerText(), /\$24\.00\/mo/);
      await card.click();
      await page.locator('[data-subscription]').first().click();
      await layout('activity');
      assert.match(await page.innerText('#result-count'),/6 transactions.*Subscription charges/);
      await page.click('.activity-scope a');
      await layout('home');
      await card.click();
      await page.locator('[data-plan-edit]').first().click();
      await page.selectOption('#plan-cycle','365');
      await page.click('#subscription-editor .primary');
      await page.waitForSelector('.subscriptions-summary');
      assert.match(await card.innerText(), /\$13\.00\/mo/);
      await page.locator('.plan-row').filter({hasText:'Yearly'}).locator('[data-plan-edit]').click();
      await page.click('[value="hide"]');
      await page.waitForSelector('.subscriptions-summary');
      await page.click('#close-dialog');
      assert.match(await card.innerText(), /\$12\.00\/mo/);
    } else {
      await page.click('.home-subscriptions');
      await page.locator('[data-plan-edit]').first().click();
      await page.selectOption('#plan-cycle','90');
      await page.click('#subscription-editor .primary');
      await page.getByText(/Quarterly ·/).first().waitFor();
      await page.click('#close-dialog');
      await page.reload();
      await layout('home');
    }
    await page.locator('.category-row').first().click();
    await layout('activity');
    await page.click('#search-dates');
    assert.match(await page.innerText('#result-count'),/All dates/);
    assert.match(await page.locator('#activity-rows .day-header').first().innerText(), /\b20\d{2}\b/);
    await page.click('.activity-scope a');
    await layout('home');
    await go('trends');
    await layout('trends');
    if (!live) {
      const bar = page.locator('.bar-button').nth(-2);
      const month=await bar.getAttribute('data-month');
      await bar.click();
      await page.waitForSelector('.proof-row:enabled');
      const proof = page.locator('.proof-row:enabled').first();
      const amount = (await proof.locator('strong').innerText()).split(' ')[0];
      await proof.click();
      await layout('activity');
      assert.ok((await page.innerText('#result-count')).includes(amount));
      await page.click('.activity-scope a');
      await layout('trends');
      assert.equal(await page.getAttribute('.bar-button.selected','data-month'),month);
      await page.click('[data-basis=average]');
    }
    await go('wealth');
    await layout('wealth');
    await page.click('[data-range="0"]');
    await page.getByText('Effect on net worth').waitFor();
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
   for(const width of [390,1280,320]) for(const mode of ['light','dark']) await check(browser,width,mode,false);
   for(const width of [390,1280]) await check(browser,width,'light',true);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
