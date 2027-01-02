import { mergeLoanEdits } from '../preview/planning.js?v=732cb91f29';
import { MAX_HISTORY } from '../preview/conversation.js?v=732cb91f29';
import { createIdleGuard } from './idle.js?v=732cb91f29';
import { normalizeSnapshot, normalizeBankAccounts, accountsTurnedOff, canSwitchAccounts, applyConfirmedChanges } from './data.js?v=732cb91f29';

// The answer as lines the page lays out (sentences, list headings, rows and
// notes), when the server sends them; anything unexpected and the plain text
// is shown instead. Every value is text, shown escaped.
const LINE_KINDS = new Set(['p', 'head', 'row', 'note']);
const lineText = (value, most = 400) => (typeof value === 'string' ? value.trim().slice(0, most) : '');
export function answerBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0 || blocks.length > 6) return null;
  const clean = [];
  for (const block of blocks) {
    if (!Array.isArray(block) || block.length === 0 || block.length > 40) return null;
    const lines = [];
    for (const line of block) {
      if (!line || typeof line !== 'object' || !LINE_KINDS.has(line.t)) return null;
      if (line.t === 'row') {
        const name = lineText(line.name, 80), value = lineText(line.value, 80);
        if (!name || !value) return null;
        lines.push({ t: 'row', name, quoted: line.quoted === true, value, detail: lineText(line.detail, 160) });
      } else {
        const text = lineText(line.text, 700);
        if (!text) return null;
        lines.push({ t: line.t, text });
      }
    }
    clean.push(lines);
  }
  return clean;
}

// An incomplete explanation could change what the figures mean. If any line
// is invalid, omit the optional disclosure rather than dropping or clipping it.
function calculationDetails(result) {
  const { details } = result;
  if (result.outcome !== 'answered' || !Array.isArray(details) || details.length > 12 ||
      !details.every(line => typeof line === 'string' && line.trim() && line.length <= 300)) return [];
  return details.map(line => line.trim());
}

// When the question allowance starts again, as the server reports it: an ISO
// time within the next ~32 days, or '' if missing or implausible.
export function resetTime(value, now = Date.now()) {
  const at = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isFinite(at) && at > now - 86_400_000 && at < now + 33 * 86_400_000 ? new Date(at).toISOString() : '';
}
export class ConnectionError extends Error {
  constructor(code, status = 0) { super(code); this.code = code; this.status = status; }
}
export function safeMessage(error) {
  const messages = {
    'auth/invalid-credential': 'The email or password was not recognized.',
    'auth/wrong-password': 'The email or password was not recognized.',
    'auth/user-not-found': 'The email or password was not recognized.',
    'auth/too-many-requests': 'Too many attempts. Please wait a little and try again.',
    'auth/network-request-failed': 'Could not reach sign-in. Check your connection and try again.',
    'auth/popup-closed-by-user': 'Sign-in was closed. You can try again.',
    'auth/popup-blocked': 'Allow the sign-in window and try again.',
    'auth/apple-sign-in-failed': 'Apple sign-in did not finish. Please try again.',
    'auth/user-mismatch': 'That is a different Apple Account. Use the one you signed in with.',
    'auth/unauthorized-domain': 'Web sign-in is still being configured for this address.',
    'auth/operation-not-allowed': 'This sign-in method is not ready on the website yet.',
    'auth/account-exists-with-different-credential': 'Use the sign-in method originally used for your Averlen account.',
    NETWORK: 'Could not reach Averlen. Check your connection and try again.',
    REQUEST_BUSY: 'Please wait for the current request to finish, then try again.',
    RATE_LIMITED: 'Too many attempts. Please wait a little and try again.',
    NOT_REGISTERED: 'No existing Averlen account was found. Use the iPhone or iPad app to finish setup, then try signing in again.',
    EMAIL_NOT_VERIFIED: 'Verify your email using the link from Averlen, then try again.',
    HOUSEHOLD_CHANGED: 'Your household changed. Reload your account before continuing.',
    SESSION_CHANGED: 'Your sign-in changed. Please try again with the current account.',
    TRANSFER_OWNERSHIP_FIRST: 'Transfer household ownership to your partner in the iPhone or iPad app before deleting your account.',
    ACCOUNT_DELETION_FINALIZING: 'Your previous account deletion is still finishing. Try again shortly.',
    REAUTH_REQUIRED: 'Please confirm your identity again before continuing.',
    WEB_NOT_READY: 'Web sign-in is being prepared. You can explore the sample preview for now.',
    WEEKLY_EMAIL_OFF: 'The weekly email isn’t available right now.',
    WEEKLY_EMAIL_FAILED: 'The weekly email setting couldn’t be loaded or saved. Please try again.',
    WEEKLY_EMAIL_PLAN: 'The weekly email needs an active Averlen plan. Manage your plan in the iPhone or iPad app.',
    WEEKLY_EMAIL_NOTICE_CHANGED: 'This page is out of date. Reload it to see how the weekly email works now.',
    INVALID_TIME_ZONE: 'Averlen couldn’t read this device’s time zone, which it needs to know when to send the email.',
    AI_QUESTIONS_OFF: 'Questions aren’t available right now. Please try again later.',
    INVALID_QUESTION: 'Ask a question of up to 300 characters.',
    MONTHLY_QUESTION_LIMIT: 'You’ve used this month’s questions. They’ll be back on the 1st.',
    QUESTION_IN_PROGRESS: 'Another question is still being answered. Try again in a moment.',
    QUESTION_CANCELLED: 'That question was stopped.',
    ASK_RATE_LIMITED: 'Too many questions at once. Try again in a moment.',
    QUESTION_FAILED: 'Sorry, that question couldn’t be answered right now. Please try again.',
    AI_CONSENT_REQUIRED: 'Turn on AI questions first.',
    AI_PARTNER_CONSENT_REQUIRED: 'Your partner also needs to turn on AI questions, because answers can use the bank records you share.',
    AI_MEMBERS_CHANGED: 'Someone joined or left your household. Please read the notice again.',
    AI_DECISION_CHANGED: 'Your choice changed on another device or tab. Check it here and try again.',
    AI_SHARING_CHANGED: 'Sharing changed, so we stopped this question. Some details may already have been sent.',
    AI_NOTICE_CHANGED: 'This page is out of date. Reload it to see how AI questions work now.',
    SUBSCRIPTION_REQUIRED: 'Questions need an active Averlen plan. Manage your plan in the iPhone or iPad app.',
    HOUSEHOLD_BUSY: 'Averlen is finishing another update. Please try again in a moment.',
    NOT_OWNER: 'Only the household owner can do that.',
    MEMBER_NOT_FOUND: 'That person is no longer in your household. Reload to see who is.',
    BANK_NOT_YOURS: 'Only the person who connected this bank can disconnect it.',
    BANK_NOT_DISCONNECTED: 'This bank couldn’t be disconnected, so it’s still connected. Please try again in a moment.',
    ACCOUNT_NOT_YOURS: 'Only the person who connected this bank can turn its accounts off or on.',
    ACCOUNT_NOT_FOUND: 'This bank no longer shares that account. Reload to see your current accounts.',
    ACCOUNT_NOT_CHANGED: 'This account couldn’t be changed, so it’s still as it was. Please try again in a moment.',
    HISTORY_NOT_READY: 'This bank is still sending its older transactions, so nothing was changed. Try again later today.',
    ACCOUNT_UNCONFIRMED: 'We couldn’t confirm whether this account was changed. Check your connection, then open Connected banks again to see.',
    ITEM_LOGIN_REQUIRED: 'This bank needs you to sign in again first.',
    BANK_SIGN_IN_NOT_YOURS: 'Only the person who connected this bank can sign in to it again.',
    BANK_SIGN_IN_OFF: 'Signing in to a bank isn’t available on the website yet. Use the iPhone or iPad app for now.',
    BANK_SIGN_IN_UNFINISHED: 'This bank still needs you to sign in again. Please try once more in a moment.',
    BANK_WINDOW_FAILED: 'The bank sign-in window couldn’t open. Check your connection, turn off any content blocker for this page and try again.',
    BANK_GONE: 'This bank is no longer connected. Reload to see your current banks.',
    BANK_UNCONFIRMED: 'We couldn’t confirm whether this bank was disconnected. Check your connection, then open Connected banks again to see.',
    INVITE_EMAIL: 'Enter a full email address, like name@example.com.',
    INVITE_SELF: 'That’s your own email. Enter the one your partner signs in to Averlen with.',
    INVITE_PENDING: 'An invite is already waiting. Cancel it before sending another.',
    INVITE_PLAN: 'Inviting someone needs an active Averlen plan. Manage your plan in the iPhone or iPad app.',
    INVITE_LIMIT: 'Too many invites were sent in the last hour. Please try again later.',
    INVITE_UNCONFIRMED: 'We couldn’t confirm whether the invite was created. Open Household again: if it’s listed there, cancel it and send a new one.',
    HOUSEHOLD_FULL: 'Your household already has two people.',
    LEAVE_TRANSFER_FIRST: 'You own this household. Transfer ownership to your partner in the iPhone or iPad app before leaving.',
    LEAVE_UNCONFIRMED: 'We couldn’t confirm whether you left. Check your connection, then reload Averlen to see.',
    INVITE_NOT_FOUND: 'That invite was already used or cancelled. Reload to see what’s pending.',
  };
  return messages[error?.code] || (error?.status === 401 ? 'Your sign-in expired. Please sign in again.' : 'Could not finish this request. Please try again.');
}

// auth is an injected Firebase adapter. This separation keeps credentials,
// account races, and destructive request ordering independently testable.
export const MAX_QUESTION_LENGTH = 300;
// Same clean-up as the server: control characters become spaces, runs of
// whitespace collapse, and the result must be 1-300 characters.
export function cleanQuestion(value) {
  const text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return text && text.length <= MAX_QUESTION_LENGTH ? text : null;
}
// Opaque and never rendered, logged, decoded or persisted. The server checks
// authenticity, owner, consent revision and expiry on the next request.
const validContext = value => typeof value === 'string' && value.length <= 4096 && /^[A-Za-z0-9_-]+$/.test(value);
const outcomes = new Set(['answered', 'clarify', 'advice', 'off_topic', 'cannot_answer', 'failed']);
// The server's reply about AI questions: agreed (on for this person),
// householdReady (on for everyone, so questions work), savedOn (their last
// saved choice was on, even if it no longer counts), available (the
// question bar is switched on for this household), roster (the household's
// members) and decision (this person's current choice), both sent back when
// turning it on, so a stale page can't turn it on over a newer choice.
const consentResult = result => ({
  agreed: result.agreed === true, householdReady: result.household_ready === true, savedOn: result.saved_on === true, available: result.available === true,
  roster: typeof result.roster === 'string' ? result.roster : '', decision: typeof result.decision === 'string' ? result.decision : '',
  // Changes whenever anyone's choice or the members change; '' unless on.
  revision: typeof result.revision === 'string' ? result.revision : '',
  noticeVersion: typeof result.notice_version === 'string' ? result.notice_version : '',
});

// The person's own weekly email choice.
const weeklyResult = result => ({
  available: result.available === true, enabled: result.enabled === true,
  timeZone: typeof result.time_zone === 'string' ? result.time_zone.slice(0, 64) : '',
  noticeVersion: typeof result.notice_version === 'string' ? result.notice_version : '',
  // The wording this person agreed to; '' if they never did.
  agreedVersion: typeof result.agreed_version === 'string' ? result.agreed_version : '',
});

// The page people open to join. The code is the invite itself, so a reply that
// isn't in the server's format is refused rather than shown as a link.
export function inviteLink(code) {
  if (typeof code !== 'string' || !/^CANDOR(-[2-9A-HJKMNP-Z]{4}){4}$/.test(code)) throw new ConnectionError('INVITE_UNCONFIRMED');
  return `https://averlen.app/invite/?code=${code}`;
}

// The server's household answer, kept to what the page shows. Text fields are
// shown escaped by the page; ids are checked here.
export function householdResult(result) {
  const text = (value, max = 200) => typeof value === 'string' ? value.trim().slice(0, max) : '';
  const id = text(result?.household?.id, 64);
  if (!id || !Array.isArray(result?.members)) throw new ConnectionError('INVALID_RESPONSE');
  const members = result.members.slice(0, 20).map(m => ({
    id: text(m?.id, 64), name: text(m?.display_name), email: text(m?.email, 320),
    joinedAt: text(m?.joined_at, 40), isOwner: m?.is_owner === true, isYou: m?.is_you === true,
  })).filter(m => m.id);
  const invites = (Array.isArray(result.pending_invites) ? result.pending_invites : []).slice(0, 20).map(i => ({
    id: text(i?.id, 64), email: text(i?.invited_email, 320), expiresAt: text(i?.expires_at, 40),
  })).filter(i => i.id);
  return { id, name: text(result.household.name), members, invites, inviteCount: Number.isSafeInteger(result.pending_invite_count) ? result.pending_invite_count : invites.length, youOwn: members.some(m => m.isYou && m.isOwner) };
}

// The household's bank connections, kept to what the page shows. canManage is
// true only for the person who connected the bank; the server enforces it too.
export function bankList(result) {
  if (!Array.isArray(result?.items)) throw new ConnectionError('INVALID_RESPONSE');
  return result.items.slice(0, 50).map(item => {
    if (typeof item?.item_id !== 'string' || !item.item_id) throw new ConnectionError('INVALID_RESPONSE');
    const name = typeof item.institution_name === 'string' ? item.institution_name.trim().slice(0, 200) : '';
    return { id: item.item_id, name: name || 'Connected bank', canManage: item.can_manage === true };
  });
}

export function createConnection({ auth, baseUrl, fetchImpl = fetch, deviceId, onState, activity, openBankWindow = null, timeoutMs = 20000, askTimeoutMs = 60000 }) {
  if (!/^https:\/\/[^/]+\/?$/.test(baseUrl)) throw new ConnectionError('INVALID_BACKEND');
  let generation = 0, controller = new AbortController(), current = null, snapshot = null, busy = false;
  let locked = false, signingIn = false, suspended = false, signingOut = null, asking = false, askStop = null;
  const idle = activity && createIdleGuard({ ...activity, onExpire() {
    // Clear the view and abort requests synchronously, even if Firebase fails.
    void signOut().catch(() => {});
  } });
  function clear(phase = 'signed-out') {
    generation++; controller.abort(); controller = new AbortController(); current = null; snapshot = null;
    onState({ phase });
  }
  function signOut(phase = 'signed-out') {
    if (signingOut) return signingOut;
    locked = true;
    idle?.end();
    clear(phase);
    signingOut = auth.signOut().finally(() => { signingOut = null; });
    return signingOut;
  }
  async function signIn(action) {
    if (signingIn || signingOut) throw new ConnectionError('REQUEST_BUSY');
    signingIn = true;
    try {
      // Firebase can notify observers before the sign-in promise resolves.
      // Wait for success before granting a fresh clock, including Apple popups.
      const result = await action();
      const user = auth.currentUser();
      if (!user || (result?.user && result.user.uid !== user.uid)) throw new ConnectionError('SESSION_CHANGED');
      locked = false;
      idle?.start(true);
      if (!suspended) void load(user, true);
    } finally { signingIn = false; }
  }
  function capture() {
    idle?.check();
    const user = auth.currentUser();
    if (!user || !current || user.uid !== current.uid) throw new ConnectionError('SESSION_CHANGED');
    return { user, generation, signal: controller.signal };
  }
  function assertCurrent(context) {
    idle?.check();
    if (context.signal.aborted || context.generation !== generation || auth.currentUser()?.uid !== context.user.uid || current?.uid !== context.user.uid) throw new ConnectionError('SESSION_CHANGED');
  }
  // The question bar's own requests: a server without it answers a bare 404,
  // which means switched off, not an account problem.
  async function askRequest(path, options) {
    try { return await request(path, options); }
    catch (error) {
      if (error.status === 404 && !error.fromAverlen) throw new ConnectionError('AI_QUESTIONS_OFF', 404);
      throw error;
    }
  }
  // cancel: stops this one request (the question bar's Turn off).
  async function request(path, { method = 'GET', context = capture(), fresh = false, body: payload, timeout = timeoutMs, cancel = null } = {}) {
    assertCurrent(context);
    const token = await auth.token(context.user, fresh); assertCurrent(context);
    if (cancel?.aborted) throw new ConnectionError('QUESTION_CANCELLED');
    let response;
    const deadline = new AbortController(), timer = setTimeout(() => deadline.abort(), timeout);
    const abort = () => deadline.abort(); context.signal.addEventListener('abort', abort, { once: true });
    cancel?.addEventListener('abort', abort, { once: true });
    try {
      response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}${path}`, {
        method, headers: { Authorization: `Bearer ${token}`, 'X-App-Version': 'web-0.1', 'X-Device-Platform': 'web', ...(payload ? { 'Content-Type': 'application/json' } : {}) },
        ...(payload ? { body: JSON.stringify(payload) } : {}),
        credentials: 'omit', cache: 'no-store', redirect: 'error', signal: deadline.signal,
      });
      assertCurrent(context);
      // Proxies and rate limits can answer with HTML; keep the status meaningful.
      const body = await response.json().catch(() => { if (response.ok) throw new ConnectionError('INVALID_RESPONSE', response.status); return {}; });
      assertCurrent(context);
      if (!response.ok) {
        const code = typeof body.code === 'string' ? body.code : response.status === 404 ? 'NOT_REGISTERED' : 'REQUEST_FAILED';
        const error = new ConnectionError(code, response.status);
        // Averlen's own errors come back as JSON with a message; a missing
        // route or a proxy page doesn't.
        error.fromAverlen = typeof body.error === 'string' || typeof body.code === 'string';
        if (body.resets_at !== undefined) error.resetsAt = resetTime(body.resets_at);
        if (typeof body.may_have_sent === 'boolean') error.mayHaveSent = body.may_have_sent;
        throw error;
      }
      return body;
    } catch (error) {
      assertCurrent(context);
      if (cancel?.aborted) throw new ConnectionError('QUESTION_CANCELLED');
      if (error instanceof ConnectionError) throw error;
      throw new ConnectionError('NETWORK');
    } finally { clearTimeout(timer); context.signal.removeEventListener('abort', abort); cancel?.removeEventListener('abort', abort); }
  }
  async function load(user, fresh = false) {
    if (suspended || user?.uid !== auth.currentUser()?.uid) return;
    if (!user) {
      idle?.stop();
      locked = false;
      clear();
      return;
    }
    if (locked || signingOut) { clear(); return; }
    if (!fresh && idle && !idle.start()) return;
    clear('loading');
    current = user;
    const context = { user, generation, signal: controller.signal };
    try {
      const profile = await request('/api/auth/me', { context });
      let billing, payload, recordError = null;
      const canKeepAccount = error => error.code === 'NETWORK' || error.status >= 500;
      const emptyPayload = () => ({ household_id: profile.household?.id, changes: { transactions: [], categories: [], manual_accounts: [], net_worth_snapshots: [], user_preferences: [], transaction_purges: [] } });
      try { billing = await request('/api/billing/status', { context }); }
      catch (error) {
        if (!canKeepAccount(error)) throw error;
        billing = { household_id: profile.household?.id, has_access: false, status: 'unavailable' };
      }
      try { payload = await request(`/api/sync/pull?device_id=${encodeURIComponent(await deviceId(user.uid))}`, { context }); }
      catch (error) { if (!canKeepAccount(error)) throw error; payload = emptyPayload(); recordError = { code: error.code, status: error.status }; }
      assertCurrent(context);
      let normalized;
      try { normalized = normalizeSnapshot(profile, billing, payload); }
      catch (error) {
        if (error.code === 'HOUSEHOLD_CHANGED') throw error;
        normalized = normalizeSnapshot(profile, billing, emptyPayload()); recordError = { code: error.code };
      }
      normalized.recordsUnavailable = recordError;
      // Bank balances are read-only and optional: saved records still show if
      // a bank or the plan check fails. The app caps households at 10 banks.
      if (normalized.billing.hasAccess) {
        try {
          const listed = await request('/list_connected_accounts', { method: 'POST', context, body: {} });
          if (!Array.isArray(listed.items)) throw new ConnectionError('INVALID_BALANCES');
          // Ask every bank at once (each Plaid balance read can take seconds),
          // keeping the listed order. One failure still hides all balances, as
          // before, so a partial total is never shown as the whole picture.
          // Wait for all of them, so every bank that needs signing in to again
          // is known, not just the first to fail.
          const listedItems = listed.items.slice(0, 10);
          normalized.bankNames = bankList({ items: listedItems }).map(bank => bank.name);
          const reads = await Promise.allSettled(listedItems.map(async item => ({ item, response: await request('/get_balances', { method: 'POST', context, body: { item_id: item.item_id } }) })));
          normalized.banksToSignIn = bankList({ items: listedItems.filter((_, i) => reads[i].reason?.code === 'ITEM_LOGIN_REQUIRED') });
          const failure = reads.find(read => read.status === 'rejected');
          if (failure) throw failure.reason;
          const items = reads.map(read => read.value);
          normalized.bankAccounts = normalizeBankAccounts(items);
          normalized.accountsOff = accountsTurnedOff(items);
          normalized.canSwitchAccounts = canSwitchAccounts(items);
          normalized.bankReadAt = Date.now();
        } catch (error) {
          if (error.code === 'SESSION_CHANGED') throw error;
          normalized.bankAccounts = []; normalized.banksUnavailable = { code: error.code || 'REQUEST_FAILED' };
        }
      }
      assertCurrent(context);
      snapshot = normalized; onState({ phase: 'ready', data: normalized });
    } catch (error) {
      if (context.generation !== generation || context.signal.aborted) return;
      snapshot = null; onState({ phase: 'error', error: { code: error.code || 'REQUEST_FAILED', status: error.status || 0 } });
    }
  }
  const unsubscribe = auth.subscribe(user => {
    if (signingIn || suspended) return;
    // Our own sign-out already cleared the UI. Don't replace a new login form.
    if (!user && locked) { locked = false; return; }
    if (!user || user !== current) void load(user);
  });
  async function reauthenticate(password = '') {
    const context = capture();
    await auth.reauthenticate(context.user, password); assertCurrent(context);
    // Force a new token containing the fresh auth_time, not a cached ID token.
    await auth.token(context.user, true); assertCurrent(context);
    return context;
  }
  return {
    signIn: (email, password) => signIn(() => auth.signIn(email, password)),
    signInApple: () => signIn(() => auth.signInApple()),
    activity() { idle?.touch(); },
    checkIdle() { idle?.check(); },
    suspend() { suspended = true; clear('loading'); },
    // Server-sent Averlen email, same as the iPhone app. Firebase's own reset
    // template is locked and still says "Candor" (Nov 10 2026). The server
    // answers 202 for every address so it never reveals who has an account.
    async resetPassword(email) {
      let response;
      try {
        response = await fetchImpl(`${baseUrl.replace(/\/$/, '')}/api/auth/password-reset-email`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'X-App-Version': 'web-0.1', 'X-Device-Platform': 'web' },
          body: JSON.stringify({ email: String(email || '').trim() }),
          credentials: 'omit', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
        });
      } catch { throw new ConnectionError('NETWORK'); }
      if (!response.ok) throw new ConnectionError(response.status === 429 ? 'RATE_LIMITED' : 'REQUEST_FAILED', response.status);
    },
    async refresh() {
      suspended = false;
      if (!signingIn) return load(auth.currentUser());
    },
    signOut: () => signOut(),
    // Ask the question bar. Nothing is stored in the browser: the caller keeps
    // the question and answer in page memory only. The server checks the plan,
    // the household's monthly allowance and what each member may see.
    // The question goes only with the household this page shows, and with the
    // approval revision the page last read; if the account has moved or anyone's
    // choice changed since, the server refuses it before reading or sending.
    // A failure says whether the question may have reached Anthropic
    // (mayHaveSent): the server's word when it answered, and yes when no
    // answer came back (a lost reply, a timeout, or Turn off cancelling it).
    async ask(question, { revision = '', context = '', history = [], brief = false, concise = false } = {}) {
      if (asking) throw new ConnectionError('QUESTION_IN_PROGRESS');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const householdId = snapshot.householdId;
      const text = typeof question === 'string' && cleanQuestion(question);
      if (!text) throw new ConnectionError('INVALID_QUESTION');
      // Send plain questions only. Ignore any answer objects or malformed entries.
      const thread = Array.isArray(history) ? history.slice(-MAX_HISTORY).filter(q => typeof q === 'string').map(cleanQuestion).filter(Boolean) : [];
      let timeZone = null;
      try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { /* server uses UTC */ }
      asking = true;
      const stop = askStop = new AbortController();
      try {
        let result;
        try {
          result = await request('/api/ask', {
            method: 'POST', timeout: askTimeoutMs, cancel: stop.signal,
            body: {
              question: text, household_id: householdId, revision: typeof revision === 'string' ? revision : '',
              ...(thread.length ? { history: thread } : {}),
              ...(validContext(context) ? { context } : {}),
              ...(brief === true ? { brief } : concise === true ? { concise } : {}),
              ...(timeZone ? { time_zone: timeZone } : {}),
            },
          });
        } catch (error) {
          // A server without the question bar has no such route and answers a
          // bare 404: that isn't an account problem. Averlen's own 404 (account
          // or household not found) keeps its meaning.
          if (error.status === 404 && !error.fromAverlen) throw new ConnectionError('AI_QUESTIONS_OFF', 404);
          if (error.mayHaveSent === undefined && error.code !== 'SESSION_CHANGED') error.mayHaveSent = !error.fromAverlen;
          throw error;
        }
        const answer = typeof result.answer === 'string' ? result.answer.trim() : '';
        if (!answer) throw Object.assign(new ConnectionError('QUESTION_FAILED'), { mayHaveSent: true });
        // Warnings about incomplete records stay separate, so a
        // long answer can't push them off the end.
        const warnings = (Array.isArray(result.notices) ? result.notices : [])
          .filter(text => typeof text === 'string' && text.trim()).slice(0, 3).map(text => text.trim().slice(0, 300));
        return {
          answer: answer.slice(0, 4000), blocks: answerBlocks(result.blocks), warnings, details: calculationDetails(result),
          outcome: outcomes.has(result.outcome) ? result.outcome : '',
          ...(result.outcome === 'answered' && ['retirement', 'cash_flow'].includes(result.nextStep)
            ? { nextStep: result.nextStep } : {}),
          context: validContext(result.context) ? result.context : '',
          editQuestion: validContext(result.context) && ['answered','clarify','cannot_answer'].includes(result.outcome) &&
            typeof result.editQuestion === 'string' && result.editQuestion.length <= 300 &&
            !/[\x00-\x1f]/.test(result.editQuestion) ? result.editQuestion.trim() : '',
          capReached: result.cap_reached === true, resetsAt: resetTime(result.resets_at),
        };
      } finally { asking = false; if (askStop === stop) askStop = null; }
    },
    // Stops the question being asked, at once: its reply, if one comes, is
    // never used. (The server stops it too when the request goes away.)
    cancelAsk() { askStop?.abort(); },
    // Whether this person has turned AI questions on in this household, and
    // whether everyone in it has (questions work only then). Asked before any
    // question is typed, so no question text is sent until they agree.
    // { agreed, householdReady, noticeVersion }
    async askConsent() {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const householdId = snapshot.householdId;
      const result = await askRequest('/api/ask/consent', { method: 'GET' });
      if (String(result.household_id || '').toLowerCase() !== String(householdId).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
      return consentResult(result);
    },
    // Turns AI questions on (for the notice version the page showed, the
    // household members and the choice it read) or off. Turning off works even
    // when the records didn't load: the server then turns it off in the
    // account's current household.
    async setAskConsent(agreed, noticeVersion = '', roster = '', decision = '') {
      if (!snapshot && agreed === true) throw new ConnectionError('SESSION_CHANGED');
      const result = await askRequest('/api/ask/consent', { method: 'POST', body: {
        agreed: agreed === true, ...(snapshot ? { household_id: snapshot.householdId } : {}), ...(agreed === true ? { notice_version: noticeVersion, roster, decision } : {}),
      } });
      return consentResult(result);
    },
    // The weekly email, for this person only. noticeVersion: turn it on, for
    // the wording the page showed; null: turn it off; nothing: just read it.
    async weeklyEmail(noticeVersion) {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const householdId = snapshot.householdId;
      let options = {};
      if (noticeVersion === null) options = { method: 'POST', body: { enabled: false } };
      else if (noticeVersion) {
        let timeZone = '';
        try { timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* refused below */ }
        if (!timeZone) throw new ConnectionError('INVALID_TIME_ZONE');
        options = { method: 'POST', body: { enabled: true, time_zone: timeZone, notice_version: noticeVersion } };
      }
      let result;
      try { result = await request('/api/weekly-email', options); }
      catch (error) {
        // A server without this route answers a bare 404: not an account problem.
        if (error.status === 404 && !error.fromAverlen) throw new ConnectionError('WEEKLY_EMAIL_OFF', 404);
        if (error.code === 'SUBSCRIPTION_REQUIRED') throw new ConnectionError('WEEKLY_EMAIL_PLAN', error.status);
        throw error;
      }
      if (String(result.household_id || '').toLowerCase() !== String(householdId).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
      return weeklyResult(result);
    },
    // Ids of the transactions this person's banks took back and they haven't
    // decided about. keep: remember that they want this one.
    async withdrawn(keep) {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const householdId = snapshot.householdId;
      let result;
      try { result = await request('/api/withdrawn', keep ? { method: 'POST', body: { id: keep } } : {}); }
      catch (error) {
        // A server without this route answers a bare 404: there is no list yet.
        if (!keep && error.status === 404 && !error.fromAverlen) return [];
        throw error;
      }
      if (String(result.household_id || '').toLowerCase() !== String(householdId).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
      if (!Array.isArray(result.ids)) throw new ConnectionError('INVALID_RESPONSE');
      return result.ids.map(String);
    },
    provider() { return auth.provider(auth.currentUser()); },
    async saveSettings(expected, { name, changes }) {
      const context = capture();
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot || snapshot !== expected) throw new ConnectionError('SESSION_CHANGED');
      if (changes && !snapshot.billing.hasAccess) throw new ConnectionError('PLAN_REQUIRED');
      if (changes && snapshot.recordsUnavailable) throw new ConnectionError('RECORDS_UNAVAILABLE');
      busy = true;
      try {
        const device = await deviceId(context.user.uid);
        const profile = await request('/api/auth/me', { context });
        // A different membership can change record visibility. Do not keep the
        // old dashboard or apply its edits across that boundary.
        const prior = expected.profile;
        if (profile.user?.id !== prior.user.id || profile.household?.id !== expected.householdId ||
            profile.household.is_owner !== prior.household.is_owner || !Array.isArray(profile.members) ||
            profile.members.length !== prior.members.length || prior.members.some(member =>
              !profile.members.some(other => other.id === member.id && other.joined_at === member.joined_at))) {
          const error = new ConnectionError('HOUSEHOLD_CHANGED');
          snapshot = null;
          onState({ phase:'error', error });
          throw error;
        }
        if (name) {
          const result = await request('/api/auth/me', { context, method: 'PATCH', body: { display_name: name } });
          if (result.user?.id !== profile.user.id || result.user.display_name !== name) throw new ConnectionError('SAVE_UNCONFIRMED');
          profile.user.display_name = name;
          const member = profile.members.find(row => row.id === profile.user.id);
          if (member) member.display_name = name;
          expected.profile = profile;
        } else {
          const sent = Object.values(changes).flat();
          const providerPurge = sent.some(item => item.purge_protocol === 2);
          let result = await request(providerPurge ? '/api/sync/provider-purges' : '/api/sync/push', { context, method: 'POST',
            body: { device_id: device, expected_household_id: expected.householdId, changes } });
          // Retry a disjoint loan edit once, against the actual household row.
          // A second race, same-loan changes or a malformed list stop the save.
          const edit=sent[0], rejection=result.rejected?.[0], server=rejection?.server_version;
          if (sent.length===1 && changes.user_preferences?.[0]===edit && edit?.op==='upsert' &&
              edit.data?.pref_key==='candor_debt_loans' && result.accepted?.length===0 &&
              result.rejected?.length===1 && rejection.id===edit.id && rejection.reason==='stale_version' &&
              server?.pref_key===edit.data.pref_key && server.household_id===expected.householdId &&
              !server.is_deleted && Number.isSafeInteger(Number(server.version)) && Number(server.version)>edit.base_version) {
            const merged=mergeLoanEdits(expected.plans.loans ?? [],edit.data.pref_value.v,server.pref_value?.v);
            if (merged) {
              assertCurrent(context);
              const update={...edit,base_version:Number(server.version),data:{...edit.data,pref_value:{v:merged}}};
              changes = { user_preferences: [update] };
              sent[0] = update;
              result=await request('/api/sync/push',{context,method:'POST',body:{device_id:device,
                expected_household_id:expected.householdId,changes}});
            }
          }
          if (!Array.isArray(result.rejected) || result.rejected.length || !Array.isArray(result.accepted) || result.accepted.length !== sent.length ||
              !sent.every(item => result.accepted.some(ack => ack.id === item.id && ack.op === item.op && (!item.purge || ack.purged === true) &&
                (!providerPurge || (result.provider_purge_protocol === 2 && ack.provider_purge_confirmed === true))))) {
            throw new ConnectionError('SAVE_CONFLICT');
          }
          // A completed purge of an already-absent row can have no version.
          // All editable records need a new version for the next guarded write.
          const versions = new Map(result.accepted.map(({ id, version }) =>
            [id, typeof version === 'string' && /^\d+$/.test(version) ? Number(version) : version]));
          if (!sent.length || versions.size !== sent.length || !sent.every(item => item.purge ||
              (Number.isSafeInteger(versions.get(item.id)) && versions.get(item.id) > item.base_version))) {
            throw new ConnectionError('SAVE_UNCONFIRMED');
          }
          assertCurrent(context);
          applyConfirmedChanges(expected, changes, versions);
        }
      } finally { busy = false; }
    },
    async exportData(password = '') {
      const context = await reauthenticate(password);
      return request('/api/auth/export', { context, fresh: true });
    },
    async deleteAccount(password = '') {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const expectedUser = snapshot.profile.user.id, expectedHousehold = snapshot.householdId;
      busy = true;
      try {
        if (snapshot.profile.household.is_owner && snapshot.profile.members.length > 1) throw new ConnectionError('TRANSFER_OWNERSHIP_FIRST');
        const context = await reauthenticate(password);
        const latest = await request('/api/auth/me', { context, fresh: true });
        if (latest.user?.id !== expectedUser || latest.household?.id !== expectedHousehold) throw new ConnectionError('HOUSEHOLD_CHANGED');
        if (latest.household.is_owner && latest.members.length > 1) throw new ConnectionError('TRANSFER_OWNERSHIP_FIRST');
        // The server erases data and durably queues Plaid/Firebase cleanup.
        // Never delete the Firebase identity first; that would orphan records.
        let result;
        try { result = await request('/api/auth/account', { method: 'DELETE', context, fresh: true }); }
        catch (error) {
          if (error.code === 'NETWORK' || error.status >= 500) {
            assertCurrent(context);
            try { await signOut('deletion-unconfirmed'); } catch { /* no automatic deletion retry */ }
          }
          throw error;
        }
        assertCurrent(context);
        // Server deletion is already committed. A local sign-out failure must
        // not report that deletion failed or invite a second deletion attempt.
        try { await signOut('deleted'); } catch { /* cleared locally; server owns cleanup */ }
        return result;
      } finally { busy = false; }
    },
    // The household as the server sees it now: members (with is_owner,
    // is_you) and, for the owner, pending invites. Read fresh each time the
    // page opens, since a partner can change it from their phone.
    async household() {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const result = await request('/api/household');
      if (String(result.household?.id || '').toLowerCase() !== String(snapshot.householdId).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
      return householdResult(result);
    },
    // Owner only: moves another member into a solo household of their own.
    // The server wants a sign-in from the last five minutes, so this confirms
    // the person first (Apple or password), then checks again that this is
    // still their household, they still own it and the member is still in it,
    // and only then asks the server. The page's records are read again after.
    async removeMember(memberId, password = '') {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const id = String(memberId || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ConnectionError('MEMBER_NOT_FOUND');
      const expectedHousehold = snapshot.householdId;
      busy = true;
      try {
        const context = await reauthenticate(password);
        const latest = householdResult(await request('/api/household', { context, fresh: true }));
        if (latest.id.toLowerCase() !== String(expectedHousehold).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
        if (!latest.youOwn) throw new ConnectionError('NOT_OWNER');
        const member = latest.members.find(m => m.id === id);
        if (!member || member.isYou) throw new ConnectionError('MEMBER_NOT_FOUND');
        try { await request(`/api/household/members/${encodeURIComponent(id)}`, { method: 'DELETE', context, fresh: true }); }
        catch (error) {
          if (error.status === 404) throw new ConnectionError('MEMBER_NOT_FOUND', 404);
          if (error.status === 403 && error.code !== 'REAUTH_REQUIRED') throw new ConnectionError('NOT_OWNER', 403);
          throw error;
        }
        return member;
      } finally { busy = false; }
    },
    // Owner only: creates the household's one partner invite. The server emails
    // it and returns the code once, so the link can be copied only now. Never
    // sent twice: after a lost reply, the pending invite shows in Household.
    async invite(email) {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const to = String(email || '').trim().toLowerCase();
      if (to.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new ConnectionError('INVITE_EMAIL');
      if (to === String(snapshot.profile.user.email || '').toLowerCase()) throw new ConnectionError('INVITE_SELF');
      const expectedHousehold = snapshot.householdId, context = capture();
      busy = true;
      try {
        const latest = householdResult(await request('/api/household', { context }));
        if (latest.id.toLowerCase() !== String(expectedHousehold).toLowerCase()) throw new ConnectionError('HOUSEHOLD_CHANGED');
        if (!latest.youOwn) throw new ConnectionError('NOT_OWNER');
        if (latest.members.length > 1) throw new ConnectionError('HOUSEHOLD_FULL');
        if (latest.inviteCount) throw new ConnectionError('INVITE_PENDING');
        let result;
        try { result = await request('/api/household/invite', { method: 'POST', context, body: { email: to } }); }
        catch (error) {
          if (error.code === 'NETWORK' || error.code === 'INVALID_RESPONSE' || error.status >= 500) throw new ConnectionError('INVITE_UNCONFIRMED', error.status);
          if (error.status === 402) throw new ConnectionError('INVITE_PLAN', 402);
          if (error.status === 403) throw new ConnectionError('NOT_OWNER', 403);
          if (error.status === 429) throw new ConnectionError('INVITE_LIMIT', 429);
          if (error.status === 400) throw new ConnectionError('INVITE_EMAIL', 400);
          // Someone else's change landed between the check and the invite.
          if (error.status === 409 && error.code === 'REQUEST_FAILED') throw new ConnectionError('HOUSEHOLD_CHANGED', 409);
          throw error;
        }
        return { email: to, link: inviteLink(result.invite_token), emailed: result.email_delivery === 'accepted' };
      } finally { busy = false; }
    },
    // Moves this person out to a new household of their own. Confirms identity
    // and rechecks first, like removeMember. If the reply is lost or an error,
    // the household the server now reports says what really happened.
    async leaveHousehold(password = '') {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const expected = String(snapshot.householdId).toLowerCase();
      busy = true;
      try {
        const context = await reauthenticate(password);
        const read = async () => householdResult(await request('/api/household', { context, fresh: true }));
        const latest = await read();
        if (latest.id.toLowerCase() !== expected) throw new ConnectionError('HOUSEHOLD_CHANGED');
        // Only a partner can leave: an owner hands over ownership first, and
        // leaving a household of one would change nothing.
        if (latest.youOwn || latest.members.length < 2) throw new ConnectionError('LEAVE_TRANSFER_FIRST');
        try { await request('/api/household/leave', { method: 'POST', context, fresh: true }); }
        catch (error) {
          if (error.code === 'TRANSFER_OWNERSHIP_FIRST') throw new ConnectionError('LEAVE_TRANSFER_FIRST', error.status);
          if (error.code !== 'NETWORK' && error.code !== 'INVALID_RESPONSE' && !(error.status >= 500)) throw error;
          let after;
          try { after = await read(); }
          catch (failure) { if (failure.code === 'SESSION_CHANGED') throw failure; throw new ConnectionError('LEAVE_UNCONFIRMED'); }
          if (after.id.toLowerCase() !== expected) return;
          // Averlen's own error means it stopped; otherwise it may still finish.
          throw error.fromAverlen ? error : new ConnectionError('LEAVE_UNCONFIRMED');
        }
      } finally { busy = false; }
    },
    // Owner only: cancels an invite that hasn't been used yet.
    async cancelInvite(inviteId) {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const id = String(inviteId || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ConnectionError('INVITE_NOT_FOUND');
      try { await request(`/api/household/invite/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
      catch (error) {
        if (error.status === 404) throw new ConnectionError('INVITE_NOT_FOUND', 404);
        if (error.status === 403) throw new ConnectionError('NOT_OWNER', 403);
        throw error;
      }
    },
    // Every bank connected to the household, read fresh each time. Works
    // without a plan and when a bank's balances can't be read, so a bank that
    // needs signing in to again can still be disconnected.
    async banks() {
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      return bankList(await request('/list_connected_accounts', { method: 'POST', body: {} }));
    },
    // Only for a bank this person connected. The server revokes access at the
    // bank provider first and removes the connection only once that worked;
    // saved transactions stay. If the reply is lost or an error, the list says
    // what really happened, so a finished disconnect never reads as failed.
    async disconnectBank(bankId) {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const context = capture();
      const list = async () => bankList(await request('/list_connected_accounts', { method: 'POST', context, body: {} }));
      busy = true;
      try {
        const bank = (await list()).find(row => row.id === bankId);
        if (!bank) return; // Already disconnected, perhaps on another device.
        if (!bank.canManage) throw new ConnectionError('BANK_NOT_YOURS');
        let failure = null;
        try {
          const result = await request('/disconnect_account', { method: 'POST', context, body: { item_id: bankId } });
          if (result.success === true) return;
          failure = new ConnectionError('INVALID_RESPONSE');
        } catch (error) {
          if (error.code === 'SESSION_CHANGED' || error.status === 401 || error.status === 429) throw error;
          failure = error;
        }
        let after;
        try { after = await list(); }
        catch (error) { if (error.code === 'SESSION_CHANGED') throw error; throw new ConnectionError('BANK_UNCONFIRMED'); }
        if (!after.some(row => row.id === bankId)) return;
        // Averlen's own error means it stopped. With no answer from Averlen,
        // the server may still be working on it.
        throw new ConnectionError(failure.fromAverlen ? 'BANK_NOT_DISCONNECTED' : 'BANK_UNCONFIRMED', failure.status);
      } finally { busy = false; }
    },
    // Turns one account of a bank off or on, for a bank this person connected.
    // Turning off asks whether its past transactions go too. The server saves
    // everything together or not at all, so if the reply is lost, the bank's own
    // list says which happened.
    async switchAccount(bankId, accountId, { off, removeTransactions = false }) {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      const context = capture();
      busy = true;
      try {
        const bank = bankList(await request('/list_connected_accounts', { method: 'POST', context, body: {} })).find(row => row.id === bankId);
        if (!bank) throw new ConnectionError('BANK_GONE');
        if (!bank.canManage) throw new ConnectionError('ACCOUNT_NOT_YOURS');
        let failure;
        try {
          // Reading two years of history from the bank can take a while.
          const result = await request(off ? '/turn_off_account' : '/turn_on_account', { method: 'POST', context, timeout: Math.max(timeoutMs, 90000),
            body: { item_id: bankId, account_id: accountId, ...(off ? { remove_transactions: removeTransactions === true } : {}) } });
          const count = off ? result.removed : result.added;
          if (result.success === true && Number.isSafeInteger(count)) return { count };
          failure = new ConnectionError('INVALID_RESPONSE');
        } catch (error) {
          if (['SESSION_CHANGED', 'ACCOUNT_NOT_FOUND', 'HISTORY_NOT_READY', 'ITEM_LOGIN_REQUIRED', 'HOUSEHOLD_BUSY', 'HOUSEHOLD_CHANGED'].includes(error.code) || [401, 402, 429].includes(error.status)) throw error;
          failure = error;
        }
        // Averlen's own error means it stopped and nothing was saved.
        if (failure.fromAverlen) throw new ConnectionError('ACCOUNT_NOT_CHANGED', failure.status);
        let after;
        try { after = await request('/get_balances', { method: 'POST', context, body: { item_id: bankId } }); }
        catch (error) { if (error.code === 'SESSION_CHANGED') throw error; throw new ConnectionError('ACCOUNT_UNCONFIRMED'); }
        if (!Array.isArray(after.turned_off) || after.turned_off.some(account => account?.id === accountId) !== off) throw new ConnectionError('ACCOUNT_UNCONFIRMED');
        return { count: null };
      } finally { busy = false; }
    },
    // Opens Plaid's window to sign in to a bank again, then asks the bank for
    // balances, which is the proof that it worked. Resolves false if the person
    // closed the window. onOpen runs just before the window appears.
    async signInToBank(bankId, { onOpen } = {}) {
      if (busy) throw new ConnectionError('REQUEST_BUSY');
      if (!snapshot) throw new ConnectionError('SESSION_CHANGED');
      if (!openBankWindow) throw new ConnectionError('BANK_SIGN_IN_OFF');
      const context = capture();
      busy = true;
      try {
        const bank = bankList(await request('/list_connected_accounts', { method: 'POST', context, body: {} })).find(row => row.id === bankId);
        if (!bank) throw new ConnectionError('BANK_GONE');
        if (!bank.canManage) throw new ConnectionError('BANK_SIGN_IN_NOT_YOURS');
        const link = await request('/create_update_link_token', { method: 'POST', context, body: { item_id: bankId, web: true } });
        // An older server would send the iPhone app's kind of link.
        if (link.web !== true || typeof link.link_token !== 'string' || !link.link_token) throw new ConnectionError('BANK_SIGN_IN_OFF');
        let outcome;
        try { outcome = await openBankWindow(link.link_token, { signal: context.signal, onOpen }); }
        catch { assertCurrent(context); throw new ConnectionError('BANK_WINDOW_FAILED'); }
        assertCurrent(context);
        if (outcome === 'closed') return false;
        // Plaid can also end with an error for a bank that is already fine, so
        // the bank's own answer decides, not how the window closed.
        try { await request('/get_balances', { method: 'POST', context, body: { item_id: bankId } }); }
        catch (error) {
          if (error.code === 'SESSION_CHANGED' || error.status === 401) throw error;
          if (outcome !== 'finished' || error.code === 'ITEM_LOGIN_REQUIRED') throw new ConnectionError('BANK_SIGN_IN_UNFINISHED');
          // Signed in, but the balances are slow or unavailable for now.
        }
        return true;
      } finally { busy = false; }
    },
    dispose() { unsubscribe(); idle?.stop(); clear(); },
  };
}
