import { describe, it, expect } from 'vitest'
import { captureOverlays, joinPhotos, photoPathFor } from '@/stores/hopUtility/conductionLibraryUtility.js'

const capture = (key, photoId) => ({ key, payload: { kind: 'CAPTURE', photoId } })

describe('conductionLibraryUtility', () => {
  it('keeps only CAPTURE records', () => {
    const list = [capture('conduction/radia/1', 'radia-1'), { key: 'conduction/radia/2', payload: { kind: 'GRID_REVISION' } }, null]
    expect(captureOverlays(list).map((o) => o.key)).toEqual(['conduction/radia/1'])
  })

  it('joins photos to overlays on photoId and flags orphans', () => {
    const overlays = [capture('conduction/radia/1', 'radia-1')]
    const photos = [{ path: 'photos/radia-1.jpg', bytes: 10 }, { path: 'photos/test-photo.jpg', bytes: 5 }]
    const rows = joinPhotos(overlays, photos)
    expect(rows[0]).toEqual({ path: 'photos/radia-1.jpg', bytes: 10, overlayKey: 'conduction/radia/1', hasOverlay: true })
    expect(rows[1]).toEqual({ path: 'photos/test-photo.jpg', bytes: 5, overlayKey: null, hasOverlay: false })
  })

  it('builds the photo path from photoId', () => {
    expect(photoPathFor('radia-1794848268623')).toBe('photos/radia-1794848268623.jpg')
  })

  it('returns empty lists for missing input', () => {
    expect(joinPhotos()).toEqual([])
    expect(captureOverlays()).toEqual([])
  })
})
