# File structure

```text
budget-tracker/  # Client-only Budget Tracker application with private browser storage and static Netlify deployment.
├── package.json  # Dependencies and scripts for React 19, Vite, TypeScript, Tailwind CSS 4, Zustand 5, Dexie, accessible charts, Vitest and Playwright.
├── package-lock.json  # Locked dependency versions for reproducible local and deployment builds.
├── .gitignore  # Excludes dependencies, build output, test artifacts and local environment files.
├── tsconfig.json  # Strict TypeScript configuration with DOM libraries, bigint support and application path aliases.
├── vite.config.ts  # Configures React, Tailwind's Vite integration, path aliases and static production builds.
├── vitest.config.ts  # Runs deterministic domain unit tests separately from browser-based Playwright tests.
├── playwright.config.ts  # Starts the test application and defines Chromium, Firefox, WebKit and mobile viewport projects.
├── index.html  # Application HTML entry point with language, viewport, title, description and favicon metadata.
├── netlify.toml  # Defines build output, SPA route fallback, HTTPS-related headers and a CSP compatible with the static application.
├── README.md  # Setup, scripts, deployment instructions and MVP limits, including browser-local storage and export without restore.
├── public/  # Static public assets; contains no financial records or user-generated exports.
│   ├── favicon.svg  # Small friendly application icon served without external asset requests.
│   └── robots.txt  # Discourages indexing of application routes; explicitly not a privacy or access-control mechanism.
├── src/  # Browser application code; financial processing and persistence remain entirely on the client.
│   ├── main.tsx  # Initializes local storage services and mounts React with application-wide error handling.
│   ├── styles.css  # Tailwind entry point and accessible mobile-first tokens for typography, focus, contrast and status colors.
│   ├── vite-env.d.ts  # Vite client type declarations.
│   ├── app/  # Application composition and client-side navigation.
│   │   ├── App.tsx  # Composes the responsive shell, startup currency setup, loading states and storage failure recovery guidance.
│   │   └── router.tsx  # Defines summary, transactions, budgets and settings routes, root redirect and not-found handling.
│   ├── domain/  # Pure financial rules independent of React, IndexedDB and UI state.
│   │   ├── models.ts  # Defines Settings, Category, Transaction and CategoryBudget types with bigint amounts and explicit income or expense kinds.
│   │   ├── money.ts  # Parses decimal strings directly into bigint minor units, validates currency precision and formats amounts without floating-point conversion.
│   │   ├── dates.ts  # Validates local YYYY-MM-DD dates and YYYY-MM month keys and calculates calendar boundaries without UTC date shifts.
│   │   ├── budgets.ts  # Calculates monthly category progress and approaching or exceeded statuses; handles missing and zero limits without carryover.
│   │   ├── reports.ts  # Computes exact income, expenses, savings, category totals and daily totals; rounds savings-rate display explicitly and handles zero income.
│   │   └── validation.ts  # Shared transaction, budget and settings validation, including positive amounts, category-kind compatibility and note length limits.
│   ├── data/  # IndexedDB persistence boundary and database-backed subscriptions.
│   │   ├── db.ts  # Defines versioned Dexie tables, date and category indexes, unique month/category budgets and initial category seeding.
│   │   ├── records.ts  # Defines persisted records and codecs converting bigint amounts to decimal integer strings and back.
│   │   └── repositories.ts  # Implements typed settings, category, transaction and budget queries and atomic writes; exposes reactive query support.
│   ├── services/  # Local application operations coordinating domain rules and persistence; these are not HTTP endpoints.
│   │   ├── finance.ts  # Implements category listing, transaction CRUD, monthly budget saves and deletion, progress queries and monthly reports.
│   │   ├── settings.ts  # Reads and updates the single configured currency and preferences; prevents currency changes while financial records exist.
│   │   └── data.ts  # Creates consistent versioned JSON exports with string amounts and atomically erases local data after confirmation; provides no import operation.
│   ├── features/  # Route-oriented UI modules using local services and reactive database queries.
│   │   ├── transactions/  # Manual income and expense entry and browsing.
│   │   │   ├── TransactionsPage.tsx  # Coordinates month, category and kind filters, transaction dialogs and empty states.
│   │   │   ├── TransactionForm.tsx  # Accessible create/edit form for decimal amount, kind, category, local date and optional note, with field-level errors.
│   │   │   └── TransactionList.tsx  # Responsive transaction list with exact formatted amounts, edit actions and confirmed deletion.
│   │   ├── budgets/  # Calendar-month expense category limits and spending warnings.
│   │   │   ├── BudgetsPage.tsx  # Lists monthly expense budgets and supports setting, editing and removing limits without automatic carryover.
│   │   │   └── BudgetProgress.tsx  # Accessible progress display with amounts, capped visual fill and text/icon warnings alongside green and red indicators.
│   │   ├── reports/  # Monthly financial summary and spending visualizations.
│   │   │   ├── SummaryPage.tsx  # Shows income, expenses, net savings, savings rate, biggest categories and monthly budget status.
│   │   │   └── SpendingCharts.tsx  # Responsive category pie and daily-spending bar charts with keyboard-accessible data tables; approximate plotting values never drive financial totals.
│   │   └── settings/  # Currency configuration, privacy information and explicit local-data controls.
│   │       ├── SettingsPage.tsx  # Provides first-run currency selection and explains browser-profile isolation, storage loss risks and the absence of accounts or synchronization.
│   │       └── DataControls.tsx  # Downloads JSON exports with temporary object URL cleanup and confirms irreversible local erasure; states that restore is unsupported.
│   ├── shared/  # Reusable accessible presentation primitives without financial persistence logic.
│   │   ├── AppLayout.tsx  # Mobile-first navigation, skip link, main landmark, page headings and shared month selector.
│   │   ├── FormControls.tsx  # Labeled input, select and button primitives with error associations, visible focus and adequate touch targets.
│   │   └── Feedback.tsx  # Accessible modal, confirmation, live-region status, loading, empty-state and error-boundary components.
│   └── state/  # Ephemeral Zustand interface state; never the source of truth for financial records.
│       └── uiStore.ts  # Stores selected month, transaction filters and active dialog identifiers without duplicating database entities.
├── tests/  # Automated domain correctness, browser behavior and accessibility verification.
│   ├── fixtures/  # Deterministic synthetic datasets and isolated browser setup.
│   │   ├── financialData.ts  # Synthetic transactions and budgets covering fractional amounts, large values, different currency precisions and calendar boundaries.
│   │   └── browser.ts  # Playwright fixtures for fresh browser-local databases, seeded scenarios and download assertions.
│   ├── unit/  # Fast Vitest coverage of pure financial rules.
│   │   ├── money.test.ts  # Tests exact decimal parsing, formatting, invalid precision, large bigint amounts and rejection of unsupported numeric input.
│   │   ├── dates.test.ts  # Tests leap years, month boundaries, invalid dates and timezone-independent calendar membership.
│   │   └── reports.test.ts  # Tests exact totals, savings-rate edge cases, warning thresholds, zero budgets and absence of monthly carryover.
│   └── e2e/  # Playwright application workflows across supported browser engines.
│       ├── transactions.spec.ts  # Tests create, edit, delete, validation, filters and persistence after reload.
│       ├── budgets.spec.ts  # Tests monthly limits, approaching and exceeded warnings, deletion and month isolation.
│       ├── reports.spec.ts  # Verifies exact summaries, chart/table agreement, empty months and updates after transaction changes.
│       ├── data.spec.ts  # Verifies currency locking, export schema and string amounts, local erasure, profile isolation and no outbound financial payloads.
│       └── accessibility.spec.ts  # Checks automated accessibility rules, keyboard flows, modal focus, non-color status labels and mobile layouts.
└── docs/  # Implementation contracts and operational guidance.
    ├── architecture.md  # Documents route structure, dependency boundaries, local service contracts, reactive data flow and the absence of backend sessions or telemetry.
    ├── data-model.md  # Specifies entities, indexes, currency rules, warning thresholds, export schema, database migrations and exact calculation policies.
    └── verification.md  # Defines acceptance checks, WCAG 2.2 AA manual review, browser coverage, storage failure checks and Netlify deep-link/header verification.
```
