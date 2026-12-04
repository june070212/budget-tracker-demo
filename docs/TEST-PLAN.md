# Feature-to-test plan

This maps the PRD feature acceptance criteria to deterministic unit, browser/IndexedDB integration, end-to-end, and load coverage. Browser tests use synthetic records in an isolated browser context. This client-only application has no HTTP API, server database, or background jobs; integration coverage therefore exercises the real application and the browser's native IndexedDB rather than inventing server endpoints or a database service container.

## Transaction logging

- Users can manually create income and expense entries with amount, matching category, calendar date, and optional note; invalid or non-positive amounts, excess precision, invalid dates, and a category of the wrong transaction kind are rejected without rounding.
  - Unit: `tests/unit/transactions.test.ts` — `accepts leap days and future dates without timezone conversion`; `rejects invalid calendar days, zero, negative and excess precision`; `requires a category of the selected type and enforces the note length`; `keeps large amount parsing in exact bigint minor units`.
  - Integration: `tests/integration/indexeddb-persistence.spec.ts` — `application services persist exact financial records in native browser IndexedDB`.
  - End-to-end: `tests/e2e/transactions.spec.ts` — `creates, moves between months, survives reload and confirms deletion`; `shows an accessible amount error and keeps the entry form open`.
- Users can review, filter, edit and delete saved transactions; month filtering and stale concurrent edits do not silently lose changes.
  - End-to-end: `tests/e2e/transactions.spec.ts` — `filters income and expenses and exports exact bigint minor-unit strings`; `a stale edit from another tab is rejected without losing the user’s changes`; `paginates transaction history without dropping rows`.
- Saving is durable in local storage and private financial input is not placed in URLs, console output, or outbound requests.
  - Integration: `tests/integration/indexeddb-persistence.spec.ts` — `application services persist exact financial records in native browser IndexedDB`.
  - End-to-end: `tests/e2e/transactions.spec.ts` — `keeps entered financial values out of the URL, console and network requests`.

## Category budgets

- A positive, valid monthly limit can be set for an expense category, edited, and removed; limits and spending are isolated by calendar month and do not carry over.
  - Unit: `tests/unit/budgets.test.ts` — `validates positive limits, supported precision, months and expense categories`; `keeps category limits independent between months and never carries over overspending`.
  - End-to-end: `tests/e2e/budgets.spec.ts` — `creates, edits and deletes a monthly limit using keyboard controls`; `refreshes spent progress from transactions and starts each month without inherited limits`.
- Actual spend, remaining/overage, percentage and accessible progress/status are calculated from exact minor units, including categories without a limit.
  - Unit: `tests/unit/budgets.test.ts` — `uses exact minor units for each warning boundary`; `represents categories without limits as unbudgeted, not healthy or zero-percent budgets`.
  - End-to-end: `tests/e2e/budgets.spec.ts` — `refreshes spent progress from transactions and starts each month without inherited limits`.

## Spending charts

- The expense-category chart and six-month income/expense chart represent exact recorded amounts and provide accessible data-table alternatives; no-expense months do not show misleading data.
  - Unit: `tests/unit/reports.test.ts` — `keeps totals beyond Number.MAX_SAFE_INTEGER exact and series in calendar order`; `bounds SVG ratios for zero and extreme category differences`; `formats JPY and KWD reporting values without converting minor units to Number`.
  - End-to-end: `tests/e2e/reports.spec.ts` — `shows exact monthly snapshots, negative savings, category ranking and accessible chart tables`; `keeps dates on either side of local month start in their exact calendar months`; `renders deterministic empty-month chart and zero-income explanations`.
- Chart descriptions, labels, and tables remain available without relying on hover-only information.
  - End-to-end: `tests/e2e/reports.spec.ts` — `shows exact monthly snapshots, negative savings, category ranking and accessible chart tables`; `keeps dates on either side of local month start in their exact calendar months`.

## Monthly summary

- The selected calendar month summary includes exact income, expenses, net savings, savings rate and ranked expense categories; zero-income savings rate is shown as unavailable.
  - Unit: `tests/unit/reports.test.ts` — `returns deterministic empty and zero-income summaries`; `aggregates month boundaries, top three categories and negative savings exactly`.
  - End-to-end: `tests/e2e/reports.spec.ts` — `shows exact monthly snapshots, negative savings, category ranking and accessible chart tables`; `reports JPY whole-unit totals without rounding`; `reports KWD three-decimal income, expenses, savings and rate exactly`; `keeps dates on either side of local month start in their exact calendar months`.
- Overview and Reports show the same month and update after data/month changes, respecting local calendar boundaries.
  - End-to-end: `tests/e2e/preview-screens.spec.ts` — `approved setup and all primary preview screens are reachable in the shared navigation`; `tests/e2e/reports.spec.ts` — `keeps dates on either side of local month start in their exact calendar months`.

## Over-budget warnings

- Budget status distinguishes within/approaching, at-limit, and over-budget conditions at exact boundaries, with the amount over the limit shown and no color-only communication.
  - Unit: `tests/unit/budgets.test.ts` — `uses exact minor units for each warning boundary`.
  - End-to-end: `tests/e2e/budgets.spec.ts` — `refreshes spent progress from transactions and starts each month without inherited limits`; `another tab receives progress updates after transaction create, edit and delete`.
- Summary attention states link to affected transactions and update when transactions change.
  - End-to-end: `tests/e2e/budgets.spec.ts` — `another tab receives progress updates after transaction create, edit and delete`; `tests/e2e/preview-screens.spec.ts` — `approved setup and all primary preview screens are reachable in the shared navigation`.

## Local data, currency, and export

- Financial records are stored in the browser's IndexedDB, isolated to that profile; unsupported storage is reported and the app does not falsely claim data was saved.
  - Integration: `tests/integration/indexeddb-persistence.spec.ts` — `application services persist exact financial records in native browser IndexedDB`; `storage denial is reported instead of pretending records were saved`.
  - End-to-end: `tests/e2e/setup.spec.ts` — `shows a useful error when browser storage is unavailable`; `tests/e2e/settings.spec.ts` — `typed erase confirms once and resets another open tab without sharing records`.
- Currency precision is respected; currency locking, where records exist, prevents reinterpretation or conversion.
  - Unit: `tests/unit/money.test.ts` — `adds decimal inputs exactly as minor units`; `rejects excess currency precision without rounding`; `formats USD, JPY and KWD using exact bigint minor units`.
  - End-to-end: `tests/e2e/settings.spec.ts` — `currency selection locks when a monthly budget exists`; `tests/e2e/reports.spec.ts` — `reports JPY whole-unit totals without rounding`; `reports KWD three-decimal income, expenses, savings and rate exactly`.
- Explicit JSON export includes local settings, categories, transactions and budgets with exact integer-string money; export/privacy failure feedback is clear. Erasure is confirmed and atomic; import/restore is not offered.
  - Unit: `tests/unit/records.test.ts` — `round-trips exact integer strings without Number conversion`; `rejects malformed, partially missing or unsafe stored values without coercion`.
  - End-to-end: `tests/e2e/transactions.spec.ts` — `filters income and expenses and exports exact bigint minor-unit strings`; `tests/e2e/settings.spec.ts` — `settings explain browser-local storage and prepare a private JSON download`; `export failure shows a retry action and does not erase browser data`; `typed erase confirms once and resets another open tab without sharing records`.

## Responsive, accessible application shell

- Setup and all approved primary screens are reachable, the shared navigation is labeled, mobile content does not overflow, and main journeys support keyboard interaction and accessible feedback.
  - End-to-end: `tests/e2e/preview-screens.spec.ts` — `approved setup and all primary preview screens are reachable in the shared navigation`; `mobile shell keeps navigation and page content within the viewport`.
  - End-to-end: `tests/e2e/budgets.spec.ts` — `creates, edits and deletes a monthly limit using keyboard controls`; `tests/e2e/transactions.spec.ts` — `prepared users can save within 60 seconds at a 390px mobile viewport`; `shows an accessible amount error and keeps the entry form open`.
- Setup reports unsupported browser storage and unsupported exact-money runtime capability with an actionable explanation.
  - End-to-end: `tests/e2e/setup.spec.ts` — `shows a useful error when browser storage is unavailable`; `explains that exact amounts require BigInt support`.

## Non-functional

- Load test targets staging routes at a ramped peak of 50 concurrent virtual users: p95 HTTP latency under 500 ms and request/error rate under 1%. These thresholds are configured in `tests/load/budget-tracker.js`; `BASE_URL` must be the dedicated staging URL. The technical architecture is client-only and defines no API read/write endpoints, server jobs, or server concurrency contract. The 50-VU level is therefore an explicit, reversible staging delivery baseline—not a claim that the spec promises server-side concurrency. The test only reads the static SPA routes and does not submit financial data or synthetic write requests to unsupported endpoints. Client-side database performance remains covered by the application benchmark in `docs/release-checklist.md`.
- Runtime DAST scans only the dedicated staging application URL and must pass before production approval. CI uses OWASP ZAP Baseline against the staging URL from the `STAGING_URL` environment secret; no production URL or third-party host is a valid target. No alert IDs are ignored in `.zap/rules.tsv`; Medium/High findings (and scanner WARN/FAIL findings) block the release. The ZAP HTML/JSON/Markdown/XML reports are uploaded even on a failed scan.
- Unit line coverage for `src/domain/**/*.ts` must be at least 80%; Vitest exits unsuccessfully below the threshold. This does not substitute for the release checklist's manual WCAG, supported browser, storage failure, privacy, and 10,000-transaction checks.
