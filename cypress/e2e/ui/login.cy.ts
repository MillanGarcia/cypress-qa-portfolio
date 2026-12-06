import LoginPage from '../../pages/LoginPage';
import InventoryPage from '../../pages/InventoryPage';
import { loginDecisionTable, type LoginCase } from '../../data/login-decision-table';

// Test design: decision table (see cypress/data/login-decision-table.ts).
// The table is the single source of truth: one test is generated for each row,
// so adding a case means adding a row, not writing a new test.

function loginTest({ rule, description, username, password, expected }: LoginCase): void {
  const outcome = expected.result === 'success' ? 'logs in' : 'shows an error';

  it(`${rule}: ${description} -> ${outcome}`, () => {
    LoginPage.visit();
    LoginPage.login(username, password);

    if (expected.result === 'success') {
      InventoryPage.assertLoaded();
      InventoryPage.elements.items().should('have.length.greaterThan', 0);
    } else {
      LoginPage.assertErrorMessage(expected.message);
      cy.location('pathname').should('eq', '/');
    }
  });
}

// Rows marked "smoke" go in a tagged block: @cypress/grep finds tags by reading
// the spec source, so the tag has to be written here and not in the data file.
describe('Login - decision table (smoke rows)', { tags: '@smoke' }, () => {
  loginDecisionTable.filter((row) => row.smoke).forEach(loginTest);
});

describe('Login - decision table', () => {
  loginDecisionTable.filter((row) => !row.smoke).forEach(loginTest);
});

describe('Login - access control', () => {
  it('redirects to login when an inner page is opened without a session', () => {
    cy.visit('/inventory.html', { failOnStatusCode: false });
    cy.location('pathname').should('eq', '/');
    LoginPage.elements.errorMessage().should('contain', 'You can only access');
  });
});
