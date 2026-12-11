<template>
  <div id="library-cues-container">
    <div id="cues-column">
      <div id="minimise-cues">
        <!-- a to z and filter -->
        <div id="filter-cues">
          <AlphabetFilter v-model="liveLetter" size="md">
            <template #extra>
              <button id="refresh-cues-btn" @click="refreshExocues()">refresh</button>
            </template>
          </AlphabetFilter>
        </div>
        
        <div id="saved-cues" v-if="exocuesList.length > 0">
          <div class="network-cues" v-for="ncue of filteredExocues" :key="ncue.contract?.key">
            <button class="cue-item" @click="viewExocue(ncue.contract?.key, ncue.contract)">
              {{ ncue.contract?.value?.concept?.name || ncue.contract?.key || 'Unknown' }}
            </button>
          </div>
        </div>
        
        <div id="sync-cues" v-else>
          <div id="sync-message">
             No exocues found.
          </div>
        </div>
        
        <!-- display contract -->
        <div v-if="selectedExocue" id="cue-contract-details">
          <div class="contract-header">
            <h4>ExoCue: {{ selectedExocue.value?.concept?.name || 'Unknown' }}</h4>
            <span class="cue-key-id">{{ selectedExocue.key }}</span>
          </div>

          <div class="contract-sections">
            <div class="contract-section">
              <h5>Concept</h5>
              <div class="section-content">
                <div class="content-row">
                  <span class="label">Name:</span> <span>{{ selectedExocue.value?.concept?.name }}</span>
                </div>
                <div v-if="selectedExocue.value?.concept?.description" class="content-row">
                  <span class="label">Description:</span> <span>{{ selectedExocue.value?.concept?.description }}</span>
                </div>
              </div>
            </div>
            
            <div class="datatype-raw mt-2">
              <button class="toggle-raw-btn" @click="showRawDatatype = !showRawDatatype">
                {{ showRawDatatype ? 'Hide' : 'Show' }} Raw Exocue
              </button>
              <pre v-if="showRawDatatype" class="json-block mt-1">{{ JSON.stringify(selectedExocue, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import AlphabetFilter from '@/components/shared/AlphabetFilter.vue'
import { ref, computed, watch } from 'vue'
import { useExocueStore } from '@/stores/exocueStore.js'

const storeExocue = useExocueStore()

let selectedExocue = ref(null)
let showRawDatatype = ref(false)
let liveLetter = ref('')

const exocuesList = computed(() => {
  return storeExocue.organelles
})

const filteredExocues = computed(() => {
  if (liveLetter.value === '') {
    return exocuesList.value
  }
  return exocuesList.value.filter(ncue => {
    const name = ncue.contract?.value?.concept?.name
    return name && typeof name === 'string' && name.toLowerCase().charAt(0) === liveLetter.value.toLowerCase()
  })
})

const refreshExocues = () => {
  // Logic to refresh if needed
}

const viewExocue = (key, contract) => {
  selectedExocue.value = contract
}
</script>

<style scoped>
#library-cues-container {
  display: grid;
  grid-template-columns: 1fr;
  gap: 2rem;
  background-color: #fcfcfc;
  border-radius: 16px;
  padding: 1.5rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
}

#saved-cues {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 0.75rem;
  max-height: 500px;
  overflow-y: auto;
  padding: 1rem;
  border: 1px solid #eee;
  border-radius: 12px;
  background: white;
}

.cue-item {
  padding: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
  cursor: pointer;
  text-align: center;
  font-size: 0.85rem;
  transition: all 0.2s;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.cue-item:hover {
  border-color: #3b82f6;
  background: #eff6ff;
  transform: translateY(-2px);
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

#refresh-cues-btn {
  padding: 6px 12px;
  background: #10b981;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}

#cue-contract-details {
  margin-top: 1.5rem;
  padding: 1.5rem;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  max-height: 600px;
  overflow-y: auto;
  box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);
}

.contract-header {
  border-bottom: 2px solid #f1f5f9;
  padding-bottom: 1rem;
  margin-bottom: 1.5rem;
}

.contract-header h4 {
  margin: 0;
  color: #0f172a;
  font-size: 1.1rem;
  font-weight: 700;
}

.cue-key-id {
  font-family: monospace;
  font-size: 0.75rem;
  color: #94a3b8;
}

.contract-section {
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: #f8fafc;
  border-radius: 8px;
  border: 1px solid #f1f5f9;
}

.contract-section h5 {
  margin: 0 0 0.75rem 0;
  color: #475569;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.section-content {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.content-row {
  font-size: 0.85rem;
  color: #334155;
}

.label {
  font-weight: 600;
  color: #64748b;
  margin-right: 0.5rem;
}

.json-block {
  background: #1e293b;
  color: #e2e8f0;
  padding: 0.75rem;
  border-radius: 6px;
  font-size: 0.75rem;
  overflow-x: auto;
  margin: 0;
}

.mt-1 { margin-top: 0.25rem; }
.mt-2 { margin-top: 0.75rem; }

.toggle-raw-btn {
  background: none;
  border: 1px solid #cbd5e1;
  color: #64748b;
  font-size: 0.7rem;
  padding: 2px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.toggle-raw-btn:hover {
  background: #f1f5f9;
  color: #475569;
}

@media (min-width: 1024px) {
  #library-cues-container {
    grid-template-columns: 1.2fr 1fr;
  }
}
</style>
