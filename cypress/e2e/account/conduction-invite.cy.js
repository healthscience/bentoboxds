describe('Conduction instruments tab', () => {
  before(() => {
    cy.task('startServer')
    cy.wait(3000)
  })

  it('generates an invite, shows it in the table, and supports edit and delete', () => {
    cy.setupGenesis()
    cy.get('#self-auth-connect').click()
    cy.wait(1000)
    cy.get('#conduction-tab').click()
    cy.get('#conduction-lists').should('be.visible')

    cy.get('#conduction-instrument-name').type('radia')
    cy.get('#conduction-generate-button').should('not.be.disabled').click()
    cy.get('#conduction-table').should('be.visible')
    cy.get('#conduction-table tbody tr.conduction-row').should('have.length', 1)
    cy.get('#conduction-table tbody tr.conduction-row').first().find('td').eq(1).should('contain', 'awaiting instrument')
    cy.get('#conduction-invite-address').invoke('text').should('match', /^hop-conduction:/)

    cy.get('.menu-trigger').first().click()
    cy.contains('.menu button', 'Edit').click()
    cy.get('.conduction-edit input').clear().type('radia-lab')
    cy.contains('.conduction-edit button', 'Save').click()
    cy.get('#conduction-table tbody tr.conduction-row').first().should('contain', 'radia-lab')

    cy.get('.menu-trigger').first().click()
    cy.contains('.menu button', 'Delete').click()
    cy.get('#conduction-table').should('not.exist')
    // cy.contains('No conduction instruments yet.').should('be.visible')
  })

  after(() => {
    cy.task('stopServer')
  })
})
