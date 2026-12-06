import {
  CONTINENTS_QUERY,
  CONTINENT_WITH_COUNTRIES_QUERY,
  COUNTRIES_QUERY,
  COUNTRY_BY_CODE_QUERY,
  type Continent,
  type Country,
} from '../../graphql/countries';
import { assertSchema, countrySchema } from '../../support/schemas';

// GraphQL API tests against the public Countries API.
// Every operation is an HTTP POST to one endpoint; the query decides the shape of the data.
// A successful GraphQL response has "data" and no "errors".
describe('GraphQL - Countries API queries', () => {
  it('returns the 7 continents', { tags: '@smoke' }, () => {
    cy.graphql<{ continents: Continent[] }>(CONTINENTS_QUERY).then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body).not.to.have.property('errors');
      const codes = body.data!.continents.map((c) => c.code);
      expect(codes).to.have.members(['AF', 'AN', 'AS', 'EU', 'NA', 'OC', 'SA']);
    });
  });

  it('fetches one country by code using a query variable', { tags: '@smoke' }, () => {
    cy.graphql<{ country: Country }>(COUNTRY_BY_CODE_QUERY, { code: 'ES' }).then(({ status, body }) => {
      expect(status).to.eq(200);
      const country = body.data!.country;
      assertSchema(country, countrySchema, 'country');
      expect(country).to.include({ code: 'ES', name: 'Spain', capital: 'Madrid', currency: 'EUR' });
      expect(country.continent.code).to.eq('EU');
      expect(country.languages.map((l) => l.code)).to.include('es');
    });
  });

  it('returns only countries of the requested continent (filter variable)', () => {
    cy.graphql<{ countries: Country[] }>(COUNTRIES_QUERY, {
      filter: { continent: { eq: 'OC' } },
    }).then(({ body }) => {
      const countries = body.data!.countries;
      expect(countries).to.have.length.greaterThan(0);
      countries.forEach((country) => expect(country.continent.code, country.code).to.eq('OC'));
    });
  });

  // Equivalence partitioning on the "code" filter: valid codes return a country,
  // a code from the invalid partition (ZZ) is silently left out rather than causing an error.
  it('returns only the existing codes when filtering by a list of codes', () => {
    cy.graphql<{ countries: Country[] }>(COUNTRIES_QUERY, {
      filter: { code: { in: ['ES', 'FR', 'ZZ'] } },
    }).then(({ body }) => {
      expect(body).not.to.have.property('errors');
      expect(body.data!.countries.map((c) => c.code)).to.have.members(['ES', 'FR']);
    });
  });

  it('returns null, not an error, for a country code that does not exist', () => {
    cy.graphql<{ country: Country | null }>(COUNTRY_BY_CODE_QUERY, { code: 'XX' }).then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body).not.to.have.property('errors');
      expect(body.data!.country).to.be.null;
    });
  });

  it('every country in the full list matches the Country schema', () => {
    cy.graphql<{ countries: Country[] }>(COUNTRIES_QUERY).then(({ body }) => {
      const countries = body.data!.countries;
      expect(countries).to.have.length.greaterThan(200);
      countries.forEach((country) => assertSchema(country, countrySchema, `country ${country.code}`));

      // Country codes are ISO 3166-1 alpha-2: two upper-case letters, and unique
      const codes = countries.map((c) => c.code);
      codes.forEach((code) => expect(code).to.match(/^[A-Z]{2}$/));
      expect(new Set(codes).size, 'unique codes').to.eq(codes.length);
    });
  });

  // Consistency check between two ways of asking for the same data:
  // continent -> countries must match countries filtered by continent.
  it('gives the same countries through continent.countries and the continent filter', () => {
    cy.graphql<{ continent: { code: string; countries: { code: string }[] } }>(CONTINENT_WITH_COUNTRIES_QUERY, {
      code: 'EU',
    }).then(({ body: nested }) => {
      cy.graphql<{ countries: Country[] }>(COUNTRIES_QUERY, { filter: { continent: { eq: 'EU' } } }).then(
        ({ body: filtered }) => {
          const fromContinent = nested.data!.continent.countries.map((c) => c.code);
          const fromFilter = filtered.data!.countries.map((c) => c.code);
          expect(fromContinent).to.have.members(fromFilter);
        }
      );
    });
  });
});
