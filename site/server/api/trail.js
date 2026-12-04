
import {
trailRecent, trailCount, trailAdd,
hashText,
} from 'icarus'

export default defineEventHandler(async (workerEvent) => {
	return await doorWorker('POST', {actions: ['Get.', 'Set.'], workerEvent, doorHandleBelow})
})
async function doorHandleBelow({door, body, action}) {
	let r = {}
	r.sticker = Sticker()

	checkString(body.message)//not checkText yet: this is what a person typed in the demo box, edge spaces and all
	let message = body.message.trim()//so trim it once here, and hash, count, and store the trimmed text below
	r.hash = await hashText(message)

	if (action == 'Get.') {
		r.count = await trailCount(message, 30*Time.second)
		r.recent = await trailRecent(message)
	} else if (action == 'Set.') {
		await trailAdd(message)
	}

	return r
}
