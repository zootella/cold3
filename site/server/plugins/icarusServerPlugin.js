
/*
./icarus/index.js                           - 1 Icarus library functions bundled together for export to both Nuxt and Lambda
./site/composables/icarusComposable.js      - 2 Nuxt composable to automatically import them into client-side Nuxt .vue files
./site/server/plugins/icarusServerPlugin.js - 3 Nitro plugin to pin them globally so they're also in server-side Nuxt .js files

^ you've wired together these three so common Icarus functions are automatically imported
in Lambda files you still have to import these from Icarus manually, but that's fine because the Lambda side is small
*/
import {

//manual icarus import block for nuxt server import
wrapper, Sticker, stickerParts, isLocal, isCloud,
Now, Time, inSeconds, Size, Limit,
defined, toss, log, look,
noop, test, ok,

toBoolean, toStringOrBlank,
check,
checkString, isString, checkText, isText,
checkInt, isInt, checkInt0, isInt0, checkInt1, isInt1,
checkIntOld, minInt,
intToText, textToInt, commas,
checkTextOld, hasText, checkTextSame, hasTextSame,
hasTextOrBlank, checkTextOrBlank,
makePlain, makeObject, makeText,
safefill, deindent,

Tag, hasTag, checkTag, checkTagOrBlank,
checkHash,

dog, logAudit, logAlert,
awaitDog, awaitLogAudit, awaitLogAlert,

Key, doorWorker, doorLambda,
fetchWorker, fetchLambda, fetchProvider,
sealEnvelope, openEnvelope,
composeCookieName, composeCookieValue, parseCookieValue,

} from 'icarus'
const whatWeImported = {//we could import * to avoid duplicating the list, but that would make things harder on the tree shaker; ESM doesn't have a way to import a dynamic list (which makes sense) nor a way to get a list that was imported

//manual icarus import block for nuxt server globalize
wrapper, Sticker, stickerParts, isLocal, isCloud,
Now, Time, inSeconds, Size, Limit,
defined, toss, log, look,
noop, test, ok,

toBoolean, toStringOrBlank,
check,
checkString, isString, checkText, isText,
checkInt, isInt, checkInt0, isInt0, checkInt1, isInt1,
checkIntOld, minInt,
intToText, textToInt, commas,
checkTextOld, hasText, checkTextSame, hasTextSame,
hasTextOrBlank, checkTextOrBlank,
makePlain, makeObject, makeText,
safefill, deindent,

Tag, hasTag, checkTag, checkTagOrBlank,
checkHash,

dog, logAudit, logAlert,
awaitDog, awaitLogAudit, awaitLogAlert,

Key, doorWorker, doorLambda,
fetchWorker, fetchLambda, fetchProvider,
sealEnvelope, openEnvelope,
composeCookieName, composeCookieValue, parseCookieValue,

}
export default defineNitroPlugin((nitroApp) => {
	Object.keys(whatWeImported).forEach((name) => {
		if (!globalThis[name] && whatWeImported[name]) globalThis[name] = whatWeImported[name]
	})

	/*
	and, also do these below
	Nuxt imports useRuntimeConfig and setResponseStatus into files under /server/api
	but if code there calls down into a function in an icarus file outside of that folder, they're not defined
	you were passing them around and saving them in a module variable, which was cumbersome
	instead of that, we pin them global:
	*/
	if (!globalThis.useNuxtApp        && typeof useNuxtApp        == 'function') globalThis.useNuxtApp        = useNuxtApp
	if (!globalThis.useRuntimeConfig  && typeof useRuntimeConfig  == 'function') globalThis.useRuntimeConfig  = useRuntimeConfig
	if (!globalThis.setResponseStatus && typeof setResponseStatus == 'function') globalThis.setResponseStatus = setResponseStatus
	//the other one of these is $fetch, of course, but somehow it's already defined in icarus files, so we're not messing with it
})
