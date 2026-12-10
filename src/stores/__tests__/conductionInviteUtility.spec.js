import { describe, it, expect } from 'vitest'
import {
  buildConductionInvite,
  encodeConductionInvite,
  decodeConductionInvite,
  isInviteExpired,
  CONDUCTION_INVITE_PREFIX,
  CONDUCTION_INVITE_TTL_MS
} from '@/stores/hopUtility/conductionInviteUtility.js'

const HOP_KEY = 'b'.repeat(64)

describe('conductionInviteUtility', () => {
  it('builds an invite with a random codename and 24h expiry', async () => {
    const now = 1700000000000
    const a = await buildConductionInvite({ name: ' radia ', accountId: 'acct-1', hopPublicKey: HOP_KEY.toUpperCase(), now })
    const b = await buildConductionInvite({ name: 'radia', accountId: 'acct-1', now })
    expect(a.name).toBe('radia')
    expect(a.accountId).toBe('acct-1')
    expect(a.hopPublicKey).toBe(HOP_KEY)
    expect(a.v).toBe(1)
    expect(a.type).toBe('conduction-invite')
    expect(a.expiresAt - a.createdAt).toBe(CONDUCTION_INVITE_TTL_MS)
    expect(a.codename).toMatch(/^[0-9a-f]{64}$/)
    expect(a.codename).not.toBe(b.codename)
    expect(b.hopPublicKey).toBeUndefined()
  })

  it('round-trips an invite through the hop-conduction address', async () => {
    const invite = await buildConductionInvite({ name: 'radia', accountId: 'acct-1', hopPublicKey: HOP_KEY })
    const address = encodeConductionInvite(invite)
    expect(address.startsWith(CONDUCTION_INVITE_PREFIX)).toBe(true)
    expect(decodeConductionInvite(address)).toEqual(invite)
  })

  it('rejects malformed HOP public keys', async () => {
    await expect(buildConductionInvite({ name: 'radia', accountId: 'acct-1', hopPublicKey: 'short' })).rejects.toThrow('64 hex')
  })

  it('rejects the wrong prefix, malformed payloads and unsupported versions', async () => {
    expect(() => decodeConductionInvite('hop:abcdef')).toThrow('Not a conduction invite')
    expect(() => decodeConductionInvite('hop-conduction:%%%')).toThrow()
    const bad = encodeConductionInvite({ v: 2, type: 'conduction-invite', codename: 'x' })
    expect(() => decodeConductionInvite(bad)).toThrow('Unsupported conduction invite')
  })

  it('reports expiry against the stored expiresAt', () => {
    const invite = { expiresAt: 1000 }
    expect(isInviteExpired(invite, 999)).toBe(false)
    expect(isInviteExpired(invite, 1000)).toBe(true)
  })
})
