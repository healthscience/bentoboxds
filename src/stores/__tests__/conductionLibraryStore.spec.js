import { beforeEach, describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const mocks = vi.hoisted(() => ({ sendMessageHOP: vi.fn(), removeWarmPeerByKey: vi.fn() }))

vi.mock('@/stores/accountStore.js', () => ({
  accountStore: () => ({ sendMessageHOP: mocks.sendMessageHOP, removeWarmPeerByKey: mocks.removeWarmPeerByKey })
}))

import { conductionStore } from '@/stores/conductionStore.js'

const CID = 'd'.repeat(64)

describe('conductionStore library', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    mocks.sendMessageHOP.mockClear()
  })

  it('requests the list and stores the reply by conductID', () => {
    const store = conductionStore()
    store.requestLibrary(CID)
    expect(mocks.sendMessageHOP).toHaveBeenCalledWith(expect.objectContaining({ type: 'library', action: 'conduction', reftype: 'list' }))
    expect(store.libraryStatus[CID]).toBe('loading')

    store.processLibraryReply({
      type: 'library',
      action: 'conduction',
      reftype: 'list',
      task: 'list-complete',
      data: { conductID: CID, overlays: [{ key: 'conduction/radia/1', payload: { kind: 'CAPTURE' } }], photos: [{ path: 'photos/a.jpg', bytes: 3 }] }
    })
    expect(store.libraryStatus[CID]).toBe('ready')
    expect(store.library[CID].overlays).toHaveLength(1)
    expect(store.library[CID].photos[0].path).toBe('photos/a.jpg')
  })

  it('caches a photo reply as a data url keyed by conductID and path', () => {
    const store = conductionStore()
    store.processLibraryReply({
      action: 'conduction',
      task: 'photo-complete',
      data: { conductID: CID, path: 'photos/a.jpg', mime: 'image/jpeg', base64: 'QUI=' }
    })
    expect(store.photoCache[CID + '|photos/a.jpg']).toBe('data:image/jpeg;base64,QUI=')
  })

  it('records an error reply', () => {
    const store = conductionStore()
    store.processLibraryReply({ action: 'conduction', task: 'error', data: { message: 'Unknown conductID' } })
    expect(store.libraryError).toBe('Unknown conductID')
  })

  it('creates a listable instrument from data-synced alone', () => {
    const store = conductionStore()
    store.processReply({
      type: 'conduction',
      action: 'data-synced',
      data: { codename: 'cn1', conductID: CID, instrument: 'radia', count: 11, photoCount: 8, bytes: 719637, sinkLedgerKey: '11'.repeat(32), sinkDriveKey: '22'.repeat(32), syncedAt: 1 }
    })
    const rows = store.rows.filter((r) => r.conductID)
    expect(rows).toHaveLength(1)
    expect(rows[0].conductID).toBe(CID)
    expect(rows[0].syncedCount).toBe(11)
  })

  it('ignores replies for other actions', () => {
    const store = conductionStore()
    store.processLibraryReply({ action: 'cues', task: 'list-complete', data: { conductID: CID } })
    expect(store.library[CID]).toBeUndefined()
  })
})
