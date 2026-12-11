<template>
  <div id="rest-api">
    <div class="file-section">
      <label for="add-code-name">API address</label>
      <input type="text"  id="mapping-base-address" placeholder="https://" required @change="apibaseSave" v-model="storeLibrary.baseapi" />
    </div>
  </div>
</template>

<script setup>
import { libraryStore } from '@/stores/libraryStore.js'

import { computed } from 'vue'

  const storeLibrary = libraryStore()

const props = defineProps({
  sourceType: String,
  sourceActive: Boolean,
  saveMessage: Boolean
})

  /* methods */
  const apibaseSave = () => {
    let localFile = {}
    localFile.api = storeLibrary.baseapi
    let messageHOP = {}
    messageHOP.type = 'library'
    messageHOP.action = 'contracts'
    messageHOP.reftype = 'save-file'
    messageHOP.privacy = 'private'
    messageHOP.task = 'PUT'
    messageHOP.data = localFile
    // send to HOP
    storeLibrary.sendMessage(messageHOP)
    storeLibrary.restStatus = false
  }

</script>

<style scoped>

.file-section {
  display: grid;
  grid-template-columns: 1fr;
  margin-top: 1em;
}

.file-section input {
  font-size: 1.2em;
  margin: 0 auto 1em auto;
}

</style>
