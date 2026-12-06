/**
 * URLs of every environment the suite can run against.
 * Select one with:  npx cypress run --expose environment=<name>
 *
 * In a real company each entry would point to a different deployment of the same app
 * (dev -> staging -> production). Sauce Demo and Restful Booker are public demos that only
 * have one deployment, so "demo" is the only entry that is actually reachable.
 * "local" is an example: Restful Booker running on your machine, e.g. in Docker on port 3001.
 */
module.exports = {
  demo: {
    baseUrl: 'https://www.saucedemo.com',
    apiUrl: 'https://restful-booker.herokuapp.com',
  },
  local: {
    baseUrl: 'https://www.saucedemo.com',
    apiUrl: 'http://localhost:3001',
  },
};
