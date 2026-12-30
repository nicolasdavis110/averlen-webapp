# Averlen connected web candidate

This is the connected client, separate from the offline sample at `/preview/`.
`config.js` defaults to `enabled: false` and `appleEnabled: false`. Neither the
candidate has been published or enabled. The approved production origin settings
were applied and verified separately.

## Verified server source

The live `/ready` endpoint was checked October 25, 2026 and matched
`ff54af8baa426fd19da22f9aafe46649c53ba295`, deployment
`bd8c77e4-2727-4774-b81d-dd899b4d0f7c` after the approved origin change.
The restart reused the existing build/image. The older sibling server checkout is not
the deployed source. The reference copy `.web-server` in the parent workspace is
an isolated checkout of that exact commit and contains no runtime secrets.

## Scope

- Existing Firebase accounts only. Email/password and Apple adapter methods;
  no registration, automatic account linking, or subscription purchase.
- SDK authentication persists across restarts, as the product requires, but
  `idle.js` signs out after 24 hours without activity, also when a closed tab
  is reopened later. A missing, invalid, future or expired timestamp blocks
  restoration before any financial request. Reloading and switching tabs do
  not renew the clock. The browser locks locally before SDK sign-out finishes.
  This is a browser inactivity control, separate from server token expiry.
- The browser stores SDK sign-in state, a random device identifier per account,
  the activity timestamp and theme. Coming up dismissals live in page memory
  only. The shared UI removes the older dismissal key on load. Do not persist
  financial records, add service workers or cache authenticated responses.
- Settings edits use PATCH /api/auth/me and versioned /api/sync/push changes for
  categories, rules, expense preferences, Trends exclusions and Recently Deleted.
  Each financial save pulls records again without requesting bank balances.
  Rule and payment defaults affect new imports. Past transactions keep their categories.
- Settings → Connected banks lists every bank from `/list_connected_accounts`
  (with or without a plan) and lets the person who connected one disconnect it
  through `/disconnect_account`. Saved transactions stay. When a bank asks for a new
  sign-in, that person also gets Sign in again, which loads Plaid's script from
  cdn.plaid.com only then (`app/plaid.js`). It needs the server's `web: true`
  link tokens; older servers read as not available. Connecting a new bank is
  still app-only. QA: `?banks=mixed|fail|plaid`.
- In the same list, that person can turn a single account off or on
  (`/turn_off_account`, `/turn_on_account`). The server then leaves it out of
  balances and downloads for the whole household and names it in `/get_balances`
  as `turned_off`. The buttons appear only when the server sends that list. QA:
  `?accounts=ok|fail|lost`.
- The Ask Averlen dialog (toolbar on each signed-in page, `config.questionsEnabled`, off until the server's
  migration 042 and `AI_QUESTIONS_ENABLED` are live) posts one question at a
  time to `/api/ask` with the browser's time zone, up to four prior questions
  and the latest server-issued context token. Earlier answer text and warnings
  stay in the tab. Clear conversation, 15 minutes of inactivity, page exit,
  sign-out and changes to household consent remove the transcript (up to 20
  exchanges), pending draft and token from page memory. The server
  enforces the plan, the household's $1 monthly allowance and who sees what.
  A server without the route (404) reads as "not available", never as an
  account problem. QA: `app/test/qa.js` with `?ask=cap|off|fail|slow`.
- Household identity is checked across profile, billing, sync envelope, and
  each row. Soft-deleted/purged records are removed. Transfer/exclusion flags,
  investment setting, and personal Trends exclusions are honored. Activity can
  still show transfers and excluded records while totals exclude them.
- Saved Wealth shows actual saved snapshots and manual accounts, not synthetic
  bank balances or invented history. No complete live planning editor yet.
- Failed record or plan loading does not block account controls after a valid
  profile load. Bad household identities and authentication failures fail closed.
- Sign-out and account changes synchronously clear financial data and abort
  outstanding requests. Generation/identity checks discard late responses.
- Export and deletion require SDK reauthentication and a forced fresh ID token.
  Deletion rechecks household/owner context and uses the existing server deletion
  endpoint before signing out; it never deletes the Firebase identity first.
  The server durably queues provider cleanup. Unknown deletion outcomes clear
  the session and never trigger an automatic second deletion attempt.
- All labels, names, notes and provider errors are escaped or mapped to bounded
  safe text. Password fields clear on submit/close. Confirmation cannot be
  dismissed while its request is in progress.

## Activation requirements

1. A normally validated HTTPS response for averlen.app and www.averlen.app,
   with GitHub HTTPS enforcement enabled. No certificate-warning bypass.
2. Completed with Nick's explicit approval on October 25: added averlen.app and
   www.averlen.app to Firebase authorized domains, preserving the old domains.
   Set `ALLOWED_ORIGINS=https://averlen.app,https://www.averlen.app` and restarted
   the verified production build. Exact-origin preflights pass; unrelated and
   localhost origins receive no browser access. Unauthenticated profile requests
   still return 401. `/ready` confirms the same source and a healthy database.
3. Email/password is already enabled. Apple is enabled for iOS, but Firebase's
   Services ID was empty when inspected October 25. Configure a correctly grouped
   Apple web Services ID and callback before setting appleEnabled. Never reuse
   a StoreKit signing key or change account ownership to make sign-in work.
   Apple sign-in now uses Apple's own web script (`apple.js`) and passes the
   identity token to Firebase. Before publishing it, the Services ID
   `com.candor.app.signin` must also list the domain `app.averlen.app` and the
   return URL `https://app.averlen.app/`; keep the existing
   `auth.averlen.app/__/auth/handler` entry. To go back to Firebase's helper
   window, set `apple: null` in `config.js` and re-stamp.
4. Enable the client only at its explicit HTTPS origins after public API
   preflight verification and source review. Bootstrapping is blocked in frames,
   file URLs, and unapproved origins. Keep sample mode fully separate.
5. Test an existing user's real email sign-in and, after setup, Apple sign-in.
   The owner should enter credentials themselves. Local tests use synthetic
   accounts only. Do not claim live recovery, export, or deletion was tested.

## Verification

`node --test app/test/*.test.mjs preview/*.test.mjs`

For the optional browser check, run `node scripts/check-web-privacy.cjs` with
Playwright available to Node. Set `CHROME_PATH` to use an installed Chrome.
The test intercepts all page requests and uses local fixtures at desktop and
phone widths. It does not exercise real Apple or Firebase sign-in.

## Releasing

GitHub Pages lets browsers cache every file for ten minutes. Before each push
to `main`, run `node scripts/stamp-version.mjs`: it gives every local script and
stylesheet URL a `?v=` hash of the app's code, so browsers fetch a release as a
complete new set of files instead of mixing old and new modules. The
`version.test.mjs` test fails when the stamps are out of date. Pages themselves
can still be cached for up to ten minutes; a reload shows the new release.

Household: owners can invite a partner, cancel an invite or remove them, and
partners can leave. Joining and transferring ownership stay in the iPhone or
iPad app. QA: `?household=solo|member|lapsed`.

Weekly email: Settings lists it only when `/api/weekly-email` says it's offered
to this household, or the person has it on. The notice is in
`preview/weekly-email.js`; what it promises can't change without a new version
on the server first. The email's button is `/#week-YYYY-MM-DD` (a Monday), which
opens that week in Activity, after sign-in if needed, with the same filters the
email uses. QA: `?weekly=off|on|older|fail|lost|paused|lapsed|stale`.

The local-only `app/test/qa.js` harness injects a fake Firebase adapter and
synthetic server responses and refuses to run outside loopback hosts. It does
not call Firebase or the production backend. Do not present its screenshots as
proof of a real customer login or deletion.

October 25 result: 27 tests passed. Local browser checks covered synthetic sign-in,
Home/Activity/Wealth, category drilldown, server-first deletion, cleared sessions,
HTML-like record labels rendered as text, and phone layouts at 390px without
horizontal overflow. Disabled production configuration rejects credential entry.
No real customer sign-in, export, or deletion was performed. GitHub's certificate
remains `authorization_created`, and normal HTTPS fails hostname verification.
Evidence is under the parent workspace's
`review-evidence/2026-10-25/web-foundation/`.

The offline sample still builds with `python3 scripts/build-preview.py`.
