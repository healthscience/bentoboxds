export const peerConcept = (peer) => {
  if (!peer) return {}
  if (peer.value && peer.value.concept) return peer.value.concept
  if (peer.concept) return peer.concept
  if (peer.data && peer.data.value && peer.data.value.concept) return peer.data.value.concept
  if (peer.data && peer.data.concept) return peer.data.concept
  return peer.data || peer
}

export const isInstrumentPeer = (peer) => {
  const concept = peerConcept(peer)
  return concept.role === 'instrument' || concept.protocol === 'conduction/medulla/v1'
}

// Records saved before conductions carried role metadata have no discriminator.
// Match them by the legacy conduction name (e.g. "radia" and "radia 2").
export const isLegacyInstrumentName = (peer) => {
  const concept = peerConcept(peer)
  const name = String(concept.name || '').trim().toLowerCase()
  return /^radia( \d+)?$/.test(name)
}

export const warmPeersOnly = (peers) => {
  if (!Array.isArray(peers)) return []
  return peers.filter((peer) => !isInstrumentPeer(peer) && !isLegacyInstrumentName(peer))
}
