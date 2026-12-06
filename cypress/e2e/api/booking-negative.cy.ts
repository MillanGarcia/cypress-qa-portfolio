import type { BookingFixture } from '../../support/types';
// Negative API tests: the API must reject bad requests.
// failOnStatusCode: false tells cy.request() not to fail the test on 4xx/5xx,
// so we can assert on the error status ourselves.
describe('API - Booking negative cases', () => {
  const apiUrl = () => Cypress.expose('apiUrl');
  let bookingData: BookingFixture;
  let token: string;
  let bookingId: number | null = null;

  before(() => {
    cy.getAuthToken().then((t) => (token = t));
    // Create a real booking to run the negative cases against
    cy.fixture('booking')
      .then((data) => {
        bookingData = data;
        return cy.createBooking(data.valid);
      })
      .then((response) => (bookingId = response.body.bookingid));
  });

  after(() => {
    if (bookingId) cy.deleteBooking(bookingId, token);
  });

  it('returns 404 for a booking id that does not exist', () => {
    cy.request({ url: `${apiUrl()}/booking/999999999`, failOnStatusCode: false })
      .its('status')
      .should('eq', 404);
  });

  it('returns 404 for a non-numeric booking id', () => {
    cy.request({ url: `${apiUrl()}/booking/abc`, failOnStatusCode: false })
      .its('status')
      .should('eq', 404);
  });

  it('rejects an update without a token (403)', () => {
    cy.request({
      method: 'PUT',
      url: `${apiUrl()}/booking/${bookingId}`,
      headers: { Accept: 'application/json' },
      body: bookingData.updated,
      failOnStatusCode: false,
    }).then((response) => {
      expect(response.status).to.eq(403);
    });
  });

  it('rejects an update with an invalid token (403)', () => {
    cy.request({
      method: 'PUT',
      url: `${apiUrl()}/booking/${bookingId}`,
      headers: { Accept: 'application/json', Cookie: 'token=invalid-token' },
      body: bookingData.updated,
      failOnStatusCode: false,
    }).its('status').should('eq', 403);
  });

  it('rejects a delete without a token (403) and keeps the booking', () => {
    cy.request({
      method: 'DELETE',
      url: `${apiUrl()}/booking/${bookingId}`,
      failOnStatusCode: false,
    }).its('status').should('eq', 403);

    cy.request(`${apiUrl()}/booking/${bookingId}`).its('status').should('eq', 200);
  });

  it('rejects a booking with missing required fields', () => {
    cy.request({
      method: 'POST',
      url: `${apiUrl()}/booking`,
      headers: { Accept: 'application/json' },
      body: bookingData.missingRequiredFields,
      failOnStatusCode: false,
    }).then((response) => {
      // The request is rejected, but with 500 Internal Server Error.
      // A well-designed API should answer 400 Bad Request: this would be logged as a bug.
      expect(response.status).to.eq(500);
      expect(response.body).not.to.have.property('bookingid');
    });
  });
});
