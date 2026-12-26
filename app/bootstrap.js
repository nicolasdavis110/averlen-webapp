import { configuration } from './config.js?v=fd0c21d8ad';
import { createFirebaseAdapter } from './firebase.js?v=fd0c21d8ad';
import { createConnection, safeMessage } from './connection.js?v=fd0c21d8ad';
import { attachLiveConnection } from '../preview/app.js?v=fd0c21d8ad';
import { openBankWindow } from './plaid.js?v=fd0c21d8ad';
import { ACTIVITY_KEY } from './idle.js?v=fd0c21d8ad';

async function deviceId(uid) {
  const key = `averlen.web.device.${uid}`;
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[\da-f-]{36}$/i.test(existing)) return existing;
    const value = crypto.randomUUID(); localStorage.setItem(key, value); return value;
  } catch { return crypto.randomUUID(); }
}
// No live credentials in embedded frames, file previews, development origins,
// or unverified domains. The separate sample preview is always network-isolated.
if (!configuration.enabled || window.top !== window.self || !configuration.allowedOrigins.includes(location.origin)) {
  attachLiveConnection({ ...configuration, enabled: false }, null, safeMessage);
} else {
  try {
    const auth = await createFirebaseAdapter(configuration.firebase, configuration.apple);
    let storage = null; try { storage = localStorage; } catch { /* blocked */ }
    let connection;
    attachLiveConnection(configuration, onState => {
      connection = createConnection({
        auth, baseUrl: configuration.backendUrl, deviceId, onState, activity: { storage }, openBankWindow,
      });
      return connection;
    }, safeMessage);
    for (const type of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
      addEventListener(type, () => connection.activity(), { passive: true, capture: true });
    }
    // Merely returning to a tab isn't activity. Check before redrawing it.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) connection.checkIdle();
    }, true);
    addEventListener('focus', () => connection.checkIdle());
    addEventListener('storage', event => {
      if (event.key === ACTIVITY_KEY || event.key == null) connection.checkIdle();
    });
  } catch {
    attachLiveConnection({ ...configuration, enabled: false }, null, safeMessage);
  }
}
