// Apple's own web sign-in. Safari can show Apple's sheet over this page and
// other browsers open Apple's page, so nobody sees Firebase's blank helper
// window. The result is an identity token that Firebase checks and exchanges.
const SCRIPT = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
let loading = null;
const failure = code => Object.assign(new Error(code), { code });

export function loadApple({ page = document, scope = globalThis, timeoutMs = 20000 } = {}) {
  if (scope.AppleID?.auth) return Promise.resolve(scope.AppleID.auth);
  loading ??= new Promise((resolve, reject) => {
    const script = page.createElement('script');
    const finish = () => { clearTimeout(timer); if (scope.AppleID?.auth) resolve(scope.AppleID.auth); else { script.remove(); reject(failure('auth/network-request-failed')); } };
    const timer = setTimeout(finish, timeoutMs);
    script.onload = finish; script.onerror = finish;
    script.src = SCRIPT; script.async = true;
    page.head.append(script);
  }).finally(() => { loading = null; });
  return loading;
}

const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
// Apple is given only the hash; Firebase is given the original and checks that
// they match, so a token captured from another sign-in can't be reused.
async function attempt() {
  const rawNonce = random();
  const nonce = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawNonce))));
  return { rawNonce, nonce, state: random() };
}
// Apple rejects with { error: '<code>' }, not an Error.
function appleError(error) {
  switch (error?.error) {
    case 'popup_closed_by_user': case 'user_cancelled_authorize': case 'user_trigger_new_signin_flow': return failure('auth/popup-closed-by-user');
    case 'popup_blocked_by_browser': return failure('auth/popup-blocked');
    default: return failure('auth/apple-sign-in-failed');
  }
}

export function createAppleSignIn({ clientId, redirectURI, load = loadApple }) {
  let ready = null, preparing = null, initialized = null;
  // Browsers only let a click open Apple's window if nothing slow happens in
  // between, so the script and one-time values are fetched beforehand.
  function prepare() {
    if (ready) return Promise.resolve();
    preparing ??= Promise.all([load(), attempt()]).then(([apple, values]) => {
      if (initialized !== apple) { apple.init({ clientId, scope: 'name email', redirectURI, usePopup: true }); initialized = apple; }
      ready = { apple, ...values };
    }).finally(() => { preparing = null; });
    return preparing;
  }
  return {
    // Best effort: a failure here is reported if the person asks to sign in.
    prepare: () => { void prepare().catch(() => {}); },
    async signIn() {
      if (!ready) await prepare();
      const { apple, rawNonce, nonce, state } = ready;
      ready = null; // one-time values are never used twice
      let result;
      try { result = await apple.signIn({ nonce, state }); }
      catch (error) { throw appleError(error); }
      finally { void prepare().catch(() => {}); }
      const { id_token: idToken, state: returned } = result?.authorization ?? {};
      if (typeof idToken !== 'string' || !idToken || returned !== state) throw failure('auth/apple-sign-in-failed');
      return { idToken, rawNonce };
    },
  };
}
