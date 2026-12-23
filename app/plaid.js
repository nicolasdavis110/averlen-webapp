// Opens Plaid's own window so a person can sign in to a bank again. Their bank
// sign-in goes to Plaid and the bank, never through this page. The script must
// come from Plaid's address (their rule), so it is loaded only when somebody
// asks to sign in to a bank, never on an ordinary visit.
const SCRIPT = 'https://cdn.plaid.com/link/v2/stable/link-initialize.js';
let loading = null;
const failed = () => Object.assign(new Error('BANK_WINDOW_FAILED'), { code: 'BANK_WINDOW_FAILED' });

export function loadPlaid({ page = document, scope = globalThis, timeoutMs = 20000 } = {}) {
  if (scope.Plaid?.create) return Promise.resolve(scope.Plaid);
  loading ??= new Promise((resolve, reject) => {
    const script = page.createElement('script');
    const finish = () => { clearTimeout(timer); if (scope.Plaid?.create) resolve(scope.Plaid); else { script.remove(); reject(failed()); } };
    const timer = setTimeout(finish, timeoutMs);
    script.onload = finish; script.onerror = finish;
    script.src = SCRIPT; script.async = true;
    page.head.append(script);
  }).finally(() => { loading = null; });
  return loading;
}

// Resolves 'finished', 'closed' (the person stopped) or 'error' once Plaid's
// window is gone. onOpen runs just before it appears. If the signal aborts
// (sign-out, another account), the window closes at once. Plaid's public token
// is ignored: signing in again keeps the same connection.
export async function openBankWindow(token, { signal, onOpen = () => {}, load = loadPlaid, readyMs = 30000 } = {}) {
  const plaid = await load();
  if (signal?.aborted) return 'closed';
  return new Promise((resolve, reject) => {
    let handler = null, done = false, timer = null;
    const end = (settle, value) => {
      if (done) return;
      done = true; clearTimeout(timer); signal?.removeEventListener('abort', stop);
      // After Plaid's own callback has returned, remove what it added.
      setTimeout(() => { try { handler?.destroy(); } catch { /* already gone */ } }, 0);
      settle(value);
    };
    const stop = () => end(resolve, 'closed');
    signal?.addEventListener('abort', stop, { once: true });
    timer = setTimeout(() => end(reject, failed()), readyMs);
    try {
      handler = plaid.create({
        token,
        onLoad: () => {
          if (done) return;
          clearTimeout(timer);
          try { onOpen(); handler.open(); } catch { end(reject, failed()); }
        },
        onSuccess: () => end(resolve, 'finished'),
        onExit: error => end(resolve, error ? 'error' : 'closed'),
      });
    } catch { end(reject, failed()); }
  });
}
