/**
 * Page Object for the shopping cart page.
 */
class CartPage {
  readonly elements = {
    cartItems: () => cy.getByTestId('inventory-item'),
    itemNames: () => cy.getByTestId('inventory-item-name'),
    checkoutButton: () => cy.getByTestId('checkout'),
    continueShoppingButton: () => cy.getByTestId('continue-shopping'),
  };

  assertLoaded(): void {
    cy.location('pathname').should('eq', '/cart.html');
    cy.getByTestId('title').should('have.text', 'Your Cart');
  }

  assertItemCount(count: number): void {
    this.elements.cartItems().should('have.length', count);
  }

  assertContains(productName: string): void {
    this.elements.itemNames().should('contain', productName);
  }

  checkout(): void {
    this.elements.checkoutButton().click();
  }
}

export default new CartPage();
