# Budget Tracker — MVP Technical Specification

## Architecture

A mobile-first, client-only web application. React renders the interface; application services perform validation and exact financial calculations; Dexie stores records in IndexedDB. Netlify serves static assets only. There are no application servers, accounts, shared budgets, authentication sessions, bank integrations, imports, or synchronization. Each browser profile and application origin has an independent dataset. JSON export provides an external backup artifact, but restoring or importing that artifact is outside the MVP.

### Application shell and routing

React 19, TypeScript, Vite, and React Router application with lazy-loaded feature routes.

- Route / to /summary and support /setup, /transactions, /budgets, /summary, and /settings.
- Require initial currency selection before opening financial screens; this is a setup gate, not an authentication boundary.
- Use ?month=YYYY-MM on transactions, budgets, and summary routes. Default to the current month in the device's local calendar and preserve the selected month between feature routes.
- Validate route parameters and replace invalid month parameters with the current month while displaying an explanatory notice.
- Provide mobile bottom navigation and a desktop navigation rail, with a persistent month selector on financial screens.
- Display local-storage and privacy notices, error boundaries, loading states, and a not-found page.
- Use generic page titles and metadata without transaction details. Apply noindex to application pages; there are no public financial pages or SEO-dependent content routes.

_Technologies: React 19, TypeScript, Vite, React Router, Tailwind CSS 4_

### Transaction feature

Accessible transaction list and add/edit dialog.

- Create, edit, and delete manual income and expense transactions.
- Require amount, matching transaction category, and date; accept an optional note.
- Default the date to today. If today is outside the selected month, explain that the saved record will appear in its own date's month.
- Offer seeded categories filtered by income or expense type.
- Filter by type and category within the selected month, sort by date descending and then creation time descending, and render 50 records per page.
- Show explicit confirmation before deletion and preserve unsaved form input after a failed save.

_Technologies: React 19, Tailwind CSS 4, Zustand 5_

### Budget and reporting features

Monthly category limits, deterministic warning states, summary cards, and accessible charts.

- Create, update, and remove one budget per expense category per calendar month.
- Start each new month without budgets. Do not copy previous limits automatically and do not carry balances forward.
- Calculate income, expenses, net savings, savings rate, category spending, and monthly warning states from stored records.
- Render expense-category pie charts and a six-calendar-month bar chart of income and expenses ending at the selected month, including zero-value months.
- Provide the same chart information in an adjacent accessible data table; do not make chart interaction necessary to obtain values.
- Show the three largest expense categories ordered by spending descending, with category label ascending as the tie-breaker.
- Show expense categories without a limit as Unbudgeted rather than warning-free budget compliance.

_Technologies: React 19, TypeScript, Tailwind CSS 4, SVG_

### Money and date domain services

Pure, independently testable functions used by every write operation and financial view.

- Use bigint minor units for all stored amounts, sums, subtraction, and threshold comparisons. Never parse an amount through Number, parseFloat, or floating-point multiplication.
- Support USD, EUR, GBP, CAD, and AUD with two minor digits, JPY with zero, and KWD with three. Require one configured currency for the entire local dataset.
- Accept trimmed ASCII decimal input with an optional locale decimal separator, normalize that separator to a dot, reject grouping separators, exponent notation, signs, mixed separators, and excess fractional digits, and pad missing fractional digits exactly.
- Require positive transaction amounts and positive budget limits, capped at 999999999999999999 minor units per record. Represent credits as income, not negative expenses.
- Use Intl.NumberFormat and formatToParts with bigint whole units and an exact fractional string to format currency without converting monetary values to Number.
- Treat transaction dates as Gregorian YYYY-MM-DD values, not instants. Validate real dates from 1900-01-01 through 9999-12-31 and derive month keys directly from date strings.
- Compute savings as income minus expenses. When income is zero, return a null savings rate and display an em dash with No income recorded.
- Calculate savings-rate basis points by rounding the exact signed ratio savings * 10000 / income to the nearest integer, with ties away from zero; display two percentage decimal places.
- Determine approaching status when spent * 100 >= limit * 80 and spent < limit, at-limit status when spent equals limit, and exceeded status when spent is greater than limit.
- Keep exact values in text and tables. Convert only bounded, scaled display ratios to Number for SVG geometry; use integer rounding for those ratios.

_Technologies: TypeScript, bigint, Intl.NumberFormat_

### Local persistence and application services

Dexie repository and service layer around IndexedDB; the database is the financial source of truth.

- Create a versioned database named budget-tracker with stores for settings, categories, transactions, and budgets.
- Store bigint as structured-cloned IndexedDB values, never as indexed keys. Verify bigint round-trip support before enabling writes; show a blocking unsupported-storage screen if the check fails.
- Use Dexie live queries for financial views. Keep only transient UI state, filters, dialog state, and selected month in Zustand; do not duplicate financial records in a persisted state store.
- Perform category checks, currency checks, and writes within IndexedDB transactions.
- Protect transaction and budget updates using revision-based optimistic concurrency, including stale edits from another tab.
- Publish settings and data invalidations across tabs through Dexie live queries and BroadcastChannel.
- Handle unavailable storage, browser quota exhaustion, aborted transactions, database upgrade blocking, and corruption without falling back to silent in-memory storage.

_Technologies: IndexedDB, Dexie, Zustand 5, BroadcastChannel_

### Settings, export, and local-data controls

Currency setup, display locale, explicit export, and destructive data removal.

- Allow currency changes only when both the transaction and budget stores are empty; check this constraint atomically against concurrent financial writes.
- Allow display-locale changes without changing financial values.
- Explain that records are accessible to anyone using the same browser profile and that browser clearing, private browsing, or device loss can remove them.
- Request persistent browser storage after setup when the StorageManager API supports it; denial is nonfatal and must not imply a backup exists.
- Export a consistent database snapshot as a downloadable UTF-8 JSON file, serializing every bigint as a base-10 string.
- Warn that exports contain readable financial information and are not encrypted; never export automatically.
- Provide Erase all local data with a confirmation dialog requiring the text DELETE. Clear financial records, restore seeded categories, reset settings, clear UI state, and return all open tabs to setup.

_Technologies: React 19, Dexie, Blob, StorageManager_

### Accessible visual system

Friendly mobile-first layouts using rounded cards, clear labels, readable typography, and non-color status indicators.

- Meet WCAG 2.2 AA, including text contrast of at least 4.5:1 and meaningful non-text contrast of at least 3:1.
- Use green with an icon and Within budget text, amber with Approaching limit, and red with At limit or Over budget. Never communicate status only through color.
- Cap progress-bar fill at 100% but show the actual percentage, exact spent amount, and remaining or overage amount in text.
- Use named progressbar semantics for budget bars, with a capped aria-valuenow and aria-valuetext containing the actual spending and limit.
- Support keyboard navigation, visible focus, skip navigation, field-level errors, dialog focus trapping and restoration, and polite announcements after saves.
- Provide touch targets at least 44 by 44 CSS pixels, a single-column layout at 320 CSS pixels, and usable reflow at 400% zoom.
- Respect prefers-reduced-motion and avoid animated financial chart transitions.

_Technologies: Tailwind CSS 4, Semantic HTML, WAI-ARIA_

### Static delivery and verification

Netlify static hosting with no runtime backend or third-party analytics.

- Build versioned assets with Vite and deploy the dist directory over HTTPS.
- Configure an SPA fallback to index.html for application routes while preserving real static assets.
- Cache hashed assets immutably and revalidate index.html so deployments do not strand users on obsolete bundles.
- Do not register a service worker or promise offline reload support.
- Run type checking, production builds, domain tests, and Playwright acceptance suites before deployment.
- Ensure the application makes no financial-data network requests and loads no third-party scripts, fonts, or chart services.

_Technologies: Netlify, Vite, Playwright 1, TypeScript_


### Data flow

A route selects a calendar month, which is reflected in the URL and transient Zustand state. Dexie live queries read the relevant IndexedDB records. Pure domain functions calculate exact bigint totals and warning states; React renders formatted values and chart-only scaled ratios. A form submits a decimal string to a local application service. The service validates it, parses exact minor units, checks settings and category constraints, and commits an atomic IndexedDB transaction. Live queries refresh every affected view, including other open tabs. Export reads all stores in one read-only transaction and creates a local Blob download. No financial record is sent to Netlify or another service.

## Technology stack

| Category | Technology | Version | Rationale |
| --- | --- | --- | --- |
| Frontend | React | 19 | Client-only UI implemented with TypeScript, Vite, and React Router. All financial processing occurs in the browser. |
| Styling | Tailwind CSS | 4 | Mobile-first styling with accessible typography, responsive layouts, visible focus, and green/red status treatments reinforced by text and icons. |
| State management | Zustand | 5 | Stores transient UI state without making an additional persisted copy of financial records. |
| Database | IndexedDB |  | Browser-local durable records accessed through Dexie, with bigint minor-unit values, transactional constraints, schema migrations, and explicit JSON export. |
| Deployment | Netlify |  | Static HTTPS delivery, SPA route fallback, and security headers without an application backend, account service, or session cookies. |
| Testing | Playwright | 1 | Cross-browser acceptance tests for storage persistence, exact arithmetic, budgets, exports, responsive layouts, accessibility behavior, and multi-tab conflicts. |

## Data models

### Settings

Singleton record keyed by app. Schema version 1 uses the Dexie definition settings: '&id'. Currency is null until setup completes.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| id | 'app' | yes | Singleton primary key. |
| currencyCode | CurrencyCode \| null | yes | Dataset currency; null before setup. |
| locale | string | yes | Validated Intl-supported BCP 47 display locale; initialized from navigator.language with en-US fallback. |
| revision | number | yes | Positive safe-integer optimistic concurrency revision. |
| createdAt | string | yes | UTC ISO 8601 timestamp. |
| updatedAt | string | yes | UTC ISO 8601 timestamp. |

**Relationships**

- one-to-many → Transaction: All transactions implicitly use the singleton's configured currency; no user or currency foreign key is needed.
- one-to-many → CategoryBudget: All budget limits implicitly use the same configured currency.

### Category

Read-only seeded categories in the MVP. Dexie definition: '&id, type, sortOrder'. Seed expense categories Housing, Groceries, Transport, Utilities, Health, Entertainment, and Other expenses; seed income categories Salary, Freelance, and Other income. Use stable IDs such as expense:groceries and income:salary. No custom category management is included.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| id | string | yes | Stable seeded primary key. |
| name | string | yes | Human-readable category label. |
| type | 'income' \| 'expense' | yes | Restricts compatible transactions and budget eligibility. |
| sortOrder | number | yes | Stable nonnegative display ordering within each type. |

**Relationships**

- one-to-many → Transaction: Transaction.categoryId references Category.id and must match its type.
- one-to-many → CategoryBudget: CategoryBudget.categoryId references an expense category.

### Transaction

Manual positive-magnitude income or expense record. Dexie definition: '&id, date, categoryId, [categoryId+date]'. Selected-month queries use inclusive date bounds on the date index.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| id | string | yes | UUID generated with crypto.randomUUID. |
| type | 'income' \| 'expense' | yes | Determines whether the amount contributes to income or expenses. |
| amountMinor | bigint | yes | Positive exact minor units, at most 999999999999999999n. |
| categoryId | string | yes | Required existing category of the same type. |
| date | string | yes | Validated YYYY-MM-DD date-only value. |
| note | string | yes | Plain-text note, trimmed, at most 500 Unicode code points; empty string when omitted. |
| revision | number | yes | Starts at 1 and increments on every successful edit. |
| createdAt | string | yes | UTC ISO 8601 timestamp used for stable secondary sorting. |
| updatedAt | string | yes | UTC ISO 8601 last-write timestamp. |

**Relationships**

- many-to-one → Category: Required category; seeded categories cannot be deleted.

### CategoryBudget

One explicit limit for an expense category in one calendar month. Dexie definition: '[month+categoryId], month, categoryId'. Removing a budget does not remove transactions.

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| month | string | yes | YYYY-MM calendar-month key within 1900-01 through 9999-12. |
| categoryId | string | yes | Expense category; forms the compound primary key with month. |
| limitMinor | bigint | yes | Positive exact limit, at most 999999999999999999n. Zero means remove the budget through a separate action, not a stored zero limit. |
| revision | number | yes | Starts at 1 and increments on updates. |
| createdAt | string | yes | UTC ISO 8601 timestamp. |
| updatedAt | string | yes | UTC ISO 8601 last-write timestamp. |

**Relationships**

- many-to-one → Category: Required expense category.

## API endpoints

### `LOCAL settings.get`

Typed in-process service call, not an HTTP endpoint. All entries in this section use this convention. Initialize the database and seeded categories atomically if absent, verify storage capability, and return settings. Service errors use status-like codes for consistent UI handling, not network responses. Every service can additionally fail with STORAGE_UNAVAILABLE or STORAGE_FAILED; writes can fail with STORAGE_QUOTA_EXCEEDED.

**Auth:** None. Same-origin browser-profile storage only; there is no user identity or session.

**Response**

```json
{
  "type": "Promise<Settings>",
  "description": "Current singleton, including null currency before setup."
}
```

**Errors**

- 503: STORAGE_UNAVAILABLE: IndexedDB or bigint storage is unavailable or database upgrade is blocked; explain recovery without deleting data.
- 500: STORAGE_FAILED: unexpected read, schema, or database failure.

### `LOCAL settings.update`

Complete setup or update currency and display locale. Currency updates and financial writes must share a read-write settings-store lock so a concurrent write cannot create mixed-currency records.

**Auth:** None; local data only.

**Request body**

```json
{
  "currencyCode": "CurrencyCode",
  "locale": "string",
  "expectedRevision": "number"
}
```

**Response**

```json
{
  "type": "Promise<Settings>",
  "description": "Validated, persisted settings with incremented revision."
}
```

**Errors**

- 400: VALIDATION_FAILED: unsupported currency, locale, or malformed revision.
- 409: CURRENCY_LOCKED: attempted currency change while any transaction or budget exists; or REVISION_CONFLICT.
- 507: STORAGE_QUOTA_EXCEEDED: retain previous settings and provide export guidance.

### `LOCAL categories.list`

Return seeded categories in display order; optionally restrict to a transaction type.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| type | 'income' \| 'expense' | no | Category type filter. |

**Response**

```json
{
  "type": "Promise<Category[]>",
  "description": "Immutable category choices."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid type filter.

### `LOCAL transactions.list`

Return a selected month's filtered transaction page with deterministic ordering. Filter state is transient; summary calculations always use all records, not the visible page.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| month | MonthKey | yes | Calendar month. |
| type | 'income' \| 'expense' | no | Optional type filter. |
| categoryId | string | no | Optional existing category ID. |
| page | number | no | Positive integer, defaults to 1; page size is 50. |

**Response**

```json
{
  "type": "Promise<{ items: Transaction[]; totalCount: number; page: number; pageSize: 50 }>",
  "description": "Matching records and pagination metadata; out-of-range pages return an empty items array."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid month, filter, category, or page.

### `LOCAL transactions.create`

Validate and parse form values, check currency and category, and create a transaction atomically. Duplicate button submissions are prevented while saving.

**Auth:** None; local data only.

**Request body**

```json
{
  "type": "'income' | 'expense'",
  "amount": "decimal string",
  "categoryId": "string",
  "date": "DateOnly",
  "note": "optional string"
}
```

**Response**

```json
{
  "type": "Promise<Transaction>",
  "description": "New record with UUID and revision 1."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid amount, date, category/type pairing, or note.
- 409: SETUP_REQUIRED: currency has not been selected.
- 507: STORAGE_QUOTA_EXCEEDED: nothing saved; keep form values.

### `LOCAL transactions.update`

Replace editable transaction fields after validating the current revision. Editing the date may move the record to a different month; refresh both months' derived views.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| id | string | yes | Transaction UUID. |

**Request body**

```json
{
  "type": "'income' | 'expense'",
  "amount": "decimal string",
  "categoryId": "string",
  "date": "DateOnly",
  "note": "optional string",
  "expectedRevision": "number"
}
```

**Response**

```json
{
  "type": "Promise<Transaction>",
  "description": "Updated record preserving ID and createdAt, with incremented revision."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid fields.
- 404: NOT_FOUND: transaction no longer exists.
- 409: REVISION_CONFLICT or SETUP_REQUIRED: do not overwrite newer data; offer reload.
- 507: STORAGE_QUOTA_EXCEEDED: original record remains unchanged.

### `LOCAL transactions.delete`

Delete a record after explicit UI confirmation, requiring its current revision.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| id | string | yes | Transaction UUID. |
| expectedRevision | number | yes | Revision seen by the confirmation dialog. |

**Response**

```json
{
  "type": "Promise<void>",
  "description": "Deletion committed and live reports invalidated."
}
```

**Errors**

- 404: NOT_FOUND: transaction already removed.
- 409: REVISION_CONFLICT: reload before deleting a changed record.

### `LOCAL budgets.listProgress`

Return every expense category with that month's optional limit, exact spending, progress, and warning status. Do not materialize progress in storage.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| month | MonthKey | yes | Calendar month. |

**Response**

```json
{
  "type": "Promise<BudgetProgress[]>",
  "description": "All expense categories, including Unbudgeted and zero-spend categories."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid month.

### `LOCAL budgets.save`

Create or update a monthly expense-category limit. expectedRevision=null means create-only; an existing record then causes a conflict.

**Auth:** None; local data only.

**Request body**

```json
{
  "month": "MonthKey",
  "categoryId": "string",
  "limit": "positive decimal string",
  "expectedRevision": "number | null"
}
```

**Response**

```json
{
  "type": "Promise<CategoryBudget>",
  "description": "Saved monthly limit. No changes to another month."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid month, nonpositive limit, excessive precision, or non-expense category.
- 409: REVISION_CONFLICT or SETUP_REQUIRED.
- 507: STORAGE_QUOTA_EXCEEDED: prior budget remains intact.

### `LOCAL budgets.delete`

Remove a month's category limit after confirmation. Existing expenses become unbudgeted.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| month | MonthKey | yes | Budget month. |
| categoryId | string | yes | Expense category. |
| expectedRevision | number | yes | Current budget revision. |

**Response**

```json
{
  "type": "Promise<void>",
  "description": "Budget removed; transactions preserved."
}
```

**Errors**

- 400: VALIDATION_FAILED: malformed key or revision.
- 404: NOT_FOUND: budget does not exist.
- 409: REVISION_CONFLICT: another tab changed the budget.

### `LOCAL reports.month`

Read a consistent snapshot and compute summary totals, largest categories, expense pie data, budget progress, and six-month income/expense bars. Expenses and income are gross sums; no transfers, refunds, or recurring transactions are modeled in the MVP. Include all dated records in each month, even future dates.

**Auth:** None; local data only.

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| month | MonthKey | yes | Selected month and final month in the bar chart. |

**Response**

```json
{
  "type": "Promise<MonthlyReport>",
  "description": "Exact derived values. For months near 1900-01, return only supported preceding months. Empty months return zero totals, null savings rate, and an empty category breakdown."
}
```

**Errors**

- 400: VALIDATION_FAILED: invalid month.

### `LOCAL data.export`

Read all persisted entities in one read-only transaction. Return a Blob to a direct user download action. File name: budget-tracker-YYYY-MM-DDTHH-mm-ssZ.json. No upload or financial logging occurs.

**Auth:** None; requires an explicit user action in the interface.

**Response**

```json
{
  "type": "Promise<{ blob: Blob; filename: string }>",
  "description": "application/json snapshot with schemaVersion: 1, exportedAt, application: 'Budget Tracker', settings, categories, transactions, and budgets. bigint fields retain their names but use canonical base-10 strings. Export is not an import or restoration interface."
}
```

**Errors**

- 500: EXPORT_FAILED: serialization, snapshot, or Blob creation failed; retain all source data and show retry instructions.
- 503: STORAGE_UNAVAILABLE: cannot obtain a complete snapshot; never download a partial export.

### `LOCAL data.erase`

Atomically clear the dataset and recreate initial settings and seeded categories. Broadcast reset so stale open forms are discarded. Coordinate tab resets with the Web Locks API where available and ensure all write services re-read settings inside their transaction.

**Auth:** None; explicit destructive confirmation required, not an authentication guarantee.

**Request body**

```json
{
  "confirmation": "'DELETE'"
}
```

**Response**

```json
{
  "type": "Promise<void>",
  "description": "Local records removed and application returned to setup. Existing downloaded exports are not deleted."
}
```

**Errors**

- 400: CONFIRMATION_REQUIRED: confirmation does not exactly match DELETE.
- 500: ERASE_FAILED: transaction rolled back; report failure rather than claiming deletion.

## Security

### Authentication, authorization, and session boundaries

**Requirements**

- Do not implement accounts, passwords, role checks, access tokens, or session cookies.
- Clearly state that privacy is browser-profile isolation, not an application login or household member boundary.
- Restrict data access to the application origin and avoid embeddings.

**Threats**

- Access by another person using the same browser profile
- Malicious browser extensions
- Origin changes making existing data appear missing

**Mitigations**

- Explain shared-device limitations during setup and settings.
- Recommend a separate OS/browser profile for private use.
- Keep the production origin stable and warn that preview deployments have separate empty datasets.
- Do not claim protection against a compromised browser or operating system.

### Input validation and integrity

**Requirements**

- Validate all local service calls independently of form validation.
- Enforce positive bounded bigint amounts, supported currency precision, real calendar dates, note length, seeded category references, and month/category uniqueness.
- Reject stale updates and deletes using revisions.
- Validate records read from storage before calculations; surface corruption explicitly rather than silently dropping financial records.

**Threats**

- Floating-point corruption
- Malformed dates crossing month boundaries
- Stale multi-tab overwrites
- Tampered IndexedDB records

**Mitigations**

- Centralize parsing, formatting, and date logic in pure domain services.
- Use atomic Dexie transactions and compound budget keys.
- Use checked runtime validators at service boundaries and record-read boundaries.
- Avoid parsing date-only strings through new Date.

### Browser and script security

**Requirements**

- Render notes and labels as text; prohibit dangerouslySetInnerHTML and dynamic code execution.
- Set Content-Security-Policy to default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'.
- Avoid inline scripts and inline style attributes; use compiled Tailwind classes, SVG presentation attributes, and discrete generated classes for chart styling.
- Set X-Content-Type-Options: nosniff, Referrer-Policy: no-referrer, X-Frame-Options: DENY, and a Permissions-Policy disabling camera, microphone, and geolocation.
- Enable HSTS on the production HTTPS hostname after confirming HTTPS coverage.

**Threats**

- Stored XSS through notes
- Supply-chain script injection
- Clickjacking
- Exfiltration through third-party resources

**Mitigations**

- Use React escaping, a restrictive CSP, self-hosted assets, and no analytics.
- Pin dependencies through a lockfile and review dependency/security updates.
- Test malicious text payloads as plain text in list rows, dialogs, tables, and exports.
- Disable Netlify features that inject scripts or collect form submissions; do not configure application forms as Netlify Forms.

### Secrets and deployment

**Requirements**

- No runtime API keys or secrets are required or permitted in the client bundle.
- Keep deployment tokens only in restricted CI or Netlify settings.
- Limit build and deploy access and require passing checks before production deployment.
- Financial records must never be embedded into URLs, telemetry, build artifacts, or error reporting.

**Threats**

- Exposed build credentials
- Sensitive console logs
- Accidental financial-data submission to hosting

**Mitigations**

- Scan source and build output for secrets.
- Use generic error identifiers and redact form data from diagnostics.
- Audit browser network traffic during all financial workflows; only static asset delivery is permitted.
- Acknowledge that the host can observe ordinary asset-request metadata but receives no financial records.

### Local data protection, export, and availability

**Requirements**

- IndexedDB data and JSON exports are not application-encrypted; make this explicit.
- Never silently clear the database during upgrades, storage failures, or failed migrations.
- Use additive, transactional schema migrations and show a recoverable error if migration fails.
- Provide export reminders in settings and a clear local-data durability warning.

**Threats**

- Browser eviction or manual storage clearing
- Private-browsing data loss
- Unencrypted backup disclosure
- Quota exhaustion
- Destructive-action mistakes

**Mitigations**

- Request persistent storage opportunistically and show whether permission was granted without guaranteeing durability.
- Keep failed writes visibly unsaved and preserve input for retry.
- Warn before export and require typed confirmation before erasure.
- Create exports from consistent snapshots and revoke download object URLs after use.
- Do not promise secure physical erasure from browser or device storage, nor restoration within the MVP.

## Implementation phases

### Phase 1: Local foundation and currency setup

Ship a usable application shell that establishes a valid local dataset and clearly communicates its privacy model.

**Tasks**

- [ ] Initialize React 19, TypeScript strict mode, Vite, React Router, Tailwind CSS 4, Zustand 5, Dexie, and Playwright 1.
- [ ] Implement routes, responsive navigation, setup gating, generic metadata, and accessible base controls.
- [ ] Implement all version-1 stores, seed categories and settings, storage capability checks, and initialization error screens.
- [ ] Implement exact money parsing/formatting and date/month helpers with deterministic tests for USD, JPY, and KWD.
- [ ] Implement currency and locale setup, atomic currency-lock rules, and persistent-storage request handling.
- [ ] Deploy a Netlify preview with SPA fallback, cache policy, and security headers.

**Deliverables**

- Deployed setup-to-empty-summary flow on desktop and mobile.
- Tests proving 0.10 plus 0.20 equals 30 minor units, excess precision is rejected, and money formatting never uses Number amounts.
- Working storage-denied and unsupported-bigint error states.

### Phase 2: Complete manual transaction workflow

Ship independently useful income and expense logging with reliable local persistence.

**Tasks**

- [ ] Implement create, edit, delete, revision checks, filtering, pagination, and Dexie live queries.
- [ ] Build accessible transaction forms with inputmode=decimal, required fields, note limits, validation summaries, save state, and focus management.
- [ ] Implement cross-tab updates and stale-edit conflict messages.
- [ ] Implement JSON export and local-data warnings so users can preserve recorded data immediately.
- [ ] Test reload persistence, editing across month boundaries, deletion confirmation, future dates, leap days, and concurrent edits.
- [ ] Test that a prepared user can record a transaction in under 60 seconds without assistance on a 390-pixel mobile viewport.

**Deliverables**

- Transaction logging and export available in the deployed application.
- Cross-browser tests proving persistence and exact exported bigint strings.
- No transaction data in URLs, console logs, or network requests.

**Depends on:** Phase 1

### Phase 3: Category budgets and warnings

Ship monthly spending-versus-budget controls with precise warning thresholds.

**Tasks**

- [ ] Implement monthly budget save/delete services and unique month/category enforcement.
- [ ] Build mobile budget cards with exact spent, limit, remaining or overage values and accessible progress bars.
- [ ] Implement Unbudgeted, Within budget, Approaching limit, At limit, and Over budget states.
- [ ] Ensure new months have no inherited budgets and overspending never carries forward.
- [ ] Refresh budget progress immediately after transaction creates, edits, deletes, and cross-tab changes.
- [ ] Test thresholds immediately below 80%, exactly 80%, immediately below 100%, exactly 100%, and one minor unit over.

**Deliverables**

- Monthly budget page with non-color warning states.
- Tests proving independent monthly limits, precise thresholds, and correct unbudgeted behavior.
- Keyboard-complete budget creation, editing, and deletion.

**Depends on:** Phase 2

### Phase 4: Monthly summaries and accessible charts

Ship complete financial reporting without introducing floating-point financial calculations.

**Tasks**

- [ ] Implement snapshot-based monthly reports and six-month series aggregation.
- [ ] Build total cards, exact savings and savings-rate formatting, top-three categories, category pie chart, and monthly income/expense bars.
- [ ] Implement equivalent chart tables, readable legends, zero-data states, negative savings, and zero-income explanations.
- [ ] Scale SVG geometry from bounded ratios while retaining exact table values.
- [ ] Test month boundaries in multiple emulated time zones, including UTC-12 and UTC+14, and test JPY and KWD reporting.
- [ ] Verify sums beyond Number.MAX_SAFE_INTEGER remain exact and charts remain valid with extreme category-size differences.

**Deliverables**

- Complete monthly summary and both selected chart types.
- Cross-browser reporting tests and accessible tabular equivalents.
- Deterministic calculations for empty, zero-income, and overspending months.

**Depends on:** Phase 3

### Phase 5: Release hardening and data controls

Ship the MVP with verified accessibility, privacy, failure handling, and production delivery.

**Tasks**

- [ ] Complete settings, currency-change restrictions, typed-confirmation erase, and cross-tab reset behavior.
- [ ] Test quota failures, transaction aborts, blocked upgrades, malformed stored records, and migration rollback without data deletion.
- [ ] Run Playwright on current stable Chromium, Firefox, and WebKit across desktop and mobile viewports; manually smoke-test current iOS Safari and Android Chrome.
- [ ] Audit WCAG 2.2 AA with keyboard and screen-reader testing, 320-pixel layout, 400% zoom, contrast checks, focus visibility, and reduced motion.
- [ ] Test downloads or documented browser save-sheet behavior on supported mobile browsers.
- [ ] Verify production CSP, deep-link reloads, missing-route behavior, asset caching, and absence of financial network traffic.
- [ ] Benchmark a 10,000-transaction dataset on a documented mid-range mobile test device: ordinary form interactions should respond within 200 ms and selected-month reports within 1 second after database reads; use measured query optimization if targets fail.
- [ ] Publish an in-app help section explaining local-only data, currency limitations, no offline guarantee, export format, and the lack of import/restore.

**Deliverables**

- Production-ready Netlify deployment and release checklist.
- Passing automated acceptance suite plus documented manual accessibility and mobile-browser results.
- Verified export and erase controls with privacy and durability disclosures.

**Depends on:** Phase 4

## TypeScript interfaces

```ts
/** Shared TypeScript aliases. Runtime validation is still required; template literal types do not prove calendar validity. */
interface DomainTypes {
  /** Allowed dataset currencies. */
  CurrencyCode: 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'KWD';
  /** Transaction/category classification. */
  TransactionType: 'income' | 'expense';
  /** Alias for a validated YYYY-MM-DD date. */
  DateOnly: string;
  /** Alias for a validated YYYY-MM month. */
  MonthKey: string;
  /** Deterministic budget warning state. */
  BudgetStatus: 'unbudgeted' | 'within' | 'approaching' | 'at_limit' | 'exceeded';
}

/** Persisted singleton configuration. */
interface Settings {
  /** Primary key. */
  id: 'app';
  /** Null before setup. */
  currencyCode: CurrencyCode | null;
  /** Validated display locale. */
  locale: string;
  /** Concurrency revision. */
  revision: number;
  /** UTC ISO timestamp. */
  createdAt: string;
  /** UTC ISO timestamp. */
  updatedAt: string;
}

/** Persisted seeded category. */
interface Category {
  /** Stable seed identifier. */
  id: string;
  /** Display label. */
  name: string;
  /** Allowed transaction type. */
  type: TransactionType;
  /** Display order. */
  sortOrder: number;
}

/** Persisted financial transaction. */
interface Transaction {
  /** UUID. */
  id: string;
  /** Income or expense. */
  type: TransactionType;
  /** Exact positive amount. */
  amountMinor: bigint;
  /** Category reference. */
  categoryId: string;
  /** Calendar date. */
  date: DateOnly;
  /** Plain text; empty if absent. */
  note: string;
  /** Concurrency revision. */
  revision: number;
  /** UTC ISO timestamp. */
  createdAt: string;
  /** UTC ISO timestamp. */
  updatedAt: string;
}

/** Unparsed form submission; create and update share these editable fields. */
interface TransactionInput {
  /** Selected type. */
  type: TransactionType;
  /** Decimal text parsed directly to bigint minor units. */
  amount: string;
  /** Category matching the selected type. */
  categoryId: string;
  /** Validated at the service boundary. */
  date: DateOnly;
  /** Optional plain-text note. */
  note?: string;
}

/** Persisted monthly limit with compound identity. */
interface CategoryBudget {
  /** Calendar month. */
  month: MonthKey;
  /** Expense category. */
  categoryId: string;
  /** Exact positive limit. */
  limitMinor: bigint;
  /** Concurrency revision. */
  revision: number;
  /** UTC ISO timestamp. */
  createdAt: string;
  /** UTC ISO timestamp. */
  updatedAt: string;
}

/** Derived per-category monthly state; never persisted. */
interface BudgetProgress {
  /** Reported month. */
  month: MonthKey;
  /** Expense category. */
  categoryId: string;
  /** Null when unbudgeted. */
  budget: CategoryBudget | null;
  /** Exact monthly expense sum. */
  spentMinor: bigint;
  /** Limit minus spending; negative for overspending, null without a budget. */
  remainingMinor: bigint | null;
  /** Rounded spent * 10000 / limit; may exceed 10000. Never used to determine warning thresholds. */
  usedBasisPoints: bigint | null;
  /** Calculated using exact bigint comparisons. */
  status: BudgetStatus;
}

/** Expense-category report row used by tables, charts, and biggest-category cards. */
interface CategorySpending {
  /** Expense category reference. */
  categoryId: string;
  /** Display label from category. */
  categoryName: string;
  /** Exact expense sum. */
  amountMinor: bigint;
  /** Rounded share of total expenses. Rounded displayed shares need not sum to exactly 100%; disclose this if percentages are shown. */
  shareBasisPoints: bigint;
}

/** One calendar-month point for the bar chart. */
interface MonthlySeriesPoint {
  /** Chronologically ordered calendar month. */
  month: MonthKey;
  /** Exact income total. */
  incomeMinor: bigint;
  /** Exact expense total. */
  expenseMinor: bigint;
}

/** Complete derived summary for a selected month. */
interface MonthlyReport {
  /** Selected month. */
  month: MonthKey;
  /** Configured currency. */
  currencyCode: CurrencyCode;
  /** Income sum. */
  incomeMinor: bigint;
  /** Expense sum. */
  expenseMinor: bigint;
  /** Income minus expenses. */
  netSavingsMinor: bigint;
  /** Rounded exact rate; null when income is zero. */
  savingsRateBasisPoints: bigint | null;
  /** Positive expense totals sorted descending, then by label. */
  categorySpending: CategorySpending[];
  /** First three categorySpending rows. */
  topCategories: CategorySpending[];
  /** All expense categories' budget states. */
  budgetProgress: BudgetProgress[];
  /** Up to six months ending at the selected month, including zero-value months. */
  series: MonthlySeriesPoint[];
}

/** Versioned JSON representation. Serialized monetary strings are canonical unsigned integers without leading zeros. */
interface ExportSnapshot {
  /** Export contract version independent of future IndexedDB migration numbers. */
  schemaVersion: 1;
  /** Export producer. */
  application: 'Budget Tracker';
  /** UTC ISO timestamp. */
  exportedAt: string;
  /** Singleton snapshot. */
  settings: Settings;
  /** Seeded category definitions for self-contained interpretation. */
  categories: Category[];
  /** All transactions with exact string amounts. */
  transactions: Array<Omit<Transaction, 'amountMinor'> & { amountMinor: string }>;
  /** All monthly budgets with exact string limits. */
  budgets: Array<Omit<CategoryBudget, 'limitMinor'> & { limitMinor: string }>;
}

/** Normalized service failure. Internal causes must not expose financial values to logs or user-visible diagnostics. */
interface AppError {
  /** Stable programmatic identifier. */
  code: 'VALIDATION_FAILED' | 'NOT_FOUND' | 'REVISION_CONFLICT' | 'CURRENCY_LOCKED' | 'SETUP_REQUIRED' | 'STORAGE_UNAVAILABLE' | 'STORAGE_FAILED' | 'STORAGE_QUOTA_EXCEEDED' | 'EXPORT_FAILED' | 'CONFIRMATION_REQUIRED' | 'ERASE_FAILED';
  /** Local classification, not an HTTP response. */
  status: 400 | 404 | 409 | 500 | 503 | 507;
  /** Safe actionable explanation. */
  message: string;
  /** Errors linked to form field names. */
  fieldErrors?: Record<string, string>;
}
```
