<script setup>//alternative with Button

import {
sayStamp, hashText,
} from 'icarus'

const refMessage = ref('hi')
const refHash = ref('')
const refDuration = ref(0)
const refResults = ref('')
const refCount = ref(0)
const refRecent = ref(0)
const refNow = ref('')

const refDoing = ref(false)//true while either get or set are in flight

const computedState = computed(() => {
	if (refDoing.value) return 'ghost'//clicked button shows 'doing' via Button's internal state, other shows 'ghost'
	return refMessage.value.trim() ? 'ready' : 'ghost'//ready once the box holds more than spaces; trim only to ask, the message goes up as typed
})

async function clicked(action) {
	refDoing.value = true
	let t = Now()
	let task = await fetchWorker('/trail', action, {message: refMessage.value})
	refNow.value = sayStamp(t)
	refDuration.value = Now() - t

	refHash.value = task.hash
	let s = ''
	if (action == 'Get.') {
		s = `${task.count} records in the last 30 seconds`
		if (task.count) s += `; most recent ${Now() - task.recent}ms ago`
	}
	refResults.value = s
	refDoing.value = false
}

</script>
<template>
<div class="border border-gray-300 p-2">
<p class="text-xs text-gray-500 mb-2 text-right m-0 leading-none"><i>TrailDemo</i></p>

<p>
	<input type="text" v-model="refMessage" placeholder="message to hash" class="w-96" />{{' '}}
	<Button :state="computedState" :click="() => clicked('Get.')">Search</Button>{{' '}}
	<Button :state="computedState" :click="() => clicked('Set.')">Record</Button>
</p>
<p>fetch at {{refNow}} took {{refDuration}}ms</p>
<p>hashed to <code>{{refHash}}</code></p>
<p>{{refResults}}</p>

</div>
</template>
