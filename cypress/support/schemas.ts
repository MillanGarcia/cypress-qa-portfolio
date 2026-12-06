/**
 * Lightweight schema check without external libraries.
 * A schema maps each field to its expected JavaScript type, or to a nested schema.
 * It verifies that every expected field exists and has the right type.
 * Optional fields can be described as e.g. 'string|null'.
 */
export type FieldType = 'string' | 'number' | 'boolean' | 'array' | 'string|null';
export interface Schema {
  [field: string]: FieldType | Schema;
}

export function assertSchema(body: unknown, schema: Schema, path = 'body'): void {
  Object.entries(schema).forEach(([field, expected]) => {
    const fieldPath = `${path}.${field}`;
    expect(body, fieldPath).to.have.property(field);
    const value = (body as Record<string, unknown>)[field];

    if (typeof expected === 'object') {
      assertSchema(value, expected, fieldPath);
    } else if (expected === 'string|null') {
      if (value !== null) expect(value, `${fieldPath} type`).to.be.a('string');
    } else {
      expect(value, `${fieldPath} type`).to.be.a(expected);
    }
  });
}

// Shape of a booking returned by GET /booking/:id (Restful Booker)
export const bookingSchema: Schema = {
  firstname: 'string',
  lastname: 'string',
  totalprice: 'number',
  depositpaid: 'boolean',
  bookingdates: {
    checkin: 'string',
    checkout: 'string',
  },
  additionalneeds: 'string',
};

// Shape of a Country returned by the Countries GraphQL API.
// capital and currency are nullable in the API schema (e.g. Antarctica has neither).
export const countrySchema: Schema = {
  code: 'string',
  name: 'string',
  capital: 'string|null',
  currency: 'string|null',
  emoji: 'string',
  continent: { code: 'string', name: 'string' },
  languages: 'array',
};
