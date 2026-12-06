// Health check: the first thing a smoke run verifies after a deployment.
// If this fails, the rest of the API tests would fail too, so it points straight at the cause.
describe('API - Health check', () => {
  it('responds to /ping', { tags: '@smoke' }, () => {
    cy.request(`${Cypress.expose('apiUrl')}/ping`).then((response) => {
      // Restful Booker answers 201 Created here (another quirk; 200 OK would be standard)
      expect(response.status).to.eq(201);
      expect(response.duration, 'response time (ms)').to.be.lessThan(5000);
    });
  });
});
