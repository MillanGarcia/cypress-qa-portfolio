const LoginPage = require('../../pages/LoginPage');
const InventoryPage = require('../../pages/InventoryPage');

// cy.intercept() lets a test watch (spy on) or replace (stub) the HTTP requests
// that the application makes from the browser.
describe('Network control with cy.intercept', () => {
  // A cached image is not requested again, so cy.intercept would never see it.
  // Clearing the browser cache (Chromium browsers: Electron, Chrome, Edge) keeps each test independent.
  beforeEach(() => {
    if (Cypress.isBrowser({ family: 'chromium' })) {
      // Returning the promise makes Cypress wait until the cache is cleared
      return Cypress.automation('remote:debugger:protocol', { command: 'Network.clearBrowserCache' });
    }
  });

  it('waits for a product image to load (spy + alias)', () => {
    // Spy: the request still goes to the real server, we only give it an alias
    cy.intercept('GET', '**/assets/sauce-backpack-*.jpg').as('backpackImage');

    cy.fixture('users').then((users) => cy.login(users.standard));

    // Wait for that exact request and check the real response
    cy.wait('@backpackImage').its('response.statusCode').should('be.oneOf', [200, 304]);
  });

  it('still lists products when every product image fails (stubbed 500)', () => {
    // Stub: the request never reaches the server, Cypress answers with a 500
    cy.intercept('GET', '**/assets/*-1200x1500-*.jpg', {
      statusCode: 500,
      body: 'Internal Server Error',
    }).as('brokenImages');

    cy.fixture('users').then((users) => cy.login(users.standard));
    cy.wait('@brokenImages');

    // The images are broken but the page must still be usable
    InventoryPage.elements.items().should('have.length', 6);
    InventoryPage.elements.itemPrices().first().should('contain', '$');
  });

  it('sends an error report when a locked-out user tries to log in (stubbed third-party call)', () => {
    // The app reports this event to Backtrace, an error-monitoring service.
    // We stub it with a 200 so the test never depends on (or spams) the real service,
    // and then check what the app tried to send.
    cy.intercept('POST', 'https://submit.backtrace.io/**', { statusCode: 200, body: {} }).as('errorReport');

    LoginPage.visit();
    cy.fixture('users').then((users) => LoginPage.login(users.lockedOut.username, users.lockedOut.password));

    cy.wait('@errorReport').then(({ request }) => {
      expect(JSON.stringify(request.body)).to.include('Locked out user tried to log in.');
    });
  });

  it('still shows the login error when the error tracker is down (stubbed 503)', () => {
    cy.intercept('POST', 'https://submit.backtrace.io/**', { statusCode: 503 }).as('errorReportDown');

    LoginPage.visit();
    cy.fixture('users').then((users) => LoginPage.login(users.lockedOut.username, users.lockedOut.password));

    cy.wait('@errorReportDown');
    cy.fixture('messages').then((messages) => LoginPage.assertErrorMessage(messages.login.lockedOut));
  });
});
