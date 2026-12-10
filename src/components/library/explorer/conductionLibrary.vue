<template>
  <div id="conduction-library">
    <div class="conduction-library-header">
      <h4>Conduction Instruments</h4>
    </div>

    <div v-if="storeConduction.libraryError" class="conduction-library-error">
      {{ storeConduction.libraryError }}
    </div>

    <div v-if="instruments.length === 0 && waitingForHop" class="conduction-library-empty">
      Waiting for HOP to report coupled instruments…
    </div>

    <div v-else-if="instruments.length === 0" class="conduction-library-empty">
      No conduction instruments coupled yet.
    </div>

    <div v-for="row in instruments" :key="row.conductID" class="conduction-instrument">
      <button type="button" class="instrument-row" @click="toggle(row)">
        <span class="instrument-name">{{ row.name || row.instrument || 'radia' }}</span>
        <span class="instrument-status">{{ statusFor(row.conductID) }}</span>
        <span class="instrument-chevron">{{ expanded === row.conductID ? '▾' : '▸' }}</span>
      </button>

      <div v-if="expanded === row.conductID" class="instrument-body">
        <div v-if="status === 'loading'" class="conduction-library-empty">Loading…</div>
        <div v-else-if="status === 'timeout'" class="conduction-library-error">
          Could not load, <button type="button" class="retry-btn" @click="load(row.conductID)">retry</button>
        </div>

        <template v-else-if="status === 'ready'">
          <div class="list-block">
            <h5>Overlay data ({{ overlays.length }})</h5>
            <ul class="item-list">
              <li v-for="o in overlays" :key="o.key">
                <button type="button" class="item-btn" :class="{ active: selectedOverlay && selectedOverlay.key === o.key }" @click="selectOverlay(o)">
                  {{ o.key }}
                </button>
              </li>
            </ul>
          </div>

          <div class="list-block">
            <h5>Source images ({{ photos.length }})</h5>
            <ul class="item-list">
              <li v-for="p in photos" :key="p.path">
                <button type="button" class="item-btn" @click="selectPhoto(row.conductID, p)">
                  {{ p.path }}
                  <span v-if="!p.hasOverlay" class="no-overlay-tag">no overlay</span>
                </button>
              </li>
            </ul>
          </div>

          <conduction-overlay-view v-if="selectedOverlay" :overlay="selectedOverlay"></conduction-overlay-view>

          <div v-if="selectedPhoto" class="photo-view">
            <img v-if="photoSrc(row.conductID, selectedPhoto.path)" :src="photoSrc(row.conductID, selectedPhoto.path)" :alt="selectedPhoto.path" class="photo-img">
            <div v-else class="conduction-library-empty">Loading image…</div>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { conductionStore } from '@/stores/conductionStore.js'
import { captureOverlays, joinPhotos } from '@/stores/hopUtility/conductionLibraryUtility.js'
import ConductionOverlayView from '@/components/library/explorer/conductionOverlayView.vue'

const storeConduction = conductionStore()

const expanded = ref(null)
const selectedOverlay = ref(null)
const selectedPhoto = ref(null)

const instruments = computed(() => storeConduction.rows.filter((r) => r.conductID))
const waitingForHop = computed(() => !storeConduction.peerHistoryLoaded && instruments.value.length === 0)

const status = computed(() => storeConduction.libraryStatus[expanded.value] || null)
const library = computed(() => storeConduction.library[expanded.value] || { overlays: [], photos: [] })
const overlays = computed(() => captureOverlays(library.value.overlays))
const photos = computed(() => joinPhotos(library.value.overlays, library.value.photos))

const statusFor = (conductID) => {
  const s = storeConduction.libraryStatus[conductID]
  return s === 'ready' ? 'synced' : (s || 'not loaded')
}

const load = (conductID) => {
  storeConduction.requestLibrary(conductID)
}

const toggle = (row) => {
  selectedOverlay.value = null
  selectedPhoto.value = null
  if (expanded.value === row.conductID) {
    expanded.value = null
    return
  }
  expanded.value = row.conductID
  load(row.conductID)
}

const selectOverlay = (o) => {
  selectedPhoto.value = null
  selectedOverlay.value = o
}

const selectPhoto = (conductID, p) => {
  selectedOverlay.value = null
  selectedPhoto.value = p
  storeConduction.requestPhoto(conductID, p.path)
}

const photoSrc = (conductID, path) => storeConduction.photoCache[conductID + '|' + path] || null

watch(expanded, () => {
  selectedOverlay.value = null
  selectedPhoto.value = null
})
</script>

<style scoped>
#conduction-library {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.conduction-library-header h4 {
  margin: 0;
  font-size: 1rem;
}

.conduction-library-empty,
.conduction-library-error {
  font-size: 0.85rem;
  color: #64748b;
}

.conduction-library-error {
  color: #c53030;
}

.retry-btn {
  background: none;
  border: none;
  color: #2b6cb0;
  cursor: pointer;
  text-decoration: underline;
}

.conduction-instrument {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: white;
}

.instrument-row {
  width: 100%;
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 10px 14px;
  background: none;
  border: none;
  cursor: pointer;
  text-align: left;
}

.instrument-name {
  font-weight: 600;
  flex: 1;
}

.instrument-status {
  font-size: 0.8rem;
  color: #718096;
}

.instrument-body {
  padding: 0 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.list-block h5 {
  margin: 0 0 6px;
  font-size: 0.8rem;
  text-transform: uppercase;
  color: #4a5568;
}

.item-list {
  list-style: none;
  padding: 0;
  margin: 0;
  max-height: 240px;
  overflow-y: auto;
}

.item-btn {
  width: 100%;
  text-align: left;
  padding: 6px 10px;
  margin-bottom: 4px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  background: #f8fafc;
  cursor: pointer;
  font-family: monospace;
  font-size: 0.78rem;
  word-break: break-all;
}

.item-btn.active,
.item-btn:hover {
  border-color: #3b82f6;
  background: #eff6ff;
}

.no-overlay-tag {
  margin-left: 8px;
  padding: 1px 6px;
  border-radius: 8px;
  background: #fff5f5;
  color: #c53030;
  font-size: 0.7rem;
}

.photo-img {
  max-width: 100%;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}
</style>
