<template>
  <div id="conduction-lists">
    <div class="conduction-introduction">
      <h3>Active Conduction Instruments</h3>
    </div>

    <div class="conduction-generate">
      <input
        id="conduction-instrument-name"
        v-model="instrumentName"
        placeholder="Instrument name (e.g. radia)"
        class="conduction-input"
      >
      <button
        id="conduction-generate-button"
        type="button"
        class="conduction-btn"
        :disabled="!instrumentName.trim() || !accountId || !hopPublicKey"
        @click="generateInvite"
      >
        Generate invite
      </button>
      <div v-if="!accountId" class="conduction-hint">Sign in to generate a conduction invite.</div>
      <div v-else-if="!hopPublicKey" class="conduction-hint">Waiting for the HOP network key before generating an invite.</div>
    </div>

    <table id="conduction-table" v-if="rows.length > 0">
      <thead>
        <tr>
          <th>Name</th>
          <th>Status</th>
          <th>Live</th>
          <th>Topic</th>
          <th>Codename</th>
          <th>Last seen</th>
          <th class="actions-col"></th>
        </tr>
      </thead>
      <tbody>
        <template v-for="row in rows" :key="row.codename">
          <tr class="conduction-row">
            <td>
              <span v-if="editingCodename !== row.codename">{{ row.name }}</span>
              <span v-else class="conduction-edit">
                <input v-model="editName" class="conduction-input" @keyup.enter="saveEdit(row.codename)">
                <button type="button" class="conduction-btn" @click="saveEdit(row.codename)">Save</button>
                <button type="button" class="conduction-btn ghost" @click="cancelEdit">Cancel</button>
              </span>
            </td>
            <td><span class="status-badge" :class="row.status">{{ statusLabel(row.status) }}</span></td>
            <td>{{ row.live ? 'joined' : '-' }}</td>
            <td><code v-if="row.topic">{{ shortHex(row.topic) }}</code><span v-else>-</span></td>
            <td><code v-if="row.codename">{{ shortHex(row.codename) }}</code><span v-else>-</span></td>
            <td>{{ row.lastSeen ? new Date(row.lastSeen).toLocaleString() : '-' }}</td>
            <td class="actions-col">
              <div class="menu-wrap">
                <button
                  type="button"
                  class="menu-trigger"
                  :aria-label="'Actions for ' + row.name"
                  @click="toggleMenu(row.codename)"
                >&#8230;</button>
                <div v-if="openMenu === row.codename" class="menu">
                  <button v-if="row.address" type="button" @click="showInvite(row.codename)">Show invite</button>
                  <button type="button" @click="startEdit(row)">Edit</button>
                  <button type="button" class="danger" @click="removeRow(row.codename)">Delete</button>
                </div>
              </div>
            </td>
          </tr>
          <tr v-if="selectedCodename === row.codename" class="conduction-detail">
            <td colspan="7">
              <div v-if="row.status === 'needs-regeneration'" class="conduction-hint">
                This invite was created before HOP public keys were included. Delete it and generate a new invite.
              </div>
              <div v-else class="invite-detail">
                <img v-if="qrDataUrl" :src="qrDataUrl" alt="Conduction invite QR" class="invite-qr">
                <div class="invite-address">
                  <code id="conduction-invite-address">{{ row.address }}</code>
                  <button type="button" class="conduction-btn" @click="copyAddress(row.address)">Copy</button>
                  <div v-if="copied" class="copied-message">Copied to clipboard</div>
                  <div v-if="row.conductID" class="conduction-hint">Instrument key: {{ row.conductID }}</div>
                  <div v-if="row.lastOsmosis || row.helistamp || row.volume" class="conduction-hint">
                    Last osmosis: {{ row.lastOsmosis || '-' }} · Helistamp: {{ row.helistamp || '-' }} · Volume: {{ row.volume || '-' }}
                  </div>
                  <div v-if="row.lastSyncAt" class="conduction-hint">
                    Conduction: {{ row.syncStatus || 'unknown' }} · {{ row.syncedCount || 0 }} records · {{ row.photoCount || 0 }} photos · {{ row.volume || 0 }} bytes
                  </div>
                  <div v-if="row.syncError" class="conduction-hint">{{ row.syncError }}</div>
                </div>
              </div>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
    <div v-else class="conduction-empty">No conduction instruments yet.</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import QRCode from 'qrcode'
import { accountStore } from '@/stores/accountStore.js'
import { conductionStore } from '@/stores/conductionStore.js'

const storeAccount = accountStore()
const storeConduction = conductionStore()

const instrumentName = ref('')
const openMenu = ref(null)
const selectedCodename = ref(null)
const editingCodename = ref(null)
const editName = ref('')
const qrDataUrl = ref('')
const copied = ref(false)

/* computed */
const accountId = computed(() => storeAccount.sovereignId || '')
const hopPublicKey = computed(() => storeAccount.networkInfo?.publickey || '')
const rows = computed(() => storeConduction.rows)

const statusLabel = (status) => {
  if (status === 'awaiting') return 'awaiting instrument'
  if (status === 'live') return 'coupled'
  if (status === 'needs-regeneration') return 'regenerate'
  return status
}

const shortHex = (value) => value.length > 12 ? value.slice(0, 12) + '…' : value

/* methods */
const generateInvite = async () => {
  if (!instrumentName.value.trim() || !accountId.value || !hopPublicKey.value) return
  const invite = await storeConduction.createInvite(instrumentName.value, accountId.value, hopPublicKey.value)
  instrumentName.value = ''
  showInvite(invite.codename)
}

const toggleMenu = (codename) => {
  openMenu.value = openMenu.value === codename ? null : codename
}

const showInvite = (codename) => {
  openMenu.value = null
  selectedCodename.value = selectedCodename.value === codename ? null : codename
}

const startEdit = (row) => {
  openMenu.value = null
  editingCodename.value = row.codename
  editName.value = row.name
}

const cancelEdit = () => {
  editingCodename.value = null
  editName.value = ''
}

const saveEdit = (codename) => {
  if (editName.value.trim()) storeConduction.renameInvite(codename, editName.value)
  cancelEdit()
}

const removeRow = (codename) => {
  openMenu.value = null
  if (selectedCodename.value === codename) selectedCodename.value = null
  storeConduction.removeInvite(codename)
}

const copyAddress = (address) => {
  if (!address) return
  navigator.clipboard.writeText(address)
  copied.value = true
  setTimeout(() => { copied.value = false }, 2000)
}

const renderQr = async (codename) => {
  qrDataUrl.value = ''
  const row = rows.value.find((r) => r.codename === codename)
  if (!row || !row.address) return
  qrDataUrl.value = await QRCode.toDataURL(row.address, { width: 220, margin: 2 })
}

const closeMenuOnOutside = (event) => {
  if (!event.target.closest('.menu-wrap')) openMenu.value = null
}

watch(selectedCodename, (codename) => {
  if (codename) renderQr(codename)
  else qrDataUrl.value = ''
})

onMounted(() => {
  storeConduction.loadInstruments()
  document.addEventListener('click', closeMenuOnOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', closeMenuOnOutside)
})
</script>

<style scoped>
#conduction-lists {
  display: block;
  height: auto;
}

.conduction-introduction h3 {
  margin: 0 0 12px;
}

.conduction-generate {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 16px;
}

.conduction-input {
  padding: 8px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  min-width: 220px;
}

.conduction-btn {
  padding: 8px 14px;
  border: none;
  border-radius: 6px;
  background-color: #2b6cb0;
  color: white;
  cursor: pointer;
}

.conduction-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.conduction-btn.ghost {
  background-color: transparent;
  color: #2b6cb0;
  border: 1px solid #2b6cb0;
}

.conduction-hint,
.conduction-empty {
  color: #718096;
  font-size: 0.9em;
}

#conduction-table {
  width: 100%;
  border-collapse: collapse;
}

#conduction-table th,
#conduction-table td {
  text-align: left;
  padding: 8px 10px;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.95em;
}

#conduction-table th {
  color: #4a5568;
  font-weight: 600;
}

.actions-col {
  width: 48px;
  text-align: right;
}

.status-badge {
  padding: 2px 8px;
  border-radius: 10px;
  background-color: #ebf8ff;
  color: #2b6cb0;
  font-size: 0.85em;
}

.status-badge.expired {
  background-color: #fff5f5;
  color: #c53030;
}

.status-badge.awaiting {
  background-color: #fffaf0;
  color: #975a16;
}

.status-badge.live {
  background-color: #f0fff4;
  color: #276749;
}

.status-badge.offline {
  background-color: #edf2f7;
  color: #4a5568;
}

.status-badge.needs-regeneration {
  background-color: #fff5f5;
  color: #c53030;
}

.menu-wrap {
  position: relative;
  display: inline-block;
}

.menu-trigger {
  background: transparent;
  border: none;
  font-size: 1.3em;
  cursor: pointer;
  padding: 0 6px;
  color: #4a5568;
}

.menu {
  position: absolute;
  right: 0;
  top: 100%;
  z-index: 10;
  display: flex;
  flex-direction: column;
  min-width: 140px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.menu button {
  padding: 8px 12px;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
}

.menu button:hover {
  background-color: #edf2f7;
}

.menu button.danger {
  color: #c53030;
}

.conduction-edit {
  display: flex;
  gap: 6px;
  align-items: center;
}

.invite-detail {
  display: flex;
  gap: 16px;
  align-items: center;
  padding: 8px 0;
}

.invite-address {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  word-break: break-all;
}

.copied-message {
  background-color: rgb(188, 187, 233);
  border-radius: 4px;
  padding: 2px 6px;
}
</style>
