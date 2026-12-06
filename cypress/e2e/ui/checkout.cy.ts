import InventoryPage from '../../pages/InventoryPage';
import CartPage from '../../pages/CartPage';
import CheckoutPage from '../../pages/CheckoutPage';
import type { Customer, MessagesFixture, ProductsFixture } from '../../support/types';
import { checkoutDecisionTable } from '../../data/checkout-decision-table';

describe('Checkout', () => {
  let products: ProductsFixture;
  let customer: Customer;
  let messages: MessagesFixture['checkout'];

  before(() => {
    cy.fixture('products').then((data) => (products = data));
    cy.fixture('customer').then((data) => (customer = data));
    cy.fixture('messages').then((data) => (messages = data.checkout));
  });

  // Every test starts on checkout step one with two products in the cart
  beforeEach(() => {
    cy.fixture('users').then((users) => cy.login(users.standard));
    InventoryPage.addToCart(products.backpack.name);
    InventoryPage.addToCart(products.bikeLight.name);
    InventoryPage.openCart();
    CartPage.checkout();
  });

  it('completes a purchase end to end with correct totals', () => {
    CheckoutPage.fillCustomerInfo(customer);
    CheckoutPage.continue();

    // Overview: item total = sum of prices, total = item total + tax
    const expectedSubtotal = products.backpack.price + products.bikeLight.price;
    CheckoutPage.getAmount(CheckoutPage.elements.subtotalLabel).should('be.closeTo', expectedSubtotal, 0.01);

    CheckoutPage.getAmount(CheckoutPage.elements.taxLabel).then((tax) => {
      expect(tax).to.be.closeTo(expectedSubtotal * products.taxRate, 0.01);
      CheckoutPage.getAmount(CheckoutPage.elements.totalLabel).should('be.closeTo', expectedSubtotal + tax, 0.01);
    });

    CheckoutPage.finish();
    CheckoutPage.elements.completeHeader().should('have.text', messages.orderComplete);
    InventoryPage.assertCartCount(0);
  });

  // Decision table: every combination of empty required fields (see checkout-decision-table.ts)
  checkoutDecisionTable.forEach(({ firstName, lastName, postalCode, expectedError }) => {
    const filled = (value: string) => (value ? 'filled' : 'empty');
    it(`first=${filled(firstName)}, last=${filled(lastName)}, zip=${filled(postalCode)} -> "${expectedError}"`, () => {
      CheckoutPage.fillCustomerInfo({ firstName, lastName, postalCode });
      CheckoutPage.continue();
      CheckoutPage.assertErrorMessage(expectedError);
      cy.location('pathname').should('eq', '/checkout-step-one.html');
    });
  });

  // Boundary value analysis on the length of each field.
  // Below the boundary: 0 characters (empty) is rejected, covered by the decision table.
  // On the boundary: 1 character, the shortest valid value, is accepted.
  it('accepts one-character values in every field (lower boundary)', () => {
    CheckoutPage.fillCustomerInfo({ firstName: 'A', lastName: 'B', postalCode: '1' });
    CheckoutPage.continue();
    cy.location('pathname').should('eq', '/checkout-step-two.html');
  });

  // No maximum length is specified or enforced (the inputs have no maxlength attribute),
  // so a long value is tested to show it is accepted in full and not truncated.
  it('accepts long values (255 characters) without truncating them', () => {
    const long = 'x'.repeat(255);
    CheckoutPage.elements.firstNameInput().type(long, { delay: 0 }).should('have.value', long);
    CheckoutPage.fillCustomerInfo({ firstName: '', lastName: 'B', postalCode: '1' });
    CheckoutPage.continue();
    cy.location('pathname').should('eq', '/checkout-step-two.html');
  });

  // Equivalence partition "whitespace only": a value that is not empty but has no content.
  // A real form should reject it; Sauce Demo accepts it. The test documents the current
  // behaviour and is labelled as a known defect, so a fix would make it fail on purpose.
  it('[known defect] accepts values that contain only spaces', () => {
    CheckoutPage.fillCustomerInfo({ firstName: ' ', lastName: ' ', postalCode: ' ' });
    CheckoutPage.continue();
    cy.location('pathname').should('eq', '/checkout-step-two.html');
  });
});
