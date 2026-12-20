// Only an explicit, successful sign-in can start a new inactivity window.
// Restoring Firebase auth or reloading a tab must not extend that window.
export const IDLE_TIMEOUT_MS = 24 * 60 * 60 * 1000;
export const ACTIVITY_KEY = 'averlen.web.lastActivity';
const WRITE_EVERY_MS = 30 * 1000;

export function createIdleGuard({
  storage, now = () => Date.now(), timeoutMs = IDLE_TIMEOUT_MS, onExpire,
}) {
  let active = false, lastWrite = 0, memory = null, timer;
  function lastActivity() {
    if (memory != null) return memory;
    try {
      const raw = storage?.getItem(ACTIVITY_KEY);
      if (/^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw))) return Number(raw);
    } catch { /* Without a trustworthy time a stored session cannot resume. */ }
    return null;
  }
  function write(at) {
    lastWrite = at;
    if (storage && memory == null) {
      try { storage.setItem(ACTIVITY_KEY, String(at)); return; }
      catch { /* A fresh sign-in may still use this tab's timer. */ }
    }
    memory = at;
  }
  function stop() {
    clearTimeout(timer);
    active = false; memory = null; lastWrite = 0;
  }
  function end() {
    stop();
    try { storage?.removeItem(ACTIVITY_KEY); } catch { /* Remain locked locally. */ }
  }
  function remaining() {
    const at = now(), last = lastActivity();
    return last == null || last > at ? 0 : timeoutMs - (at - last);
  }
  function check() {
    if (!active || remaining() > 0) return false;
    end();
    onExpire();
    return true;
  }
  function schedule() {
    clearTimeout(timer);
    if (!active || check()) return;
    timer = setTimeout(schedule, Math.max(1, remaining()));
    timer.unref?.(); // Node test runner
  }
  return {
    // Called once when admitting a signed-in user, before the first request.
    start(fresh = false) {
      // A same-tab refresh can keep a running memory-only clock. A newly
      // opened page has no such clock, so it must validate persisted time.
      if (!fresh && active) return !check();
      stop();
      if (fresh) write(now());
      active = true;
      schedule();
      return active;
    },
    touch() {
      if (!active || check()) return;
      const at = now();
      if (at - lastWrite < WRITE_EVERY_MS) return;
      write(at);
      schedule();
    },
    check, stop, end,
  };
}
