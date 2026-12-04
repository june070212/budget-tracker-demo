# Budget Tracker

## Overview

A free, mobile-first web application that helps individuals record income and expenses, set monthly category budgets, and understand their spending through clear charts and summaries. Financial records stay in the user's browser by default, with an explicit JSON export for backup. The MVP has no accounts, shared household budgets, bank connections, or backend.

## Problem statement

Individuals and young households often lack a simple, current picture of how their monthly spending compares with their intentions. Manual records can be hard to summarize, and imprecise money calculations can undermine trust. Users need an approachable way to record transactions, monitor category limits, and review monthly finances while keeping their data private.

## Goals

- Enable a user to record an income or expense, including amount, category, date, and an optional note, in under 60 seconds on a supported mobile or desktop browser.
- Show each month's expenses against that month's category budgets, with approaching and exceeded limits identifiable without relying on color alone.
- Provide a monthly summary with total income, total expenses, net savings, savings rate, and the largest spending categories.
- Perform all financial calculations using exact integer minor units and display amounts according to the user's configured currency.
- Keep financial records in the browser by default and provide an explicit, usable JSON export without sending financial data to an application backend.

## Non-goals

- User accounts, authentication, cross-device synchronization, cloud backups, or shared household access and roles.
- Bank account connections, automatic transaction feeds, receipt scanning, or file import.
- Currency conversion, multi-currency transactions, or exchange-rate calculations.
- Budget rollover, carry-forward balances, or budgets that are not tied to calendar months.
- Paid plans, subscriptions, advertising, or monetization features.
- An offline-capability guarantee; the application is client-only but is not required to work without browser access to the application.
- Tax advice, investment tracking, bill payment, financial recommendations, or forecasting.

## Target users

### Individuals managing personal finances

People who want a straightforward way to record their own monthly income and spending without connecting bank accounts.

**Needs**

- Quick manual transaction entry and a clear transaction history.
- A simple view of spending against monthly category limits.
- Reliable totals and a private, browser-local place for financial records.

### Young household members tracking finances separately

People in a household who want to understand their own finances; each person uses their own browser data and does not share an account in the MVP.

**Needs**

- An approachable, mobile-friendly interface.
- Monthly summaries and charts that make spending patterns easy to understand.
- A way to export personal data for backup or transfer.

## Features

### Transaction logging _(priority: high)_

Manual entry and review of income and expense transactions, stored locally and associated with a category and calendar date.

**Requirements**

- Provide a transaction route with an accessible add/edit form and a list for the selected month; include type, amount, category, date, and optional note.
- Support income and expense categories separately. Provide a sensible default category set and allow users to create custom categories for their own records.
- Validate required fields and amounts before saving; notes may be empty and dates must be valid.
- Use the configured currency's supported decimal precision and store amounts as integer minor units represented by bigint in the data layer.
- Persist transactions in IndexedDB through Dexie. Zustand may hold transient UI state such as selected month, filters, and dialog state, but IndexedDB is the financial-record source of truth.
- Display a useful empty state and provide accessible feedback for save, validation, and storage errors.

**Acceptance criteria**

- [ ] A valid income or expense can be saved with all required fields and appears in the selected month's list.
- [ ] Invalid required fields or an unsupported fractional precision prevent saving and produce understandable validation feedback.
- [ ] A transaction saved in IndexedDB is still present after route navigation and a full page reload.
- [ ] The list can be filtered by type and category without changing stored records.

### Category budgets _(priority: high)_

Calendar-month expense limits by category, with no carry-over between months.

**Requirements**

- Allow a user to create and edit one positive budget limit per expense category and calendar month.
- Calculate budget spending from expense transactions in the same category and calendar month; do not include income.
- Show spent amount, budget limit, remaining amount or amount over, and a progress indicator.
- Persist budget records in IndexedDB and display budgets for the currently selected month.
- Do not carry unused or overspent amounts between calendar months.

**Acceptance criteria**

- [ ] A saved budget appears for its category and month and survives a reload.
- [ ] Only matching-month expenses for that category contribute to the displayed spent amount.
- [ ] A different month has no inherited balance or automatically carried-over amount.
- [ ] Progress and remaining/over amounts refresh after the relevant transaction or budget is changed.

### Spending charts _(priority: medium)_

Accessible visual breakdowns of category spending and spending over time.

**Requirements**

- Provide a category pie or equivalent part-to-whole chart for selected-month expenses and a bar chart showing expenses over time.
- Use exact stored minor-unit values for chart aggregation and format labels in the configured currency.
- Provide a readable text or table equivalent for chart data and distinguish chart segments with more than color alone.
- Label charts with their metric and time period and provide empty states where there is no relevant data.
- Ensure charts resize for mobile and desktop layouts without clipping labels or essential values.

**Acceptance criteria**

- [ ] The category chart's values equal the selected month's expense totals grouped by category.
- [ ] The time-series chart displays expense totals for its labeled periods and updates with the selected month.
- [ ] A user can obtain the chart's values from a non-visual text or table alternative.
- [ ] Charts remain legible and usable at the supported mobile and desktop viewport sizes.

### Monthly summary _(priority: medium)_

A selected-month overview of income, expenses, net savings, savings rate, and largest expense categories.

**Requirements**

- Calculate all totals using integer minor units: income is the sum of income transactions, expenses is the sum of expense transactions, and net savings is income minus expenses.
- Calculate savings rate as net savings divided by income, multiplied by 100. If income is zero, show the rate as unavailable.
- Identify and rank the largest expense categories for the selected month.
- Keep the summary synchronized with selected-month state and transaction changes.
- Format monetary values consistently using the configured currency and its locale-appropriate display conventions.

**Acceptance criteria**

- [ ] For a selected month, the displayed totals match the exact sums of its transactions and net savings equals income minus expenses.
- [ ] Savings rate matches net savings divided by income when income is nonzero and is unavailable when income is zero.
- [ ] Largest categories are ranked by expense total and do not include income.
- [ ] Changing month or transaction data updates the displayed summary.

### Over-budget warnings _(priority: medium)_

Clear, accessible status for category budgets that are approaching, reaching, or exceeding their limits.

**Requirements**

- Show approaching status at 80% or more but less than 100%, reached status at exactly 100%, and over-budget status above 100%.
- Show the category, spending, limit, and amount over when applicable.
- Use green and red status styling consistent with the visual design, with text and icon or equivalent indicators so status is not conveyed by color alone.
- Recalculate warnings for the selected month when a budget or transaction changes.

**Acceptance criteria**

- [ ] A category at 79.99% of its limit is not marked approaching; at 80% it is.
- [ ] A category at 100% is marked reached, and a category above 100% is marked over budget with the correct excess amount.
- [ ] Status remains understandable in a monochrome view and to assistive technology.
- [ ] Warnings reflect only the selected calendar month.

### Local data, currency, and export _(priority: high)_

A client-only data model that keeps financial records in the user's browser, supports one configured currency, and offers explicit JSON export.

**Requirements**

- Use React 19, TypeScript, Vite, React Router, Zustand 5, IndexedDB, and Dexie as specified; financial records are persisted locally, not in Zustand alone.
- Represent monetary values internally as bigint minor units parsed directly from decimal strings. Determine fractional precision from the selected currency and never use floating-point arithmetic for monetary totals.
- Serialize bigint amounts as decimal strings in exports; do not rely on native JSON bigint serialization.
- Provide an explicit JSON export of the user's currency, categories, transactions, and budgets. No automatic upload, account, import, or synchronization is included in the MVP.
- Do not send financial records to Netlify or another application backend. Avoid third-party analytics that collect financial data.
- Provide a clear data-management explanation that browser storage can be lost when site data is cleared or the browser is changed.
- Use HTTPS static hosting on Netlify with SPA route fallbacks and appropriate security headers. No application session cookies or server-side financial-data APIs are required.

**Acceptance criteria**

- [ ] Financial records are written to and read from the current browser's IndexedDB and are not present in application network requests.
- [ ] Values such as decimal amounts and their aggregates remain exact through storage, calculation, display, and JSON export.
- [ ] Export downloads valid JSON with monetary values represented as strings and includes the user's relevant budget data.
- [ ] The application works when a supported route is loaded directly through the configured SPA fallback and explains that data is browser-local.

### Responsive, accessible application shell _(priority: high)_

A friendly mobile-first interface with clear navigation, privacy-aware page metadata, and accessible interactions.

**Requirements**

- Provide React Router routes for transactions, budgets, and monthly summary, with an application-level selected-month control.
- Use Tailwind CSS 4 and responsive layouts that support current major mobile and desktop browsers.
- Meet WCAG 2.2 AA: keyboard operability, visible focus, semantic headings and landmarks, labeled controls, accessible validation and status announcements, and sufficient text and non-text contrast.
- Use green and red budget status colors only alongside text and icons or other non-color cues.
- Provide page titles and metadata; mark the private application routes noindex because the product has no public content that should appear in search results.
- Support current major versions of Chromium, Firefox, and WebKit browsers; offline operation is not an MVP requirement.

**Acceptance criteria**

- [ ] A keyboard-only user can navigate the main routes, operate forms and dialogs, and identify focus without a pointer.
- [ ] Forms expose labels and validation messages to assistive technology, and status changes are announced appropriately.
- [ ] Core transaction, budget, and summary tasks are usable at mobile and desktop viewport sizes without horizontal page scrolling.
- [ ] Automated accessibility checks and manual WCAG 2.2 AA review identify no unresolved critical or serious issues in core flows.

## User stories

### US-001 – Record an income or expense _(priority: high)_

**As a** person tracking my finances, **I want** to enter a transaction with an amount, category, date, and optional note, **so that** my records reflect what I earn and spend.

Feature: Transaction logging

- [ ] I can choose income or expense and enter a positive amount, a category of the matching type, and a date; a note is optional.
- [ ] An invalid, missing, zero, or negative amount, missing category, or invalid date is rejected with a clear, field-associated message and is not saved.
- [ ] After saving a valid transaction, it appears in the transaction list with its type, formatted amount, category, date, and any note.
- [ ] After reloading the application, the saved transaction remains available in the same browser.

### US-002 – Review and find transactions _(priority: medium)_

**As a** person reviewing my records, **I want** to view transactions for a selected month and filter by type or category, **so that** I can find relevant entries and check what contributes to my totals.

Feature: Transaction logging

- [ ] The transaction route shows the selected calendar month's transactions in a consistent, understandable order.
- [ ] I can change the selected month and apply income/expense and category filters; the list updates to match.
- [ ] An empty month or filter result displays a clear empty state and a way to add a transaction or clear filters.
- [ ] Changing the displayed month or filters does not modify or delete stored transactions.

### US-003 – Set a category budget _(priority: high)_

**As a** person planning monthly spending, **I want** to set an expense limit for a category and calendar month, **so that** I can compare my spending with a clear target.

Feature: Category budgets

- [ ] I can create or edit a positive budget amount for an expense category and selected calendar month.
- [ ] Income categories cannot have budgets, and invalid or non-positive budget amounts are not saved.
- [ ] A budget applies only to its selected calendar month; no unused or exceeded amount is carried into another month.
- [ ] The budget view shows the amount spent, the limit, and progress for every budgeted category in the selected month.

### US-004 – Understand budget status _(priority: medium)_

**As a** person monitoring my spending, **I want** to see when a category is nearing or exceeding its monthly limit, **so that** I can notice budget pressure while reviewing the month.

Feature: Over-budget warnings

- [ ] A category is labeled approaching budget when spending is at least 80% and less than 100% of its limit.
- [ ] A category at exactly 100% is labeled budget reached; a category above 100% is labeled over budget and shows the amount over.
- [ ] Status is communicated through text and an icon or other non-color indicator as well as green/red status styling.
- [ ] Statuses and progress update when a transaction or budget changes and are calculated for the selected month only.

### US-005 – View monthly financial summary _(priority: medium)_

**As a** person reviewing my finances, **I want** to see income, expenses, savings, and savings rate for a selected month, **so that** I can quickly understand my monthly position.

Feature: Monthly summary

- [ ] The summary displays total income, total expenses, and net savings, where net savings equals income minus expenses for the selected calendar month.
- [ ] Savings rate is net savings divided by total income, expressed as a percentage; when income is zero, the rate is displayed as unavailable rather than dividing by zero.
- [ ] The summary identifies the largest expense categories by total spending and shows a clear empty state when there are no expenses.
- [ ] Summary amounts and rate recalculate when transactions are added or the selected month changes.

### US-006 – Explore spending charts _(priority: medium)_

**As a** person looking for spending patterns, **I want** to see category and month-over-month spending charts, **so that** I can understand where my money goes and how spending changes.

Feature: Spending charts

- [ ] The summary provides a category breakdown of expenses for the selected month and a bar chart of expenses over time.
- [ ] The charts use expense transactions only, identify their period and currency, and update when the selected month changes.
- [ ] Chart values are available through a readable text or tabular alternative, and category distinctions do not depend on color alone.
- [ ] When chart data is absent, the chart area explains that there is no spending data to display.

### US-007 – Choose a currency and preserve exact amounts _(priority: high)_

**As a** person setting up my budget, **I want** to choose one currency for my records and have amounts calculated exactly, **so that** the displayed totals agree with my transactions without floating-point rounding errors.

Feature: Local data, currency, and export

- [ ] I can select one supported currency for my local budget, and the currency is used consistently for transaction, budget, summary, and chart amounts.
- [ ] Amounts are parsed from decimal text into integer minor units without binary floating-point arithmetic and are stored and aggregated exactly.
- [ ] Inputs with more fractional digits than the selected currency supports are rejected with an actionable message rather than silently rounded.
- [ ] Changing currency does not convert existing amounts; the application warns that the currency applies to the records and requires an explicit confirmation before applying the change.

### US-008 – Back up my local records _(priority: medium)_

**As a** person who wants a backup, **I want** to export my budget data, **so that** I can save a copy outside the current browser.

Feature: Local data, currency, and export

- [ ] I can initiate an explicit JSON export containing my currency, categories, transactions, and category budgets.
- [ ] Exported monetary amounts are serialized as decimal strings, preserving exact values without JSON floating-point conversion.
- [ ] The downloaded export contains no data from another browser user or application account because no such shared storage exists in the MVP.
- [ ] The export action gives a clear success or failure response and does not send records to an application server.

## Success metrics

| Metric | Description | Target |
| --- | --- | --- |
| Transaction entry task success | Percentage of representative first-time users who successfully save a valid transaction in usability testing. | At least 90% complete the task without moderator assistance; median completion time is under 60 seconds on mobile and desktop. |
| Financial calculation correctness | Automated verification of transaction, budget, summary, chart, and export calculations using decimal edge cases and month-boundary test data. | 100% of defined monetary precision, aggregation, month-boundary, and export test cases pass in Chromium, Firefox, and WebKit. |
| Core workflow reliability | End-to-end coverage of transaction entry, persistence, budget status, summary updates, and JSON export. | All release-blocking Playwright workflows pass in Chromium, Firefox, and WebKit, including persistence after reload. |
| Accessibility of core tasks | Accessibility and usability of transaction, budget, and monthly summary flows for keyboard and assistive-technology users. | No unresolved critical or serious accessibility findings in core flows; all core tasks are operable by keyboard. |
| Responsive core-flow usability | Ability to complete transaction entry and review budget and summary information on supported mobile and desktop layouts. | All release-blocking responsive Playwright checks pass at the defined mobile and desktop viewport sizes without clipped controls or horizontal page scrolling. |
| Local privacy verification | Verification that financial records remain in browser storage and are not transmitted to application services. | Zero financial-record payloads in application network requests during release security and end-to-end testing. |

## Assumptions

- Each person has a private budget in their current browser; the MVP has no accounts, shared budgets, household roles, or cross-device synchronization.
- Transactions are entered manually. Users can export records but cannot import them or connect a bank account.
- Each user selects one currency. No amount conversion occurs; changing the currency never recalculates existing values and requires explicit confirmation.
- Currency precision follows the selected currency's standard minor-unit precision. Inputs with excess fractional digits are rejected rather than silently rounded.
- Calendar months are evaluated using the transaction's user-entered calendar date; month grouping must not shift because of UTC conversion or browser timezone.
- Budgets apply to expense categories and individual calendar months. A default approaching threshold of 80% is used; amounts do not roll forward.
- Savings rate is net savings divided by total income. It can be negative, and is unavailable when total income is zero.
- The application supplies default income and expense categories and allows custom categories. Category deletion behavior must preserve historical transaction data, for example by preventing deletion while referenced or retaining an archived category.
- Browser-local storage can be removed by the user, browser settings, or device changes; export is the user's explicit backup mechanism.
- The MVP is free, has no advertising, and does not require offline operation.
- No product analytics that collect financial records are required. Success metrics are validated through automated tests and research with participant consent.
- Supported browsers are current major versions of Chromium, Firefox, and WebKit on mobile and desktop.

## Risks

| Risk | Mitigation |
| --- | --- |
| Browser storage may be cleared, unavailable, or evicted, causing loss of the user's only copy of records. | Explain the local-storage limitation during setup and in data settings, provide a discoverable explicit JSON export, and handle IndexedDB failures with clear recovery guidance rather than claiming data was saved. |
| Incorrect decimal parsing, currency precision handling, or use of floating-point arithmetic could produce misleading financial totals. | Parse decimal strings directly into bigint minor units, centralize formatting and arithmetic, reject excess fractional precision, and test decimal edge cases, large values, summaries, budgets, charts, and exports. |
| Timezone or date parsing differences could place a transaction in the wrong calendar month. | Store and process transaction dates as calendar dates rather than UTC timestamps for month grouping; include timezone and month-boundary cases in cross-browser tests. |
| An export may omit data or lose monetary precision, undermining its purpose as a backup. | Version the export format, serialize amounts as strings, include currency and all relevant records, and validate exported JSON and values in automated tests. |
| Charts or red/green status treatment may be inaccessible or difficult to read on small screens. | Provide text/table alternatives, labels and non-color status cues, check contrast and focus visibility, and test responsive layouts and keyboard use against WCAG 2.2 AA. |
| Users may assume browser-local records are an account-backed or shared household budget. | State clearly during onboarding and in settings that data is private to the current browser, is not synchronized, and is not shared with household members. |
| Static hosting or client-side dependencies could expose the app to security issues even without a backend. | Serve over HTTPS, configure security headers and SPA fallbacks, minimize dependencies, avoid unsafe rendering of user notes, and review dependency updates and client-side security controls. |
