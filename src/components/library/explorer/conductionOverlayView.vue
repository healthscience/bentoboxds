<template>
  <div class="conduction-overlay">
    <div class="overlay-header">
      <h5>Overlay: {{ payload.contract || 'capture' }}</h5>
      <span class="overlay-key">{{ overlay.key }}</span>
    </div>

    <div class="overlay-row"><span class="label">Aspect:</span> {{ payload.aspect }}</div>
    <div class="overlay-row" v-if="payload.conduction"><span class="label">Conduction:</span> Version {{ payload.conduction.version }}</div>
    <div class="overlay-row" v-if="payload.scaleAnchor"><span class="label">Scale anchor:</span> {{ payload.scaleAnchor.value }} {{ payload.scaleAnchor.unit }} ({{ payload.scaleAnchor.modulusType }})</div>
    <div class="overlay-row" v-if="payload.sensor"><span class="label">Sensor:</span> pitch {{ payload.sensor.pitch }}, roll {{ payload.sensor.roll }}</div>

    <div class="overlay-section" v-if="morphology">
      <h6>Morphology</h6>
      <div class="overlay-row" v-for="(v, k) in morphology" :key="k"><span class="label">{{ k }}:</span> {{ v }}</div>
    </div>

    <div class="overlay-section" v-if="payload.overlayData && payload.overlayData.yardstick">
      <h6>Yardstick</h6>
      <div class="overlay-row" v-for="(v, k) in payload.overlayData.yardstick" :key="k"><span class="label">{{ k }}:</span> {{ v }}</div>
    </div>

    <button type="button" class="raw-btn" @click="showRaw = !showRaw">{{ showRaw ? 'Hide' : 'Show' }} raw overlay</button>
    <pre v-if="showRaw" class="raw-block">{{ JSON.stringify(overlay, null, 2) }}</pre>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  overlay: {
    type: Object,
    required: true
  }
})

const showRaw = ref(false)

const payload = computed(() => props.overlay.payload || {})
const morphology = computed(() => (payload.value.overlayData && payload.value.overlayData.morphology) || null)
</script>

<style scoped>
.conduction-overlay {
  padding: 12px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #ffffff;
  font-size: 0.85rem;
  color: #334155;
}

.overlay-header h5 {
  margin: 0;
}

.overlay-key {
  font-family: monospace;
  font-size: 0.72rem;
  color: #94a3b8;
}

.overlay-section {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed #e2e8f0;
}

.overlay-section h6 {
  margin: 0 0 4px;
  font-size: 0.75rem;
  text-transform: uppercase;
  color: #64748b;
}

.overlay-row {
  margin: 2px 0;
}

.label {
  font-weight: 600;
  color: #64748b;
  margin-right: 4px;
}

.raw-btn {
  margin-top: 8px;
  background: none;
  border: 1px solid #cbd5e1;
  color: #64748b;
  font-size: 0.7rem;
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
}

.raw-block {
  margin-top: 6px;
  background: #1e293b;
  color: #e2e8f0;
  padding: 10px;
  border-radius: 6px;
  font-size: 0.72rem;
  overflow-x: auto;
}
</style>
