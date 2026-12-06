# Cypress + TypeScript Test Automation Framework

[![Cypress tests](https://github.com/MillanGarcia/cypress-qa-portfolio/actions/workflows/cypress.yml/badge.svg)](https://github.com/MillanGarcia/cypress-qa-portfolio/actions/workflows/cypress.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Cypress](https://img.shields.io/badge/Cypress-16.5-69D3A7?logo=cypress&logoColor=white)

A portfolio project showing **UI**, **REST API**, **GraphQL API** and **database (SQL)** test automation with [Cypress](https://www.cypress.io/) and TypeScript, with test cases derived from explicit **test design techniques** (decision tables, equivalence partitioning, boundary values).

| Layer | System under test | Tests |
|---|---|---|
| UI end-to-end | [Sauce Demo](https://www.saucedemo.com), a public demo e-commerce site | 37 |
| REST API | [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html), a public demo booking API | 26 |
| GraphQL API | [Countries API](https://countries.trevorblades.com/graphql), a public GraphQL API | 11 |
| Database (SQL) | A small demo orders API + PostgreSQL included in this repo (`services/orders-api`) | 9 |
| **Total** | | **83** |

Everything runs on **GitHub Actions** on every push and pull request: type check → smoke → full regression in Chrome, the database specs against a PostgreSQL service, and the whole suite inside Docker.

## What it demonstrates

| Area | How |
|---|---|
| Test design techniques | Decision tables and partition/boundary tables kept as typed data in `cypress/data/`; one test generated per row ([details](#test-design-techniques)) |
| UI end-to-end tests | Login, cart, checkout (with price/tax/total checks) and product sorting |
| REST API tests | `cy.request()`: auth, full CRUD life cycle, negative cases, schema checks, input partitions |
| GraphQL API tests | Queries with variables and filters, null results, schema validation of every item, error responses, introspection contract test |
| Database verification | Data created through a REST API is checked with parameterised SQL (`cy.sql()` → `cy.task` → `pg`): stored values, totals, rollback of failed transactions, cascading deletes |
| Network control | `cy.intercept()`: spying with aliases + `cy.wait()`, stubbing error responses (500 / 503) and a third-party call |
| TypeScript | `strict` mode; typed Page Objects, fixtures, API responses and custom commands (`cypress/support/index.d.ts`); `tsc` runs in CI |
| Page Object Model | One class per page in `cypress/pages/`, so selectors live in one place |
| Custom commands | `cy.login()` (cached with `cy.session()`), `cy.getByTestId()`, `cy.getAuthToken()`, `cy.createBooking()`, `cy.deleteBooking()`, `cy.graphql()`, `cy.sql()` |
| Smoke vs. regression | `@smoke` tags with `@cypress/grep`: 9 fast, read-only checks vs. the full suite |
| Multiple environments | `--expose environment=<name>` switches the web, REST, GraphQL and orders API URLs |
| Reporting | Mochawesome HTML report with charts and embedded screenshots, uploaded by CI as an artifact |
| CI/CD and Docker | GitHub Actions pipeline with staged jobs and a PostgreSQL service container; `docker-compose.yml` starts PostgreSQL, the orders API and the tests |

## Architecture

```
cypress-qa-portfolio/
├── .github/workflows/cypress.yml     # CI: typecheck -> smoke -> regression + database + docker
├── cypress/
│   ├── e2e/                          # Specs (what is tested)
│   │   ├── ui/                       #   Sauce Demo: login, cart, checkout, sorting, network-intercept
│   │   ├── api/                      #   Restful Booker: health, auth, booking-crud, booking-negative, booking-partitions
│   │   ├── graphql/                  #   Countries API: countries-queries, countries-errors, schema-contract
│   │   └── db/                       #   Orders API + PostgreSQL: orders-db (SQL verification)
│   ├── data/                         # Test design tables (typed, one test per row)
│   │   ├── login-decision-table.ts
│   │   ├── checkout-decision-table.ts
│   │   └── booking-partitions.ts
│   ├── graphql/countries.ts          # GraphQL operations + result types
│   ├── pages/                        # Page Objects (how to interact with the UI)
│   ├── fixtures/                     # Static test data (JSON)
│   ├── config/environments.ts        # URLs of each environment
│   ├── plugins/db.ts                 # Node-side PostgreSQL client used by the db:query task
│   ├── support/
│   │   ├── commands.ts               # Custom commands
│   │   ├── index.d.ts                # Types of the custom commands
│   │   ├── types.ts                  # Shared data types (users, bookings, GraphQL envelope...)
│   │   ├── schemas.ts                # Lightweight response schema check
│   │   └── e2e.ts                    # Loaded before every spec
│   └── types/                        # Type declarations for untyped plugins
├── services/orders-api/              # Demo REST API + SQL schema (system under test for the db specs)
├── cypress.config.ts                 # Environment selection, plugins, tasks, report, credentials, retries
├── tsconfig.json                     # TypeScript in strict mode
├── Dockerfile / docker-compose.yml   # Run the suite in a container
└── package.json
```

The layers keep responsibilities apart: **specs** describe behaviour, **data tables** hold the test cases, **Page Objects** and **custom commands** know how to talk to the UI and the APIs, and **config** knows where each environment is.

## How to run

Requirements: [Node.js](https://nodejs.org/) 22 or later.

```bash
npm install               # Cypress 16.5, TypeScript and the plugins
npm run cy:open           # interactive runner
npm test                  # full regression, headless (Electron)
npm run test:chrome       # full regression in headless Chrome (what CI runs)
npm run test:smoke        # only the @smoke tests
npm run test:ui           # only UI specs
npm run test:api          # only REST API specs
npm run test:graphql      # only GraphQL specs
npm run typecheck         # TypeScript compiler, no tests
```

The database specs need PostgreSQL and the orders API, so they are skipped unless enabled:

```bash
npm run db:up             # docker compose: PostgreSQL on :5432 and the orders API on :3000
npm run test:db           # cypress run --spec "cypress/e2e/db/**" --expose dbTests=true
npm run db:down
```

After every `cypress run`, open **`cypress/reports/html/index.html`** to see the HTML report.

### Smoke vs. regression

| Suite | What | When |
|---|---|---|
| **Smoke** (`@smoke`, 9 tests) | REST health check, auth token, list bookings, GraphQL continents and country lookup, valid and invalid login, default sorting, add to cart | First in CI and after every deployment. Read-only: nothing is created, changed or deleted |
| **Regression** (all 83 tests) | Everything (the 9 database specs run in their own CI job and in Docker) | In CI once smoke has passed, before a release |

```bash
npx cypress run --expose grepTags=@smoke
npx cypress run --expose grep="decision table"   # filter by test or suite title
```

### Environments

URLs live in `cypress/config/environments.ts`; `setupNodeEvents` in `cypress.config.ts` picks one before the run. An unknown name stops the run with a clear error.

```bash
npx cypress run --expose environment=demo                    # default: the public demo systems
npx cypress run --expose environment=local                   # REST API on http://localhost:3001
npx cypress run --expose environment=demo,grepTags=@smoke    # options can be combined
```

The demo systems have a single public deployment, so `demo` is the only environment reachable out of the box; `local` shows how another target is added without touching the tests.

### Run with Docker

Only [Docker](https://docs.docker.com/get-docker/) is needed. The image is based on the official `cypress/included:16.5.0` (Node + Cypress + Chrome).

```bash
docker compose run --rm --build cypress                          # PostgreSQL + orders API + all 83 tests in Chrome
docker compose run --rm cypress --expose grepTags=@smoke         # only the smoke tests
docker compose run --rm cypress --spec "cypress/e2e/graphql/**"  # only the GraphQL tests
```

The report and screenshots are written to `cypress/reports` and `cypress/screenshots` on the host through volumes.

### Configuration

All settings are in `cypress.config.ts`:

- `baseUrl`, `expose.apiUrl`, `expose.graphqlUrl`, `expose.ordersApiUrl` – set from the selected environment. Tests read them with `Cypress.expose('...')`. `ORDERS_API_URL` overrides the orders API URL (used by Docker).
- `DB_URL` – PostgreSQL connection for the `db:query` task; defaults to the local docker-compose database (throwaway credentials).
- `expose.dbTests` / `DB_TESTS` – include the database specs (excluded by default through `excludeSpecPattern`).
- `env.apiUsername` / `env.apiPassword` – sensitive values, read with `cy.env([...])`. Override with `CYPRESS_apiUsername` / `CYPRESS_apiPassword` (e.g. from GitHub Secrets). The committed values are Restful Booker's public demo credentials.
- `retries` – one retry in `cypress run` (CI), none in `cypress open`, so flaky tests stay visible while developing.

## Test design techniques

Each technique is applied where it fits the input, and the tables live as typed data next to the specs, so the reasoning behind every test case can be reviewed.

| Spec | Technique | What is covered |
|---|---|---|
| `ui/login.cy.ts` + `data/login-decision-table.ts` | **Decision table** | 4 conditions (username given, password given, credentials match, account locked) → 7 rules, 13 rows. Several rows per rule use different data (equivalence partitions): every active account type, upper-case username, leading space |
| `ui/checkout.cy.ts` + `data/checkout-decision-table.ts` | **Decision table** | All 7 combinations of empty required fields; the first empty field decides the message |
| `ui/checkout.cy.ts` | **Boundary value analysis** | Field length 0 (rejected), 1 (accepted), 255 (accepted, not truncated) |
| `ui/checkout.cy.ts` | **Equivalence partitioning** | "Whitespace only" partition, a known defect |
| `ui/cart.cy.ts` | **Boundary value analysis** | Cart size 0 (no badge), 1 and the maximum (all 6 products) |
| `api/booking-partitions.cy.ts` + `data/booking-partitions.ts` | **Equivalence partitioning + boundary values** | Booking dates (valid stay, one-night stay, leap day, checkout before checkin, impossible date, non-date) and price (0, negative, non-numeric) |
| `api/booking-crud.cy.ts` | **State transition** | Booking life cycle: created → read → updated (PUT) → partially updated (PATCH) → deleted → not found |
| `api/booking-negative.cy.ts`, `graphql/countries-errors.cy.ts` | **Negative testing** | Unknown / invalid ids, missing or invalid tokens, missing fields; unknown GraphQL field, missing variable, malformed query |
| `graphql/countries-queries.cy.ts` | **Equivalence partitioning** | Valid vs. non-existent country codes in a lookup and in a list filter |
| `graphql/schema-contract.cy.ts` | **Contract testing** | Introspection checks the type and nullability of the fields clients rely on |
| `graphql/countries-queries.cy.ts` | **Consistency (cross-check)** | `continent { countries }` must match `countries(filter: { continent })` |
| `db/orders-db.cy.ts` | **Boundary value analysis** | Order quantity 0 / 1 / 99 / 100 (valid range 1–99); rejected requests must write no rows |
| `db/orders-db.cy.ts` | **Data integrity (SQL)** | API response vs. stored rows, total recomputed in SQL, catalogue price over client price, transaction rollback (no half-written order, no orphan items), `ON DELETE CASCADE` |
| `ui/network-intercept.cy.ts` | **Fault injection** | Stubbed 500 for images and 503 for the error tracker: the page must stay usable |

### Database verification

`services/orders-api` is a deliberately small REST API (Node + TypeScript + PostgreSQL) included only as a system under test, because the public demo APIs do not expose their databases. The specs create orders through its HTTP API and then query PostgreSQL directly to check what was really stored. Queries always use parameters (`$1`, `$2`...) and run in Node through `cy.task`, since the browser cannot open a database connection.

### Known defects

Tests named `[known defect] ...` assert what the system does **today** where it differs from what a sound implementation should do. They keep CI green while documenting the bug; once it is fixed, the test fails on purpose and is updated to the correct expectation.

### Findings on the systems under test

| System | Input | Actual | Expected |
|---|---|---|---|
| Restful Booker | `POST /auth` with wrong password | `200` + `{"reason":"Bad credentials"}` | `401 Unauthorized` |
| Restful Booker | `DELETE /booking/:id` | `201 Created` | `200` or `204 No Content` |
| Restful Booker | `GET /ping` | `201 Created` | `200 OK` |
| Restful Booker | `POST /booking` with missing fields | `500 Internal Server Error` | `400 Bad Request` |
| Restful Booker | Checkout before checkin, impossible or non-date values, negative or non-numeric price | `200`, stored (invalid dates as `0NaN-aN-aN`, text price as `null`) | `400 Bad Request` |
| Sauce Demo | Checkout fields containing only spaces | Accepted | Rejected as empty |
| Sauce Demo | Locked-out user with a **wrong** password | "Username and password do not match" | Not a defect: the password is checked before the lock, so the lock status is not revealed |
| Countries API | Query for an unknown field | `200` + `errors` (`GRAPHQL_VALIDATION_FAILED`) | Allowed by the GraphQL over HTTP spec; a missing variable or a syntax error returns `400` |

## CI pipeline

`.github/workflows/cypress.yml` runs on every push and pull request, and can be started by hand from the *Actions* tab choosing the environment.

```
typecheck ──> smoke ──┬──> regression   (full suite, headless Chrome)
                      ├──> database     (PostgreSQL service + orders API + db specs)
                      └──> docker       (docker compose: PostgreSQL, orders API and every spec)
```

1. **typecheck** – `tsc --noEmit` in seconds, without downloading the Cypress binary.
2. **smoke** – the `@smoke` tests with the official `cypress-io/github-action`. If they fail, the slower jobs do not start.
3. **regression**, **database** and **docker** – in parallel: the full suite in Chrome; the database specs against a PostgreSQL service container; and everything inside Docker.
4. Every Cypress job uploads its **HTML report** as an artifact, pass or fail.

## Author

Millán García – [github.com/MillanGarcia](https://github.com/MillanGarcia)
