describe('Lifestrap Lens Data Flow', () => {
  beforeEach(() => {
    cy.task('startEmptyServer').should('eq', 'happy')
    cy.login()
  })

  afterEach(() => {
    cy.task('stopEmptyServer')
  })

  it('verifies persisted lifestrap data is rendered in the lens', () => {
    cy.get('.toggle-life-tools-button').click()
    cy.contains('.accordion-header', 'Life-straps').click({ waitForAnimations: false })
    cy.get('.life-strap-node', { timeout: 20000 }).should('have.length.at.least', 1)
    cy.contains('button', 'New LifeStrap Story').click()

    const story = 'I swim for longevity and want to maintain a 400IM at age 65.'
    cy.get('#askinput', { timeout: 20000 }).should('be.visible').type(`${story}{enter}`)

    cy.get('.bottom-panel', { timeout: 20000 }).should('be.visible')
    cy.get('.besearch-lens-grid').should('be.visible')
    cy.contains('h3', 'Sieve Columns').should('be.visible')
    cy.get('.lens-box.capacity').should('be.visible')
    cy.get('.lens-box.capacity .variable-tag', { timeout: 20000 }).should('have.length.at.least', 1)
    cy.get('.lens-box.context').should('be.visible')
    cy.get('.lens-box.context .variable-tag', { timeout: 20000 }).should('have.length.at.least', 1)
  })
})
