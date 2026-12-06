import InventoryPage from '../../pages/InventoryPage';
import CartPage from '../../pages/CartPage';
import CheckoutPage from '../../pages/CheckoutPage';
import type { Customer, MessagesFixture, ProductsFixture } from '../../support/types';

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

  // Negative cases: each required field is left empty, one at a time
  const requiredFieldCases: { field: keyof Customer; error: keyof MessagesFixture['checkout'] }[] = [
    { field: 'firstName', error: 'firstNameRequired' },
    { field: 'lastName', error: 'lastNameRequired' },
    { field: 'postalCode', error: 'postalCodeRequired' },
  ];

  requiredFieldCases.forEach(({ field, error }) => {
    it(`requires ${field}`, () => {
      CheckoutPage.fillCustomerInfo({ ...customer, [field]: '' });
      CheckoutPage.continue();
      CheckoutPage.assertErrorMessage(messages[error]);
      cy.location('pathname').should('eq', '/checkout-step-one.html');
    });
  });

  // Boundary value: the shortest non-empty input (1 character) is accepted
  it('accepts one-character values in every field', () => {
    CheckoutPage.fillCustomerInfo({ firstName: 'A', lastName: 'B', postalCode: '1' });
    CheckoutPage.continue();
    cy.location('pathname').should('eq', '/checkout-step-two.html');
  });
});
