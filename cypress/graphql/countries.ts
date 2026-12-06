// GraphQL operations and result types for the public Countries API
// (https://countries.trevorblades.com/graphql). Keeping the operations here means
// the specs read like test cases and the queries can be reused.

export interface Continent {
  code: string;
  name: string;
}

export interface Language {
  code: string;
  name: string;
}

export interface Country {
  code: string;
  name: string;
  capital: string | null;
  currency: string | null;
  emoji: string;
  continent: Continent;
  languages: Language[];
}

export const CONTINENTS_QUERY = /* GraphQL */ `
  query Continents {
    continents {
      code
      name
    }
  }
`;

export const COUNTRY_BY_CODE_QUERY = /* GraphQL */ `
  query CountryByCode($code: ID!) {
    country(code: $code) {
      code
      name
      capital
      currency
      emoji
      continent {
        code
        name
      }
      languages {
        code
        name
      }
    }
  }
`;

export const COUNTRIES_QUERY = /* GraphQL */ `
  query Countries($filter: CountryFilterInput) {
    countries(filter: $filter) {
      code
      name
      capital
      currency
      emoji
      continent {
        code
        name
      }
      languages {
        code
        name
      }
    }
  }
`;

export const CONTINENT_WITH_COUNTRIES_QUERY = /* GraphQL */ `
  query ContinentWithCountries($code: ID!) {
    continent(code: $code) {
      code
      countries {
        code
      }
    }
  }
`;

/** Introspection: asks the server to describe one type of its own schema */
export const TYPE_INTROSPECTION_QUERY = /* GraphQL */ `
  query DescribeType($name: String!) {
    __type(name: $name) {
      name
      kind
      fields {
        name
        type {
          kind
          name
          ofType {
            kind
            name
          }
        }
      }
    }
  }
`;

export interface IntrospectedField {
  name: string;
  type: { kind: string; name: string | null; ofType: { kind: string; name: string | null } | null };
}
