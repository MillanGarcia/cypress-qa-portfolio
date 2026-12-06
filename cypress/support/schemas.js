/**
 * Lightweight schema check without external libraries.
 * A schema maps each field to its expected JavaScript type, or to a nested schema.
 * It verifies that every expected field exists and has the right type.
 */
function assertSchema(body, schema, path = 'body') {
  Object.entries(schema).forEach(([field, expected]) => {
    const fieldPath = `${path}.${field}`;
    expect(body, fieldPath).to.have.property(field);

    if (typeof expected === 'object') {
      assertSchema(body[field], expected, fieldPath);
    } else {
      expect(body[field], `${fieldPath} type`).to.be.a(expected);
    }
  });
}

// Shape of a booking returned by GET /booking/:id
const bookingSchema = {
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

module.exports = { assertSchema, bookingSchema };
