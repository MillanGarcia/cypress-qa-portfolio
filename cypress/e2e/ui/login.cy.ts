import LoginPage from '../../pages/LoginPage';
import InventoryPage from '../../pages/InventoryPage';
import { loginDecisionTable } from '../../data/login-decision-table';

// Test design: decision table (see cypress/data/login-decision-table.ts).
// The table is the single source of truth: one test is generated for each row,
// so adding a case means adding a row, not writing a new test.
describe('Login - decision table', () => {
  beforeEach(() => {
    LoginPage.visit();
  });

  loginDecisionTable.forEach(({ rule, description, username, password, expected, tags }) => {
    const outcome = expected.result === 'success' ? 'logs in' : 'shows an error';
    it(`${rule}: ${description} -> ${outcome}`, { tags }, () => {
      LoginPage.login(username, password);

      if (expected.result === 'success') {
        InventoryPage.assertLoaded();
        InventoryPage.elements.items().should('have.length.greaterThan', 0);
      } else {
        LoginPage.assertErrorMessage(expected.message);
        cy.location('pathname').should('eq', '/');
      }
    });
  });
});

describe('Login - access control', () => {
  it('redirects to login when an inner page is opened without a session', () => {
    cy.visit('/inventory.html', { failOnStatusCode: false });
    cy.location('pathname').should('eq', '/');
    LoginPage.elements.errorMessage().should('contain', 'You can only access');
  });
});
