<template>
  <div id="conversation" v-for="chati in chatspacePairs">
    <div class="peer-ask">
      <img class="left-chat-peer" src="../.././assets/peerlogo.png" alt="Avatar">
      <div class="left-chat"> {{ chati.question.data.text }} </div>
      <span class="left-chat">{{ chati.question.data.time }}</span>
    </div>
    <div class="beebee-reply" v-bind:class="{ networkactive: chati.reply.network === true }">
      <span class="right-time">{{ chati.reply.time }}</span>
      <div class="reply-text-chart">
        <div class="right-chat">
          beebee response please
        </div>
      </div>
      <div class="beebee">
        <img class="right-chat-beebee" src="../.././assets/logo.png" alt="bbAI">
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { aiInterfaceStore } from '@/stores/aiInterface.js'
import { libraryStore } from '@/stores/libraryStore.js'


  const storeAI = aiInterfaceStore()
  const storeLibrary = libraryStore()


  /* computed */
  const chatspacePairs = computed(() => {
   if (!storeAI.liveBspace) return []
   return storeAI.chatSpacePair[storeAI.liveBspace.spaceid || storeAI.liveBspace.cueid] || []
  })

</script>

<style scoped>

#conversation {
  display: grid;
  height: auto;
  overflow-y: scroll;
}

.peer-ask {
  display: grid;
  grid-template-columns: 1fr 4fr 1fr;
  background-color: pink;
  border-radius: 25px;
  width: 80%;
}

.left-chat-peer {
  width: 50px;
}

.right-chat-beebee {
  width: 50px;
}

.left-chat {
  padding-top: .8em;
  display: inline-grid;
}

.beebee-reply {
  display: grid;
  grid-template-columns: 1fr;
  background-color: #d8d7e2;
  width: 96%;
  border-radius: 25px;
  margin-top: .5em;
  margin-left: 8%;
  opacity: 90%;
}

.right-chat {
  padding-top: 1em;
  display: block;
}

.beebee {
  display: grid;
  justify-self: end;
}

  @media (min-width: 1024px) {

    #conversation {
      display: block;
      min-height: 10vh;
      margin-top: 1em;
    }

    .beebee-reply {
      display: grid;
      grid-template-columns: 1fr 4fr 1fr;
      background-color: #d8d7e2;
      width: 90%;
      border-radius: 25px;
      margin-top: .5em;
      margin-left: 40px;
    }

    .networkactive {
      background-color: rgb(227, 243, 218);
    }
  }
</style>