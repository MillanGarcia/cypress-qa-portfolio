import messages from '../fixtures/messages.json';

/**
 * Decision table for checkout step one (three required fields).
 * 3 boolean conditions -> 2^3 = 8 combinations. The form validates the fields
 * top to bottom and shows only the first error (confirmed by exploratory testing),
 * so the outcome depends on the FIRST empty field.
 *
 * | First name | Last name | Postal code | Outcome                         |
 * |------------|-----------|-------------|---------------------------------|
 * | -          | -         | -           | "First Name is required"        |  (4 combinations)
 * | filled     | -         | -           | "Last Name is required"         |  (2 combinations)
 * | filled     | filled    | -           | "Postal Code is required"       |
 * | filled     | filled    | filled      | continues to the overview page  |  (covered by the end-to-end test)
 *
 * All 7 invalid combinations are tested, not just one per rule, because a bug in the
 * validation order would only show up in some of them.
 */
export interface CheckoutValidationCase {
  firstName: string;
  lastName: string;
  postalCode: string;
  expectedError: string;
}

const m = messages.checkout;
const FIRST = 'Ada';
const LAST = 'Lovelace';
const ZIP = '28001';

export const checkoutDecisionTable: CheckoutValidationCase[] = [
  { firstName: '', lastName: '', postalCode: '', expectedError: m.firstNameRequired },
  { firstName: '', lastName: LAST, postalCode: '', expectedError: m.firstNameRequired },
  { firstName: '', lastName: '', postalCode: ZIP, expectedError: m.firstNameRequired },
  { firstName: '', lastName: LAST, postalCode: ZIP, expectedError: m.firstNameRequired },
  { firstName: FIRST, lastName: '', postalCode: '', expectedError: m.lastNameRequired },
  { firstName: FIRST, lastName: '', postalCode: ZIP, expectedError: m.lastNameRequired },
  { firstName: FIRST, lastName: LAST, postalCode: '', expectedError: m.postalCodeRequired },
];
