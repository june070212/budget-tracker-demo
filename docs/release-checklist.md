# Release checklist — Phase 5

This is a release gate, not a record of completed verification. Items marked **Pending** require a human/operator with the listed browsers and deployment access. Do not announce a release while a blocking item is pending. No builds, tests, accessibility audits, device smoke tests, benchmarks, or deployment were run in this implementation environment.

## Automated acceptance

- [ ] **Pending:** Run `npm run test:unit`, `npm run build`, and `npm run test:e2e`; capture the versions and results in the release record. Phase 6 owns the broader quality gate and pipeline.
- [ ] **Pending:** Run Playwright on current stable Chromium, Firefox, and WebKit at desktop and mobile viewports. The existing config includes three desktop browser engines and an iPhone-sized Chromium project; verify versions and viewport coverage on the runner before treating this as complete.
- [ ] **Pending:** Confirm settings tests cover a private JSON download, browser-local disclosures, locked currency after a budget exists, typed erase, and reset signaling to a second tab.
- [ ] **Pending:** Exercise ordinary create/edit/delete saves with quota exhaustion and a forced IndexedDB transaction abort. Confirm a failure is announced, entered form values remain available where relevant, and the original committed data can still be read. Never use real financial records for fault injection.
- [ ] **Pending:** With a disposable version-1 database, open a second connection to block an upgrade; verify the user receives a recoverable storage error and existing records remain intact. Close the other connection and retry.
- [ ] **Pending:** Verify migration rollback using a disposable copy: force an upgrade transaction failure, reopen at the prior version, and compare record counts and exact stored values. Do not clear the database as recovery.
- [ ] **Pending:** Insert malformed transaction and budget rows into a disposable database. Confirm invalid rows produce a visible read failure and are not silently deleted or rewritten. Codec rejection unit tests are present in `tests/unit/records.test.ts`.

## Manual accessibility and responsive review

- [ ] **Pending:** Keyboard-only review of setup, all navigation, month controls, transaction and budget forms, chart disclosures, export, and erase dialog. Verify logical order, visible focus, modal focus containment/restoration, and no keyboard trap.
- [ ] **Pending:** Screen-reader review using supported desktop and mobile screen readers. Confirm headings, landmarks, labels, validation summaries, live updates, chart tables, warning labels, and erase confirmation are understandable.
- [ ] **Pending:** At 320 CSS pixels and at 400% browser zoom, confirm all actions/content remain available without two-dimensional page scrolling or clipping (except appropriately scrollable data tables).
- [ ] **Pending:** Check text, control, status, focus, and chart contrast against WCAG 2.2 AA. Ensure budget/status meaning is not conveyed by color alone.
- [ ] **Pending:** Enable reduced motion and verify no essential information depends on animation; verify interactions remain understandable.

## Mobile, privacy, and performance

- [ ] **Pending:** Manually smoke-test current iOS Safari and Android Chrome, including setup, transaction save, navigation, settings, download/save-sheet behavior, and erase. Document OS and browser versions and actual save behavior.
- [ ] **Pending:** Confirm JSON export contents and decimal-string amount encoding using synthetic data; confirm the browser download or save sheet was actually completed. The in-app success status only says the download was requested, not independently verified.
- [ ] **Pending:** Record network requests during representative financial workflows. Confirm no request contains financial records and no analytics, third-party scripts, remote fonts, or financial-data endpoints are contacted.
- [ ] **Pending:** Verify Netlify's effective CSP/security headers on the deployed site, static asset immutable caching, HTML non-cache policy, and SPA deep-link reloads for `/settings`, `/reports`, and other valid routes. Confirm unknown application paths show the in-app not-found page.
- [ ] **Pending:** On a documented mid-range mobile test device, load 10,000 synthetic transactions. Measure ordinary form interaction latency and selected-month report time after database reads. Targets: under 200 ms and under 1 second respectively. Record device/browser, dataset generation, method, and results; optimize indexed queries only if measured results fail.

## Deployment decision

- [ ] **Pending:** Confirm the Netlify site builds from the intended commit with the configured static publish directory `dist/`; verify production headers, TLS, and deep links after deploy.
- [ ] **Pending:** Review all pending gates above, unresolved product choices in `OPEN-QUESTIONS.md`, and user-facing privacy/export/erase copy. A deployment is not claimed by this repository handoff.
