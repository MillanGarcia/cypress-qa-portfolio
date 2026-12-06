/**
 * Page Object for the shopping cart page.
 */
class CartPage {
  elements = {
    cartItems: () => cy.getByTestId('inventory-item'),
    itemNames: () => cy.getByTestId('inventory-item-name'),
    checkoutButton: () => cy.getByTestId('checkout'),
    continueShoppingButton: () => cy.getByTestId('continue-shopping'),
  };

  assertLoaded() {
    cy.location('pathname').should('eq', '/cart.html');
    cy.getByTestId('title').should('have.text', 'Your Cart');
  }

  assertItemCount(count) {
    this.elements.cartItems().should('have.length', count);
  }

  assertContains(productName) {
    this.elements.itemNames().should('contain', productName);
  }

  checkout() {
    this.elements.checkoutButton().click();
  }
}

module.exports = new CartPage();
