import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createAppleSignIn, loadApple } from '../apple.js';
import { adaptFirebase } from '../firebase.js';
import { configuration } from '../config.js';

const settle = () => new Promise(resolve => setTimeout(resolve, 5));
const options = { clientId: 'web-test', redirectURI: 'https://app.example.com/' };
function fakeApple(reply = request => ({ authorization: { id_token: 'token', state: request.state } })) {
  const inits = [], requests = [];
  const api = { init: config => inits.push(config), signIn: async request => { requests.push(request); return reply(request); } };
  return { inits, requests, load: async () => api };
}

test('Apple gets a hashed one-time value and Firebase the matching original, new each time', async () => {
  const apple = fakeApple(), direct = createAppleSignIn({ ...options, load: apple.load });
  const first = await direct.signIn(); await settle();
  const second = await direct.signIn();
  assert.deepEqual(apple.inits, [{ ...options, scope: 'name email', usePopup: true }]);
  [first, second].forEach((result, index) => {
    assert.equal(result.idToken, 'token');
    assert.equal(apple.requests[index].nonce, createHash('sha256').update(result.rawNonce).digest('hex'));
    assert.notEqual(apple.requests[index].state, result.rawNonce);
  });
  assert.notEqual(first.rawNonce, second.rawNonce);
  assert.notEqual(apple.requests[0].state, apple.requests[1].state);
});
test('once prepared, a click opens Apple straight away so the browser does not block it', async () => {
  const apple = fakeApple(), direct = createAppleSignIn({ ...options, load: apple.load });
  direct.prepare(); direct.prepare(); await settle();
  const adapter = await adaptFirebase(fakeSdk([]), {}, direct);
  const result = adapter.signInApple();
  assert.equal(apple.requests.length, 1); // before anything was awaited
  await result;
});
test('closing, blocking and odd replies give clear errors, and trying again works', async () => {
  for (const [error, code] of [['popup_closed_by_user', 'popup-closed-by-user'], ['user_cancelled_authorize', 'popup-closed-by-user'], ['popup_blocked_by_browser', 'popup-blocked'], ['other', 'apple-sign-in-failed']]) {
    let fail = true;
    const apple = fakeApple(request => { if (fail) throw { error }; return { authorization: { id_token: 'token', state: request.state } }; });
    const direct = createAppleSignIn({ ...options, load: apple.load });
    await assert.rejects(direct.signIn(), { code: `auth/${code}` });
    fail = false; assert.equal((await direct.signIn()).idToken, 'token');
  }
  for (const reply of [() => undefined, () => ({ authorization: { id_token: 'token', state: 'someone-else' } }), request => ({ authorization: { state: request.state } })]) {
    await assert.rejects(createAppleSignIn({ ...options, load: fakeApple(reply).load }).signIn(), { code: 'auth/apple-sign-in-failed' });
  }
});
test('a blocked Apple script fails clearly and can be tried again', async () => {
  const added = [], scope = {};
  const page = { createElement: () => ({ remove() { this.removed = true; } }), head: { append: script => added.push(script) } };
  const first = loadApple({ page, scope }), same = loadApple({ page, scope });
  assert.equal(added.length, 1);
  added[0].onerror(); await assert.rejects(first, { code: 'auth/network-request-failed' }); await assert.rejects(same);
  assert.equal(added[0].removed, true);
  const second = loadApple({ page, scope }); scope.AppleID = { auth: {} }; added[1].onload();
  assert.equal(await second, scope.AppleID.auth);
});

function fakeSdk(calls) {
  return {
    browserLocalPersistence: 'local', setPersistence: async () => {},
    OAuthProvider: class { constructor(id) { this.id = id; } addScope() {} credential(value) { return { id: this.id, ...value }; } },
    EmailAuthProvider: { credential: (email, password) => ({ email, password }) },
    onAuthStateChanged: (auth, callback) => { calls.push('subscribed'); callback(null); },
    signInWithCredential: async (auth, credential) => calls.push(['signIn', credential]),
    reauthenticateWithCredential: async (user, credential) => calls.push(['reauthenticate', user.uid, credential]),
    signInWithPopup: async () => calls.push('signInPopup'), reauthenticateWithPopup: async () => calls.push('reauthenticatePopup'),
  };
}
const appleUser = { uid: 'a', providerData: [{ providerId: 'apple.com' }] };
const emailUser = { uid: 'b', email: 'b@example.com', providerData: [{ providerId: 'password' }, { providerId: 'apple.com' }] };

test('sign-in and confirming identity both use Apple directly, and passwords are unchanged', async () => {
  const calls = []; let prepared = 0;
  const direct = { prepare: () => { prepared++; }, signIn: async () => ({ idToken: 'token', rawNonce: 'raw' }) };
  const adapter = await adaptFirebase(fakeSdk(calls), {}, direct);
  const credential = { id: 'apple.com', idToken: 'token', rawNonce: 'raw' };
  adapter.subscribe(() => {}); assert.equal(prepared, 1);
  assert.equal(adapter.provider(emailUser), 'password'); assert.equal(prepared, 1);
  assert.equal(adapter.provider(appleUser), 'apple.com'); assert.equal(prepared, 2);
  await adapter.signInApple(); await adapter.reauthenticate(appleUser, ''); await adapter.reauthenticate(emailUser, 'secret');
  assert.deepEqual(calls, ['subscribed', ['signIn', credential], ['reauthenticate', 'a', credential], ['reauthenticate', 'b', { email: 'b@example.com', password: 'secret' }]]);
});
test('with Apple’s own sign-in switched off, Firebase’s window still works', async () => {
  const calls = [], adapter = await adaptFirebase(fakeSdk(calls), {});
  await adapter.signInApple(); await adapter.reauthenticate(appleUser, '');
  assert.deepEqual(calls, ['signInPopup', 'reauthenticatePopup']);
});
test('the page allows only Apple’s one script, and Apple returns to the app’s own address', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  const scripts = html.match(/script-src ([^;]+)/)[1].split(' ').filter(source => source.includes('apple'));
  assert.deepEqual(scripts, ['https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js']);
  assert.ok(configuration.allowedOrigins.includes(new URL(configuration.apple.redirectURI).origin));
});
