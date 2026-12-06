const InventoryPage = require('../../pages/InventoryPage');

// The expected order is calculated from the data shown on the page instead of
// being hard-coded, so the tests keep working if the catalogue changes.
describe('Product sorting', () => {
  beforeEach(() => {
    cy.fixture('users').then((users) => cy.login(users.standard));
  });

  it('sorts by name A to Z by default', { tags: '@smoke' }, () => {
    InventoryPage.getNames().then((names) => {
      expect(names).to.deep.equal([...names].sort());
    });
  });

  it('sorts by name Z to A', () => {
    InventoryPage.sortBy('za');
    InventoryPage.getNames().then((names) => {
      expect(names).to.deep.equal([...names].sort().reverse());
    });
  });

  it('sorts by price low to high', () => {
    InventoryPage.sortBy('lohi');
    InventoryPage.getPrices().then((prices) => {
      expect(prices).to.deep.equal([...prices].sort((a, b) => a - b));
    });
  });

  it('sorts by price high to low', () => {
    InventoryPage.sortBy('hilo');
    InventoryPage.getPrices().then((prices) => {
      expect(prices).to.deep.equal([...prices].sort((a, b) => b - a));
    });
  });
});
