<template>
  <div class="gelle-contract-author">
    <header class="author-header">
      <h6>Gelle Reference Contract: {{ activeCue }}</h6>
      <button class="close-btn" @click="$emit('close')">✕</button>
    </header>

    <div class="author-form">
      <!-- cue -->
      <div class="form-section">
        <div id="gelle-cues-tools">
          <label>Cue</label>
          <button class="cues-toggle-btn" @click.prevent="$emit('toggle-cues')">Cues library</button>
        </div>
        <div class="cue-input-wrapper">
          <input v-model="getCueName(gelleName).value" type="text" placeholder="e.g. Torso" @drop.prevent="onDropCue" @dragover.prevent />
        </div>
      </div>
      <!-- DYNAMIC METRIC REGISTRY -->
      <div id="build-elements-contract">
        <div class="form-group-header">Conduction elements</div>
         <div id="gelle-cue-input">
          <div class="form-group-header">Input elements</div>
          <div v-for="(metric, index) in metrics" :key="index" class="metric-row">
            <div class="form-grid-row">
              <input v-model="getMetricName(metric).value" placeholder="Cue (e.g., #Flexion)" class="cue-input" @drop.prevent="onDropMetricCue($event, index)" @dragover.prevent />
            </div>
          </div>
          <button class="add-metric-btn" @click="addMetric">+ Add Metric Cue</button>
        </div>
        <div id="gelle-cue-output">
          <div class="form-group-header">Output elements</div>
          <div v-for="(metric, index) in metricsOut" :key="index" class="metric-row">
            <div class="form-grid-row">
              <input v-model="getMetricName(metric).value" placeholder="Cue (e.g., #Flexion)" class="cue-input" @drop.prevent="onDropMetricCueOut($event, index)" @dragover.prevent />
            </div>
          </div>
          <button class="add-metric-btn" @click="addMetricOut">+ Add Metric Cue</button>
        </div>
      </div>
      <div id="computation-contract-file">
        <div class="form-group-header">add gelle computation file</div>
        <SpaceUpload :inline="true" @upload-sent="handleUploadSent" />
        <div v-if="fileMatch?.success === true" class="upload-success-message">
          ✅ {{ fileIDoutgoing }} uploaded
        </div>
      </div>
      <button class="commit-btn" @click="commitContract">CONTRIBUTE TO LIBRARY</button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from "vue";
import SpaceUpload from '@/components/dataspace/upload/uploadSpace.vue'
import { libraryStore } from '@/stores/libraryStore.js'
import { cuesStore } from "@/stores/cuesStore.js"
import { useGelleStore } from '@/stores/gelleStore.js'

const storeLibrary = libraryStore()
const storeCues = cuesStore()
const storeGelle = useGelleStore()

const props = defineProps({
  incomingCue: {
    type: String,
    default: ""
  }
});

const activeCue = ref("");
const gelleName = ref({
  key: '',
  value: {
    concept: {
      datatype: { concept: { name: '' }}
    }
  }
})
const metrics = ref([]);
const metricsOut = ref([]);
let newSeed = ref({ cue: gelleName, metrics: []})
let fileIDoutgoing = ref('')

watch(() => props.incomingCue, (newVal) => {
  if (newVal) {
    newSeed.value.cue = newVal;
  }
});

watch(() => storeGelle.saveConfirm, (newVal) => {
  if (newVal) {
    if (newVal === true) {
      resetForm()
      emit('close')
      storeGelle.saveConfirm = false
    }
  }
});

/* computed */
const fileMatch = computed(() => {
  let fileSavedMatch = storeLibrary.fileSaveList.find(
    f => f.file.name === fileIDoutgoing.value
  );
  return fileSavedMatch
})


/* methods */
// Dynamic binding helper for dynamic dynamic metric rows
const getMetricName = (metric) => {
  return computed({
    get() {
      return metric.cue?.value?.concept?.datatype?.concept?.name ?? '';
    },
    set(val) {
      if (!metric.cue) metric.cue = createEmptyCue();
      metric.cue.value.concept.datatype.concept.name = val;
    }
  });
};


// Dynamic binding helper for dynamic dynamic metric rows
const getCueName = (cue) => {
  return computed({
    get() {
      return cue?.value?.concept?.datatype?.concept?.name ?? '';
    },
    set(val) {
      if (!cue) cue = createEmptyCue();
      cue.value.concept.datatype.concept.name = val;
    }
  });
};



const onDropCue = (e) => {
  const cueStr = e.dataTransfer.getData("application/besearch-cue");
  if (cueStr) {
    newSeed.value.cue = cueStr;
    let fullCue = storeCues.getFullCue(cueStr)
    gelleName.value = fullCue
  }
};

const onDropMetricCue = (e, index) => {
  const cueStr = e.dataTransfer.getData("application/besearch-cue");
  if (cueStr && metrics.value[index]) {
    let fullCue = storeCues.getFullCue(cueStr)
    metrics.value[index].cue = fullCue
  }
};

const onDropMetricCueOut = (e, index) => {
  const cueStr = e.dataTransfer.getData("application/besearch-cue");
  if (cueStr && metricsOut.value[index]) {
    let fullCue = storeCues.getFullCue(cueStr)
    metricsOut.value[index].cue = fullCue
  }
};

const uploadedFile = ref(null);

const handleUploadSent = (payload) => {
  // set file id to match when save return success
  fileIDoutgoing.value = payload.fileBundle.name
};

const addMetric = () => {
  metrics.value.push({ cue: '', value: 0, meaning: '', driver: '' });
};

const addMetricOut = () => {
  metricsOut.value.push({ cue: '', value: 0, meaning: '', driver: '' });
};

const commitContract = () => {
  // send to library store to format message for saving
  // cue id only for inputs and outputs
  let gelleInputs = []
  let gelleOutputs = []
  for (let mi of metrics.value) {
    gelleInputs.push(mi.cue.key)
  }
  for (let mo of metricsOut.value) {
    gelleOutputs.push(mo.cue.key)
  }
  const contractInfo = {
    gelleID: gelleName.value.key,
    metrics: { inputs:  gelleInputs, outputs: gelleOutputs },
    compute: fileMatch.value.blob.blobPath
  }
  storeLibrary.prepareGelleContracts(contractInfo)
};


const emit = defineEmits(["close", "save", "toggle-cues"]);

const resetForm = () => {
  newSeed.value = { cue: {}, metrics: []};
  gelleName.value = {
    key: '',
    value: {
      concept: {
        datatype: { concept: { name: '' }}
      }
    }
  }
  metrics.value = []
  metricsOut.value = []
};


</script>

<style scoped>
.gelle-contract-author { width: 90%; padding: 15px; border: 4px solid #ccc; border-radius: 8px; }
.form-group-header { font-weight: bold; margin: 10px 0; border-bottom: 1px solid #eee; }
.cue-input-wrapper { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: stretch; margin-bottom: 5px; }

.cues-toggle-btn {
   padding: 8px 12px; background: rgba(0, 0, 0, 0.05); border: 1px solid rgba(0, 0, 0, 0.1); border-radius: 6px; font-size: 0.75rem; font-family: "Space Mono", monospace; cursor: pointer; transition: all 0.2s; }

.cues-toggle-btn:hover { background: rgba(0, 0, 0, 0.1); }

.metric-row { border: 1px solid #ddd; padding: 10px; margin-bottom: 10px; border-radius: 4px; }
.cue-input { font-family: monospace; }
.commit-btn { width: 100%; margin-top: 20px; padding: 10px; background: #000; color: #fff; }

  .author-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 5px;
  }

  .form-group-header {
    font-family: "Space Mono", monospace;
    font-size: 0.7rem;
    font-weight: bold;
    text-transform: uppercase;
    opacity: 0.9;
    margin: 14px 0 6px 0;
    padding-bottom: 2px;
    border-bottom: 1px solid rgba(0, 0, 0, 0.05);
  }

  #gelle-cues-tools {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  #computation-contract-file {
    display: grid;
    grid-template-columns: 1fr;
    margin-top: 2em;
  }

  .form-grid-row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .author-form label {
    font-family: "Space Mono", monospace;
    font-size: 0.65rem;
    text-transform: uppercase;
    opacity: 0.7;
    margin-top: 8px;
    display: block;
  }

  .author-form input, .author-form textarea {
    width: 100%;
    background: white;
    border: 1px solid rgba(0, 0, 0, 0.1);
    padding: 8px;
    border-radius: 6px;
    font-size: 0.8rem;
    margin-bottom: 5px;
    color: inherit;
  }

  .author-form textarea {
    height: 60px;
    resize: vertical;
  }

  .upload-success-message {
    color: green;
    font-weight: bold;
    margin-top: 10px;
    text-align: center;
  }
</style>