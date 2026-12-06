import LoginPage from '../../pages/LoginPage';
import InventoryPage from '../../pages/InventoryPage';
import type { MessagesFixture, UsersFixture } from '../../support/types';

// Test design: equivalence partitioning of the login inputs.
// Valid partition: a known, active user with the right password.
// Invalid partitions: locked user, wrong password, unknown user, empty username, empty password.
describe('Login', () => {
  let users: UsersFixture;
  let messages: MessagesFixture['login'];

  before(() => {
    cy.fixture('users').then((data) => (users = data));
    cy.fixture('messages').then((data) => (messages = data.login));
  });

  beforeEach(() => {
    LoginPage.visit();
  });

  // @smoke = critical, read-only checks that run after every deployment (see README)
  it('logs in with valid credentials and shows the products page', { tags: '@smoke' }, () => {
    LoginPage.login(users.standard.username, users.standard.password);
    InventoryPage.assertLoaded();
    InventoryPage.elements.items().should('have.length.greaterThan', 0);
  });

  it('blocks a locked-out user', () => {
    LoginPage.login(users.lockedOut.username, users.lockedOut.password);
    LoginPage.assertErrorMessage(messages.lockedOut);
    cy.location('pathname').should('eq', '/');
  });

  it('rejects a valid user with a wrong password', { tags: '@smoke' }, () => {
    LoginPage.login(users.wrongPassword.username, users.wrongPassword.password);
    LoginPage.assertErrorMessage(messages.invalidCredentials);
  });

  it('rejects an unknown user', () => {
    LoginPage.login(users.unknownUser.username, users.unknownUser.password);
    LoginPage.assertErrorMessage(messages.invalidCredentials);
  });

  // Data-driven tests: one test is generated for each row of the table
  const emptyFieldCases: { scenario: string; username: string; password: string; error: keyof MessagesFixture['login'] }[] = [
    { scenario: 'both fields are empty', username: '', password: '', error: 'usernameRequired' },
    { scenario: 'username is empty', username: '', password: 'secret_sauce', error: 'usernameRequired' },
    { scenario: 'password is empty', username: 'standard_user', password: '', error: 'passwordRequired' },
  ];

  emptyFieldCases.forEach(({ scenario, username, password, error }) => {
    it(`shows a validation error when ${scenario}`, () => {
      LoginPage.login(username, password);
      LoginPage.assertErrorMessage(messages[error]);
    });
  });

  it('redirects to login when an inner page is opened without a session', () => {
    cy.visit('/inventory.html', { failOnStatusCode: false });
    cy.location('pathname').should('eq', '/');
    LoginPage.elements.errorMessage().should('contain', 'You can only access');
  });
});
