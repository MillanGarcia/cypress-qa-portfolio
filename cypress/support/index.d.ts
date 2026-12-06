// Type declarations for the custom commands in commands.ts.
// They give autocompletion and type checking for cy.login(), cy.graphql(), etc.
import type { Booking, CreatedBooking, GraphQLResponse, User } from './types';

declare global {
  namespace Cypress {
    interface Chainable {
      /** Selects an element by its data-test attribute: cy.getByTestId('login-button') */
      getByTestId(
        testId: string,
        options?: Partial<Loggable & Timeoutable & Withinable & Shadow>
      ): Chainable<JQuery<HTMLElement>>;

      /** Logs in through the UI (cached with cy.session) and opens the inventory page */
      login(user: User): Chainable<void>;

      /** Requests a Restful Booker auth token and yields it */
      getAuthToken(): Chainable<string>;

      /** Creates a Restful Booker booking and yields the response */
      createBooking(booking: Booking): Chainable<Response<CreatedBooking>>;

      /** Deletes a Restful Booker booking (test data clean-up) */
      deleteBooking(bookingId: number, token: string): Chainable<Response<unknown>>;

      /**
       * Sends a GraphQL operation to the GraphQL endpoint of the selected environment.
       * Does not fail on 4xx, so tests can assert on error responses.
       */
      graphql<TData = unknown>(
        query: string,
        variables?: Record<string, unknown>
      ): Chainable<Response<GraphQLResponse<TData>>>;
    }
  }
}

export {};
