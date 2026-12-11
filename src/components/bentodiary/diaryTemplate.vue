<template>
  <Teleport to="body">
    <modal-Diary :show="bentoDiaryStatus" @close="closeBentoDiary">
      <div id="simpleblock" ref="simpleblock"></div>
        Old world calendar
      <div id="ecdiary" ref="ecdiary" class="col">diaryplease</div>
      <template #header>
        <div id="Diary-modal-header">
          <button
            type="button"
            class="btn-green"
            @click="closeBentoDiary"
            aria-label="Close modal"
          >
            Close
          </button>
          <h3>Digital Solar Time</h3>
          <div id="return-modal-close" @click="closeBentoDiary">return</div>
        </div>
      </template>
      <template #body>
        <!--<div id="ecdiary">Diary Please parentnenen</div>-->
      </template>
      <template #footer>
      </template>
    </modal-Diary>
  </Teleport>
</template>

<script setup>
import { ref, computed } from 'vue'
import ModalDiary from '@/components/bentodiary/diaryModal.vue'
import { aiInterfaceStore } from '@/stores/aiInterface.js'
import { bentoboxStore } from '@/stores/bentoboxStore.js'

  const storeAI = aiInterfaceStore()
  const storeBentobox = bentoboxStore()


  let beebeeDiary = ref(false)
  //const simpleblock = ref(null)


  const bentoDiaryStatus = computed(() => {
    return storeAI.bentodiaryState
  })


  /* methods */
  const setShowBeeBee = () => {
    beebeeDiary.value = !beebeeDiary.value
  }

  const closeBentoDiary = () => {
    storeAI.bentodiaryState = !storeAI.bentodiaryState
    // save the current layout on close
    // storeBentobox.saveLayoutDiary(storeAI.liveBDiary.Diaryid)
  }

  const setzoomScale = (change) => {
    storeBentobox.scaleZoom = storeBentobox.scaleZoom + change
  }

</script>

<style scoped>

#return-modal-close {
  text-align: right;
}

  @media (min-width: 1024px) {

    #return-modal-close {
      justify-content: right;
    }

}

</style>
