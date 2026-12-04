# Testing and release operations

Budget Tracker is a client-only React application. It has no application API routes, server database, authentication area, scheduled/background jobs, or third-party financial services. The browser's native IndexedDB is the persistence boundary. Consequently the integration suite runs in Chromium against the application's actual IndexedDB implementation; there is no database service container to provision, and no server endpoints are invented for tests. The E2E and integration suites use isolated browser contexts and synthetic data only.

## Local prerequisites

- Node.js 20.19+ or 22.12+, npm, and a modern browser.
- Install declared dependencies with `npm install --no-audit --no-fund`.
- Playwright browser binaries for the desired projects. Install with `npx playwright install --with-deps chromium firefox webkit` (the E2E matrix also includes mobile Chromium).
- k6 is required only for load checks; install it using Grafana's official instructions. No application data or credentials are required for local unit and browser tests.

## Run checks

```sh
npm run lint                 # ESLint
npm run format:check         # Prettier checks app, tests, root configuration, and workflows
npm run format               # Format those application and automation files
npm run typecheck            # TypeScript project build/type check
npm run test                 # Vitest unit tests with the >=80% domain line-coverage gate
npm run test:integration     # Chromium + native IndexedDB integration suite (starts Vite)
npm run build                # Build the static production application
npm run test:e2e             # Playwright journeys against the built dist/ app (run build first)
npm run preview -- --host 127.0.0.1 --port 4173 # In another terminal, for load smoke
BASE_URL=http://127.0.0.1:4173 npm run test:load:smoke # One-iteration load smoke against a local preview
BASE_URL=https://staging.example.invalid npm run test:load # Full staging ramp; requires k6
```

`test:integration` starts its own Vite development server. `test:e2e` starts Vite Preview and tests the built assets using Chromium, Firefox, WebKit and mobile Chromium projects. `format:check` checks the application source, tests, root configuration, and workflow YAML; `format` applies those formatting rules. Browser failures, traces and HTML reports are written under `test-results/`, `integration-report/`, and `playwright-report/`. Vitest writes text, HTML, and LCOV coverage under `coverage/`. The full load test is limited to the exact `BASE_URL` supplied and only requests the five static SPA routes; it does not transmit financial records or call unsupported write endpoints.

Tests use synthetic records only and never call real third-party services. Do not point tests, ZAP, or load traffic at production or a third-party host. Do not put credentials in test fixtures, source, URLs, or committed files.

## CI secrets and GitHub environments

The regular CI workflow requires no application secrets. It runs lint, formatting, type checking, coverage-gated unit tests, native browser IndexedDB integration, a production build, and E2E against the built app. It uploads coverage, Playwright, integration, and build artifacts.

Create a GitHub **staging** environment and add `STAGING_URL` as an environment secret. Its value must be an HTTPS URL for a dedicated staging deployment of this application, with `staging` in a hostname label (the workflow rejects non-HTTPS URLs and hosts without that label). The release workflow's k6 test and OWASP ZAP Baseline scan both use this exact value; keep the secret restricted to that environment. Ensure staging is deployed and reachable before triggering `Release gate`. Do not use a production URL. No authenticated areas exist, so no ZAP account, authentication secret, or production test user is needed. If authentication is added in a future, separately approved scope, use a dedicated non-production test account via narrowly scoped CI environment secrets and configure ZAP authentication without placing credentials in the scan URL or report.

The release workflow currently needs only the `STAGING_URL` secret in the staging environment. There is no `DATABASE_URL`, API key, production credential, or deploy secret. The app has no server database. An actual production deployment remains intentionally unconfigured because no deployment target was selected.

## Release gate order

`Release gate` runs for pushes to `main` and `workflow_dispatch`, in this order:

1. ESLint, Prettier check, TypeScript, and coverage-gated Vitest unit tests.
2. Chromium integration tests against native IndexedDB.
3. Static release build artifact.
4. Playwright end-to-end journey and screen-preview tests against built output.
5. Staging k6 static-route ramp (p95 under 500 ms, error rate under 1%).
6. OWASP ZAP Baseline scan of staging; no ignored alert rules are configured and scanner findings at WARN/FAIL block the job. The ZAP reports are uploaded even when the scan fails.
7. A final job bound to the `production` environment, dependent on every preceding check. GitHub pauses this job until an authorized reviewer approves. The job is only an approval gate and explicitly does not deploy; insert the selected production deployment action in its final step after a deployment target has been approved.

## Require production reviewers

In the repository, open **Settings → Environments → New environment** (or select **production**), then **Deployment protection rules → Required reviewers**. Add the authorized reviewer or reviewer team, save, and enable prevention of self-review if required by organization policy. Limit deployment branches to `main` as appropriate. The workflow binds its final job to the environment named exactly `production`; without configured required reviewers, GitHub does not provide the intended human approval gate. Configure the `staging` environment separately and store `STAGING_URL` there.

## Repository security settings that must be enabled manually

Workflow and repository files cannot enable these GitHub-hosted protections. Configure them in repository settings:

- Enable **secret scanning** and **push protection** under **Settings → Code security and analysis**.
- Enable **Dependabot alerts** and **Dependabot security updates**. `.github/dependabot.yml` separately configures weekly npm and GitHub Actions version updates.
- Create a **ruleset on `main`** requiring pull requests with at least one approval, required CI quality/integration/build/E2E checks, CodeQL analysis, and dependency review on pull requests. Disable force pushes and deletion of the protected branch.
- Configure the `production` environment's required reviewers as described above. Replace the `@OWNER` placeholder in `.github/CODEOWNERS` with the responsible account/team before relying on ownership review.

## Status of this handoff

Spec Generator did not execute lint, formatting, type checks, unit/integration/E2E/load tests, ZAP, or deployment. Test scripts, thresholds, and workflows are provided for the user's CI and local verification; no check or deployment result is claimed here.
