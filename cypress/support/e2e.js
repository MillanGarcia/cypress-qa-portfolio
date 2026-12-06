// Loaded automatically before every spec file (see supportFile in cypress.config.js)
import './commands';

// Adds screenshots and test details to the HTML report
import 'cypress-mochawesome-reporter/register';

// Enables filtering tests by tag or title, e.g. --expose grepTags=@smoke
import { register as registerCypressGrep } from '@cypress/grep';
registerCypressGrep();
