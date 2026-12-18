// Development-only synthetic harness. Never invokes Firebase or a real backend.
import { attachLiveConnection } from '../../preview/app.js';
import { createConnection, safeMessage } from '../connection.js';
import { fakeAuth, fakeServer, fixture } from './fixtures.mjs';

if (!['127.0.0.1', 'localhost'].includes(location.hostname)) throw new Error('Local QA only');
const data = fixture();
if (location.search === '?escape-test') {
  data.payload.changes.categories[0].name = '<em>Groceries</em>';
  data.payload.changes.transactions[0].merchant_name = '<em>Example market</em>';
}
data.payload.changes.transactions.push({ ...data.payload.changes.transactions[0], id: 'test-transfer', merchant_name: 'Example savings transfer', amount: '500.00', is_internal_transfer: true });
const auth = fakeAuth(), server = fakeServer(data);
// Question bar stand-in: ?ask=cap, ?ask=off, ?ask=fail or ?ask=slow show those
// states; ?ask=consent starts with AI questions not turned on yet;
// ?ask=partner starts on for you but not yet for your partner;
// ?ask=changed stops the first question partway, as if sharing changed;
// ?ask=error: checking the choice fails (turning off still works);
// ?ask=oldyes: a yes saved before the household changed (no longer counts);
// ?ask=rollback: this page's question bar switched off, with a saved yes.
const askMode = new URLSearchParams(location.search).get('ask');
// ?ask=empty: a household with no transactions still gets the question card.
if (askMode === 'empty') data.payload.changes.transactions.length = 0;
let consented = !['consent', 'oldyes'].includes(askMode);
let savedOn = askMode !== 'consent';
let partnerOn = askMode !== 'partner';
let decision = 1, stopOnce = askMode === 'changed';
const household_id = data.profile.household.id;
data.askConsent = async (request) => {
  await new Promise(resolve => setTimeout(resolve, 300));
  if (askMode === 'off') return { status: 503, body: { code: 'AI_QUESTIONS_OFF' } };
  if (askMode === 'error' && !request) return { status: 502, body: { code: 'QUESTION_FAILED' } };
  if (request?.agreed && request.decision !== `d${decision}`) return { status: 409, body: { code: 'AI_DECISION_CHANGED' } };
  if (request) { consented = request.agreed === true; savedOn = consented; decision += 1; }
  return { status: 200, body: { agreed: consented, household_ready: consented && partnerOn, saved_on: savedOn, available: true, roster: 'initial', decision: `d${decision}`, notice_version: 'ai-questions-v2', household_id } };
};
data.ask = async ({ question }) => {
  await new Promise(resolve => setTimeout(resolve, askMode === 'slow' ? 4000 : 700));
  if (!consented) return { status: 428, body: { code: 'AI_CONSENT_REQUIRED' } };
  if (!partnerOn) return { status: 428, body: { code: 'AI_PARTNER_CONSENT_REQUIRED' } };
  if (askMode === 'off') return { status: 503, body: { code: 'AI_QUESTIONS_OFF' } };
  if (askMode === 'fail') return { status: 502, body: { code: 'QUESTION_FAILED' } };
  if (stopOnce) { stopOnce = false; return { status: 428, body: { code: 'AI_SHARING_CHANGED', may_have_sent: true } }; }
  return { status: 200, body: { answer: `Synthetic answer to “${question}”: you spent $130.00 on groceries in October, across 3 purchases.`, notices: askMode === 'partial' ? ['Some balances were unavailable. This retirement estimate may be incomplete, so we can’t assess your status.'] : [], cap_reached: askMode === 'cap', resets_at: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth() + 1, 1)).toISOString() } };
};
attachLiveConnection({ enabled: true, appleEnabled: true, questionsEnabled: askMode !== 'rollback' }, onState => createConnection({
  auth, baseUrl: 'https://backend.example', fetchImpl: server.fetchImpl, deviceId: async () => 'local-qa',
  onState: event => { onState(event); document.querySelector('.preview-banner>span').prepend('LOCAL QA · SYNTHETIC DATA · '); },
}), safeMessage);
