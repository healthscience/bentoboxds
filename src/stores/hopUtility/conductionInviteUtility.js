import { sha256Make } from '@/stores/hopUtility/inviteUtility.js'

export const CONDUCTION_INVITE_PREFIX = 'hop-conduction:'
export const CONDUCTION_INVITE_TTL_MS = 24 * 60 * 60 * 1000

const randomHex = (bytes = 16) => {
  const buf = new Uint8Array(bytes)
  crypto.getRandomValues(buf)
  return Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('')
}

const toBase64Url = (text) => {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url = (value) => {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

export const buildConductionInvite = async ({ name, accountId, hopPublicKey, now = Date.now() } = {}) => {
  const key = hopPublicKey == null ? '' : String(hopPublicKey).trim().toLowerCase()
  if (key && !/^[0-9a-f]{64}$/.test(key)) {
    throw new Error('HOP public key must be 64 hex characters')
  }
  const codename = await sha256Make(randomHex(16))
  return {
    v: 1,
    type: 'conduction-invite',
    name: (name || '').trim(),
    accountId: accountId || '',
    codename,
    ...(key ? { hopPublicKey: key } : {}),
    createdAt: now,
    expiresAt: now + CONDUCTION_INVITE_TTL_MS
  }
}

export const encodeConductionInvite = (invite) => {
  return CONDUCTION_INVITE_PREFIX + toBase64Url(JSON.stringify(invite))
}

export const decodeConductionInvite = (address) => {
  if (typeof address !== 'string' || !address.startsWith(CONDUCTION_INVITE_PREFIX)) {
    throw new Error('Not a conduction invite')
  }
  let invite
  try {
    invite = JSON.parse(fromBase64Url(address.slice(CONDUCTION_INVITE_PREFIX.length)))
  } catch (err) {
    throw new Error('Malformed conduction invite')
  }
  if (invite.v !== 1 || invite.type !== 'conduction-invite' || !invite.codename) {
    throw new Error('Unsupported conduction invite')
  }
  return invite
}

export const isInviteExpired = (invite, now = Date.now()) => {
  return now >= invite.expiresAt
}
