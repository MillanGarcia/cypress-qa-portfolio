// Shared data shapes used by fixtures, Page Objects, custom commands and specs.

export interface User {
  username: string;
  password: string;
}

export interface Customer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export interface Product {
  name: string;
  price: number;
}

/** Restful Booker booking, as sent in POST/PUT and returned by GET /booking/:id */
export interface Booking {
  firstname: string;
  lastname: string;
  totalprice: number;
  depositpaid: boolean;
  bookingdates: { checkin: string; checkout: string };
  additionalneeds?: string;
}

/** Body returned by POST /booking */
export interface CreatedBooking {
  bookingid: number;
  booking: Booking;
}

/** Standard GraphQL response envelope (https://spec.graphql.org/October2021/#sec-Response-Format) */
export interface GraphQLError {
  message: string;
  locations?: { line: number; column: number }[];
  extensions?: Record<string, unknown>;
}

export interface GraphQLResponse<TData> {
  data?: TData | null;
  errors?: GraphQLError[];
}

// ---------------------------------------------------------------------------
// Shapes of the JSON files in cypress/fixtures
// ---------------------------------------------------------------------------

export interface BookingFixture {
  valid: Booking;
  updated: Booking;
  missingRequiredFields: Partial<Booking>;
}

export interface ProductsFixture {
  backpack: Product;
  bikeLight: Product;
  totalProducts: number;
  taxRate: number;
}

export type UsersFixture = Record<
  'standard' | 'lockedOut' | 'wrongPassword' | 'unknownUser' | 'problem' | 'error' | 'visual',
  User
>;

export interface MessagesFixture {
  login: Record<'lockedOut' | 'invalidCredentials' | 'usernameRequired' | 'passwordRequired', string>;
  checkout: Record<'firstNameRequired' | 'lastNameRequired' | 'postalCodeRequired' | 'orderComplete', string>;
}
