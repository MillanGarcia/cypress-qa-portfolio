import { COUNTRY_BY_CODE_QUERY } from '../../graphql/countries';

// Negative GraphQL tests. Errors are reported in an "errors" array.
// The HTTP status depends on where the request fails (observed on this API):
// - the query parses but asks for a field that does not exist -> 200 + errors (validation)
// - a required variable is missing, or the body is not valid GraphQL -> 400 + errors
describe('GraphQL - Countries API errors', () => {
  it('rejects a query for a field that is not in the schema', () => {
    cy.graphql('{ country(code: "ES") { name population } }').then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body).not.to.have.property('data');
      expect(body.errors).to.have.length(1);
      expect(body.errors![0].message).to.include('Cannot query field "population" on type "Country"');
      expect(body.errors![0].extensions).to.have.property('code', 'GRAPHQL_VALIDATION_FAILED');
    });
  });

  it('rejects a query when a required variable is missing', () => {
    cy.graphql(COUNTRY_BY_CODE_QUERY /* no variables */).then(({ status, body }) => {
      expect(status).to.eq(400);
      expect(body.errors![0].message).to.include('Variable "$code" of required type "ID!" was not provided');
    });
  });

  it('rejects a malformed query (syntax error)', () => {
    cy.graphql('{ countries { name ').then(({ status, body }) => {
      expect(status).to.eq(400);
      expect(body.errors).to.be.an('array').and.not.be.empty;
      expect(body).not.to.have.property('data');
    });
  });
});
