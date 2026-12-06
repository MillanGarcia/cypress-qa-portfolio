/**
 * URLs of every environment the suite can run against.
 * Select one with:  npx cypress run --expose environment=<name>
 *
 * In a real company each entry would point to a different deployment of the same app
 * (dev -> staging -> production). Sauce Demo, Restful Booker and the Countries GraphQL API
 * are public demos that only have one deployment, so "demo" is the only entry that is
 * actually reachable. "local" is an example: Restful Booker running on your machine,
 * e.g. in Docker on port 3001.
 */
export interface Environment {
  /** Web app under test (UI specs) */
  baseUrl: string;
  /** REST API under test (Restful Booker) */
  apiUrl: string;
  /** GraphQL API under test (Countries API) */
  graphqlUrl: string;
  /** Demo orders API backed by PostgreSQL (services/orders-api), used by the database specs */
  ordersApiUrl: string;
}

export const environments: Record<string, Environment> = {
  demo: {
    baseUrl: 'https://www.saucedemo.com',
    apiUrl: 'https://restful-booker.herokuapp.com',
    graphqlUrl: 'https://countries.trevorblades.com/graphql',
    ordersApiUrl: 'http://localhost:3000',
  },
  local: {
    baseUrl: 'https://www.saucedemo.com',
    apiUrl: 'http://localhost:3001',
    graphqlUrl: 'https://countries.trevorblades.com/graphql',
    ordersApiUrl: 'http://localhost:3000',
  },
};
