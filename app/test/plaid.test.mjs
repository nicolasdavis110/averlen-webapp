import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadPlaid, openBankWindow } from '../plaid.js';

function fakePlaid() {
  const calls = []; let options;
  return { calls, options: () => options, load: async () => ({ create(config) {
    options = config; queueMicrotask(() => config.onLoad());
    return { open: () => calls.push('open'), destroy: () => calls.push('destroy') };
  } }) };
}
const later = () => new Promise(resolve => setTimeout(resolve, 5));

test('the bank window reports how it ended, opens once and is cleaned up', async () => {
  for (const [finish, outcome] of [[o => o.onSuccess('public-token', {}), 'finished'], [o => o.onExit(null, {}), 'closed'], [o => o.onExit({ error_code: 'X' }, {}), 'error']]) {
    const plaid = fakePlaid(), order = plaid.calls;
    const result = openBankWindow('link-test', { load: plaid.load, onOpen: () => order.push('ready') });
    await later(); assert.equal(plaid.options().token, 'link-test');
    finish(plaid.options()); plaid.options().onExit(null, {});
    assert.equal(await result, outcome); await later();
    assert.deepEqual(order, ['ready', 'open', 'destroy']);
  }
});
test('signing out closes the bank window at once, and one that never loads gives up', async () => {
  const plaid = fakePlaid(), stop = new AbortController();
  const result = openBankWindow('link-test', { load: plaid.load, signal: stop.signal });
  await later(); stop.abort();
  assert.equal(await result, 'closed'); await later();
  assert.deepEqual(plaid.calls, ['open', 'destroy']);
  await assert.rejects(openBankWindow('t', { readyMs: 5, load: async () => ({ create: () => ({ destroy() {} }) }) }), { code: 'BANK_WINDOW_FAILED' });
});
test('a blocked Plaid script fails clearly and can be tried again', async () => {
  const added = [], scope = {};
  const page = { createElement: () => ({ remove() { this.removed = true; } }), head: { append: script => added.push(script) } };
  const first = loadPlaid({ page, scope }), same = loadPlaid({ page, scope });
  assert.equal(added.length, 1);
  added[0].onerror(); await assert.rejects(first, { code: 'BANK_WINDOW_FAILED' }); await assert.rejects(same);
  assert.equal(added[0].removed, true);
  const second = loadPlaid({ page, scope }); scope.Plaid = { create() {} }; added[1].onload();
  assert.equal(await second, scope.Plaid);
  assert.ok(added.every(script => script.src === 'https://cdn.plaid.com/link/v2/stable/link-initialize.js'));
});
test('the page allows Plaid only what its window needs, and never loads it up front', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  const rule = name => policy.split(';').map(part => part.trim()).find(part => part.startsWith(`${name} `));
  assert.match(rule('script-src'), / https:\/\/cdn\.plaid\.com\/link\/v2\/stable\/link-initialize\.js$/);
  assert.doesNotMatch(rule('script-src'), /unsafe|\*/);
  assert.match(rule('frame-src'), / https:\/\/cdn\.plaid\.com$/);
  assert.match(rule('connect-src'), / https:\/\/production\.plaid\.com$/);
  assert.doesNotMatch(html, /<script[^>]+plaid/);
});
