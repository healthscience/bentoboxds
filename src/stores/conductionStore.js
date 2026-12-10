import { defineStore } from 'pinia'
import { accountStore } from '@/stores/accountStore.js'
import {
  buildConductionInvite,
  encodeConductionInvite,
  isInviteExpired
} from '@/stores/hopUtility/conductionInviteUtility.js'
import { isInstrumentPeer, peerConcept } from '@/stores/hopUtility/peerRoleUtility.js'

const STORAGE_KEY = 'hop_conduction_invites'

const contractKeyHex = (input) => {
  const key = input && (input.key || input.contractKey || (input.data && (input.data.key || input.data.contractKey)))
  if (!key) return null
  if (typeof key === 'string') return key
  if (key.type === 'Buffer' && Array.isArray(key.data)) {
    return key.data.map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  if (key instanceof Uint8Array || Array.isArray(key)) {
    return Array.from(key).map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  if (typeof key.toString === 'function') {
    try {
      return key.toString('hex')
    } catch (err) {
      return null
    }
  }
  return null
}

const normalizeConnection = (input) => {
  const concept = peerConcept(input)
  const codename = concept.codename || (input && input.codename) || null
  if (!codename) return null
  return {
    codename,
    contractKey: contractKeyHex(input),
    name: concept.name || (input && input.name) || '',
    role: concept.role || (input && input.role) || 'instrument',
    instrument: concept.instrument || (input && input.instrument) || null,
    protocol: concept.protocol || (input && input.protocol) || null,
    conductID: concept.conductID || (input && input.conductID) || null,
    instrumentPublickey: concept.instrumentPublickey || (input && input.instrumentPublickey) || null,
    instrumentPeerKey: concept.instrumentPeerKey || (input && input.instrumentPeerKey) || null,
    topic: concept.topic || (input && input.topic) || null,
    live: input && typeof input.live === 'boolean' ? input.live : Boolean(concept.live),
    lastSeen: Date.now()
  }
}

const connectionFor = (state, codename, conductID) => {
  if (codename && state.connections[codename]) return state.connections[codename]
  return Object.values(state.connections).find((conn) => conductID && conn.conductID === conductID) || null
}

const definedPatch = (connection) => {
  const patch = {}
  for (const [key, value] of Object.entries(connection)) {
    if (value !== null && value !== undefined && value !== '') patch[key] = value
  }
  return patch
}

export const conductionStore = defineStore('conduction', {
  state: () => ({
    instruments: [],
    connections: {},
    library: {},
    photoCache: {},
    libraryStatus: {},
    libraryError: null,
    peerHistoryLoaded: false
  }),
  getters: {
    rows: (state) => {
      const now = Date.now()
      const connections = Object.values(state.connections)
      const invited = new Set()
      const rows = state.instruments.map((inv) => {
        invited.add(inv.codename)
        const conn = state.connections[inv.codename] || null
        return conductionRow(inv, conn, now)
      })
      for (const conn of connections) {
        if (!invited.has(conn.codename)) rows.push(conductionRow(null, conn, now))
      }
      return rows
    }
  },
  actions: {
    loadInstruments () {
      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
        this.instruments = Array.isArray(saved) ? saved : []
      } catch (err) {
        this.instruments = []
      }
    },
    persist () {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.instruments))
    },
    sendShare (invite) {
      const shareInfo = {}
      shareInfo.type = 'network'
      shareInfo.action = 'share'
      shareInfo.task = 'peer-share-codename'
      shareInfo.reftype = 'null'
      shareInfo.privacy = 'private'
      shareInfo.data = {
        name: invite.name,
        publickey: invite.hopPublicKey,
        codename: invite.codename,
        role: 'instrument',
        instrument: invite.name,
        protocol: 'conduction/medulla/v1'
      }
      accountStore().sendMessageHOP(shareInfo)
    },
    async createInvite (name, accountId, hopPublicKey) {
      const key = String(hopPublicKey || '').trim().toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(key)) {
        throw new Error('HOP public key is required to create a conduction invite')
      }
      const invite = await buildConductionInvite({ name, accountId, hopPublicKey: key })
      invite.staged = false
      this.instruments.push(invite)
      this.persist()
      this.sendShare(invite)
      return invite
    },
    upsertConnection (input) {
      const normalized = normalizeConnection(input)
      if (!normalized) return null
      if (normalized.contractKey) accountStore().removeWarmPeerByKey(normalized.contractKey)
      const existing = this.connections[normalized.codename] || {}
      const merged = { ...existing, ...normalized }
      if (existing.live === true && normalized.live === false) merged.live = true
      this.connections = {
        ...this.connections,
        [normalized.codename]: merged
      }
      return this.connections[normalized.codename]
    },
    markConnectionLive (input) {
      const normalized = normalizeConnection(input)
      if (!normalized) return null
      const existing = connectionFor(this, normalized.codename, normalized.conductID) || {}
      const codename = normalized.codename || existing.codename
      if (!codename) return null
      const next = { ...existing, ...definedPatch(normalized), codename, live: true, lastSeen: Date.now() }
      if (next.contractKey) accountStore().removeWarmPeerByKey(next.contractKey)
      this.connections = { ...this.connections, [codename]: next }
      return this.connections[codename]
    },
    markConnectionOffline (input) {
      const normalized = normalizeConnection(input)
      if (!normalized) return null
      const existing = connectionFor(this, normalized.codename, normalized.conductID) || {}
      const codename = normalized.codename || existing.codename
      if (!codename) return null
      const next = { ...existing, ...definedPatch(normalized), codename, live: false, lastSeen: Date.now() }
      if (next.contractKey) accountStore().removeWarmPeerByKey(next.contractKey)
      this.connections = { ...this.connections, [codename]: next }
      return this.connections[codename]
    },
    removeConnection (input) {
      const concept = peerConcept(input)
      const codename = concept.codename || (input && input.codename) || null
      const key = contractKeyHex(input)
      if (key) accountStore().removeWarmPeerByKey(key)
      const next = {}
      for (const [code, conn] of Object.entries(this.connections)) {
        if (codename && code === codename) continue
        if (key && conn.contractKey === key) continue
        next[code] = conn
      }
      this.connections = next
    },
    processReply (received) {
      if (!received || received.type !== 'conduction') return
      if (received.action === 'invite-staged') {
        const inv = this.instruments.find((i) => i.codename === received.data.codename)
        if (inv) {
          inv.staged = true
          this.persist()
        }
      } else if (received.action === 'instrument-saved' || received.action === 'instrument-updated') {
        this.upsertConnection(received.data)
      } else if (received.action === 'instrument-live') {
        this.markConnectionLive(received.data)
      } else if (received.action === 'instrument-offline') {
        this.markConnectionOffline(received.data)
      } else if (received.action === 'instrument-removed') {
        this.removeConnection(received.data)
      } else if (received.action === 'data-synced') {
        this.recordDataSync(received.data)
      } else if (received.action === 'data-sync-failed') {
        this.recordDataSyncFailure(received.data)
      }
    },
    applyHistory (peerHistory) {
      if (!Array.isArray(peerHistory)) return
      this.peerHistoryLoaded = true
      for (const peer of peerHistory) {
        if (!isInstrumentPeer(peer)) continue
        this.upsertConnection(peer)
      }
    },
    recordDataSync (data = {}) {
      const codename = data.codename || null
      if (!codename) return
      const existing = this.connections[codename] || { codename }
      this.connections = {
        ...this.connections,
        [codename]: {
          ...existing,
          codename,
          conductID: data.conductID || existing.conductID || null,
          instrument: data.instrument || existing.instrument || 'radia',
          role: data.role || existing.role || 'instrument',
          protocol: data.protocol || existing.protocol || 'conduction/medulla/v1',
          instrumentPeerKey: data.peerKey || existing.instrumentPeerKey || null,
          lastOsmosis: data.lastOsmosis || Date.now(),
          helistamp: data.syncedAt || Date.now(),
          volume: data.bytes || 0,
          syncedCount: data.count || 0,
          photoCount: data.photoCount || 0,
          lastSyncAt: data.syncedAt || Date.now(),
          syncStatus: 'synced',
          syncError: null,
          sinkLedgerKey: data.sinkLedgerKey || existing.sinkLedgerKey || null,
          sinkDriveKey: data.sinkDriveKey || existing.sinkDriveKey || null
        }
      }
    },
    recordDataSyncFailure (data = {}) {
      const codename = data.codename || null
      if (!codename) return
      const existing = this.connections[codename] || { codename }
      this.connections = {
        ...this.connections,
        [codename]: {
          ...existing,
          codename,
          lastOsmosis: Date.now(),
          syncStatus: 'error',
          syncError: data.message || 'Conduction sync failed'
        }
      }
    },
    renameInvite (codename, name) {
      const inv = this.instruments.find((i) => i.codename === codename)
      const conn = this.connections[codename]
      if (!inv && !conn) return
      if (inv) {
        inv.name = name.trim()
        this.persist()
      }
      if (conn) {
        const renameInfo = {}
        renameInfo.type = 'network'
        renameInfo.action = 'conduction'
        renameInfo.task = 'conduction-rename-invite'
        renameInfo.reftype = 'null'
        renameInfo.privacy = 'private'
        renameInfo.data = { codename, name: name.trim(), key: conn.contractKey }
        accountStore().sendMessageHOP(renameInfo)
      }
    },
    removeInvite (codename) {
      const conn = this.connections[codename]
      this.instruments = this.instruments.filter((i) => i.codename !== codename)
      this.persist()
      this.removeConnection({ codename })
      const removeInfo = {}
      removeInfo.type = 'network'
      removeInfo.action = 'conduction'
      removeInfo.task = 'conduction-remove-invite'
      removeInfo.reftype = 'null'
      removeInfo.privacy = 'private'
      removeInfo.data = { codename, key: conn && conn.contractKey ? conn.contractKey : null }
      accountStore().sendMessageHOP(removeInfo)
    },
    requestLibrary (conductID) {
      this.libraryStatus = { ...this.libraryStatus, [conductID]: 'loading' }
      accountStore().sendMessageHOP({
        type: 'library',
        action: 'conduction',
        task: 'GET',
        privacy: 'private',
        reftype: 'list',
        data: { conductID, source: 'radia' }
      })
      setTimeout(() => {
        if (this.libraryStatus[conductID] === 'loading') {
          this.libraryStatus = { ...this.libraryStatus, [conductID]: 'timeout' }
        }
      }, 10000)
    },
    requestPhoto (conductID, path) {
      const key = conductID + '|' + path
      if (this.photoCache[key]) return
      accountStore().sendMessageHOP({
        type: 'library',
        action: 'conduction',
        task: 'GET',
        privacy: 'private',
        reftype: 'photo',
        data: { conductID, source: 'radia', path }
      })
    },
    processLibraryReply (message) {
      if (!message || message.action !== 'conduction') return
      const d = message.data || {}
      if (message.task === 'list-complete') {
        this.library = {
          ...this.library,
          [d.conductID]: { overlays: d.overlays || [], photos: d.photos || [], cursor: d.cursor || null, loadedAt: Date.now() }
        }
        this.libraryStatus = { ...this.libraryStatus, [d.conductID]: 'ready' }
        this.libraryError = null
      } else if (message.task === 'photo-complete') {
        if (d.base64) {
          this.photoCache = { ...this.photoCache, [d.conductID + '|' + d.path]: `data:${d.mime};base64,${d.base64}` }
        }
      } else if (message.task === 'error') {
        this.libraryError = d.message || 'conduction request failed'
      }
    },
    pruneExpired () {
      const now = Date.now()
      const kept = this.instruments.filter((i) => !isInviteExpired(i, now))
      if (kept.length !== this.instruments.length) {
        this.instruments = kept
        this.persist()
      }
    }
  }
})

function conductionRow (invite, connection, now) {
  const codename = (invite && invite.codename) || (connection && connection.codename) || ''
  const topic = connection && connection.topic ? connection.topic : null
  const live = Boolean(connection && connection.live)
  let status = 'invited'
  if (invite && !invite.hopPublicKey && !connection) status = 'needs-regeneration'
  else if (invite && isInviteExpired(invite, now) && !connection) status = 'expired'
  else if (live) status = 'live'
  else if (connection) status = 'offline'
  else if (invite && invite.staged) status = 'awaiting'
  return {
    ...(invite || {}),
    codename,
    name: (connection && connection.name) || (invite && invite.name) || '',
    status,
    contractKey: connection ? connection.contractKey : null,
    conductID: connection ? connection.conductID : null,
    instrumentPublickey: connection ? connection.instrumentPublickey : null,
    instrumentPeerKey: connection ? connection.instrumentPeerKey : null,
    instrument: connection ? connection.instrument : (invite && invite.name) || null,
    protocol: connection ? connection.protocol : null,
    topic,
    live,
    lastSeen: connection ? connection.lastSeen : null,
    lastOsmosis: connection && connection.lastOsmosis ? connection.lastOsmosis : null,
    helistamp: connection && connection.helistamp ? connection.helistamp : null,
    volume: connection && connection.volume ? connection.volume : null,
    syncStatus: connection ? connection.syncStatus || null : null,
    syncError: connection ? connection.syncError || null : null,
    syncedCount: connection && connection.syncedCount ? connection.syncedCount : 0,
    photoCount: connection && connection.photoCount ? connection.photoCount : 0,
    lastSyncAt: connection && connection.lastSyncAt ? connection.lastSyncAt : null,
    address: invite && invite.hopPublicKey ? encodeConductionInvite(invite) : null
  }
}
