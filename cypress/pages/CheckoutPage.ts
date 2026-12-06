import type { Customer } from '../support/types';

type LabelElement = () => Cypress.Chainable<JQuery<HTMLElement>>;

/**
 * Page Object for the three checkout steps:
 * 1) customer information, 2) overview, 3) order complete.
 */
class CheckoutPage {
  readonly elements = {
    firstNameInput: () => cy.getByTestId('firstName'),
    lastNameInput: () => cy.getByTestId('lastName'),
    postalCodeInput: () => cy.getByTestId('postalCode'),
    continueButton: () => cy.getByTestId('continue'),
    errorMessage: () => cy.getByTestId('error'),
    subtotalLabel: () => cy.getByTestId('subtotal-label'),
    taxLabel: () => cy.getByTestId('tax-label'),
    totalLabel: () => cy.getByTestId('total-label'),
    finishButton: () => cy.getByTestId('finish'),
    completeHeader: () => cy.getByTestId('complete-header'),
  };

  // Empty values are skipped so tests can leave a required field blank
  fillCustomerInfo({ firstName, lastName, postalCode }: Customer): void {
    if (firstName) this.elements.firstNameInput().type(firstName);
    if (lastName) this.elements.lastNameInput().type(lastName);
    if (postalCode) this.elements.postalCodeInput().type(postalCode);
  }

  continue(): void {
    this.elements.continueButton().click();
  }

  finish(): void {
    this.elements.finishButton().click();
  }

  assertErrorMessage(message: string): void {
    this.elements.errorMessage().should('be.visible').and('have.text', message);
  }

  // Reads a label like "Item total: $39.98" and yields the number 39.98
  getAmount(labelElement: LabelElement): Cypress.Chainable<number> {
    return labelElement()
      .invoke('text')
      .then((text) => parseFloat(text.split('$')[1]));
  }
}

export default new CheckoutPage();
