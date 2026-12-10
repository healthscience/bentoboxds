import { describe, it, expect } from 'vitest'
import { isInstrumentPeer, isLegacyInstrumentName, warmPeersOnly } from '@/stores/hopUtility/peerRoleUtility.js'

const warm = (name) => ({ key: name, value: { concept: { name, role: 'warm' } } })
const instrument = (name) => ({ key: name, value: { concept: { name, role: 'instrument' } } })
const legacyInstrument = (name) => ({ key: name, value: { concept: { name, protocol: 'conduction/medulla/v1' } } })
const unnamedLegacy = (name) => ({ key: name, value: { concept: { name } } })

describe('peerRoleUtility', () => {
  it('identifies instrument records by role or protocol', () => {
    expect(isInstrumentPeer(instrument('radia'))).toBe(true)
    expect(isInstrumentPeer(legacyInstrument('radia'))).toBe(true)
    expect(isInstrumentPeer(warm('peer'))).toBe(false)
  })

  it('recognises legacy instrument names saved without role metadata', () => {
    expect(isLegacyInstrumentName(unnamedLegacy('radia'))).toBe(true)
    expect(isLegacyInstrumentName(unnamedLegacy('radia 2'))).toBe(true)
    expect(isLegacyInstrumentName(unnamedLegacy('Peer1'))).toBe(false)
  })

  it('filters instruments out of warm peer lists', () => {
    expect(warmPeersOnly([
      warm('Peer1'),
      instrument('radia'),
      legacyInstrument('radia-2'),
      unnamedLegacy('radia 2')
    ])).toEqual([warm('Peer1')])
    expect(warmPeersOnly(null)).toEqual([])
  })
})
