<script setup>
/*
Credential panel for linked third-party oauth providers (Google, Twitter, Discord)

Reads credentialStore.oauths to show each provider's current linked state, with a Remove button per linked provider and a Continue-with-X button per unlinked provider (gated behind the editing prop).

Parent: CredentialPanel
Happy path link: Edit → click a provider → POST to /api/oauth/signin/<provider> → the oauth flow runs in our worker and writes the credential row → the browser lands back on the panel, which picks up the new row on its next Get
Happy path unlink: Edit → click Remove next to a linked provider → credentialStore.oauthRemove deletes the row → attachState refreshes
*/

import {
oauthProviders,
} from 'icarus'

const credentialStore = useCredentialStore()

const providers = oauthProviders()//[{tag, name, display}, ...] from .env.keys 'oauth, providers, public' — single source of truth

//the oauth flow ends in a server redirect, not a fetchWorker call we'd read a task from — so the endpoint hands back any outcome the user needs to know about as a one-shot ?oauth-done hint on the url. map the known keys to fixed copy (never echo the raw param), capture it once for first paint, then strip it from the url so a reload or shared link doesn't replay it. success and the rare same-account re-prove carry no hint; the panel just shows the true linked state
const route = useRoute()
const oauthDoneCopy = {//known outcome keys → fixed copy; an unknown key renders nothing
	Cancelled: `That sign-in didn't finish — you can try again. If a provider window surprised you, you may be signed in there as someone else, or using a different browser.`,
	ClaimedElsewhere: `That account is already connected to a cold3 account. If that was you, sign in with the cold3 account you used before.`,
	Expired: `That sign-in couldn't be matched to a start from this account, maybe because it began before you signed in, or too long ago. Try again from here.`,
}
const refOauthDone = ref(oauthDoneCopy[route.query['oauth-done']] || '')//captured once at setup so it survives the url strip below
onMounted(() => {//drop the hint from the url so reload/back/share don't replay it; the copy is already held in refOauthDone
	if (import.meta.client && route.query['oauth-done']) history.replaceState(null, '', route.path)
})

const props = defineProps({editing: Boolean})
const emit = defineEmits(['edit', 'cancel'])

const linked = computed(() => {//map keyed by provider tag for cheap template lookup, rather than .find() per provider per render
	let m = {}
	for (let o of credentialStore.oauths) m[o.provider] = o
	return m
})

const refClickedProvider = ref(null)//provider tag ('Discord.'|'Google.'|'Twitter.') while a Link button is mid-redirect; drives Button state so siblings grey out. no need to reset after navigation because the whole SPA tears down

function linkState(tag) {
	if (!refClickedProvider.value) return 'ready'
	return refClickedProvider.value == tag ? 'doing' : 'ghost'
}//interestingly, this works with this function in the template, rather than needing to use a computed property, ttd december2025

function onLink(provider) {//provider is the full {tag, name, display} entry from oauthProviders()
	refClickedProvider.value = provider.tag//we don't reset to null on success because the form submit below tears down the whole Nuxt application; reset only happens via the bfcache pageshow listener if the user clicks Back
	//start the oauth flow: an empty form POST to our endpoint, which runs the dance and redirects on to the provider. provider.name is Auth.js's lowercase id, the one place that id convention surfaces in the client
	const form = document.createElement('form')
	form.method = 'POST'
	form.action = `/api/oauth/signin/${provider.name}`
	form.style.display = 'none'//hide the empty form node to avoid flashing the DOM
	document.body.append(form)
	form.submit()//navigates this tab into the oauth flow, tearing down the SPA
}

async function onRemove(provider) {
	await credentialStore.oauthRemove({provider})
}

onMounted(() => { window.addEventListener('pageshow', onShow) })//listen for pageshow to be able to tell if the user clicks Back here
onUnmounted(() => { window.removeEventListener('pageshow', onShow) })
function onShow(event) {
	if (event.persisted) {//true if the browser just thawed the page state from bfcache, meaning the user clicked Back from one of the oauth permission pages like Google or Discord
		refClickedProvider.value = null//reset our memory of which one they clicked so they can choose again
		refKey.value = Tag()//force Vue to recreate the subtree, clearing Button's internal refDoing — onLink's finally never ran because window.location.href tore the page down, so the clicked Button is otherwise stuck in "doing"
	}
}
const refKey = ref(Tag())//change to force Vue to recreate

</script>
<template>
<Box :key="refKey"><!-- changing refKey makes Vue destroy and recreate this box and all child components, resetting their internal state -->

<p class="my-space">
	oauth providers
	<Button v-show="!editing" link :click="() => emit('edit')">Edit</Button>
</p>
<p v-if="refOauthDone" class="my-space">{{ refOauthDone }}</p>
<div v-for="provider in providers" :key="provider.name">
	<p class="my-space">
		<code>{{provider.display}}</code>
		<template v-if="linked[provider.tag]">
			linked as <code>{{linked[provider.tag].handle || linked[provider.tag].name || linked[provider.tag].email || linked[provider.tag].identifier}}</code>
			<Button v-if="editing" :click="() => onRemove(provider.tag)">Remove</Button>
		</template>
		<template v-else>
			<template v-if="editing">
				<Button :state="linkState(provider.tag)" :click="() => onLink(provider)">Continue with {{provider.display}} ➜</Button>
			</template>
			<template v-else>not linked</template>
		</template>
	</p>
</div>
<p v-if="editing" class="my-space">
	<Button :click="() => emit('cancel')">Cancel</Button>
</p>

</Box>
</template>
