// Custom commands: reusable steps available in every test as cy.<name>()
const LoginPage = require('../pages/LoginPage');

// ---------------------------------------------------------------------------
// UI commands
// ---------------------------------------------------------------------------

/**
 * Selects an element by its data-test attribute.
 * Usage: cy.getByTestId('login-button')
 */
Cypress.Commands.add('getByTestId', (testId, options) => {
  return cy.get(`[data-test="${testId}"]`, options);
});

/**
 * Logs in through the UI and lands on the inventory page.
 * cy.session() caches the login cookie, so the form is only filled once per
 * user; later tests reuse the session and start faster.
 * Usage: cy.login(user) where user = { username, password } from users.json
 */
Cypress.Commands.add('login', ({ username, password }) => {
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
// API commands (Restful Booker)
// ---------------------------------------------------------------------------

/**
 * Requests an auth token and yields it.
 * Usage: cy.getAuthToken().then((token) => { ... })
 */
Cypress.Commands.add('getAuthToken', () => {
  // cy.env() reads sensitive values asynchronously, so we chain with .then()
  return cy
    .env(['apiUsername', 'apiPassword'])
    .then(({ apiUsername, apiPassword }) =>
      cy.request('POST', `${Cypress.expose('apiUrl')}/auth`, {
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
Cypress.Commands.add('createBooking', (booking) => {
  return cy.request({
    method: 'POST',
    url: `${Cypress.expose('apiUrl')}/booking`,
    headers: { Accept: 'application/json' },
    body: booking,
  });
});

/**
 * Deletes a booking (used to clean up test data). Restful Booker returns 201.
 */
Cypress.Commands.add('deleteBooking', (bookingId, token) => {
  return cy.request({
    method: 'DELETE',
    url: `${Cypress.expose('apiUrl')}/booking/${bookingId}`,
    headers: { Cookie: `token=${token}` },
    failOnStatusCode: false,
  });
});
