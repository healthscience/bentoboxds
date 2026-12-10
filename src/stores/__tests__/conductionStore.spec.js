import { beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mocks = vi.hoisted(() => ({ sendMessageHOP: vi.fn(), removeWarmPeerByKey: vi.fn() }))

vi.mock('@/stores/accountStore.js', () => ({
  accountStore: () => ({ sendMessageHOP: mocks.sendMessageHOP, removeWarmPeerByKey: mocks.removeWarmPeerByKey })
}))

import { conductionStore } from '@/stores/conductionStore.js'

const KEY = 'c'.repeat(64)

describe('conductionStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    mocks.sendMessageHOP.mockClear()
    mocks.removeWarmPeerByKey.mockClear()
  })

  it('shares a conduction invite as a HOP codename with the node public key', async () => {
    const store = conductionStore()
    const invite = await store.createInvite('radia', 'acct-1', KEY)
    expect(invite.hopPublicKey).toBe(KEY)
    expect(mocks.sendMessageHOP).toHaveBeenCalledWith(expect.objectContaining({
      task: 'peer-share-codename',
      data: {
        name: 'radia',
        publickey: KEY,
        codename: invite.codename,
        role: 'instrument',
        instrument: 'radia',
        protocol: 'conduction/medulla/v1'
      }
    }))
  })

  it('refuses to create an invite without a HOP public key', async () => {
    const store = conductionStore()
    await expect(store.createInvite('radia', 'acct-1')).rejects.toThrow('HOP public key')
    expect(mocks.sendMessageHOP).not.toHaveBeenCalled()
  })

  it('merges invite and HOP connection state by codename', async () => {
    const store = conductionStore()
    const invite = await store.createInvite('radia', 'acct-1', KEY)
    const codename = invite.codename
    const conductID = 'd'.repeat(64)
    const contractKey = 'ab'.repeat(32)

    store.processReply({ type: 'conduction', action: 'invite-staged', data: { codename } })
    expect(store.rows[0].status).toBe('awaiting')

    store.processReply({
      type: 'conduction',
      action: 'instrument-saved',
      data: {
        key: contractKey,
        value: {
          concept: {
            name: 'radia',
            codename,
            role: 'instrument',
            conductID,
            instrumentPublickey: conductID,
            instrument: 'radia',
            protocol: 'conduction/medulla/v1',
            topic: 'ef'.repeat(32),
            live: false
          }
        }
      }
    })
    expect(store.rows[0]).toMatchObject({
      status: 'offline',
      contractKey,
      conductID,
      live: false
    })
    expect(mocks.removeWarmPeerByKey).toHaveBeenCalledWith(contractKey)

    store.processReply({
      type: 'conduction',
      action: 'instrument-live',
      data: { codename, conductID, topic: 'ef'.repeat(32), live: true }
    })
    expect(store.rows[0]).toMatchObject({ status: 'live', live: true })

    store.processReply({
      type: 'conduction',
      action: 'instrument-offline',
      data: { codename, conductID, live: false }
    })
    expect(store.rows[0]).toMatchObject({ status: 'offline', live: false })

    store.processReply({
      type: 'conduction',
      action: 'data-synced',
      data: {
        codename,
        conductID,
        count: 4,
        photoCount: 2,
        bytes: 1234,
        sinkLedgerKey: '31'.repeat(32),
        sinkDriveKey: '32'.repeat(32),
        syncedAt: 1700000000000
      }
    })
    expect(store.rows[0]).toMatchObject({
      syncStatus: 'synced',
      syncedCount: 4,
      photoCount: 2,
      volume: 1234,
      lastSyncAt: 1700000000000
    })

    store.processReply({
      type: 'conduction',
      action: 'data-sync-failed',
      data: { codename, message: 'disk full' }
    })
    expect(store.rows[0]).toMatchObject({ syncStatus: 'error', syncError: 'disk full' })
  })

  it('rewrites history into instrument connections and ignores warm peers', async () => {
    const store = conductionStore()
    const codename = '12'.repeat(32)
    store.applyHistory([
      { key: 'ab'.repeat(32), value: { concept: { codename, role: 'instrument', name: 'radia' } } },
      { key: 'cd'.repeat(32), value: { concept: { codename: 'warm', role: 'warm', name: 'warm' } } }
    ])
    expect(Object.keys(store.connections)).toEqual([codename])
    expect(store.rows[0]).toMatchObject({ codename, status: 'offline' })
  })

  it('revokes the local invite and sends the saved contract key to HOP', async () => {
    const store = conductionStore()
    const invite = await store.createInvite('radia', 'acct-1', KEY)
    const codename = invite.codename
    store.processReply({
      type: 'conduction',
      action: 'instrument-saved',
      data: {
        key: 'ab'.repeat(32),
        value: { concept: { codename, name: 'radia', role: 'instrument', live: false } }
      }
    })
    store.removeInvite(codename)
    expect(store.rows).toEqual([])
    expect(mocks.sendMessageHOP).toHaveBeenLastCalledWith(expect.objectContaining({
      task: 'conduction-remove-invite',
      data: { codename, key: 'ab'.repeat(32) }
    }))
  })
})
