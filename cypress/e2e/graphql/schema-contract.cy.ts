import { TYPE_INTROSPECTION_QUERY, type IntrospectedField } from '../../graphql/countries';

// Contract test: introspection asks the server to describe its own schema.
// If a field the clients rely on is removed, renamed or becomes nullable,
// this test fails before any consumer breaks.
describe('GraphQL - Country type contract (introspection)', () => {
  // Expected type of each field: "ID!" means non-null ID, "String" means nullable String
  const expectedFields: Record<string, string> = {
    code: 'ID!',
    name: 'String!',
    capital: 'String',
    currency: 'String',
    emoji: 'String!',
    continent: 'Continent!',
  };

  // Turns the nested introspection type into the usual GraphQL notation (e.g. "String!")
  const typeName = ({ type }: IntrospectedField): string =>
    type.kind === 'NON_NULL' ? `${type.ofType!.name}!` : String(type.name);

  it('exposes the Country fields with the expected types and nullability', () => {
    cy.graphql<{ __type: { name: string; kind: string; fields: IntrospectedField[] } }>(TYPE_INTROSPECTION_QUERY, {
      name: 'Country',
    }).then(({ body }) => {
      const type = body.data!.__type;
      expect(type.kind).to.eq('OBJECT');

      const actual = Object.fromEntries(type.fields.map((field) => [field.name, typeName(field)]));
      Object.entries(expectedFields).forEach(([field, expected]) => {
        expect(actual, `Country.${field}`).to.have.property(field, expected);
      });
    });
  });
});
