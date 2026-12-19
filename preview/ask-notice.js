// The AI questions notice, shown before anyone can ask. The server records
// which version each person agreed to and keeps the exact text of every
// version (lib/ai-question/notices/ in the server repo), so this text must
// never change without a new version, released on the server first.
export const ASK_NOTICE_VERSION = 'ai-questions-v4';
export const ASK_NOTICE_HTML = `<div class="ask-consent" role="group" aria-labelledby="ask-consent-title">
  <p class="ask-consent-title" id="ask-consent-title" tabindex="-1">Turn on AI questions?</p>
  <p>AI questions are optional. Everyone in your household must turn them on separately, and everyone is asked again if someone joins or leaves. Either person’s question can send details from your shared records to Anthropic’s Claude AI, including accounts the other person connected. Your partner may be able to tell from the question box whether you’ve turned this on.</p>
  <p>To answer, Averlen sends your question and the results of lookups it runs on your records, such as transaction dates, merchants, amounts, categories, totals, subscriptions, and retirement figures worked out from your saved plan and bank balances. More can be sent than the answer shows. Don’t type names, account numbers or other details you don’t want sent.</p>
  <p>Anthropic may briefly cache these details while answering, doesn’t train its models on them, and generally deletes them within 30 days, with exceptions for safety and legal reasons. Averlen doesn’t keep your questions or the answers. We keep a record of each time someone turns AI questions on or off, listing who was in the household then (no questions, answers or amounts), including after an account is deleted, as the Privacy Policy explains.</p>
  <p>Answers report facts from your records, in English. Claude writes the wording, and Averlen fills in every figure, name and date from your records and adds any retirement status. Answers can still be wrong, so check anything you rely on. You can turn this off at any time in Settings on the web or below the question box. That stops new questions, but details already sent can’t be recalled. The rest of Averlen works the same either way. <a href="https://averlen.app/privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p>
  <div class="ask-consent-actions"><button type="button" class="button primary" data-ask-consent="yes">Turn on AI questions</button><button type="button" class="button" data-ask-consent="no">Not now</button></div>
</div>`;
