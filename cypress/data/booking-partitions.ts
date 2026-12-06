import type { Booking } from '../support/types';

/**
 * Equivalence partitions and boundary values for POST /booking (Restful Booker).
 *
 * Input: bookingdates (checkin, checkout) and totalprice.
 *
 * | Partition / boundary                     | Example                     | Expected by a sound API | Actual (Restful Booker) |
 * |------------------------------------------|-----------------------------|-------------------------|-------------------------|
 * | Valid: checkout after checkin            | 2030-06-01 -> 2030-06-05    | 200, stored as sent     | 200, stored as sent     |
 * | Boundary: shortest stay (1 night)        | 2030-06-01 -> 2030-06-02    | 200, stored as sent     | 200, stored as sent     |
 * | Boundary: leap day is a valid date       | 2028-02-29 -> 2028-03-01    | 200, stored as sent     | 200, stored as sent     |
 * | Boundary: price 0 (lowest valid price)   | totalprice 0                | 200, stored as sent     | 200, stored as sent     |
 * | Invalid: checkout before checkin         | 2030-06-05 -> 2030-06-01    | 400                     | 200, stored (defect)    |
 * | Invalid: impossible calendar date        | 2030-13-45                  | 400                     | 200, "0NaN-aN-aN"       |
 * | Invalid: not a date                      | "not-a-date"                | 400                     | 200, "0NaN-aN-aN"       |
 * | Invalid: negative price                  | totalprice -1               | 400                     | 200, stored (defect)    |
 * | Invalid: price is not a number           | totalprice "abc"            | 400                     | 200, stored as null     |
 *
 * The invalid rows assert what the API really does today and are labelled as known
 * defects: in a real project each one would be a bug report, and the test would be
 * updated to expect 400 once it is fixed.
 */
const base: Booking = {
  firstname: 'Partition',
  lastname: 'Test',
  totalprice: 100,
  depositpaid: true,
  bookingdates: { checkin: '2030-06-01', checkout: '2030-06-05' },
};

export interface BookingPartitionCase {
  name: string;
  /** Field overrides applied to the base booking. Loosely typed on purpose: invalid types are part of the test. */
  overrides: Record<string, unknown>;
  /** Expected values stored by the API (only the fields that matter for this case) */
  expectedStored: Partial<Record<'checkin' | 'checkout' | 'totalprice', unknown>>;
  knownDefect?: boolean;
}

export const baseBooking = base;

export const bookingPartitions: BookingPartitionCase[] = [
  { name: 'valid stay: checkout after checkin', overrides: {},
    expectedStored: { checkin: '2030-06-01', checkout: '2030-06-05' } },
  { name: 'boundary: shortest stay of one night', overrides: { bookingdates: { checkin: '2030-06-01', checkout: '2030-06-02' } },
    expectedStored: { checkin: '2030-06-01', checkout: '2030-06-02' } },
  { name: 'boundary: leap day 29 February', overrides: { bookingdates: { checkin: '2028-02-29', checkout: '2028-03-01' } },
    expectedStored: { checkin: '2028-02-29', checkout: '2028-03-01' } },
  { name: 'boundary: total price 0', overrides: { totalprice: 0 },
    expectedStored: { totalprice: 0 } },

  { name: 'checkout before checkin is accepted', knownDefect: true,
    overrides: { bookingdates: { checkin: '2030-06-05', checkout: '2030-06-01' } },
    expectedStored: { checkin: '2030-06-05', checkout: '2030-06-01' } },
  { name: 'impossible calendar date is accepted and stored corrupted', knownDefect: true,
    overrides: { bookingdates: { checkin: '2030-13-45', checkout: '2030-06-05' } },
    expectedStored: { checkin: '0NaN-aN-aN' } },
  { name: 'text that is not a date is accepted and stored corrupted', knownDefect: true,
    overrides: { bookingdates: { checkin: 'not-a-date', checkout: '2030-06-05' } },
    expectedStored: { checkin: '0NaN-aN-aN' } },
  { name: 'negative total price is accepted', knownDefect: true, overrides: { totalprice: -1 },
    expectedStored: { totalprice: -1 } },
  { name: 'non-numeric total price is accepted and stored as null', knownDefect: true, overrides: { totalprice: 'abc' },
    expectedStored: { totalprice: null } },
];
