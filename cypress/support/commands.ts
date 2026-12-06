// Custom commands: reusable steps available in every test as cy.<name>().
// Their types are declared in index.d.ts.
import LoginPage from '../pages/LoginPage';
import type { Booking, CreatedBooking, GraphQLResponse, User } from './types';

// ---------------------------------------------------------------------------
// UI commands
// ---------------------------------------------------------------------------

/**
 * Selects an element by its data-test attribute.
 * Usage: cy.getByTestId('login-button')
 */
Cypress.Commands.add('getByTestId', (testId: string, options?: Partial<Cypress.Loggable & Cypress.Timeoutable>) => {
  return cy.get(`[data-test="${testId}"]`, options);
});

/**
 * Logs in through the UI and lands on the inventory page.
 * cy.session() caches the login cookie, so the form is only filled once per
 * user; later tests reuse the session and start faster.
 * Usage: cy.login(user) where user = { username, password } from users.json
 */
Cypress.Commands.add('login', ({ username, password }: User) => {
  cy.session(
    username,
    () => {
      LoginPage.visit();
      LoginPage.login(username, password);
      cy.location('pathname').should('eq', '/inventory.html');
    },
    {
      // If the cookie is gone the session is rebuilt automatically
      validate() {
        cy.getCookie('session-username').should('exist');
      },
    }
  );
  // Sauce Demo is hosted as a single-page app on GitHub Pages: the server answers
  // 404 for /inventory.html and the app then renders the route itself.
  cy.visit('/inventory.html', { failOnStatusCode: false });
});

// ---------------------------------------------------------------------------
// REST API commands (Restful Booker)
// ---------------------------------------------------------------------------

interface ApiCredentials {
  apiUsername: string;
  apiPassword: string;
}

/**
 * Requests an auth token and yields it.
 * Usage: cy.getAuthToken().then((token) => { ... })
 */
Cypress.Commands.add('getAuthToken', () => {
  // cy.env() reads sensitive values asynchronously, so we chain with .then()
  return cy
    .env<ApiCredentials>(['apiUsername', 'apiPassword'])
    .then(({ apiUsername, apiPassword }) =>
      cy.request<{ token: string }>('POST', `${Cypress.expose('apiUrl')}/auth`, {
        username: apiUsername,
        password: apiPassword,
      })
    )
    .then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.have.property('token');
      return response.body.token;
    });
});

/**
 * Creates a booking and yields the full response.
 * Usage: cy.createBooking(bookingData).then((response) => { ... })
 */
Cypress.Commands.add('createBooking', (booking: Booking) => {
  return cy.request<CreatedBooking>({
    method: 'POST',
    url: `${Cypress.expose('apiUrl')}/booking`,
    headers: { Accept: 'application/json' },
    body: booking,
  });
});

/**
 * Deletes a booking (used to clean up test data). Restful Booker returns 201.
 */
Cypress.Commands.add('deleteBooking', (bookingId: number, token: string) => {
  return cy.request({
    method: 'DELETE',
    url: `${Cypress.expose('apiUrl')}/booking/${bookingId}`,
    headers: { Cookie: `token=${token}` },
    failOnStatusCode: false,
  });
});

// ---------------------------------------------------------------------------
// GraphQL commands (Countries API)
// ---------------------------------------------------------------------------

/**
 * Sends a GraphQL operation as an HTTP POST with a JSON body { query, variables }.
 * failOnStatusCode is off because GraphQL servers may answer errors with 400,
 * and the error tests need to inspect those responses.
 * Usage: cy.graphql<{ country: Country }>(COUNTRY_QUERY, { code: 'ES' })
 */
Cypress.Commands.add('graphql', (query: string, variables?: Record<string, unknown>) => {
  return cy.request<GraphQLResponse<unknown>>({
    method: 'POST',
    url: Cypress.expose('graphqlUrl'),
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: { query, variables },
    failOnStatusCode: false,
  });
});

// ---------------------------------------------------------------------------
// Database commands (PostgreSQL behind the demo orders API)
// ---------------------------------------------------------------------------

/**
 * Runs a SQL query in Node through cy.task and yields the rows.
 * Always pass values as params ($1, $2...) instead of building the SQL string by hand.
 */
Cypress.Commands.add('sql', (sql: string, params: unknown[] = []) => {
  return cy.task('db:query', { sql, params }, { log: false }).then((rows) => {
    Cypress.log({ name: 'sql', message: sql.replace(/\s+/g, ' ').trim() });
    return rows as unknown[];
  });
});
