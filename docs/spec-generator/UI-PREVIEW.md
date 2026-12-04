# Approved UI preview

The user reviewed and approved these screen mockups on 2026-11-04 before implementation started.
Build the UI to match them: layout, information hierarchy, content, navigation and visual design (colours, typography, spacing, radius).
They are static HTML/CSS references with sample data and no behaviour: implement them with the project's chosen stack and components instead of copying the HTML verbatim.

## Design system

- Palette: `primary` #166534, `primary_text` #FFFFFF, `accent` #1D4ED8, `background` #F6F8F5, `surface` #FFFFFF, `text` #17251D, `muted` #536359, `border` #829187, `danger` #B42318, `success` #166534
- Font: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif
- Corner radius: 12px
- Style: Friendly, light surfaces, generous spacing and clear financial typography, with tabular numerals for amounts. Green signals healthy progress and income; red signals exceeded budgets, always accompanied by text and icons rather than color alone. Use 44px minimum touch targets, visible keyboard focus, WCAG 2.2 AA contrast, and restrained chart decoration.

## Screens

| # | Screen | Route | Purpose | Mockup |
| - | - | - | - | - |
| 1 | Welcome and currency | /setup | Choose the single currency used for local records and understand how financial data is stored. | `docs/spec-generator/mockups/01-welcome-and-currency.html` |
| 2 | Monthly overview | / | Review the selected month’s financial position and identify categories needing attention. | `docs/spec-generator/mockups/02-monthly-overview.html` |
| 3 | Transactions and entry | /transactions | Record income or expenses and review the selected month’s transactions. | `docs/spec-generator/mockups/03-transactions-and-entry.html` |
| 4 | Category budgets | /budgets | Set category limits for a calendar month and monitor spending against them. | `docs/spec-generator/mockups/04-category-budgets.html` |
| 5 | Spending reports | /reports | Understand the largest expense categories and spending patterns over recent months. | `docs/spec-generator/mockups/05-spending-reports.html` |
| 6 | Settings and backup | /settings | Review local-storage limitations, confirm the configured currency and export a private backup. | `docs/spec-generator/mockups/06-settings-and-backup.html` |

### 1. Welcome and currency

Choose the single currency used for local records and understand how financial data is stored.

Key elements:
- Budget Tracker wordmark and headline: “A clearer picture of your money.”
- Brief explanation of recording transactions, setting category budgets and reviewing monthly spending.
- Required, searchable currency selector displaying currency name, ISO code and symbol; do not infer currency from location.
- Precision preview reflecting the selected currency, including its supported decimal places.
- Privacy panel: “Your records stay in this browser. No account or bank connection needed.”
- Backup notice explaining that clearing browser data or using another device will not preserve these records.
- Primary action: “Start tracking”; disabled until a currency is selected.
- Storage-unavailable error state with an explanation and retry action; never imply that unsaved records are safely stored.

Layout: At 1280×800, use a centered 960px composition with a short introduction on the left and a 440px setup card on the right. Do not show the application navigation before setup is complete. On mobile, stack the introduction above the full-width form. Completion leads to an empty Overview for the current calendar month.


### 2. Monthly overview

Review the selected month’s financial position and identify categories needing attention.

Key elements:
- Persistent navigation: Overview, Transactions, Budgets, Reports and Settings; secondary label: “Stored on this device”.
- Month selector with previous/next buttons and an explicit month/year label; changing it updates all visible totals.
- Primary “Add transaction” action linking to the transaction entry state.
- Four summary cards: income, expenses, net savings and savings rate.
- Savings rate helper: “Net savings ÷ income”; show “Not available” when income is zero.
- Budget attention panel with labeled Near limit, At limit and Over budget states and links to the affected categories.
- Compact category-spending donut with visible labels and a text legend; “View reports” link.
- Recent transactions list with date, category, note, transaction type and signed amount.
- Empty-state variant showing zero totals, unavailable savings rate, and clear “Add your first transaction” and “Set budgets” actions; no fabricated chart data.

Layout: At 1280×800, use a 216px left sidebar and a main region with 32px padding. Place the title, month selector and primary action across the top, four metric cards below, then a two-column section for budget attention and category spending, followed by recent transactions. On mobile, use a compact header and labeled bottom navigation; cards become a two-column grid and remaining sections stack. Content scrolls without clipping.


### 3. Transactions and entry

Record income or expenses and review the selected month’s transactions.

Key elements:
- Month selector, transaction-type filter and category filter, with a clear-filters action and filtered result count.
- Transaction table with date, category, note, type and amount; each row opens an editable transaction form.
- “Add transaction” opens a labeled entry drawer with an Expense/Income segmented control.
- Required amount field with configured currency, required category filtered by transaction type, required calendar date and optional note.
- Amount instructions matching currency precision; accept exact decimal input, reject zero, negative values and excess decimal places rather than silently rounding.
- Primary “Save transaction” and secondary “Cancel” actions; inline field errors plus an accessible error summary.
- Success announcement after durable local saving; leave the form open with entered values intact if saving fails.
- When a saved date falls outside the displayed month, offer “View that month” so the entry does not appear to disappear.
- Edit variant with “Save changes”; warn before dismissing unsaved changes.

Layout: Use the shared shell. At desktop width, show the filters above a spacious table and overlay a 440px right-side drawer for entry, leaving the list visible behind a dimmed backdrop. Trap keyboard focus in the drawer and return it to its trigger on close. On mobile, replace the table with labeled transaction cards and make entry a full-screen dialog with save actions above the safe area.


### 4. Category budgets

Set category limits for a calendar month and monitor spending against them.

Key elements:
- Month selector and note: “Budgets apply only to this month. Unused amounts do not carry over.”
- Summary showing total budgeted, actual spending and the net amount remaining across budgeted categories.
- Expense-category rows with limit, spent, amount remaining or exceeded, percentage and an explicitly labeled status.
- Progress bars with accessible names and numeric values; visually cap fill at 100% but display actual percentages above 100%.
- Status thresholds: below 90% is Within budget, 90% to below 100% is Near limit, exactly 100% is At limit, and above 100% is Over budget.
- Inline “Set limit” or “Edit limit” action opening a labeled amount editor with save and cancel controls.
- A missing budget reads “No budget set”, never a false healthy status or a percentage.
- Budget amounts follow configured currency precision; blank means no budget, while a saved limit must be positive.
- Links from category rows to matching month/category-filtered transactions.

Layout: Use the shared shell and a single main column. Put three compact summary cards above six category rows with aligned amount columns and generous progress bars. At desktop size, the selected row reveals a small inline editor. On mobile, each row becomes a card with the editor beneath it; statuses and amounts remain visible without hover.


### 5. Spending reports

Understand the largest expense categories and spending patterns over recent months.

Key elements:
- Selected-month control shared with the rest of the application.
- Monthly recap showing income, expenses, net savings and savings rate with the same values as Overview.
- Category donut with total expenses in its center and an adjacent ranked legend listing category, exact amount and percentage.
- Six-month expense bar chart ending in the selected month, with a zero baseline, currency axis labels and directly labeled totals.
- Explicit coverage label: “Totals reflect recorded transactions only”; identify the current month as partial when applicable.
- Keyboard-accessible chart details with no hover-only information and a “View data table” disclosure for each chart.
- Largest-category callout with a link to filtered transactions.
- No-expense state replacing the donut with explanatory text rather than an empty or misleading ring.

Layout: At 1280×800, use the shared sidebar, a compact recap strip and two chart cards in a roughly 55/45 split. Place the donut beside its legend within the wider card; put the six-month bar chart in the other. Data-table disclosures and a short largest-category callout follow below. Stack charts on mobile and preserve legible labels without requiring horizontal chart gestures.


### 6. Settings and backup

Review local-storage limitations, confirm the configured currency and export a private backup.

Key elements:
- Currency card showing the configured ISO code, symbol and decimal precision.
- Currency selector enabled only before financial records exist; otherwise show a locked explanation with no implied currency conversion.
- Local-data card: “Saved in this browser only”; explain that other devices, browser profiles and household members do not share these records.
- Prominent backup section with “Export JSON” and a description of its contents: settings, categories, transactions and monthly budgets.
- Export privacy notice: “This file contains private financial information. Store it somewhere safe.”
- Accessible export-prepared confirmation and export failure state with retry; do not claim the downloaded file has been independently verified.
- Clear statement that exported backups do not add cloud sync and that importing backups is not available in this version.
- No account, sign-in, session, subscription or bank-connection controls.

Layout: Use the shared shell with a readable 760px content column and stacked Currency, Local storage and Backup cards. Give the backup action strong visual emphasis without presenting it as mandatory. On mobile, cards fill the available width and the export button is full width. Keep financial values out of document titles and route query strings throughout the application; all financial interactions remain client-side.

