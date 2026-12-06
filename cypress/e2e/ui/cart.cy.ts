import InventoryPage from '../../pages/InventoryPage';
import CartPage from '../../pages/CartPage';
import type { ProductsFixture } from '../../support/types';

// Test design: boundary values on the number of items in the cart
// (0 = empty, 1 = minimum, 6 = every product in the catalogue).
describe('Shopping cart', () => {
  let products: ProductsFixture;

  before(() => {
    cy.fixture('products').then((data) => (products = data));
  });

  beforeEach(() => {
    cy.fixture('users').then((users) => cy.login(users.standard));
  });

  it('starts with an empty cart (0 items, no badge)', () => {
    InventoryPage.assertCartCount(0);
  });

  it('adds one product and shows it in the cart', { tags: '@smoke' }, () => {
    InventoryPage.addToCart(products.backpack.name);
    InventoryPage.assertCartCount(1);

    InventoryPage.openCart();
    CartPage.assertLoaded();
    CartPage.assertItemCount(1);
    CartPage.assertContains(products.backpack.name);
  });

  it('adds every product in the catalogue (upper boundary)', () => {
    InventoryPage.addAllToCart();
    InventoryPage.assertCartCount(products.totalProducts);

    InventoryPage.openCart();
    CartPage.assertItemCount(products.totalProducts);
  });

  it('removes a product and updates the badge', () => {
    InventoryPage.addToCart(products.backpack.name);
    InventoryPage.addToCart(products.bikeLight.name);
    InventoryPage.assertCartCount(2);

    InventoryPage.removeFromCart(products.backpack.name);
    InventoryPage.assertCartCount(1);
  });
});
