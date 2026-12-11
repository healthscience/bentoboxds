describe('Lifestrap E2E Tests', () => {
  beforeEach(() => {
    cy.task('startEmptyServer').should('eq', 'happy')
    cy.login()
  })

  afterEach(() => {
    cy.task('stopEmptyServer')
  })

  it('opens a new lifestrap story after the first story persisted', () => {
    cy.get('.toggle-life-tools-button').click()
    cy.contains('.accordion-header', 'Life-straps').click({ waitForAnimations: false })
    cy.get('.life-strap-node', { timeout: 20000 }).should('have.length.at.least', 1)

    cy.contains('button', 'New LifeStrap Story').click()
    cy.get('.right-panel-container').invoke('width').should('be.gt', 300)
    cy.get('#life-dialogue').should('be.visible')
    cy.get('#spacechat').should('contain', 'lifestrap')
  })

  it('verifies lifestrap display logic from Lifetools menu', () => {
    // 1. Open LifeTools menu
    cy.get('.toggle-life-tools-button').click()
    
    // 2. Life-straps section should be collapsed by default or at least we can toggle it
    cy.contains('.accordion-header', 'Life-straps').should('be.visible')
    
    // 3. Expand and verify content
    cy.contains('.accordion-header', 'Life-straps').click({ waitForAnimations: false })
    cy.get('.accordion-content').should('be.visible')
    cy.get('.life-strap-node', { timeout: 20000 }).should('have.length.at.least', 1)
    cy.contains('button', 'New LifeStrap Story').should('be.visible')

    cy.contains('.accordion-header', 'Life-straps').click({ waitForAnimations: false })
    cy.get('.accordion-content').should('not.exist')
  })
})
