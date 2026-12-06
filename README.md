# Cypress Test Automation Framework

![Cypress tests](https://github.com/MillanGarcia/cypress-qa-portfolio/actions/workflows/cypress.yml/badge.svg)

A portfolio project showing end-to-end **UI** and **API** test automation with [Cypress](https://www.cypress.io/) (JavaScript).

- **UI tests** run against [Sauce Demo](https://www.saucedemo.com), a public demo e-commerce site.
- **API tests** run against [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html), a public demo booking API.
- Tests run automatically on **GitHub Actions** on every push and pull request.

## What it demonstrates

| Area | How |
|---|---|
| UI end-to-end tests | Login, cart, checkout and product sorting flows |
| API tests | `cy.request()`: authentication, full CRUD on bookings, negative cases, schema checks |
| Network control | `cy.intercept()`: spying with aliases + `cy.wait()`, stubbing error responses (500 / 503) |
| Page Object Model | One class per page in `cypress/pages/`, so selectors live in a single place |
| Fixtures | Test data (users, products, messages, bookings) kept in JSON files, not in the tests |
| Custom commands | `cy.login()`, `cy.getByTestId()`, `cy.getAuthToken()`, `cy.createBooking()`, `cy.deleteBooking()` |
| Data-driven tests | Several tests generated from one table (empty login fields, required checkout fields) |
| Smoke vs. regression | `@smoke` tags with `@cypress/grep`: 7 fast, read-only checks vs. the full suite |
| Multiple environments | One suite, many targets: `--expose environment=<name>` switches the app and API URLs |
| HTML report | Mochawesome report with charts and embedded screenshots, as a single shareable file |
| CI/CD | GitHub Actions pipeline: smoke first, then regression and Docker in parallel; reports uploaded as artifacts |
| Docker | `Dockerfile` + `docker-compose.yml` on the official Cypress image; CI also runs the suite inside the container |

## Project structure

```
cypress-qa-portfolio/
├── .github/workflows/cypress.yml   # CI pipeline
├── cypress/
│   ├── e2e/
│   │   ├── api/                    # API tests (Restful Booker)
│   │   │   ├── auth.cy.js
│   │   │   ├── booking-crud.cy.js
│   │   │   ├── booking-negative.cy.js
│   │   │   └── health.cy.js
│   │   └── ui/                     # UI tests (Sauce Demo)
│   │       ├── login.cy.js
│   │       ├── cart.cy.js
│   │       ├── checkout.cy.js
│   │       ├── sorting.cy.js
│   │       └── network-intercept.cy.js
│   ├── config/environments.js      # URLs of each environment
│   ├── fixtures/                   # Test data (JSON)
│   ├── pages/                      # Page Objects
│   └── support/
│       ├── commands.js             # Custom commands
│       ├── schemas.js              # Lightweight response schema check
│       └── e2e.js                  # Loaded before every spec
├── cypress.config.js               # Environment selection, plugins, report, credentials, retries
├── Dockerfile                      # Image to run the suite in a container
├── docker-compose.yml              # One-command Docker run + volumes for screenshots and report
└── package.json
```

## How to run

Requirements: [Node.js](https://nodejs.org/) 22, 24 or 26.

```bash
npm install               # installs Cypress 16.1.1 and the plugins
npm run cy:open           # interactive runner, watch the tests in a browser
npm test                  # full regression, headless
npm run test:smoke        # only the @smoke tests (~5 seconds)
npm run test:ui           # only UI tests
npm run test:api          # only API tests
npm run test:chrome       # full regression in headless Chrome
```

After every `cypress run`, open **`cypress/reports/html/index.html`** in a browser to see the HTML report.

### Smoke vs. regression

| Suite | What | When |
|---|---|---|
| **Smoke** (`@smoke`, 7 tests) | Health check, auth token, list bookings, valid and invalid login, products sorted, add to cart | After every deployment and first in CI. Read-only: no test creates, changes or deletes data, so it is safe even against production |
| **Regression** (all 42 tests) | Everything, including negative cases, checkout and CRUD | Before a release, nightly, and in CI once smoke has passed |

Tags are added per test (`it('...', { tags: '@smoke' }, () => {...})`) and filtered with [`@cypress/grep`](https://www.npmjs.com/package/@cypress/grep):

```bash
npx cypress run --expose grepTags=@smoke
npx cypress run --expose grep="Checkout"        # filter by test or suite title (case-sensitive)
```

Note: if a filter matches no test at all, the report plugin fails while generating an empty report. Check the spelling of the tag or title.

### Environments

The URLs of every environment live in `cypress/config/environments.js`; `setupNodeEvents` in `cypress.config.js` picks one before the tests start. An unknown name stops the run with a clear error.

```bash
npx cypress run --expose environment=demo                    # default: the public demo sites
npx cypress run --expose environment=local                   # API on http://localhost:3001
npx cypress run --expose environment=demo,grepTags=@smoke    # options can be combined
```

Sauce Demo and Restful Booker have a single public deployment, so `demo` is the only environment that is reachable out of the box. `local` shows how another target (a local container, staging, pre-production...) is added: one entry in the file, no changes to the tests.

### Run with Docker

No Node.js or Cypress installation needed, only [Docker](https://docs.docker.com/get-docker/). The image is based on the official `cypress/included:16.1.1` (Node 24 + Cypress + Chrome).

```bash
docker compose run --rm --build cypress                          # build the image and run all tests in Chrome
docker compose run --rm cypress --expose grepTags=@smoke         # only the smoke tests
docker compose run --rm cypress --spec "cypress/e2e/api/**"      # only the API tests
```

The HTML report and the screenshots of failed tests are saved to `cypress/reports` and `cypress/screenshots` on your machine through volumes.

### Configuration

All settings are in `cypress.config.js`:

- `baseUrl` and `expose.apiUrl` – set from the selected environment (see above). Tests read the API URL with `Cypress.expose('apiUrl')`.
- `env.apiUsername` / `env.apiPassword` – sensitive values, read with `cy.env([...])`. Override with the environment variables `CYPRESS_apiUsername` and `CYPRESS_apiPassword` (for example from GitHub Secrets). The values committed here are Restful Booker's public demo credentials.
- `retries` – one retry in `cypress run` (CI), none in `cypress open`, so flaky tests are visible while developing.

## Test coverage

**UI – Sauce Demo (25 tests)**

- **Login**: valid user, locked-out user, wrong password, unknown user, empty username / password / both, protected page without session.
- **Cart**: empty cart, add one product, add every product, remove a product.
- **Checkout**: full purchase with subtotal / tax / total verification, each required field missing, one-character inputs.
- **Sorting**: name A→Z (default), Z→A, price low→high, high→low. The expected order is computed from the page data, not hard-coded.
- **Network (`cy.intercept`)**: wait on a real image request through an alias; stub all product images with a 500 and check the page is still usable; stub the third-party error tracker and inspect the report the app sends; stub the tracker with a 503 and check the user still sees the right error.

**API – Restful Booker (17 tests)**

- **Health check**: `/ping` answers, in under 5 seconds.
- **Auth**: valid credentials return a token; wrong password and empty body do not.
- **CRUD**: list, create, read (with schema and format checks), filter by name, full update (PUT), partial update (PATCH), delete and confirm 404. Test data is cleaned up in an `after()` hook even if a test fails.
- **Negative**: unknown id, non-numeric id, update without token / with an invalid token, delete without token (and the booking still exists), missing required fields.

## Test design notes

- **Equivalence partitioning** – login inputs are split into one valid class (active user + right password) and several invalid classes (locked user, wrong password, unknown user, empty username, empty password). One representative test per class.
- **Boundary value analysis** – cart size at 0 (no badge), 1 and the maximum (all 6 products); checkout fields at empty (rejected) vs. one character (accepted).
- **Negative testing** – every form and endpoint is also tested with invalid or missing data, missing/invalid auth tokens and non-existent resources.
- **State transition** – the CRUD suite follows a booking through its life cycle: created → read → updated → partially updated → deleted → not found.
- **Independent, repeatable tests** – each UI test starts from a fresh session (`cy.session()`), API tests create and delete their own data, and the browser cache is cleared before network tests.

### Findings on the systems under test

Writing the tests surfaced a few API behaviours that differ from REST conventions. The tests assert the **current** behaviour and document it, as you would when logging a bug:

| Request | Actual | Expected by convention |
|---|---|---|
| `POST /auth` with wrong password | `200` + `{"reason":"Bad credentials"}` | `401 Unauthorized` |
| `DELETE /booking/:id` | `201 Created` | `200` or `204 No Content` |
| `GET /ping` | `201 Created` | `200 OK` |
| `POST /booking` with missing fields | `500 Internal Server Error` | `400 Bad Request` |

## CI pipeline

`.github/workflows/cypress.yml` runs on every push and pull request. It can also be started by hand from the *Actions* tab, choosing the environment to test.

```
smoke ──┬──> regression   (full suite, headless Chrome)
        └──> docker       (full suite inside the project's Docker image)
```

1. **smoke** – installs dependencies with the official `cypress-io/github-action` and runs only the `@smoke` tests. If it fails, the app is down or badly broken and the other jobs are not started.
2. **regression** and **docker** – run in parallel once smoke has passed: the full suite in Chrome, and the same suite inside the container.
3. Every job uploads its **HTML report** as a build artifact, pass or fail; screenshots of failed tests are embedded in it.

## Author

Millán García – [github.com/MillanGarcia](https://github.com/MillanGarcia)
