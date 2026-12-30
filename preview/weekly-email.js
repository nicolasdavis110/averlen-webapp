// The weekly email: what a person reads before turning it on, and the link in
// the email that opens its week in Activity. The server works it out and sends
// it (lib/weekly-email in the server repo) and records the version agreed to,
// so changing what this text promises needs a new version there first.
export const WEEKLY_NOTICE_VERSION = 'weekly-email-v2';
export const WEEKLY_NOTICE_HTML = `<p>One short email on Wednesday mornings about the week before, Monday to Sunday: what you spent, how that compares with your usual week, one thing that stood out and steady bills due soon. It also shows how the month compares with your average one, whether more is likely to come in than go out, and any large change in an account’s balance.</p>
  <p>It includes spending and income totals, large one-off deposits, category names, bill amounts and some store names. For an account whose balance changed a lot, it gives the kind of account, such as “Checking”, the change and the new balance. It leaves out account names and numbers, and there are no amounts in the subject line.</p>
  <p>To notice those changes, we save the balance of each connected account in your household once a week. We keep each one for about ten weeks, and delete them all within a day once nobody in the household has this email on.</p>
  <p>It uses the records you can see in Averlen, including your partner’s shared records and the balances of accounts they connected. Your partner decides for themselves whether to get their own.</p>
  <p>Anyone who can open your inbox can read it. We send it through Resend, our email provider. You can turn it off here or with the unsubscribe link in any weekly email. <a href="https://averlen.app/privacy.html" target="_blank" rel="noopener">Privacy Policy</a></p>`;

/** 'week-2026-12-14' → { from: '2026-12-14', to: '2026-12-20' }; null unless it's a real Monday. */
export function weekFromHash(hash) {
  const from = /^week-(\d{4}-\d{2}-\d{2})$/.exec(hash)?.[1];
  const start = new Date(`${from}T12:00:00Z`);
  if (!from || Number.isNaN(start.getTime()) || start.toISOString().slice(0, 10) !== from || start.getUTCDay() !== 1) return null;
  return { from, to: new Date(start.getTime() + 6 * 86_400_000).toISOString().slice(0, 10) };
}
/** 'Dec 14–20, 2026' or 'Nov 30 – Dec 6, 2026'. */
export function weekName({ from, to }) {
  const day = (key, options) => new Date(`${key}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });
  const start = day(from, { month: 'short', day: 'numeric' });
  return from.slice(0, 7) === to.slice(0, 7) ? `${start}–${Number(to.slice(8))}, ${to.slice(0, 4)}` : `${start} – ${day(to, { month: 'short', day: 'numeric' })}, ${to.slice(0, 4)}`;
}
/** 'America/Los_Angeles' → 'Los Angeles time'. */
export const clockName = zone => zone ? `${zone.split('/').pop().replace(/_/g, ' ')} time` : '';
