// cypress-mochawesome-reporter ships types for its commands but not for its Node plugin.
declare module 'cypress-mochawesome-reporter/plugin' {
  const mochawesomePlugin: (on: Cypress.PluginEvents) => void;
  export default mochawesomePlugin;
}
