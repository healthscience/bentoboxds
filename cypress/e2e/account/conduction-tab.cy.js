describe('Account toolbar conduction tab', () => {
  before(() => {
    cy.task('startServer')
    cy.wait(3000)
  })

  it('shows an empty conduction instruments list', () => {
    cy.setupGenesis()
    cy.get('#self-auth-connect').click()
    cy.wait(1000)

    // Open the Conduction tab in the account settings toolbar
    cy.get('#conduction-tab').click()
    cy.get('#conduction-lists').should('be.visible')
    cy.contains('No conduction instruments yet.').should('be.visible')
  })

  after(() => {
    cy.task('stopServer')
  })
})
