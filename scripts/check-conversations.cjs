// Synthetic QA. Every request is intercepted. No server, provider or bank is contacted.
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const origin = 'http://127.0.0.1:49391';
  const page = await browser.newPage({ viewport: { width, height: width === 320 ? 568 : 844 }, serviceWorkers: 'block' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) { errors.push(url.origin); return route.abort(); }
    const path = __dirname + '/..' + url.pathname;
    if (url.pathname === '/') return route.fulfill({
      contentType: 'text/html',
      body: fs.readFileSync(path + 'index.html', 'utf8').replace(/app\/bootstrap.js\?v=\w+/, 'app/test/qa.js'),
    });
    if (!/\.(css|js|mjs|svg|png)$/.test(path)) return route.abort();
    return route.fulfill({ path });
  });
  const start = async (mode = '') => {
    await page.goto(origin + '/?ask=' + mode);
    await page.click('#apple-signin');
    await page.click('#ask-open');
  };
  const ask = async question => {
    await page.fill('#ask-input', question);
    await page.press('#ask-input', 'Enter');
    await page.waitForSelector('#ask-status > .ask-result .ask-answer');
  };
  const verifyLast = async (history, context) => {
    const last = await page.evaluate(() => __qaAsks.at(-1));
    assert.deepEqual(last.history, history);
    assert.equal(last.context, context);
  };
  const checkCleared = async () => {
    assert.equal(await page.locator('.ask-history, .ask-answer, .ask-warning, .ask-question, .ask-calculation').count(), 0);
    assert.equal(await page.inputValue('#ask-input'), '');
    assert.ok(!(await page.content()).includes('Sensitive draft'));
  };
  const noOverflow = async () => assert.ok(await page.evaluate(() => {
    const dialog = document.querySelector('#detail');
    if (dialog.scrollWidth > dialog.clientWidth + 1) return false;
    const input = dialog.querySelector('#ask-input');
    if (!input?.clientWidth) return true;
    const style = getComputedStyle(input);
    const context = document.createElement('canvas').getContext('2d');
    context.font = style.font;
    const contentWidth = input.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth);
    return context.measureText(input.placeholder).width <= contentWidth;
  }), 'Dialog and question prompt must fit at ' + width);
  await start('consent');
  await page.click('.ask-consent summary');
  await noOverflow();
  assert.ok(await page.isDisabled('[data-ask-consent=yes]'));
  await page.check('.ask-agree input');
  await page.click('[data-ask-consent=yes]');
  await page.waitForSelector('#ask-input');
  await noOverflow();
  const questions = ['My biggest groceries purchase in October?', 'How much was the second largest one then?',
    'And the refund?', 'What did I actually spend?', 'What about September?', 'What was the difference?'];
  for (const [index, question] of questions.entries()) {
    await ask(question);
    await verifyLast(questions.slice(0, index).slice(-4), index ? 'qa-token-' + index : '');
    if (!index) {
      assert.ok((await page.textContent('.ask-answer')).includes('Dining <em>out</em>'));
      assert.equal(await page.locator('.ask-answer em').count(), 0);
      const details = page.locator('.ask-calculation');
      assert.equal(await details.locator('summary').innerText(), 'How this was calculated');
      assert.equal(await details.locator('p').first().isVisible(), false);
      await details.locator('summary').click();
      assert.equal(await details.locator('p').first().innerText(), 'Synthetic detail <em>raw</em>');
      assert.equal(await details.locator('em').count(), 0);
      await noOverflow();
      await page.click('[data-ask-edit]');
      assert.equal(await page.inputValue('#ask-input'), 'Show my net spending in the “Dining” category for October 2026?');
      assert.ok(await page.isDisabled('[data-ask-edit]'));
      await page.fill('#ask-input','Unfinished changes');
      assert.ok(await page.isDisabled('[data-ask-edit]'));
      await page.fill('#ask-input','');
      assert.ok(await page.isEnabled('[data-ask-edit]'));
      assert.equal(await page.evaluate(() => __qaAsks.length), 1);
    }
  }
  await page.click('.ask-history > summary');
  assert.equal(await page.locator('.ask-history .ask-calculation:not([open])').count(), 5);
  assert.equal(await page.locator('.ask-history .ask-result').count(), 5);
  await noOverflow();
  assert.ok(!(await page.content()).includes('qa-token-'));
  assert.doesNotMatch(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])), /qa-token-|groceries|Synthetic answer|Synthetic detail/);
  await ask('No scope');
  assert.equal(await page.locator('[data-ask-edit]').count(),0);
  assert.equal(await page.locator('#ask-status > .ask-result .ask-calculation').count(), 0);
  assert.equal(await page.getAttribute('#ask-input', 'placeholder'), 'Add a detail');
  await noOverflow();
  await ask('September');
  await verifyLast([...questions.slice(-3), 'No scope'], '');
  await page.fill('#ask-input', 'Sensitive draft');
  await page.click('#close-dialog');
  await page.click('#ask-open');
  assert.equal(await page.inputValue('#ask-input'), 'Sensitive draft');
  await page.click('[data-ask-clear]');
  await checkCleared();
  await ask('Retirement plan');
  const turns = await page.evaluate(() => __qaAsks.length);
  await noOverflow();
  await page.click('#ask-status [data-action=retirement]');
  assert.match(await page.innerText('#dialog-title'), /retirement/i);
  await page.click('#close-dialog');
  await page.click('#ask-open');
  await ask('Major purchase');
  assert.equal(await page.locator('#ask-status [data-action=retirement]').count(), 0);
  await noOverflow();
  await page.click('[data-ask-cash-flow]');
  assert.equal(await page.inputValue('#ask-input'), 'How much did I have left after expenses last month?');
  assert.ok(await page.isDisabled('[data-ask-cash-flow]'));
  assert.equal(await page.evaluate(() => __qaAsks.length), turns + 1);
  await page.click('[data-ask-clear]');
  assert.equal(await page.locator('[data-ask-cash-flow]').count(), 0);
  await checkCleared();
  await ask('What about August?');
  await verifyLast([], '');
  await page.click('[data-ask-consent=off]');
  await page.waitForSelector('[data-ask-consent=show]');
  await checkCleared();

  await start('error');
  await page.waitForSelector('[data-ask-consent=refresh]');
  assert.ok(await page.isHidden('#ask-input'));
  assert.match(await page.innerText('#ask-status'), /Couldn’t check/);
  assert.doesNotMatch(await page.innerText('#ask-status'), /couldn’t be answered/);
  assert.ok(await page.isVisible('[data-ask-consent=off]'));

  await page.goto(origin + '/?ask=lapsed');
  await page.click('#apple-signin');
  await page.waitForSelector('html[data-page=home]');
  await page.evaluate(() => { location.hash = 'settings'; });
  await page.click('[data-action=ai-questions]');
  assert.ok(await page.isHidden('#ask-open'));
  assert.match(await page.innerText('#ai-choice'), /agreed.*active Averlen plan/);
  await page.click('[data-ask-consent=off]');
  await page.waitForFunction(() => document.querySelector('#ai-choice')?.textContent.includes('off for you'));
  assert.ok(await page.isHidden('[data-ask-consent=off]'));
  assert.equal(await page.evaluate(() => window.__qaAsks), undefined);

  await start('stale');
  await page.waitForSelector('[data-ask-consent=reload]');
  assert.ok(await page.isHidden('#ask-input'));
  await page.click('[data-ask-consent=off]');
  await page.waitForSelector('[data-ask-consent=off]', { state: 'detached' });
  await page.waitForSelector('[data-ask-consent=reload]');
  assert.ok(await page.isHidden('#ask-input'));
  assert.equal(await page.evaluate(() => window.__qaAsks), undefined);

  // Simulate a consent revision change while the page is open and while
  // processing. The next request must not reuse a prior token or question.
  for (const mode of ['offon', 'changed']) {
    await start(mode);
    await page.fill('#ask-input', 'Sensitive draft');
    await page.press('#ask-input', 'Enter');
    await page.waitForSelector('.ask-stopped');
    await page.waitForSelector('#ask-input:enabled');
    await checkCleared();
    await ask('Fresh question');
    await verifyLast([], '');
  }

  await start('slow');
  await page.fill('#ask-input', 'Sensitive draft');
  await page.press('#ask-input', 'Enter');
  await page.waitForFunction(() => window.__qaAsks?.length === 1);
  await page.click('[data-ask-consent=off]');
  await page.waitForSelector('[data-ask-consent=show]');
  await checkCleared();

  await start('partial');
  await page.clock.install();
  await ask('How much for groceries?');
  await page.waitForSelector('.ask-warning');
  await page.fill('#ask-input', 'Sensitive draft');
  await page.clock.fastForward('15:01');
  await checkCleared();
  await ask('Last month?');
  await verifyLast([], '');
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  assert.equal(await page.locator('#ask-card, #ask-input, .ask-answer').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('Conversation checks passed at width', width);
}

(async () => {
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {channel: 'chrome'}), headless: true });
  try { for (const width of [320, 390, 1280]) await check(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
