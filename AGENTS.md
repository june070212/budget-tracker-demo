# Budget Tracker – instructions for AI coding agents

Budget Tracker is a web app for individuals and young households who want a simple picture of their monthly spending. Users record income and expense transactions with an amount, category, date and note, set a monthly budget per category, and see progress bars and charts that compare spending against budget. A monthly summary shows totals, savings rate and the biggest categories. Financial data is private to the user, stored locally by default with optional export, and the app must handle currency amounts precisely without rounding errors.

## Source of truth

- `PRD.md` – what to build and the acceptance criteria for each feature.
- `TECHNICAL-SPEC.md` – architecture, data models, APIs, security and implementation phases.
- `FILE-STRUCTURE.md` – where code lives. Create files in these locations.

Work through the implementation phases in order. Do not start a phase until the previous one builds and its tests pass.

## Technology stack

- **Frontend:** React 19
- **Styling:** Tailwind CSS 4
- **State management:** Zustand 5
- **Database:** IndexedDB
- **Deployment:** Netlify
- **Testing:** Playwright 1

## Rules

- Follow the conventions of the chosen stack.
- Validate all external input and never commit secrets.
- Add or update tests alongside every change.

## Security

- Never commit secrets, credentials, private financial records, or production data; use environment variables and approved secret stores.
- Validate untrusted input at the server boundary when a server exists and at application boundaries for this client-only product; never trust browser-provided values.
- Use parameterized queries for database access; never build database statements by concatenating untrusted input.
- Follow the OWASP Top 10 and the repository's security policy; keep dependencies and workflow permissions minimal.
