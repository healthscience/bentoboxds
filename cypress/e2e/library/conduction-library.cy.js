describe('Library conduction category', () => {
  before(() => {
    cy.task('startServer')
    cy.wait(3000)
  })

  it('shows an empty conduction list and is hidden in the public scope', () => {
    cy.setupGenesis()
    cy.get('#self-auth-connect').click()
    cy.wait(1000)

    // Open the network library
    cy.contains('.tool-type', '@library').click()

    // Public scope must not show the conduction category
    cy.contains('.scope-btn', 'Public').click()
    cy.contains('.category-nav button', 'Conduction').should('not.exist')

    // Private scope shows it, with no instruments coupled in this environment
    cy.contains('.scope-btn', 'Private').click()
    cy.contains('.category-nav button', 'Conduction').click()
    cy.contains('No conduction instruments coupled yet.').should('be.visible')
  })

  after(() => {
    cy.task('stopServer')
  })
})
