// The AI questions notice, shown before anyone can ask. The server records
// which version each person agreed to and keeps the exact text of every
// version (lib/ai-question/notices/ in the server repo), so this text must
// never change without a new version, released on the server first.
export const ASK_NOTICE_VERSION = 'ai-questions-v2';
export const ASK_NOTICE_HTML = `<div class="ask-consent" role="group" aria-labelledby="ask-consent-title">
  <p class="ask-consent-title" id="ask-consent-title" tabindex="-1">Turn on AI questions?</p>
  <p>AI questions are optional. If everyone in your household turns them on, each of you can ask Anthropic’s Claude AI about your records. To answer, Averlen sends the question and details such as merchants, dates, amounts, categories, subscriptions and retirement estimates. That can include accounts you connected when your partner asks, and accounts they connected when you ask. Don’t type names, account numbers or other details you don’t want sent.</p>
  <p>Anthropic doesn’t train its models on this data and generally deletes it within 30 days, with exceptions for safety and legal reasons. Averlen doesn’t keep your questions or the answers. We keep a record of each time you turn AI questions on or off (no questions, answers or amounts), including after you delete your account, as the Privacy Policy explains.</p>
  <p>Your partner can see whether you’ve turned this on. If someone joins or leaves your household, everyone is asked again. You can turn it off at any time in Settings or below the question box. That stops future questions but can’t recall ones already sent. The rest of Averlen works the same either way. <a href="https://averlen.app/privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p>
  <div class="ask-consent-actions"><button type="button" class="button primary" data-ask-consent="yes">Turn on AI questions</button><button type="button" class="button" data-ask-consent="no">Not now</button></div>
</div>`;
