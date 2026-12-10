export const photoPathFor = (photoId) => `photos/${photoId}.jpg`

export const captureOverlays = (overlays = []) => {
  return overlays.filter((o) => o && o.payload && o.payload.kind === 'CAPTURE')
}

export const joinPhotos = (overlays = [], photos = []) => {
  const overlayByPath = new Map()
  for (const o of captureOverlays(overlays)) {
    if (o.payload.photoId) overlayByPath.set(photoPathFor(o.payload.photoId), o.key)
  }
  return photos.map((p) => ({
    path: p.path,
    bytes: p.bytes ?? null,
    overlayKey: overlayByPath.get(p.path) || null,
    hasOverlay: overlayByPath.has(p.path)
  }))
}
