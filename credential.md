
# Credential System

## Direction: unify credentials through one endpoint, one store, one envelope

The credential system flows through one endpoint (`/api/credential`), one store (`credentialStore`), and one pattern. Email and phone one-time codes migrated in from the old `/api/otp`, which is deleted.

`Get.` returns a complete snapshot of every credential type in one response, `attachState` assembles that snapshot, and `apply()` in the store unpacks it into refs. Adding a new credential type means extending attachState and apply — not creating a new endpoint.

**Envelopes unified, then retired.** The provisional state of every multi-step flow rides a Challenged. row in credential_table, found by userTag: the totp secret and the wallet nonce in the row's json, the otp answer in the trail as a hash. The brownie, one localStorage entry holding a sealed letter of notes, carried totp enrollments and otp challenges from August 2026 until September 7, 2026, when brownieless.md moved them onto rows; it stays in the code, empty and running, until anonymous-users.md decides where a person with no account keeps their state, since a browser-held letter is one of that document's candidates. No temporary cookie exists, and the browserTag is cold3's one cookie. The sudo hour, when it comes, is a row or a column on the Browser. row rather than a note.

**Reducing fetch calls is the goal.** A page load should be one GET to the credential endpoint. That one response tells credentialStore everything: which credentials exist, what their display values are, and whether any multi-step flows were interrupted. Components render from the store. When a user takes an action (enroll, remove, prove), that's one POST, and the response includes a fresh attachState snapshot so the store stays in sync. The number of fetch calls should be proportional to the number of user actions, not the number of credential types.

`/api/otp` is gone: `SendTurnstile.` and `Enter.` became `OtpSendTurnstile.` and `OtpEnter.` on `/api/credential` (both require a signed-in user — the early-userTag design will later open them to signup), and `FoundEnvelope.` dissolved into `Get.`.

## Current endpoint and store map

**`/api/credential` + `credentialStore`** — the credential system, and the only one: Browser, Name, Password, TOTP, Wallet, OAuth removal, and Email and Phone all ride here. Every successful response includes `attachState` (full credential snapshot). Store exposes refs and methods for all credential types. Used by CredentialPanel and its sub-components (SetPasswordForm, TotpPanel, WalletPanel, etc).

Actions: `Get.`, `SignUpAndSignInTurnstile.`, `SignIn.`, `SignOut.`, `SetName.`, `RemoveName.`, `SetPassword.`, `RemovePassword.`, `CheckNameTurnstile.`, `GetPasswordCyclesTurnstile.`, `CloseAccount.`, `TotpEnroll1.`, `TotpEnroll2.`, `TotpRemove.`, `TotpValidate.`, `WalletProve1.`, `WalletProve2.`, `WalletRemove.`, `OauthRemove.`, `OtpSendTurnstile.`, `OtpEnter.`, `EmailRemove.`, `PhoneRemove.` (the OAuth prove flow isn't an action here — it's a browser navigation through `/api/oauth/*`, where the signIn callback writes the row directly)

**Email/phone one-time passwords** ride the same endpoint and store, and hold no cookie of their own. Live challenges are Challenged. rows in credential_table: `credentialOtpGet` projects the viewer's own live challenges beside her address list from the one query it already runs, `attachState` builds `task.otps` from them as the non-secret display parts, and the answer is a hash in the trail. The store reads that snapshot and holds nothing durable itself. Recovery after a refresh needs no round trip at all: the server render paints the enter boxes on first paint, and every response carries the full picture. The store's mounted follow-up still asks `brownieHeld()` and fires only for a browser holding an old letter, fetching nothing new; it leaves with the brownie's removal.

# Envelope and cookie analysis across credential types

## No envelope needed

These credential types are single-step operations with no provisional state.

**Browser** — server sets it on sign-in, done. Uses the httpOnly session cookie (`browserTag`), which is a separate system from enrollment envelopes.

**Name** — one call to set or remove. No multi-step flow.

**Password** — one call. Changing an existing password requires the current password in the same request, but that's validation, not a multi-step flow.

## Provisional state that survives reload

These are multi-step flows where the user might refresh the page mid-enrollment, so the state between steps has to survive a reload — both as Challenged. rows in credential_table, found by userTag, so any browser signed in as the user can finish.

**TOTP** — 2-step enrollment. `TotpEnroll1.` generates a secret and writes it into the json of a `Totp.` Challenged. row, hiding any earlier start. `TotpEnroll2.` reads the start, validates the user's 6-digit code, and saves the secret as the Proven. row; `TotpClear.` hides the start. One enrollment per user at a time, twenty minutes from the row's row_tick, checked at every read. Recovery: `credentialTotpGet` returns the enrollment beside the proven secret from one query, `attachState` carries it in every snapshot, and the page renders the enrollment whenever the snapshot carries it, on first paint included.

**OTP** — 2-step challenge (send code, enter code). `OtpSendTurnstile.` generates a code, writes its hash to the trail, and writes an `'Email.'` or `'Phone.'` Challenged. row carrying the provider and the challenge's tag, one row per live challenge, hiding the earlier live challenge to the same address. `OtpEnter.` finds the row by the user and the tag, checks its twenty minutes, and hashes the guess into the trail's answer message. **Multiple simultaneous challenges** — several rows stand at once, one per address per user; a user might authenticate both their email and phone number at the same time. Recovery rides the same snapshot: `task.otps` carries the non-secret display parts on every response.

## No reload to survive

These flows hold nothing across a reload, because a reload restarts them.

**OAuth** — since svelteless, no envelope of ours at all. The flow is a browser navigation run by @auth/core inside the apex worker; the transient state of the dance (CSRF, PKCE) lives in Auth.js's own short-lived internal cookies, and our part begins when the signIn callback writes the credential row directly.

**Wallet** — no envelope. Prove step 1 writes a Challenged. row with the nonce and the connector in its json and hands the page the nonce, which the page embeds in the SIWE message the wallet signs; step 2 finds the challenge row by the nonce in the signed message, verifies the signature, hides the challenge, and writes the proof with the nonce that proved it. The signing happens in-page via a wallet popup (MetaMask, etc.), so there's no navigation away, and a refresh restarts the flow because it kills the pending signature request.

## Unification direction

Resolved, twice. In August 2026 the brownie held it all, totp's singleton as one note per user and otp's multiplicity as one note per challenge. In September 2026 brownieless.md superseded that with rows: every flow's provisional state is a Challenged. row found by userTag, with no browser binding, and the brownie stands empty pending its removal. That is what runs today.

# Credential events and audit trail

**Done: the audit trail lives in ledger_table, and credential_table is a snapshot.** Every addition, deletion, and mutation of a credential writes a ledger row recording who did it, at which browser, from what address, and when — full and verbose, because that table exists to be written to constantly and read rarely. Freed of carrying its own history, credential_table is what it looks like it should be: the currently correct picture, edited when something changes and emptied of a row when the row's absence is the truth. The ledgerathon wrote the rows in September 2026 and the hideless sprint converted the table by December 3, 2026.

## Current state: edit and delete, with the ledger as the record

`credential_table` holds one row per credential held or flow in flight, and `event_text` says which: Challenged. for a flow in flight, Proven. for a credential held. A change edits the row in place, a removal deletes it, a finished flow leaves its row the moment the code knows, and every one of those writes its ledger row from the function that mutates. That a user typed an address is a ledger row and never a credential row. Four unique indexes turn the rules the code checks into rules the table enforces: one session per browser, one name, password, and totp per user, one holder per proven name, address, or wallet, and one account per oauth identity. There is no hide column, and `credentialRows` in level3 is the one read every credential function starts from.

A user who enrolls TOTP, removes it, and enrolls again holds one Totp. row, and the ledger holds the three acts with who, where, and when, which is more than a hidden row could ever have carried.

## The road not taken: event rows replace hiding

This was the competing answer, and it is worth keeping because it is the one that made credential_table the shape it is today, and because the reasoning is what the decision above was made against. It kept history and current state in one table: instead of hiding credential rows, write new rows with event numbers. A credential's lifecycle becomes a sequence of rows ordered by `row_tick`:

- Event 4 (proven): credential is active — the user has a password, a TOTP enrollment, a browser sign-in
- Event 1 (removed): credential is no longer active

No rows are hidden. The history accumulates. The current state is determined by looking at the most recent event for a given credential type.

## The watermark pattern

An event-1 row acts as a watermark — everything before it is dead, everything after it is alive.

**Browser** is the cleanest example. A user signs into 5 browsers (5 event-4 rows, each with a browserHash in hash_text). Then they sign out. Instead of hiding all 5 rows, write a single event-1 row of type Browser. Any browser sign-ins with an earlier tick than the most recent event-1 are dead. Any sign-ins after it are alive. One removal row wipes the slate without touching the original rows.

**TOTP** works naturally. Enroll: event-4 row with the secret in the note. Remove: event-1 row. The secret in the event-4 row ties the pair together — and TOTP secrets are globally unique. But even without linking, the watermark tells you the current state: most recent row for type Totp is event 4? Enrolled. Event 1? Not enrolled.

**Name** is the same shape. Set a name: event-4 row with f0/f1/f2. Remove it: event-1 row. Change it: event-4 row with the new name (the previous event-4 is now superseded by a later one). History shows every name a user has had.

**Password** — most recent row tells the current state. No natural identifier linking old and new hashes, but none needed. Whether to retain old hashes is a policy decision (detect password reuse vs don't store credentials longer than necessary), not a structural problem.

**OTP addresses** (email, phone) coming to credential_table will have natural identifiers in the f0/f1/f2 fields. Event 2 (mentioned) and 3 (challenged) start to earn their keep here — a user mentions an email, gets challenged with a code, validates it. The full sequence is recorded.

## Provisional state: the fork, decided

Two futures competed for provisional flow state: relocate the envelope cookies into the brownie, or eliminate them into credential_table Challenged. rows. The brownie won (August 2026) — both totp and otp ride as notes, and the trajectory record stands at three steps, each simpler: OTP started with `code_table` (a dedicated table for challenge state), refactored to envelopes in cookies (eliminating the table), then to notes in the brownie (eliminating the cookies). Rows remain available case by case for future state that wants durability or cross-device reach — nothing built today needs it.

**Reopened, September 2026.** The fork was decided days before jsonb entered the menu, and the objection that carried it — a dedicated table or sparse columns per type — does not apply to a json cell on a row that already exists. brownieless.md took the fourth step in September 2026: the provisional state of all three flows became json on credential_table's Challenged. rows, found by userTag, and the letter carries nothing. The brownie itself stays in the code, empty, until anonymous-users.md decides whether a person with no account keeps their state in the database or in the browser; the removal is written and waits on that.

## Browser binding: a brownie rule, not a row rule

A flow that rides the brownie must be started and completed at the same browserHash. The letter is a bearer token in the client, so it is bound to the browser at the door — `openBrownie` wipes the notes of a letter whose sealed browserHash disagrees with the one the request's cookie proves — and no flow re-checks it. A flow that rides a Challenged. row has no such need: nothing presents a row, the query is by user_tag, and the signed-in session a request does present is already tied to the user by the Browser. row. All three flows moved to rows in September 2026 and bind to no browser: any browser signed in as the user shows the qr code and can finish, a wallet's challenge is found by the nonce in the signed message with the signature as the proof, and an otp challenge is found from the user by its tag with the code in the inbox as the proof — so "requested on laptop, reading email on phone" now finishes on the phone. With no flow left in the brownie, the letter's browser binding guards nothing, and leaves with the removal pass.

## The userTag problem: early assignment for new users

TOTP is simple — a user adding TOTP is always already signed in with a userTag. But for signup flows (username+password, email, SMS), this is a brand new person at a browser. They have a browserHash (always), but no userTag. And credential_table requires a valid userTag on every row.

The solution: generate and assign a userTag immediately, at the very first moment there's anything about a person at a browser worth remembering. A userTag is just a random 21-character string — generating one commits to nothing. The moment someone starts any enrollment flow, mint a userTag, write a Browser. Proven. row tying it to their browserHash, and provisional credential rows have somewhere to live.

This means a userTag no longer implies "this is a user" — it implies "this is an identity we're tracking." The distinction between a signup-in-progress and a full user lives in what credentials have reached Proven., not in whether a userTag exists. This is the right foundation anyway — the system needs to reason about what credentials a userTag has (creator vs fan vs staff), not just whether the tag exists.

Orphaned userTags (abandoned signups) are not a problem — Challenged. rows expire naturally after 20 minutes.

**Two sprints, one seam.** The brownieless sprint of September 2026 codes every credential flow for a person who already has a userTag: the endpoint resolves the signed-in user from the Browser. row and hands the flow a userTag, and the flow functions in level3 take a userTag and never a browserHash. That is the add-a-credential direction, the one that runs today. Sign-up is the other direction and a later sprint: a stranger arrives at a browser with no userTag, and the work is the step above the flow functions, minting the tag and writing the Browser. row at the first moment there is something to remember, then calling the same flow functions with it. Keeping the flow functions ignorant of browsers is what makes that seam clean: sign-up changes who calls them, not what they do. otp was built first and with sign-up in mind, which is why a browserHash once reached its functions; brownieless removes it, and the sign-up sprint puts the browser back where it belongs, above the seam.

## Pre-user activity: the visitor who acts before signing up

The early userTag isn't only about credentials. The happy paths that matter most start with a person who does something before any signup exists: they favorite a post, follow a creator, close the browser, and come back the next day — and their stars and follows are still there. Amazon trained everyone to expect this shape: a brand-new person fills a cart without being forced through signup, and when they finally check out and sign in, the ephemeral cart and the account merge. We don't have a cart, but favorites and follows are the same pattern — state accumulating for an identity we're tracking, before it belongs to a user we've authenticated.

That's what the early userTag would be for, and it is one of three candidates anonymous-users.md weighs for where that state lives, beside rows keyed by the browser alone and a sealed letter held by the browser. Under "a userTag is an identity we're tracking," pre-signup stars and follows are ordinary rows against the early tag, and signup moves nothing: the tag the person has been using simply acquires proven credentials. The genuinely hard case is the other direction — a visitor accumulates activity as a tracked identity, then signs in to an account that already exists — and now two userTags hold state that needs combining, deliberately and exactly once. The lazy-user flows sketched at the bottom of otp.md (enter a code tomorrow, sign in from a second device without finishing the first) are all variations of this.

These flows matter to the storage decisions, not just to signup: what lives in tables against an early tag versus what the page holds locally before any tag exists follows the pattern in force — provisional state as json on Challenged. rows since September 2026, durable state as Proven. rows, both in credential_table — and the signup-era question is where each piece of a not-yet-user's state belongs on that line. Designing the visitor-first flows may motivate or even decide those choices — get them right early, because they're the front door. The signup-side design these flows imply — one-finger first-night accounts, returning without a duplicate, the strengthening ladder — is its own line of work; the concern here is only what state such an early tag parks and where.

## One query, application logic sifts

One query gets all rows for a user, ordered by tick (a few dozen rows at most). `attachState` already assembles the complete picture — it would change from four separate queries (browser, name, password, totp) each filtering by `event_text: 'Proven.'` to one query, walking the rows and applying watermark logic per type. Mentioned. and Challenged. provisionals come back in the same query — no extra round trip for recovery.

Under that design the stage column would have become the actual mechanism rather than dead weight. What happens to `event_text` under the decision above is genuinely open: a snapshot table has no use for a lifecycle vocabulary, but a live challenge is in-flight state rather than history, so mentioned and challenged may want a home that proven does not. That question opens when the migration is planned, not before.

# Credential integration status

## Fully integrated (credential_table + credentialStore + CredentialPanel)

**Browser** — sign-in sessions. hash_text=browserHash, the hottest lookup in the application, riding credential13. Single-step, no envelope. `credentialBrowserGet/Set/Remove`.

**Name** — username with three forms. f0=normalized (route slug, unique), f1=formal (canonical), f2=display (user-chosen, also unique). Single-step. `credentialNameGet/Set/Remove/Check`.

**Password** — hash_text=hash, note={cycles} with cycles a real number. Single-step, client hashes with pbkdf2 before sending. `credentialPasswordGet/Set/Remove`.

**TOTP** — note={secret} (base32; a key, not a hash, so it rides the note). Two-step enrollment with the provisional secret riding the json of a Challenged. row (September 2026; the brownie note and the envelope cookie before it are retired). UI in TotpPanel with sub-components (TotpInput, TotpText1, TotpText2). Mobile detection via `browserIsBesideAppStore()`. The flow lives in level3 (`credentialTotpEnroll1/Enroll2/Clear`, with `credentialTotpGet` returning the enrollment in flight) so grid tests can walk it against rows; the endpoint branches are thin. `credentialTotpGet/Set/Remove` for the stored enrollment.

**Wallet/Ethereum** — the address rides the f triad per `validateWallet`: f0=lowercased to match as unique, f1=f2=the EIP-55 checksummed face; zero, one, or two proven addresses per user, held as peers, and no two users can hold the same one. Two-step prove flow with no envelope: step 1 hands the page a nonce that the signed message carries back, and step 2 finds the challenged row by it (no cookie — signing happens in-page via wallet popup). UI in WalletPanel, wagmi lifecycle in wagmiStore (Pinia), wagmi loaded on demand via `wagmiDynamicImport()` and viem via `viemDynamicImport()` (viem is full-stack — the worker validates SIWE signatures with it too). Two connectors: injected and WalletConnect, and the challenged row records which one, beside the nonce; the proven row records the nonce of the challenge that proved it. First credential type to write events 2/3 (mentioned/challenged in WalletProve1). The prove flow lives in level3 (`credentialWalletProve1/Prove2`) with the cap and one-holder rule enforced by `credentialWalletRefusal`/`credentialWalletHolder`; `credentialWalletGet/Set/Remove` round it out.

**OAuth** (Google, Twitter, Discord, GitHub) — since svelteless, the flow runs on @auth/core directly inside the apex worker: the catch-all at `site/server/api/oauth/[...all].js` owns every url under `/api/oauth/*`, a hidden form POST starts a browser navigation through the provider, and our signIn callback writes the credential row directly, with one-shot `?oauth-done` hints carrying the outcomes that owe the user a word. Provider list in `oauthProviders()` factory keyed off `.env.keys 'oauth, providers, public'`. UI in OauthPanel inside CredentialPanel. Per-row layout: note={provider, identifier, handle, name, proof}, with proof the `{account, profile, user}` auth.js slice as real nested json, a provider's null handle or name becoming an absent key, and identifier carrying the claim check on the credential14 expression index. Writes Challenged. (note={provider}) when the flow starts and Proven. in the signIn callback. `credentialOauthGet/Set/Remove/Parse/Challenge`.

**Email/Phone (OTP)** — any number of addresses per user, all peers, no main or default. f0/f1/f2 = normalized/formal/display forms from `validateEmailOrPhone`; type `'Email.'` or `'Phone.'`. Each address's lifecycle is event rows: Mentioned., Challenged. (json={provider, tag}, `Amazon.`/`Twilio.`, so time-to-prove per provider is queryable), Proven. (json={tag}, naming the challenge that proved it) — current status is the highest visible event, and remove hides the whole lifecycle. A proven address is held: no other user can be challenged at it or claim it (outcome `Held.`, checked at send and again at enter to close the race where two users held live codes). Otp flows require a signed-in user from send through enter, full stop — each Challenged. row belongs to the userTag that started it, and enter finds only hers (outcome `Expired.` for anyone else's tag, `SignedOut.` with no session at all) — until the early-userTag design opens these flows to signup. Two-step challenge with each live code a Challenged. row of the user's, several at once, the answer a hash in the trail; all codes are entered in the TopBar `OtpEnterList` box, one enter system for demo and credential flows alike. UI in EmailPanel and PhonePanel. One level3 family does all of it, taking type as a parameter: `credentialOtpSend/Enter/Get/Remove/Holder/Mentioned/Challenged/Proven` (the endpoint resolves the signed-in userTag and passes it down; no browser binding, so a code requested on a laptop can be entered on a phone signed in as the same user).

## Future wallet types, mapped

The road ahead for cryptocurrency credentials, positioned by the August 2026 f-triad repair. Ecosystem neighbors like Doge. or Solana. arrive as new type_text values with their own validate and prove flows — different address formats, different signature schemes, genuinely new ways to sign in, which is what type_text exists for; f0 is whatever exact string that type's validate mints for matching. EVM network variance like Base is proof metadata, not identity: an address is the same address on every EVM chain, and an ordinary wallet's signature proves key control regardless of chain. The one place chain matters is the smart-contract-wallet corner, where EIP-1271 verification asks a contract deployed per chain — so if we ever verify proofs against multiple chains, challenge and proven rows grow note {chain}, absent meaning mainnet. Neither future needs a migration.

# Consumer identity menu

All seven types are integrated now, so the precondition this waited on is met and what remains is a judgment about timing. The per-type dev panels collapse into a single unified "ways to identify yourself" menu. Discord and X sign-ins alongside MetaMask and WalletConnect wallet connections alongside email/phone OTP alongside TOTP and password, one coherent surface for the user.

Under the hood nothing changes — per-type stores, endpoints, and reconciliation logic carry over unchanged. It's purely a template and UX question. The dev panels (CredentialPanel and its sub-components) stay as a diagnostic tool during integration; replacing them before the underlying credential system is stable would just mean throwing away the replacement.

# Scenario brainstorm: realistic corner cases

Complex-but-realistic scenarios collected ahead of the guards that will handle them. Later these become a test suite — simple and expressive, hitting the scenarios without being pedantic or verbose. The users in these stories are chaotic, not malicious.

## The mistyped address

Alice adds al@gmail.com but never completes the proof — we sent a code, she got sidetracked, the challenge expired. A week later, Alfred enters the same al@gmail.com. We allow it: Alice's unproven mention doesn't reserve the address for her exclusively.

Then Alfred completes the proof — and the story rewrites itself. The address was Alfred's all along; Alice had typed her own address wrong. Alfred now holds al@gmail.com as a proven credential. The table still remembers that Alice mentioned it — nothing is erased — but the address belongs to Alfred.

Now Alice, still certain that address is hers, types it again. This time we don't send a code: the address is held by another user's completed proof. We record her mention — the table quietly accumulates evidence that she keeps trying — but no challenge goes out. The first time, we had no reason to doubt her, so we trusted her with a code. This time, we know she's wrong.

The rules this scenario fixes:

- An unproven mention reserves nothing. Only completed proof claims an address.
- A proven claim blocks challenges to that address from *other* users. We record the mention, a Mentioned. row, and stop there — no code is sent. (The holder herself can still be challenged at her own address — that's proving it again, sudo, or signing in a new device.)
- History survives every turn. Alice's mentions, her expired challenge, Alfred's proof — all of it stays in the table.

A neighboring corner: both users hold live challenges to the same address at once (rate limits allow two back-to-back codes), and Alfred proves first. If the claim check runs only at send time, Alice's still-live code would be accepted too, and two users would hold proof of the same address. So the check runs at enter time as well as send time — the second proof records the mention and declines the claim.

## Outcomes name remedies, not causes

Users sharing browsers, tabs, and inboxes produce combinatorial chaos, and we can't add a new outcome and a new component branch for every permutation. What keeps the outcome vocabulary bounded is a rule: an outcome names the user's *remedy*, never the internal cause. `Expired.` already collapses at least four causes — timed out, guesses exhausted, replayed envelope, trail mismatch — into one outcome, because the remedy is identical: request a new code. `SignedOut.` collapses not-signed-in, signed-out-mid-flow, and wrong-user-at-a-shared-browser, because the remedy is one sentence. Causes are combinatorial; remedies are few by nature — try again, wait, get a new code, sign in, you can't do that.

Guards follow the same discipline: each is a general invariant that answers scenarios nobody has imagined yet (`Held.` encodes "one holder per address"; `SignedOut.` encodes "same signed-in user, send through enter"), never a check written for one story. And component branches are copy only — the store applies state uniformly, so a new outcome costs one sentence per surface, not new state logic.

There's a security dividend too: causes describe the system and other users, while a remedy describes only what this caller should do next — so a response vocabulary that never names causes can't inadvertently leak how a guard works, why it fired, or facts about other accounts to a malicious caller. The `Held.` oracle below is the one place a remedy unavoidably implies a fact about another user, which is why it gets its own entry.

Red flags that mean this is breaking down: an outcome whose copy needs to vary by cause (remedies were merged wrongly); a component consulting local state to figure out what an outcome meant (ambiguity leaking out of the server); a proposed outcome that names a scenario instead of a rule; the same outcome-to-copy list appearing verbatim in a fourth component (time for a shared map, and not before).

## Three tiers of page response, and where the middle one will live

When a refusal arrives, the page has three tiers of response. A sad path or mild chaos within a valid session gets an in-place notification — the user can act on the remedy right where they are. When the spa catches itself holding session state the server contradicts (a ready button posts, and the server answers SignedOut.), the middle road: end the spa with a full navigation home, rebuilding everything from server truth — short of blowing up with error, but not continuing on state we know is wrong. And when the request is something only our own bug or potential malice could produce: toss, and the error page.

The middle tier isn't a credential thing. A stale tab will eventually click for the next page of a feed too; the detection is the same everywhere (the store believed in a session, the server says there isn't one) and so is the response. So when a second surface needs this, the check moves to the seam every response passes through — fetchWorker, or apply in a store — rather than being copied into component branches. OtpRequestComponent's SignedOut. branch is the first instance and the reference for the pattern. Outcome copy stays per-surface; the stale-session response is surface-independent.

**Known second surface, deferred to its own sprint.** Today every other signed-in credential action still answers the stale tab with tier three: the else-branch in credential.js is `if (!user) toss('state')`, so a stale tab clicking Sign Out — probably the single most likely stale-tab click on the site, after signing out from another device signs you out everywhere — gets the error page, as does Remove Password, TotpRemove, and the rest. That's tier-three punishment for tier-two innocence, and it's the trigger for the site-wide standardization: gate those actions gracefully and move the navigation response to the seam. Two design questions wait there. First, the enter box's SignedOut. currently covers both "no session at the server" (stale — navigate) and "signed in as someone other than the challenge's owner" (consistent state — must not navigate, or a shared browser reload-loops), so a seam-level rule needs those distinguished, probably by splitting the outcome into two remedies. Second, a navigation response living in a store is page-only code in universal territory — the pageStore ttd's warning — so the seam might belong in a component-layer wrapper instead. A sweep of existing full navigations (July 2026) found no other middle-tier instances to convert: everything else that leaves the spa is an external protocol handoff (otpauth:, wallet deep-link), a deliberate teardown into a server flow (the oauth form POST), an error-tier exit (error.vue, error2.vue), or a dev-tool reload button.

**Known third surface, deferred: the page has no clock on provisional state.** A totp start and an otp challenge each live twenty minutes, and the server enforces that at every read. The page knows nothing of it. It draws the qr code or the enter box from the last snapshot and keeps drawing it until another snapshot says otherwise, so a user who was interrupted and comes back an hour later learns the flow died only by typing a code, hearing Expired., and watching the ui collapse with no words — the same experience as cancel, which the September 2026 smoke of the distracted-user path confirmed. A more sophisticated page would carry each provisional item's deadline in the snapshot, row_tick plus the twenty-minute constant, and at that moment either fall back silently to not-started, or show a line saying this code has expired and offering to start again. Either is one rule for every provisional flow, totp and otp alike, and wallet if its flow ever resumes across a refresh, so it wants doing once, en masse, rather than per panel, and nothing blocks it now that every flow's provisional state is a row with a row_tick to read the deadline from. The server stays the clock either way; the page's timer would be a courtesy to the person, never the enforcement.

## The Held. outcome is a quiet enumeration oracle — recorded, accepted

The notification copy is deliberately vague, but the API response still says `outcome: 'Held.'`, and a signed-in user reading their own network tab can probe addresses one at a time: Held. means registered and proven here, success means unclaimed. Three properties temper it, all by design rather than luck: every probe costs a turnstile solve; probing requires a signed-in account, so it's attributable; and every probe writes a Mentioned. row under the prober's own userTag — an enumeration campaign generates its own evidence trail as it runs, and those mentions are exactly the "confused user keeps typing an address that isn't theirs" record from the mistyped-address scenario above, now doing double duty as audit.

We don't hide the outcome, because making Held. indistinguishable from success would lie to the legitimate case it exists for — Alice, who typed her own address wrong and deserves to be blocked with a word. If probing ever shows up in the mention rows, the guard sketch is credential-level: rate-limit Held. responses per requesting user, and alert on mention-row bursts.
