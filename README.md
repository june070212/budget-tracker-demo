# Budget Tracker

A mobile-first, client-only budget tracker. The application provides first-run currency and locale setup, manual income and expense recording, monthly expense-category budgets, exact spending warnings, and monthly financial summaries with accessible category and six-month charts. It uses browser-local persistence and revision-safe transaction editing/deletion. Financial records are not sent to a server. There are no accounts, bank connections, cloud backup, imports, or cross-device synchronization.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A modern browser with IndexedDB and BigInt support

## Local development

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Choose a currency and number/date locale to initialize the dataset, then use Transactions to add or edit entries and Budgets to set a separate monthly limit for each expense category. Overview and Reports share a selected calendar month and show exact income, expenses, savings, category rankings and accessible chart data tables. Budget progress and reports update from saved transactions.

Records and settings are stored in the current browser profile using IndexedDB. Clearing browser data can remove them; requesting persistent browser storage does not guarantee retention. Use **Export JSON** in Settings or Transactions to download a local copy. The export contains private financial information; export is not cloud backup. Import and restore are not available. Currency is locked after a transaction or budget exists, and changing currency never converts amounts.

Settings explains local-only storage, limitations, and export format. **Erase all local data** requires typing `DELETE`; it removes settings, categories, transactions and budgets in one IndexedDB transaction. An aborted erase does not commit partial clears. A successful erase signals other open tabs to reload into setup. Erasure is irreversible without a supported restore flow.

## Verification and release gates

```sh
npm run lint
npm run format:check
npm run typecheck
npm run test                 # Unit suite with >=80% line coverage gate
npm run test:integration     # Chromium integration against native IndexedDB
npm run build
npm run test:e2e             # Built app; run build first
```

The integration suite uses a real browser's IndexedDB. This client-only application has no HTTP API, server database, or background jobs, so no database service container is applicable. Playwright E2E is configured for Chromium, Firefox, WebKit and mobile Chromium. For the k6 staging route ramp, install k6 and set `BASE_URL` to a dedicated staging origin before `npm run test:load`; never use production or third-party hosts. The CI and manually approved release gates, required staging secret/environment, local commands and report artifacts are documented in [`docs/TESTING.md`](docs/TESTING.md), and the feature-to-test map is [`docs/TEST-PLAN.md`](docs/TEST-PLAN.md). Pull requests also run dependency review; CodeQL runs for pull requests, pushes to `main`, and weekly. See [`SECURITY.md`](SECURITY.md) for private vulnerability reporting and the policy.

Tests/build/deployment have not been run as part of this implementation handoff. See [`docs/release-checklist.md`](docs/release-checklist.md) for additional required release gates, including quota/abort, migration and blocked-upgrade fault checks, browser/device coverage, manual accessibility, network privacy, production headers, mobile downloads, and the 10,000-transaction benchmark. All operational verification is pending; this repository handoff does not claim production deployment or test results.

## Deployment

Netlify builds with `npm run build` and publishes `dist/`. `netlify.toml` provides SPA fallback routing, security headers, and separate caching for fingerprinted assets. Verify effective production headers, deep-link reloads and asset caching after deployment using the release checklist; these were not verified here.

## Current scope

Implemented workflows include local currency setup, transaction create/edit/delete and filters, monthly expense-category budgets, and monthly reports. Reports show exact income, expenses, savings and savings rate; a ranked category breakdown; accessible pie and six-month income/expense charts with equivalent data tables; and deterministic empty, zero-income and overspending states. Reports are read from one IndexedDB snapshot and update when local records change. The reversible 80% budget threshold, seeded-only categories, six-month income-and-expense series, `/` Overview route, and currency lock follow recorded implementation assumptions in [`docs/OPEN-QUESTIONS.md`](docs/OPEN-QUESTIONS.md); these are not approved product decisions. The app does not promise offline operation.
