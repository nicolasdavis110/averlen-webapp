// Optional browser regression test. Run with Playwright on the Node module path.
// All requests are intercepted. Only local files and synthetic accounts are used.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

async function check(browser, width) {
  const origin = 'https://averlen.test';
  const context = await browser.newContext({ viewport: { width, height: 890 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) { errors.push(url.origin); return route.abort(); }
    const file = url.pathname.replace(/\/$/, '/index.html');
    if (file === '/app/config.js') return route.fulfill({ contentType: 'text/javascript', body:
      "export const configuration = { enabled:true, appleEnabled:true, questionsEnabled:true, backendUrl:location.origin, allowedOrigins:[location.origin] };" });
    if (file === '/app/firebase.js') return route.fulfill({ contentType: 'text/javascript', body: `
      import { fakeAuth, fakeServer, fixture } from './test/fixtures.mjs';
      import { ASK_NOTICE_VERSION } from '../preview/ask-notice.js';
      export async function createFirebaseAdapter() {
        const data = fixture(), changes = data.payload.changes;
        changes.categories[0].default_slug = 'bills_utilities';
        changes.transactions = ['09','10','11'].map((month,i) => ({
          ...changes.transactions[0], id:'test-bill-'+month, merchant_name:'Synthetic Power',
          amount:i===2?25:20, date:'2026-'+month+'-01T18:00:00Z'
        }));
        changes.transactions.push({ ...changes.transactions[0], id:'deleted', version:9, is_deleted:true, deleted_date:'2026-11-04', source:'manual' });
        changes.transactions.push({ ...changes.transactions.at(-1), id:'purge', version:10 });
        data.askConsent = () => ({ status: 200, body: {
          agreed: true, household_ready: true, available: true, saved_on: true, revision: 'revision',
          notice_version: ASK_NOTICE_VERSION, household_id: data.profile.household.id,
        }});
        data.ask = () => ({ status: 200, body: { answer: 'Synthetic reply', details: ['Synthetic detail'], context: 'test-ctx', outcome: 'answered' } });
        let server = fakeServer(data);
        window.pulls = 0;
        window.fetch = async (url, options) => {
          if (url.includes('/api/sync/pull')) window.pulls++;
          if (window.holdSave && (url.endsWith('/api/sync/push') || options.method === 'PATCH')) {
            window.holdSave = false;
            const ok = await new Promise(done => { window.finishSave = done; });
            delete window.finishSave;
            if (!ok) return Response.json({ accepted:[], rejected:[{reason:'stale_version'}] });
          }
          if (options.method === 'PATCH') {
            Object.assign(data.profile.user, JSON.parse(options.body));
            return Response.json(data.profile);
          }
          if (url.endsWith('/api/sync/push')) {
            const accepted = [];
            for (const [table, edits] of Object.entries(JSON.parse(options.body).changes)) {
              for (const edit of edits) {
                const existing = changes[table] || [];
                changes[table] = existing.filter(r => r.id !== edit.id);
                if (edit.data) changes[table].push({ ...edit.data, household_id:data.profile.household.id, version:edit.base_version+1 });
                accepted.push({ id:edit.id, op:edit.op, version:edit.base_version+1, purged:edit.purge });
              }
            }
            return Response.json({ accepted, rejected:[] });
          }
          return server.fetchImpl(url, options);
        };
        window.testAuth = fakeAuth();
        window.switchTestAccount = () => {
          server = fakeServer(fixture({ suffix:'-second' }));
          window.testAuth.switchUser('second');
        };
        return window.testAuth;
      }` });
    const source = path.join(__dirname, '..', file);
    // Read only counts and flags from the test copy of the UI modules.
    if (file === '/preview/app.js' || file === '/preview/money-ahead.js') {
      const probe = file.endsWith('/app.js')
        ? `window.hasRecords = () => Boolean(comingUpCache.liveData || subscriptionsCache.liveData || dismissedChanges.size || trendLineObserver || rows.length || state.liveData);
           window.hasConversation = () => Boolean(state.ask.turns.length || state.ask.details.length || state.ask.context || state.ask.editQuestion || state.ask.draft || state.ask.answer || state.ask.laid);
           window.hasScope = () => Boolean(state.ask.context);`
        : 'window.hasMerchants = () => matchMemo.size > 0;';
      return route.fulfill({ contentType: 'text/javascript', body: readFileSync(source, 'utf8') + '\n' + probe });
    }
    if (file.endsWith('.mjs')) return route.fulfill({ path: source, contentType: 'text/javascript' });
    return route.fulfill({ path: source });
  });
  await page.clock.setFixedTime(new Date('2026-11-06T18:00:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('averlen.comingUpDismissals', '{"sample":["amount|test-bill|25|20"]}');
    localStorage.setItem('averlen.theme', 'dark');
  });
  const login = async () => {
    await page.fill('#live-email', 'test@example.com');
    await page.fill('#live-password', 'sample-password');
    await page.click('#live-login-form [type=submit]');
    try { await page.waitForSelector('[data-action=coming-up]'); }
    catch (error) {
      console.error(width, errors, await page.evaluate(() => [location.hash, document.title, window.testAuth.calls, document.querySelector('#login-error')?.textContent, !!document.querySelector('#live-email')?.value]));
      throw error;
    }
  };
  const startConversation = async () => {
    await page.click('#ask-open');
    await page.click('[data-ask-example]');
    await page.waitForSelector('.ask-answer');
    assert.ok(await page.evaluate(() => window.hasConversation() && window.hasScope()));
    await page.fill('#ask-input', 'Draft question');
    await page.click('#close-dialog');
  };
  const checkCleared = async () => {
    await page.waitForSelector('#live-email');
    assert.deepEqual(await page.evaluate(() => [
      window.hasRecords(), window.hasMerchants(), window.hasConversation(), document.body.textContent.includes('Synthetic Power'),
      document.body.textContent.includes('Test household'), localStorage.getItem('averlen.comingUpDismissals'),
      localStorage.getItem('averlen.theme')
    ]), [false, false, false, false, false, null, 'dark']);
  };
  await page.goto(origin);
  await checkCleared();
  await login();
  assert.ok(await page.evaluate(() => window.hasRecords() && window.hasMerchants()));
  await page.click('[data-action=coming-up]');
  await page.click('[data-coming-up-tab=changes]');
  const dismiss = page.locator('[data-coming-up-dismiss]');
  assert.match(await dismiss.getAttribute('data-coming-up-dismiss'), /\|25\|20$/);
  await dismiss.click();
  await page.waitForSelector('[data-coming-up-restore]');
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('test-bill') || localStorage.getItem('averlen.comingUpDismissals') !== null), false);
  await page.click('[data-coming-up-restore]');
  await dismiss.click();
  await page.click('#close-dialog');
  for (const destination of ['activity', 'trends', 'wealth', 'settings']) {
    await page.evaluate(hash => { location.hash = hash; }, destination);
    await page.waitForSelector('html[data-page=' + destination + ']');
  }
  const openSetting = key => page.click('[data-setting=' + key + ']');
  const save = async () => {
    const top = await page.evaluate(() => scrollY);
    await page.click('#settings-editor .primary');
    await page.waitForSelector('#detail', { state:'hidden' });
    await page.waitForSelector('.save-notice[data-state=saved]');
    assert.equal(await page.evaluate(() => window.pulls), 1);
    assert.equal(await page.evaluate(() => scrollY), top);
  };
  for (const theme of ['dark','light']) {
    if (theme === 'light') await page.click('.settings-row[data-theme-action]');
    for (const hash of ['home','activity','trends','wealth','settings']) {
      await page.evaluate(hash => { location.hash = hash; }, hash);
      await page.waitForSelector('html[data-page=' + hash + ']');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    if (process.env.QA_SCREENSHOTS) await page.screenshot({ path:path.join(process.env.QA_SCREENSHOTS, 'av-settings-' + width + theme + '.png'), fullPage:true });
  }
  await page.click('.settings-row[data-theme-action]');
  const hold = async selector => {
    await page.evaluate(() => { window.holdSave = true; });
    await page.click(selector);
    await page.waitForFunction(() => !!window.finishSave);
    await page.waitForSelector('.save-notice[data-state=saving]');
    assert.ok(await page.isEnabled('#close-dialog'));
    assert.equal(await page.innerText(selector), 'Saving…');
    if (process.env.QA_SCREENSHOTS) await page.screenshot({path:path.join(process.env.QA_SCREENSHOTS, 'saving-'+width+'-'+(selector.includes('loan')?'loan':'settings')+'.png')});
  };
  const finish = async ok => {
    await page.evaluate(ok => window.finishSave(ok), ok);
    if (ok) await page.waitForSelector('.save-notice[data-state=saved]');
    else await page.waitForSelector('#settings-editor .form-error:not(:empty)');
  };
  await startConversation();
  await openSetting('profile');
  await page.fill('#settings-editor input', 'Test Person');
  await hold('#settings-editor .primary');
  await page.keyboard.press('Escape');
  await page.waitForSelector('body > .save-notice');
  assert.ok(await page.isDisabled('[data-setting=categories]'));
  await finish(true);
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.match(await page.textContent('.profile-card'), /Test Person/);
  await openSetting('categories');
  await page.click('#new-setting');
  await page.fill('input[name=name]', 'Books');
  await hold('#settings-editor .primary');
  if (process.env.SLOW_SAVE_MS) await page.waitForTimeout(Number(process.env.SLOW_SAVE_MS));
  await finish(false);
  assert.equal(await page.inputValue('input[name=name]'), 'Books');
  assert.ok(await page.isEnabled('#settings-editor .primary'));
  assert.equal(await page.locator('.save-notice[data-state=saved]').count(),0);
  await save();
  for (const key of ['merchant_rules','transaction_rules']) {
    await openSetting(key);
    await page.click('#new-setting');
    await page.fill('input[name=match]', 'Book Shop #123');
    if (key === 'transaction_rules') {
      await page.selectOption('select[name=type]', 'between');
      await page.fill('input[name=low]', '12.34');
      await page.fill('input[name=high]', '18');
    }
    await page.selectOption('select[name=category]', { label:'Books' });
    await save();
    await openSetting(key);
    assert.match(await page.textContent('.setting-list'), /Books/);
    await page.click('.setting-item');
    await page.click('#remove-setting');
    await save();
  }
  await openSetting('expenses');
  await page.selectOption('select[name=people]', 'groceries');
  await page.selectOption('select[name=cash]', 'groceries');
  await page.check('input[name=investments]');
  await save();
  await openSetting('trends');
  await page.locator('.setting-item').first().click();
  await save();
  await openSetting('trends');
  assert.match(await page.textContent('.setting-item'), /Hidden/);
  await page.locator('.setting-item').first().click();
  await save();
  await openSetting('deleted');
  await page.locator('.setting-item').first().click();
  await page.click('#purge-setting');
  assert.match(await page.textContent('#dialog-title'), /Delete forever/);
  await page.click('#settings-editor .danger');
  await page.waitForSelector('body > .save-notice[data-state=saved]');
  assert.match(await page.innerText('.save-notice'), /permanently deleted/);
  await openSetting('deleted');
  await page.click('.setting-item');
  await save();
  await openSetting('deleted');
  assert.match(await page.textContent('.setting-list'), /Nothing here/);
  await page.click('#close-dialog');
  await page.click('[data-action=delete-account]');
  await page.waitForSelector('#confirm-delete');
  await page.click('#close-dialog');
  assert.ok(await page.evaluate(() => window.hasConversation() && window.hasScope()));
  await page.click('#ask-open');
  assert.equal(await page.inputValue('#ask-input'), 'Draft question');
  await page.click('#close-dialog');

  await page.evaluate(() => { location.hash = 'wealth'; });
  await page.click('[data-action=debt]');
  await page.click('[data-add-loan]');
  for (const [key,value] of Object.entries({title:'Test loan',principal:12000,rate:5,term:36})) {
    await page.fill('#debt-edit [name='+key+']', String(value));
  }
  await page.check('#debt-edit input[required][type=checkbox]');
  await page.click('#debt-edit .primary');
  await page.selectOption('[data-loan] select[name=mode]', 'monthly');
  await page.fill('[data-loan] input[name=extra]', '25');
  await hold('[data-loan] .primary');
  assert.ok(await page.isDisabled('[data-edit-loan]') && await page.isDisabled('[data-add-loan]'));
  await page.click('#close-dialog');
  await page.waitForSelector('body > .save-notice');
  await finish(true);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.click('[data-action=debt]');
  assert.equal(await page.inputValue('[data-loan] input[name=extra]'), '25');
  await page.click('#close-dialog');
  assert.equal(await page.evaluate(() => window.pulls), 1);
  await page.evaluate(() => { location.hash = 'settings'; });
  await openSetting('profile');
  await page.fill('#settings-editor input', 'Late name');
  await hold('#settings-editor .primary');
  await page.click('#close-dialog');
  await page.click('[data-action=logout]');
  await page.waitForSelector('#live-email');
  await page.evaluate(() => window.finishSave(true));
  await page.waitForFunction(() => !window.finishSave);
  assert.equal(await page.locator('.save-notice').count(), 0);
  await checkCleared();
  await login();
  await startConversation();
  await page.click('[data-action=coming-up]');
  await page.click('[data-coming-up-tab=changes]');
  await dismiss.waitFor();
  await page.evaluate(() => {
    window.testAuth.signOut = async () => { throw Error('synthetic offline'); };
    localStorage.setItem('averlen.web.lastActivity', String(Date.now() - 24 * 60 * 60 * 1000));
    window.dispatchEvent(new Event('focus'));
  });
  await checkCleared();
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', {persisted:true})));
  await checkCleared();
  await page.click('#apple-signin');
  await page.waitForSelector('[data-action=coming-up]');
  await startConversation();
  await page.evaluate(() => window.switchTestAccount());
  await page.waitForSelector('.profile strong:text-is("Test account-second")', { state: 'attached' });
  assert.equal(await page.evaluate(() => window.hasConversation() || document.body.textContent.includes('Synthetic Power')), false);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted:true })));
  assert.equal(await page.evaluate(() => window.hasRecords() || window.hasMerchants()), false);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted:true })));
  await page.waitForSelector('[data-action=coming-up]');
  await page.evaluate(() => { location.hash = 'account'; });
  await page.click('[data-action=delete-account]');
  await page.fill('#confirm-password', 'sample-password');
  await page.fill('#confirm-delete', 'DELETE');
  await page.click('#live-account-action [type=submit]');
  await checkCleared();
  await page.goto(origin + '/preview/');
  await page.waitForSelector('[data-action=coming-up]');
  assert.deepEqual(errors, []);
  console.log('Browser checks passed at width', width);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  try { for (const width of [1280, 390, 320]) await check(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
