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
    if (live === 'reviews') {
      await page.clock.setFixedTime(new Date('2026-12-22T18:00:00Z'));
      await page.goto(origin+'/?reviews');
      await page.click('#apple-signin');
      await checkReviews(page);
      assert.deepEqual(errors,[]);
      console.log('Passed subscription reviews',width,colorScheme);
      return;
    }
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
      await page.waitForSelector('.save-notice[data-state="saved"]');
      assert.match(await card.innerText(), /\$13\.00\/mo/);
      await page.locator('.plan-row').filter({hasText:'Yearly'}).locator('[data-plan-edit]').click();
      await page.click('[value="hide"]');
      await page.waitForSelector('.save-notice[data-state="saved"]');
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
async function checkReviews(page) {
  const card = page.locator('.home-subscriptions');
  const notice = page.locator('.save-notice');
  const review = async (merchant, action) => {
    await page.locator('.plan-row').filter({hasText:merchant}).getByRole('button',{name:'Review',exact:true}).first().click();
    await page.getByRole('button',{name:action,exact:true}).click();
    await page.waitForFunction(() => typeof window.__qaFinishReview === 'function');
    assert.equal(await page.locator('#subscription-editor').count(),0);
    assert.equal(await page.locator('[data-plan-edit]:enabled').count(),0);
    assert.ok(await page.locator('#close-dialog').isEnabled());
    assert.match(await notice.innerText(), /Saving your choice/);
    assert.ok(await notice.isVisible());
    assert.ok(await page.locator('dialog').evaluate(d => d.scrollWidth <= d.clientWidth + 1));
    if (process.env.UX_SHOTS) await page.screenshot({path:path.join(process.env.UX_SHOTS,'saving-'+page.viewportSize().width+'.png')});
  };
  const finish = async accepted => {
    await page.evaluate(ok => window.__qaFinishReview(ok),accepted);
    await page.waitForSelector('.save-notice[data-state="'+(accepted?'saved':'error')+'"]');
  };
  await card.click();
  await review('Spotify','Still active');
  await page.click('#close-dialog');
  await page.waitForSelector('body > .save-notice');
  assert.match(await card.innerText(),/0 active/);
  if (process.env.SLOW_REVIEW_MS) await page.waitForTimeout(Number(process.env.SLOW_REVIEW_MS));
  await finish(true);
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.match(await notice.innerText(),/Spotify · Confirmed active/);
  assert.match(await card.innerText(),/1 active/);
  await card.click();
  await review('Spotify','Stop tracking');
  await finish(false);
  assert.match(await notice.innerText(),/Couldn’t confirm/);
  assert.match(await card.innerText(),/2 to review/);
  await review('Spotify','Stop tracking');
  await finish(true);
  assert.match(await notice.innerText(),/Spotify · Tracking stopped/);
  assert.match(await card.innerText(),/1 to review/);
  await review('Corner Gym','Confirm subscription');
  await finish(true);
  assert.match(await notice.innerText(),/Corner Gym · Subscription confirmed/);
  assert.match(await card.innerText(),/2 active/);
  assert.doesNotMatch(await card.innerText(),/to review/);
  if (process.env.UX_SHOTS) await page.screenshot({path:path.join(process.env.UX_SHOTS,'saved-'+page.viewportSize().width+'.png')});
  // A late receipt must never bring the list or a merchant back after logout.
  await page.reload();
  await page.click('#apple-signin');
  await card.click();
  await review('Corner Gym','Not a subscription');
  await page.keyboard.press('Escape');
  await page.waitForSelector('body > .save-notice');
  await page.click('#account-settings:visible, #settings-link:visible');
  await page.click('[data-action=logout]');
  await page.waitForSelector('#live-email');
  await page.evaluate(() => window.__qaFinishReview(true));
  await page.waitForFunction(() => !window.__qaFinishReview);
  assert.equal(await notice.count(),0);
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.doesNotMatch(await page.textContent('body'), /Corner Gym/);
}
(async()=>{
 const browser = await chromium.launch({...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),headless:true});
 try {
   await check(browser,390,'dark','reviews');
   await check(browser,1280,'light','reviews');
   for(const width of [390,1280,320]) for(const mode of ['light','dark']) await check(browser,width,mode,false);
   for(const width of [390,1280]) await check(browser,width,'light',true);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
