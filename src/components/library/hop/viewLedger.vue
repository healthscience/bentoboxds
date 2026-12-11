<template>
  <div id="cnrl-view"> KBLedger VIEWER
    <div v-for="cd in ledgerData" :key="cd.id">
      <results-view v-if="viewType === 'ledger-view'">
        <template v-slot:header>
          PoW -- {{ cd.key }}
        </template>
        <template v-slot:body>
          Results Hash -- {{ cd.value }}
        </template>
      </results-view>
    </div>
  </div>
</template>

<script setup>
import ResultsView from '@/components/library/hop/ledgerViewer.vue'

import { libraryStore } from '@/stores/libraryStore.js'
import { ref, computed } from 'vue'

  const storeLibrary = libraryStore()

  const props = defineProps({
    refTypeLive:
      {
       type: String
     }
  })

  let viewType = ref('ledger-view')

  /*  computed  */
  const ledgerData = computed(() => {
    return storeLibrary.peerLedger
  })

</script>


<style scoped>
</style>
