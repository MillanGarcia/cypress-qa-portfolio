/** Values of the sort dropdown: name A-Z / Z-A, price low-high / high-low */
export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

/**
 * Page Object for the products (inventory) page.
 */
class InventoryPage {
  readonly elements = {
    title: () => cy.getByTestId('title'),
    items: () => cy.getByTestId('inventory-item'),
    itemNames: () => cy.getByTestId('inventory-item-name'),
    itemPrices: () => cy.getByTestId('inventory-item-price'),
    sortDropdown: () => cy.getByTestId('product-sort-container'),
    cartBadge: () => cy.getByTestId('shopping-cart-badge'),
    cartLink: () => cy.getByTestId('shopping-cart-link'),
  };

  assertLoaded(): void {
    cy.location('pathname').should('eq', '/inventory.html');
    this.elements.title().should('have.text', 'Products');
  }

  // Finds the product card by its visible name and clicks its button.
  // This is more robust than hard-coding one data-test id per product.
  addToCart(productName: string): void {
    cy.contains('[data-test="inventory-item"]', productName)
      .find('button')
      .should('have.text', 'Add to cart')
      .click();
  }

  removeFromCart(productName: string): void {
    cy.contains('[data-test="inventory-item"]', productName)
      .find('button')
      .should('have.text', 'Remove')
      .click();
  }

  addAllToCart(): void {
    this.elements.items().each(($item) => {
      cy.wrap($item).find('button').click();
    });
  }

  sortBy(value: SortOption): void {
    this.elements.sortDropdown().select(value);
  }

  // Yields an array with the product names as shown on the page
  getNames(): Cypress.Chainable<string[]> {
    return this.elements.itemNames().then(($els) => Cypress._.map($els, 'innerText'));
  }

  // Yields an array of numbers, e.g. "$29.99" -> 29.99
  getPrices(): Cypress.Chainable<number[]> {
    return this.elements
      .itemPrices()
      .then(($els) => Cypress._.map($els, (el) => parseFloat(el.innerText.replace('$', ''))));
  }

  assertCartCount(count: number): void {
    if (count === 0) {
      // With an empty cart the badge is not rendered at all
      this.elements.cartBadge().should('not.exist');
    } else {
      this.elements.cartBadge().should('have.text', String(count));
    }
  }

  openCart(): void {
    this.elements.cartLink().click();
  }
}

export default new InventoryPage();
