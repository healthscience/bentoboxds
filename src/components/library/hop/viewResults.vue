<template>
  <div id="results-view"> Results VIEWER
    <div v-for="cd in resultsData" :key="cd.id">
      <results-view v-if="viewType === 'results-view'">
        <template v-slot:header>
          <div class="refcontract-summary">
           hash <div> {{ cd.key }} </div>
          </div>
        </template>
        <template v-slot:body>
          data -- {{ cd.value }}
        </template>
      </results-view>
    </div>
  </div>
</template>

<script setup>
import ResultsView from '@/components/library/hop/resultsViewer.vue'

import { libraryStore } from '@/stores/libraryStore.js'
import { ref, computed } from 'vue'

  const storeLibrary = libraryStore()

  const props = defineProps({
    refTypeLive:
      {
       type: String
     }
  })

  let viewType = ref('results-view')

  /*  computed  */
  const resultsData = computed(() => {
    return storeLibrary.peerResults
  })

</script>


<style scoped>
#refcontract-summary {
  display: grid;
  grid-template-columns: 1fr;
}
</style>
