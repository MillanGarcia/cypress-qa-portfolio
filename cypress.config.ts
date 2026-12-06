import { defineConfig } from 'cypress';
import { plugin as cypressGrepPlugin } from '@cypress/grep/plugin';
import mochawesomePlugin from 'cypress-mochawesome-reporter/plugin';
import { environments } from './cypress/config/environments';

export default defineConfig({
  // HTML report (Mochawesome): one self-contained file in cypress/reports/html/index.html
  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    reportPageTitle: 'Cypress QA Portfolio - Test Report',
    charts: true,
    embeddedScreenshots: true, // screenshots of failed tests are shown inside the report
    inlineAssets: true, // CSS/JS inside the HTML, so the report is a single file you can share
    saveAllAttempts: false,
  },
  e2e: {
    specPattern: 'cypress/e2e/**/*.cy.ts',
    supportFile: 'cypress/support/e2e.ts',
    viewportWidth: 1280,
    viewportHeight: 800,
    defaultCommandTimeout: 8000,
    // Retry flaky tests only in CI (cypress run); never hide failures while developing locally
    retries: { runMode: 1, openMode: 0 },
    video: false,
    screenshotOnRunFailure: true,

    // Runs in Node before the tests start: this is where plugins and the environment are set up
    setupNodeEvents(on, config) {
      mochawesomePlugin(on);

      // Pick the environment: npx cypress run --expose environment=staging (default: demo)
      const name: string = config.expose.environment || 'demo';
      const selected = environments[name];
      if (!selected) {
        throw new Error(`Unknown environment "${name}". Valid values: ${Object.keys(environments).join(', ')}`);
      }
      config.baseUrl = selected.baseUrl;
      config.expose.apiUrl = selected.apiUrl;
      config.expose.graphqlUrl = selected.graphqlUrl;
      config.expose.environment = name;
      console.log(
        `Running tests against the "${name}" environment: ${selected.baseUrl} | ${selected.apiUrl} | ${selected.graphqlUrl}`
      );

      // Tag filtering: npx cypress run --expose grepTags=@smoke
      cypressGrepPlugin(config);
      return config;
    },
  },
  // Public (non-secret) values, read in tests with Cypress.expose('...').
  expose: {
    environment: 'demo',
    // Only load spec files that contain matching tests and hide the filtered-out ones
    grepFilterSpecs: true,
    grepOmitFiltered: true,
  },
  // Sensitive values, read in tests with cy.env(['apiUsername', 'apiPassword']).
  // Override with environment variables: CYPRESS_apiUsername=... CYPRESS_apiPassword=...
  // These are the public demo credentials documented by Restful Booker, not a real secret.
  env: {
    apiUsername: 'admin',
    apiPassword: 'password123',
  },
});
