// API tests for POST /auth (Restful Booker). cy.request() calls the API
// directly, without opening any web page.
describe('API - Authentication', () => {
  const authUrl = () => `${Cypress.expose('apiUrl')}/auth`;
  let credentials: { apiUsername: string; apiPassword: string };

  before(() => {
    // Credentials are sensitive, so they are read with cy.env() (see cypress.config.js)
    cy.env<{ apiUsername: string; apiPassword: string }>(['apiUsername', 'apiPassword']).then((values) => (credentials = values));
  });

  it('returns a token for valid credentials', { tags: '@smoke' }, () => {
    cy.request('POST', authUrl(), {
      username: credentials.apiUsername,
      password: credentials.apiPassword,
    }).then((response) => {
      expect(response.status).to.eq(200);
      expect(response.headers['content-type']).to.include('application/json');
      expect(response.body.token).to.be.a('string').and.not.be.empty;
    });
  });

  it('does not return a token for a wrong password', () => {
    cy.request('POST', authUrl(), {
      username: credentials.apiUsername,
      password: 'wrong-password',
    }).then((response) => {
      // Known quirk of this API: it answers 200 instead of 401, so we assert on the body
      expect(response.status).to.eq(200);
      expect(response.body).to.deep.equal({ reason: 'Bad credentials' });
      expect(response.body).not.to.have.property('token');
    });
  });

  it('does not return a token when the body is empty', () => {
    cy.request('POST', authUrl(), {}).then((response) => {
      expect(response.body).to.have.property('reason', 'Bad credentials');
      expect(response.body).not.to.have.property('token');
    });
  });
});
