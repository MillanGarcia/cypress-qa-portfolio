/**
 * Page Object for the products (inventory) page.
 */
class InventoryPage {
  elements = {
    title: () => cy.getByTestId('title'),
    items: () => cy.getByTestId('inventory-item'),
    itemNames: () => cy.getByTestId('inventory-item-name'),
    itemPrices: () => cy.getByTestId('inventory-item-price'),
    sortDropdown: () => cy.getByTestId('product-sort-container'),
    cartBadge: () => cy.getByTestId('shopping-cart-badge'),
    cartLink: () => cy.getByTestId('shopping-cart-link'),
  };

  assertLoaded() {
    cy.location('pathname').should('eq', '/inventory.html');
    this.elements.title().should('have.text', 'Products');
  }

  // Finds the product card by its visible name and clicks its button.
  // This is more robust than hard-coding one data-test id per product.
  addToCart(productName) {
    cy.contains('[data-test="inventory-item"]', productName)
      .find('button')
      .should('have.text', 'Add to cart')
      .click();
  }

  removeFromCart(productName) {
    cy.contains('[data-test="inventory-item"]', productName)
      .find('button')
      .should('have.text', 'Remove')
      .click();
  }

  addAllToCart() {
    this.elements.items().each(($item) => {
      cy.wrap($item).find('button').click();
    });
  }

  // value is one of: az, za, lohi, hilo
  sortBy(value) {
    this.elements.sortDropdown().select(value);
  }

  // Yields an array with the product names as shown on the page
  getNames() {
    return this.elements.itemNames().then(($els) => Cypress._.map($els, 'innerText'));
  }

  // Yields an array of numbers, e.g. "$29.99" -> 29.99
  getPrices() {
    return this.elements
      .itemPrices()
      .then(($els) => Cypress._.map($els, (el) => parseFloat(el.innerText.replace('$', ''))));
  }

  assertCartCount(count) {
    if (count === 0) {
      // With an empty cart the badge is not rendered at all
      this.elements.cartBadge().should('not.exist');
    } else {
      this.elements.cartBadge().should('have.text', String(count));
    }
  }

  openCart() {
    this.elements.cartLink().click();
  }
}

module.exports = new InventoryPage();
