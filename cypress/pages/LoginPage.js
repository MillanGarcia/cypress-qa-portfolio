/**
 * Page Object for the Sauce Demo login page.
 * Tests call these methods instead of using selectors directly, so if the UI
 * changes we only update this file, not every test.
 */
class LoginPage {
  // Selectors use the data-test attributes the app exposes for automation
  elements = {
    usernameInput: () => cy.getByTestId('username'),
    passwordInput: () => cy.getByTestId('password'),
    loginButton: () => cy.getByTestId('login-button'),
    errorMessage: () => cy.getByTestId('error'),
  };

  visit() {
    cy.visit('/');
  }

  typeUsername(username) {
    this.elements.usernameInput().clear().type(username);
  }

  // { log: false } keeps the password out of the Cypress command log
  typePassword(password) {
    this.elements.passwordInput().clear().type(password, { log: false });
  }

  submit() {
    this.elements.loginButton().click();
  }

  // Empty values are skipped so the same method covers the "empty field" cases
  login(username, password) {
    if (username) this.typeUsername(username);
    if (password) this.typePassword(password);
    this.submit();
  }

  assertErrorMessage(message) {
    this.elements.errorMessage().should('be.visible').and('have.text', message);
  }
}

module.exports = new LoginPage();
