// Development-only synthetic harness. Never invokes Firebase or a real backend.
import { ASK_NOTICE_VERSION } from '../../preview/ask-notice.js';
import { attachLiveConnection } from '../../preview/app.js';
import { createConnection, safeMessage } from '../connection.js';
import { openBankWindow } from '../plaid.js';
import { fakeAuth, fakeServer, fixture } from './fixtures.mjs';

if (!['127.0.0.1', 'localhost'].includes(location.hostname)) throw new Error('Local QA only');
const askMode = new URLSearchParams(location.search).get('ask');
const data = fixture({ hasAccess: askMode !== 'lapsed' });
if (location.search === '?escape-test') {
  data.payload.changes.categories[0].name = '<em>Groceries</em>';
  data.payload.changes.transactions[0].merchant_name = '<em>Example market</em>';
}
data.payload.changes.transactions.push({ ...data.payload.changes.transactions[0], id: 'test-transfer', merchant_name: 'Example savings transfer', amount: '500.00', is_internal_transfer: true });
if (['?plans', '?reviews'].includes(location.search)) {
  const changes = data.payload.changes;
  changes.recurring_overrides = [];
  for (let month = 5; month <= 10; month++) for (const day of [5,12]) {
    changes.transactions.push({ ...changes.transactions[0], id: `00000000-0000-4000-8000-${String(month * 100 + day).padStart(12,'0')}`,
      merchant_name: 'Spotify', amount: 12, date: new Date(2026,month-1,day,12).toISOString() });
  }
  if (location.search === '?reviews') {
    for (const month of [10,11,12]) changes.transactions.push({ ...changes.transactions[0],
      id: `00000000-0000-4000-8000-0000000000${month}`, merchant_name: 'Corner Gym',
      amount: 30, date: new Date(2026,month-1,10,12).toISOString() });
  }
  data.settingsPush = async request => {
    if (request.changes.user_preferences && request.expected_household_id === data.profile.household.id) {
      const [edit] = request.changes.user_preferences;
      const key = 'candor_retirement_income_v1';
      const current = changes.user_preferences?.find(p => p.pref_key === key);
      if (edit.op !== 'upsert' || edit.data.pref_key !== key || !edit.data.pref_value?.v?.acknowledged ||
          edit.base_version !== (current?.version || 0) || (current && current.id !== edit.id)) throw Error('Unexpected income plan');
      changes.user_preferences = [...(changes.user_preferences || []).filter(p => p.pref_key !== key),
        {...edit.data, household_id:data.profile.household.id, version:edit.base_version+1}];
      return { accepted:[{ id:edit.id, op:edit.op, version:edit.base_version+1 }], rejected:[] };
    }
    const edits = request.changes.recurring_overrides;
    if (!edits || request.expected_household_id !== data.profile.household.id) throw Error('Unexpected settings');
    if (location.search === '?reviews') {
      const accept = await new Promise(resolve => { globalThis.__qaFinishReview = resolve; });
      delete globalThis.__qaFinishReview;
      if (!accept) return { accepted: [], rejected: edits };
    }
    for (const edit of edits) {
      const index = changes.recurring_overrides.findIndex(row => row.id === edit.id);
      if (edit.op === 'delete' && index >= 0 && edit.base_version === 1) changes.recurring_overrides.splice(index,1);
      else if (edit.op === 'upsert' && index < 0 && edit.base_version === 0 && edit.data.merchant_key.startsWith('avp1:'))
        changes.recurring_overrides.push({ ...edit.data, household_id: data.profile.household.id, version: 1 });
      else throw Error('Unexpected override');
    }
    return { accepted: edits.map(({ id, op, base_version }) => ({ id, op, version: base_version + 1 })), rejected: [] };
  };
}
// Banks: ?banks=mixed adds a partner's bank and one whose balances fail;
// ?banks=fail makes disconnecting fail. Signing in again uses a stand-in window
// with buttons for each way it can end; ?banks=plaid opens Plaid's real window
// with a made-up token, which Plaid refuses, to check that the page allows it.
const bankMode = new URLSearchParams(location.search).get('banks');
if (bankMode) {
  data.items.push({ item_id: 'item-2', institution_name: 'Partner <em>Credit</em> Union', can_manage: false }, { item_id: 'item-3', institution_name: 'Needs Sign-in Bank', can_manage: true });
  data.balances['item-2'] = { accounts: [] };
  // Plaid shows its error page only for a token of the right shape.
  if (bankMode === 'plaid') data.linkToken = { web: true, link_token: 'link-production-00000000-0000-4000-8000-000000000000' };
  data.balances['item-3'] = { code: 'ITEM_LOGIN_REQUIRED', error: 'Failed to get balances' };
  data.disconnect = async () => {
    await new Promise(resolve => setTimeout(resolve, 900));
    return bankMode === 'fail' ? { status: 502, body: { error: 'Could not disconnect.' } } : { status: 200, body: { success: true } };
  };
}
// Accounts: ?accounts=ok can turn accounts off and on; fail and lost show those errors.
const accountMode = new URLSearchParams(location.search).get('accounts');
if (accountMode) {
  data.items.push({ item_id: 'item-2', institution_name: 'Partner <em>Credit</em> Union', can_manage: false });
  data.balances['item-1'].turned_off = [];
  data.balances['item-2'] = { accounts: [{ id: 'p1', name: 'Partner <b>checking</b>', type: 'depository', mask: '9999', balances: { current: 10 } }], turned_off: [{ id: 'p2', name: 'Partner savings', type: 'depository', mask: '8888' }] };
  data.switchAccount = async ({ off }) => {
    await new Promise(resolve => setTimeout(resolve, 900));
    if (accountMode === 'fail') return { status: 500, body: { error: 'Failed to change this account.' } };
    return accountMode === 'lost' ? { lost: true } : { status: 200, body: { success: true, [off ? 'removed' : 'added']: 1204 } };
  };
}
const fakeBankWindow = (token, { signal, onOpen }) => new Promise(resolve => {
  const box = document.createElement('div'); box.id = 'qa-bank-window';
  box.style.cssText = 'position:fixed;inset:20% 10%;background:#fff;color:#000;padding:30px;z-index:9999';
  const end = outcome => { box.remove(); resolve(outcome); };
  for (const outcome of ['finished', 'closed', 'error']) {
    const button = document.createElement('button'); button.textContent = `QA ${outcome}`;
    button.onclick = () => { if (outcome === 'finished') data.balances['item-3'] = { accounts: [] }; end(outcome); };
    box.append(button);
  }
  signal.addEventListener('abort', () => end('closed'), { once: true });
  setTimeout(() => { onOpen(); document.body.append(box); }, 500);
});
// Household: ?household=solo can invite (try fail@, unsent@ or lost@example.com);
// ?household=member is a partner who can leave; ?household=lapsed has no plan.
const householdMode = new URLSearchParams(location.search).get('household');
if (householdMode) {
  const own = data.household;
  if (householdMode === 'member') Object.assign(data, { profile: { ...data.profile, household: { ...data.profile.household, is_owner: false }, members: [{ id: data.profile.user.id, is_you: true }, { id: own.members[1].id }] } });
  else { own.members.length = 1; }
  if (householdMode === 'lapsed') Object.assign(data.billing, { has_access: false, status: 'expired' });
  if (householdMode === 'member') own.members.forEach(m => { m.is_owner = !m.is_you; });
  own.pending_invites = []; own.pending_invite_count = 0;
  data.householdPost = async (path, body) => {
    await new Promise(resolve => setTimeout(resolve, 600));
    if (path.endsWith('leave')) {
      const id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
      own.household.id = id; own.household.name = 'My Household'; own.members = own.members.filter(m => m.is_you); own.members[0].is_owner = true;
      data.profile = { ...data.profile, household: { id, name: 'My Household', is_owner: true }, members: data.profile.members.filter(m => m.is_you) };
      data.billing.household_id = id; data.payload.household_id = id;
      for (const rows of Object.values(data.payload.changes)) for (const row of rows) if (row.household_id) row.household_id = id;
      return { status: 200, body: { message: 'Left household.', new_household_id: id } };
    }
    if (body.email.startsWith('fail@')) return { status: 429, body: { error: 'Too many invites. Try again later.' } };
    own.pending_invites = [{ id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', invited_email: body.email, expires_at: new Date(Date.now() + 7 * 86_400_000).toISOString() }]; own.pending_invite_count = 1;
    if (body.email.startsWith('lost@')) return { lost: true };
    return { status: 201, body: { invite_token: 'CANDOR-ABCD-2345-WXYZ-6789', email_delivery: body.email.startsWith('unsent@') ? 'failed' : 'accepted' } };
  };
  data.householdDelete = async () => { own.pending_invites = []; own.pending_invite_count = 0; return { status: 200, body: { message: 'Invite revoked.' } }; };
}
// Weekly email: ?weekly=off|on start there; fail: saving fails; lost: the reply
// is lost after the save; paused: on, but not offered here any more; lapsed: on
// with no plan; older: on, agreed to version 1; stale: newer wording on the server. Without it: no Settings row.
const weeklyMode = new URLSearchParams(location.search).get('weekly');
if (weeklyMode) {
  let enabled = ['on', 'older', 'paused', 'lapsed'].includes(weeklyMode), time_zone = enabled ? 'America/Los_Angeles' : null, agreed_version = enabled ? (weeklyMode === 'older' ? 'weekly-email-v1' : 'weekly-email-v2') : null;
  if (weeklyMode === 'lapsed') Object.assign(data.billing, { has_access: false, status: 'expired' });
  data.weeklyEmail = async request => {
    await new Promise(resolve => setTimeout(resolve, 500));
    if (request && weeklyMode === 'fail') return { status: 500, body: { error: 'x', code: 'WEEKLY_EMAIL_FAILED' } };
    if (request) { enabled = request.enabled; time_zone = request.time_zone ?? time_zone; agreed_version = request.notice_version ?? agreed_version; }
    if (request && weeklyMode === 'lost') return { lost: true };
    return { status: 200, body: { available: weeklyMode !== 'paused', enabled, time_zone, agreed_version, notice_version: weeklyMode === 'stale' ? 'weekly-email-v3' : 'weekly-email-v2', household_id: data.profile.household.id } };
  };
}
// Withdrawn by your bank: ?withdrawn=on lists four; one: a single one; lapsed: no
// plan; fail: keeping and removing fail; lost: the reply is lost after the save.
const withdrawnMode = new URLSearchParams(location.search).get('withdrawn');
if (withdrawnMode) {
  const made = [['Madewell', 82.47], ['Amazon', 60.2], ['Amazon', 8.18], ['A <em>very</em> long merchant name that has to wrap on a phone screen', 1234.5]]
    .slice(0, withdrawnMode === 'one' ? 1 : 4).map(([merchant_name, amount], i) => ({ ...data.payload.changes.transactions[0], id: `ffffffff-ffff-4fff-8fff-00000000000${i}`, merchant_name, amount,
      date: new Date(Date.now() - (i + 1) * 86_400_000).toISOString(), version: 3, plaid_id: `qa-${i}`, source: 'plaid' }));
  data.payload.changes.transactions.push(...made);
  const decided = new Set(), waiting = () => made.filter(row => !row.is_deleted && !decided.has(row.id)).map(row => row.id);
  if (withdrawnMode === 'lapsed') Object.assign(data.billing, { has_access: false, status: 'expired' });
  data.withdrawn = async keep => {
    await new Promise(resolve => setTimeout(resolve, 500));
    if (keep && withdrawnMode === 'fail') return { status: 500, body: { error: 'x', code: 'WITHDRAWN_FAILED' } };
    if (keep) decided.add(keep);
    return keep && withdrawnMode === 'lost' ? { lost: true } : { status: 200, body: { ids: waiting(), household_id: data.profile.household.id } };
  };
  data.settingsPush = async ({ changes: { transactions: [edit] } }) => {
    await new Promise(resolve => setTimeout(resolve, 500));
    if (withdrawnMode === 'fail') return { accepted: [], rejected: [{ id: edit.id, reason: 'stale_version' }] };
    const row = made.find(other => other.id === edit.id);
    if (row.version !== edit.base_version) throw Error('Unexpected version');
    row.version += 1; row.is_deleted = edit.op === 'delete'; row.deleted_date = row.is_deleted ? new Date().toISOString() : null;
    return { accepted: [{ id: edit.id, op: edit.op, version: row.version }], rejected: [] };
  };
}
const auth = fakeAuth(), server = fakeServer(data);
// Question bar stand-in: ?ask=cap, ?ask=off, ?ask=fail or ?ask=slow show those
// states; ?ask=consent starts with AI questions not turned on yet;
// ?ask=partner starts on for you but not yet for your partner;
// ?ask=changed stops the first question partway, as if sharing changed;
// ?ask=error: checking the choice fails (turning off still works);
// ?ask=lapsed: no current plan but the saved choice can still be withdrawn;
// ?ask=oldyes: a yes saved before the household changed (no longer counts);
// ?ask=rollback: this page's question bar switched off, with a saved yes;
// ?ask=rollback-error: switched off here and checking the choice fails, so
// only Settings offers turning off;
// ?ask=offon: the partner turns it off and on again just before the first
// question arrives, so the page's approval revision is out of date;
// ?ask=pilot: this household isn't in the server's pilot (no card, no Settings row);
// ?ask=slow gives time to press Turn off while a question is being answered.
// ?ask=empty: a household with no transactions still gets the question card.
if (askMode === 'empty') data.payload.changes.transactions.length = 0;
let consented = !['consent', 'oldyes', 'pilot'].includes(askMode);
let savedOn = !['consent', 'pilot'].includes(askMode);
let partnerOn = askMode !== 'partner';
let decision = 1, stopOnce = askMode === 'changed', revisionNumber = 1, flipOnce = askMode === 'offon';
const household_id = data.profile.household.id;
// Any saved choice gives a new revision, as on the server; '' unless on for everyone.
const revision = () => consented && partnerOn ? `qa-revision-${revisionNumber}` : '';
data.askConsent = async (request) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  if (askMode === 'off') return { status: 503, body: { code: 'AI_QUESTIONS_OFF' } };
  if (['error', 'rollback-error'].includes(askMode) && !request) return { status: 502, body: { code: 'QUESTION_FAILED' } };
  if (request?.agreed && request.decision !== `d${decision}`) return { status: 409, body: { code: 'AI_DECISION_CHANGED' } };
  if (request) { consented = request.agreed === true; savedOn = consented; decision += 1; revisionNumber += 1; }
  return { status: 200, body: { agreed: consented, household_ready: consented && partnerOn, saved_on: savedOn, available: askMode !== 'pilot', roster: 'initial', decision: `d${decision}`, revision: revision(), notice_version: askMode === 'stale' ? 'old-notice' : ASK_NOTICE_VERSION, household_id } };
};
data.ask = async ({ question, revision: pageRevision, history = [], context = '' }) => {
  // What each question sent, for checking follow-ups by hand: __qaAsks in the console.
  (globalThis.__qaAsks ??= []).push({ question, context, history });
  await new Promise(resolve => setTimeout(resolve, askMode === 'slow' ? 4000 : 700));
  if (!consented) return { status: 428, body: { code: 'AI_CONSENT_REQUIRED' } };
  if (!partnerOn) return { status: 428, body: { code: 'AI_PARTNER_CONSENT_REQUIRED' } };
  if (flipOnce) { flipOnce = false; revisionNumber += 1; }
  if (pageRevision !== revision()) return { status: 428, body: { code: 'AI_SHARING_CHANGED', may_have_sent: false } };
  if (askMode === 'off') return { status: 503, body: { code: 'AI_QUESTIONS_OFF' } };
  if (askMode === 'fail') return { status: 502, body: { code: 'QUESTION_FAILED' } };
  if (stopOnce) { stopOnce = false; return { status: 428, body: { code: 'AI_SHARING_CHANGED', may_have_sent: true } }; }
  if (question === 'Retirement plan') return { status: 200, body: { outcome: 'answered', answer: 'Projected savings are an estimate.', nextStep: 'retirement' } };
  if (question === 'Major purchase') return { status: 200, body: { outcome: 'answered', answer: 'Compare the change in monthly expenses.', nextStep: 'cash_flow' } };
  if (question === 'No scope') return { status: 200, body: { outcome: 'clarify', answer: 'Which month do you mean?' } };
  // "biggest" produces rows with markup that must be treated as plain text.
  const blocks = /biggest/i.test(question) ? [[{ t: 'p', text: 'Your biggest category in Oct 2026 was “Housing” ($1,650.00, 60.9% of spending).' }],
      [{ t: 'head', text: 'Your biggest categories in Oct 2026' }, { t: 'row', name: 'Housing', quoted: true, value: '$1,650.00', detail: '60.9% of spending' },
        { t: 'row', name: 'Groceries', quoted: true, value: '$531.31', detail: '19.6% of spending' }, { t: 'row', name: 'Dining <em>out</em>', quoted: true, value: '$212.40', detail: '7.8% of spending' },
        { t: 'p', text: 'Total spending in Oct 2026 was $2,707.63.' }, { t: 'note', text: '2 of these records are hidden from Trends, so Trends shows $2,500.00.' }]]
    : [[{ t: 'p', text: `Synthetic answer to “${question}”: you spent $130.00 on groceries in October, across 3 purchases.` }]];
  const plain = blocks.map(block => block.map(line => line.t === 'row' ? `“${line.name}”: ${line.value}, ${line.detail}` : line.t === 'head' ? `${line.text}:` : line.text).join('\n')).join('\n\n');
  return { status: 200, body: { answer: plain, outcome: 'answered', editQuestion: 'Show my net spending in the “Dining” category for October 2026?', details: ['Synthetic detail <em>raw</em>', 'After refunds'], context: `qa-token-${globalThis.__qaAsks.length}`, ...(askMode === 'plain' ? {} : { blocks }), notices: askMode === 'partial' ? ['Records start on October 10, so only part of October is shown.'] : [], cap_reached: askMode === 'cap', resets_at: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1)).toISOString() } };
};
attachLiveConnection({ enabled: true, appleEnabled: true, questionsEnabled: !['rollback', 'rollback-error'].includes(askMode) }, onState => createConnection({
  auth, baseUrl: 'https://backend.example', fetchImpl: server.fetchImpl, deviceId: async () => 'local-qa', openBankWindow: bankMode === 'plaid' ? openBankWindow : fakeBankWindow,
  onState: event => { onState(event); document.querySelector('.preview-banner>span').prepend('LOCAL QA · SYNTHETIC DATA · '); },
}), safeMessage);
