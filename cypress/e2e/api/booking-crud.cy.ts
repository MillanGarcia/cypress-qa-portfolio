import { assertSchema, bookingSchema } from '../../support/schemas';
import type { BookingFixture } from '../../support/types';

// Full CRUD (Create, Read, Update, Delete) life cycle of one booking.
// The tests run in order and share the booking id created in the first one.
describe('API - Booking CRUD', () => {
  const apiUrl = () => Cypress.expose('apiUrl');
  let bookingData: BookingFixture;
  let token: string;
  let bookingId: number | null = null;

  before(() => {
    cy.fixture('booking').then((data) => (bookingData = data));
    cy.getAuthToken().then((t) => (token = t));
  });

  // Safety net: delete the booking even if a test in the middle fails
  after(() => {
    if (bookingId) cy.deleteBooking(bookingId, token);
  });

  it('lists bookings as an array of ids', { tags: '@smoke' }, () => {
    cy.request(`${apiUrl()}/booking`).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.be.an('array').and.not.be.empty;
      expect(response.body[0]).to.have.property('bookingid').that.is.a('number');
    });
  });

  it('creates a booking (POST)', () => {
    cy.createBooking(bookingData.valid).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.bookingid).to.be.a('number');
      // The API echoes back exactly what we sent
      expect(response.body.booking).to.deep.equal(bookingData.valid);
      bookingId = response.body.bookingid;
    });
  });

  it('reads the created booking (GET) and matches the schema', () => {
    cy.request({
      url: `${apiUrl()}/booking/${bookingId}`,
      headers: { Accept: 'application/json' },
    }).then((response) => {
      expect(response.status).to.eq(200);
      assertSchema(response.body, bookingSchema);
      expect(response.body.firstname).to.eq(bookingData.valid.firstname);
      expect(response.body.bookingdates.checkin).to.match(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  it('finds the booking when filtering by name', () => {
    cy.request({
      url: `${apiUrl()}/booking`,
      qs: { firstname: bookingData.valid.firstname, lastname: bookingData.valid.lastname },
    }).then((response) => {
      const ids = response.body.map((item: { bookingid: number }) => item.bookingid);
      expect(ids).to.include(bookingId);
    });
  });

  it('replaces the booking (PUT) with a token', () => {
    cy.request({
      method: 'PUT',
      url: `${apiUrl()}/booking/${bookingId}`,
      headers: { Accept: 'application/json', Cookie: `token=${token}` },
      body: bookingData.updated,
    }).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body).to.deep.equal(bookingData.updated);
    });
  });

  it('partially updates the booking (PATCH)', () => {
    cy.request({
      method: 'PATCH',
      url: `${apiUrl()}/booking/${bookingId}`,
      headers: { Accept: 'application/json', Cookie: `token=${token}` },
      body: { totalprice: 999 },
    }).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.totalprice).to.eq(999);
      // Fields we did not send must stay unchanged
      expect(response.body.lastname).to.eq(bookingData.updated.lastname);
    });
  });

  it('deletes the booking (DELETE) and it is no longer found', () => {
    // bookingId was set by the POST test above (the tests in this file run in order)
    cy.deleteBooking(bookingId!, token).then((response) => {
      // Restful Booker answers 201 Created for a delete (a documented quirk; 204 would be standard)
      expect(response.status).to.eq(201);
    });

    cy.request({ url: `${apiUrl()}/booking/${bookingId}`, failOnStatusCode: false })
      .its('status')
      .should('eq', 404)
      .then(() => (bookingId = null)); // already deleted, nothing to clean up
  });
});
