import { baseBooking, bookingPartitions } from '../../data/booking-partitions';
import type { Booking } from '../../support/types';

// Test design: equivalence partitioning and boundary value analysis on the booking
// dates and price (table in cypress/data/booking-partitions.ts). One test per row.
describe('API - Booking input partitions (dates and price)', () => {
  let token: string;
  let createdId: number | null = null;

  before(() => {
    cy.getAuthToken().then((t) => (token = t));
  });

  // Every case creates its own booking; delete it so the shared demo API is left clean
  afterEach(() => {
    if (createdId) cy.deleteBooking(createdId, token);
    createdId = null;
  });

  bookingPartitions.forEach(({ name, overrides, expectedStored, knownDefect }) => {
    const title = knownDefect ? `[known defect] ${name} (expected 400)` : name;

    it(title, () => {
      const booking = { ...baseBooking, ...overrides } as Booking;

      cy.createBooking(booking).then(({ status, body }) => {
        expect(status).to.eq(200);
        createdId = body.bookingid;

        // Read it back: the check is on what was stored, not only on the POST echo
        cy.request<Booking>({
          url: `${Cypress.expose('apiUrl')}/booking/${body.bookingid}`,
          headers: { Accept: 'application/json' },
        }).then(({ body: stored }) => {
          const actual = {
            checkin: stored.bookingdates.checkin,
            checkout: stored.bookingdates.checkout,
            totalprice: stored.totalprice,
          };
          expect(actual).to.include(expectedStored);
        });
      });
    });
  });
});
