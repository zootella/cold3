# brownieless

The plan for the sprint that retires the brownie and the page-held envelope. Three credential proof flows have a gap in the middle — totp between the qr scan and the first code, wallet between minting a nonce and receiving the signature, otp between sending a code and hearing it typed back — and today each keeps something across that gap outside the database: totp and otp as notes in the brownie, the sealed letter in localStorage, and wallet as a sealed envelope the page holds in memory. After this sprint each keeps it in the database, on the Challenged. row credential_table already writes or gains at the start of the flow, with the trail carrying the one value a hash can carry. The database becomes the only place that knows what a user is in the middle of, which is the right shape for serverless code in replicated isolates, where no instance can be trusted to remember anything for the next request.

Nothing about what the flows do for the user changes, and no migration is needed: credential_table's json column and level2's json-path filter already exist, so the whole sprint is code. It is the first of a run of simplifications, ahead of the smaller dog, and it reopens a fork credential.md recorded as decided in August 2026, two days before jsonb arrived and removed the objection that decided it.

One correction to read the sections below with. Where they say a Challenged. row is hidden when its flow finishes, cancels, or is replaced, read deleted: the hideless sprint, done December 3, 2026, took the hide column out of every table, so a finished flow leaves its row the moment the code knows, a challenge becomes its proof by an edit of the same row, and the ledger row written at each of those moments is the record the hidden row used to be. The questions below that were deferred to the credential_table pass were settled the same way.

The flows appear below from simplest to most involved: totp, then wallet, then otp. Each has the same four parts: how it works today, exactly, in every place its data lands; how it works brownieless; the testing and refactoring steps; and notes worth carrying into the work. The values in every example are one set, minted by icarus itself with Tag, hashText, the validators, and the real keys opened the way the test runner opens them, so where a value recurs it recurs exactly, and where two differ they visibly differ. Strings are quoted and numbers bare, as in the code.

```
Alice, the user                       userTag      '8quOfIYWkS1cmzj6nsgMm'
her browser's cookie                  browserTag   '2hbhlTd8iNjCYWeDIGuvQ'
what the server keeps of it           browserHash  'LS3EXO6W6XTR6N6FYZJAY56WBDOV2XHPJSSF2I2BRUAKWLCJANBA'
her address, the matching form        f0           'alice@example.com'
the form for apis                     f1           'alice@example.com'
the form the user sees                f2           'alice@example.com'
the challenge                         tag          'swrRT6UA0ZiywklAdfya7'
an earlier challenge it replaces      tag          'Pmkw6rA0gstWZSDpuPHU3'
the code we sent                      answer       '4471'
the letter that helps her find it     prefix       'B'
when the challenge started            start        1788557850091
twenty minutes later                  expiration   1788559050091
her authenticator secret              secret       'SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU'
her wallet, the matching form         f0           '0x8ba1f109551bd432803012645ac136ddd64dba72'
the checksummed form for apis         f1           '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
the checksummed face the user sees    f2           '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
the nonce the wallet signs            nonce        'ygJTo9qkhSTeRoUQg44Kx'
the brand in the message              brand        'e.fans'
```

Tags are twenty-one characters of base62. A hash is thirty-two bytes, fifty-two characters of base32, and the same text always hashes the same; a totp secret is twenty bytes, thirty-two characters of base32, a key rather than a hash, which is why hash_text, guarded to the shape of a hash, never holds one. The three forms of an address are one string for email and diverge for a wallet, which is why all three are always shown. Every credential_table row also carries row_tag, row_tick, and hide, filled by the query helpers, and every trail row row_tick and hide the same way. credential_table's event_text column holds the stage of a row as a word, Mentioned., Challenged., or Proven. The shapes are the hosted database's as of September 6, 2026. otp also writes a ledger row at send, the whole task the lambda returned, and the document leaves it out: nothing reads ledger_table, the row is a record beside the flow rather than a part of it, and a later pass adds many more like it.

**The two sealed shapes.** An envelope is what sealEnvelope makes: a letter object, given an action and an expiration, encrypted under the envelope key into an opaque text the server alone can open, and openEnvelope refuses a letter whose action doesn't match the purpose it was asked for. The brownie is one envelope with the action `'Brownie.'`, whose letter holds a browserHash above a list of notes, each note with a type, an expiration, and an owner; the page parks the text under the localStorage key `brownie`, fetchWorker puts it in the body of every POST, and doorWorker opens it into door.brownie and reseals whatever request code left, answering the page with BrownieSet., BrownieDelete., or nothing. The browserHash is the letter's binding to one browser: sealBrownie stamps it fresh from the request's cookie every time it seals, and openBrownie compares it to the request's browserHash on every open and wipes the notes when they disagree, so a letter transplanted to another browser arrives empty and the response deletes it. That check is the door's, in level2, and every flow relies on it rather than repeating it; the owner on each note is the second binding, and the flow functions check that one themselves, touching only notes whose userTag is the signed-in user's. On the wire and in storage a sealed letter is opaque text; the totp letter below, sealed, is this:

```
'T6AR0y4Adc3Eh4mPZk0JYUSJ277vTduEXEXSUCJlU1xHsuYAJqnLpW0tpppPraXpMtkw3OVFeTBatlLP8f1obopbNPzkm3yuHNe11dddEdVJoMUrxRvYpJBOOJiwZU5vOit0R3qir7Wibb3PQaLniiw3M7SOiXtbap6xaPlXiM7AlZKwKFdZXHE6VM2ReMway0ZGP4a3iiinCaa83JLH2kTqE9nijjnRvMGp9kKZclNIUQknqLfnMPaoNrs2mECuIQzQUZU3swYwn0WzlzZbHfHIezFpzec7mjLvmZ3Q9oxe1YwlIBJpDgRJl2w6daEv7ZxUlifXmBxNZ5IwUCbILJmiuiOpnpUid6R2cDTbVGin9BfKiT3XypiK'
```

It was sealed with the real envelope key on a workstation and carries the dummy values above, bound to a browser that doesn't exist, so it opens to nothing anywhere. The flows below show letters open, as request code sees them, and never the ciphertext again.

**Rules every flow follows after the sprint.**

- The provisional record of a flow is a Challenged. row in credential_table, found by user_tag. That query is the whole of the owner binding: the brownie needed an owner on every note because one letter held every housemate's notes, and a row needs nothing beyond the column it already has. The brownie's other binding, the letter to the browser, defended a bearer token in the client against being copied, and a row is not one: nothing presents it, and the only thing a request presents is the signed-in session, which the Browser. row already ties to the user. So a start binds to a browser only where the flow itself has a reason, decided flow by flow as each is reached, and otherwise hash_text stays blank and nothing new enters credential13. Which browser started a flow is who and where, which under data-plan.md belong to the ledger, in a later pass. totp binds to no browser: any browser signed in as her can see the qr code and finish.
- Every flow is coded for a person who already has a userTag. This sprint refactors the add-a-credential direction: the endpoint resolves the signed-in user from the Browser. row and hands the flow a userTag, and the flow never sees a browser. Sign-up is the other direction, where a stranger at a browser has no userTag yet, and it is a later sprint, previewed in first-night-accounts.md and framed in credential.md's userTag section. otp was coded first with sign-up in mind, which is why the browserHash reached its functions; that ambition is deliberately set aside here for consistency, and comes back as the sign-up sprint's job: mint the userTag at the first moment there is something to remember, then call these same flow functions with it. The flow functions don't change for sign-up; what changes is the step above them that answers who this is.
- The row's start is row_tick, its life is twenty minutes, and both are checked at read. Nothing stores an expiration.
- Provisional rows stay. A finished, abandoned, or expired challenged row is evidence that the user tried to start something, and a later audit wants it. Nothing deletes or scrubs one. A flow may hide the starts it finishes, cancels, or replaces, and a hidden row is evidence still; row_tick checked at read is what keeps an abandoned row from acting live. The credential_table pass will decide what a challenged row becomes when the table holds current state, and this sprint makes that easier by having the rows already in place.
- A secret that must be recoverable rides the row's json, and so does context that ties the row into the story the tables tell together, never repeating the row's own columns but pointing beyond them: the challenge that proved an address, the connector a wallet came in over. A value that only needs a yes-or-no check rides the trail as a hash, in a message the flow already looks up, so it costs no new query. Never cold-call the trail with a question like "does this browser have a code out": that is one query per question for every user, nearly all of whom are mid-nothing, and an early otp design built that way was a pile of such queries. The clue that a flow is in flight comes from credential_table, in the queries Get. already makes; only when a flow exists and the user acts does one trail query validate.
- The page is told exactly what it is told today, and never hash_text. The snapshot is assembled entirely from the database, so the server render paints in-flight flows on first paint, and the second round trip the brownie needed after hydration leaves.
- Each step that read a note or opened an envelope now reads a row: one database read, on the order of a hundred milliseconds, on a path where a human just typed six digits or signed a message. The brownie was built to avoid exactly this — "ephemeral state deserves neither a second database nor Supabase's durability" — and this sprint spends it on purpose, because the database is not a second database, it is the first one.

## totp

### How it works today

totp uses the brownie and credential_table. It uses no page-held envelope and no trail messages.

**Alice asks to enroll an authenticator app.** The page sends `TotpEnroll1.`; no brownie arrived, so the endpoint starts an empty letter. credentialTotpEnroll1 first reads credential_table to confirm she has no proven row, then mints a secret and sets one note in the letter, replacing any earlier one of hers. Nothing is written to the database. The letter, as it stands at the end of this request:

```
brownie letter
	browserHash: 'LS3EXO6W6XTR6N6FYZJAY56WBDOV2XHPJSSF2I2BRUAKWLCJANBA'     # the binding: openBrownie empties the notes unless this equals the request's browserHash
	notes:
		- type:       'Totp.'
		  expiration: 1788559050091
		  userTag:    '8quOfIYWkS1cmzj6nsgMm'     # the owner: the flow touches only notes whose userTag is the signed-in user's
		  secret:     'SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU'     # 20 bytes in base32; shorter than a 32 byte SHA-256 hash value
```

The response's snapshot carries the enrollment, which attachState's recover step rebuilds from the note; this is what the page draws as a qr code:

```
task.enrollment
	uri:        'otpauth://totp/cold3.cc%3A%40alice%20%5Bw4%5D?secret=SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU&algorithm=SHA1&digits=6&period=30&issuer=cold3.cc'
	identifier: 'w4'
```

If she cancels instead, `TotpClear.` removes the note and the letter is empty.

**She scans the code and types the first one her app shows.** The page sends `TotpEnroll2.` with the code, and the brownie comes with it. credentialTotpEnroll2 reads credential_table again to confirm she still isn't enrolled, finds her note by owner, checks its expiration, validates the code against its secret, and credentialTotpSet hides any earlier proven row and writes:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Totp.'
	event_text: 'Proven.'
	f0_text:    ''
	f1_text:    ''
	f2_text:    ''
	hash_text:  ''     # we don't put the secret here because hashes in the database are 32 bytes, SHA-256 values
	json:
		secret: 'SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU'
```

Then it removes the note, and the letter is empty. Between the two steps the database knew nothing had happened, and an abandoned enrollment leaves no trace anywhere: the hosted table shows it, every Totp. row Proven., thirty-seven of them, four visible and the rest hidden by re-enrollments.

### How it works brownieless

```
credential_table                                  # written at enroll1, the first record anywhere that an enrollment started
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Totp.'
	event_text: 'Challenged.'
	f0_text:    ''
	f1_text:    ''
	f2_text:    ''
	hash_text:  ''     # blank like every Totp. row; the start belongs to the user, not to a browser
	json:
		secret: 'SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU'

credential_table                                  # written at enroll2, as today, and the challenged row above is hidden in the same request
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Totp.'
	event_text: 'Proven.'
	f0_text:    ''
	f1_text:    ''
	f2_text:    ''
	hash_text:  ''
	json:
		secret: 'SSCLAFVSDO6XNPML7JOHL4C2YGERHQUU'
```

No trail messages, since the secret must be recoverable: every code she ever types is validated against it, the first one at enroll2 and all the later ones against the proven row, which is why that row holds it in cleartext for good. During enrollment it is also what the snapshot rebuilds the uri from, so a refresh puts the same qr code back on the page rather than minting a new one; the qr code is never drawn again after enrollment. The brownie note and letter are gone. The enrollment the page draws is the same object as today, rebuilt from the challenged row's secret on every snapshot, including the server render, so the qr code is on the page at first paint and survives a refresh without the second round trip.

**One enrollment in flight per user.** enroll1 hides every earlier visible start of hers before writing the new row, so there is never more than one visible challenged Totp. row per user, and no read has to rank rows by row_tick, which two writes in one millisecond can share. That is a tightening. Today each browser's letter holds its own note, so two devices could each be mid-enrollment; after, the later start wins, and a code typed from the earlier qr code hears BadCode. against a secret that browser never scanned, and she starts over. Two devices mid-enrollment at once is not a case worth code, and the rule the flow already states for one browser, that starting again replaces an abandoned start, now holds for the user.

**The row lives twenty minutes from row_tick, checked at one read.** A private _totpRead makes the one query for every visible Totp. row of the user, newest first, and sifts it into two blanks-or-secrets: the proven row's secret, and the newest challenged row's secret when its row_tick is under twenty minutes old. Every reader of a start goes through it, so a stale row is inert everywhere at once, the way an expired note dropped at the door. Nothing sweeps stale rows. Three moments hide a start, and each hides every visible start of the user's: a restart at enroll1, a cancel at clear, and the finish at enroll2. The finish is load-bearing: without it she could enroll, remove the enrollment inside twenty minutes, and find the snapshot offering the qr code of the enrollment she just discarded, for a secret her app still holds.

**The four moves.** enroll1 confirms she isn't enrolled and tosses if she is, hides her earlier starts, mints the secret, writes the challenged row with the secret in json and hash_text blank, and returns the enrollment as today. enroll2 reads through _totpRead: a proven secret tosses as today, no live start answers Expired., a code that fails against the start's secret answers BadCode. and leaves the row standing, and a code that passes writes the proven row through credentialTotpSet and then hides the start. get is credentialTotpGet widened to absorb credentialTotpRecover: it reads through _totpRead and returns {secret, enrollment}: the proven secret or blank, and the {uri, identifier} rebuilt from the live start when there is one and nothing is proven, or false. Get is the family's snapshot verb, the way credentialOtpGet sifts every stage into the list the page shows, and folding recover into it is what keeps the server render at one totp query. clear hides her starts, idempotent, because a stale tab can cancel what another tab already finished or cancelled.

**The page is told exactly what it is told today**, task.totpEnrolled, task.totpIdentifier, and task.enrollment, and never a hash or a row. The owner scoping and the twenty minutes live in _totpRead, below the seam, where a grid test reaches them; attachState reads get's two fields and decides nothing.

The audit of the change, property by property. One restriction is dropped on purpose, nothing else gets weaker, and the last two rows get stricter.

```
the secret is authentic    today: sealed in the letter under the envelope key    after: exists only as a row the server wrote
from this browser          letter.browserHash, compared at the door              not checked: a row is not a bearer token, and any browser signed in as her may finish
for this user              note.userTag, matched by the flow                     user_tag, in the query
fresh                      note.expiration, filtered at open                     row_tick plus twenty minutes, in _totpRead
for this purpose           note.type 'Totp.'                                     type_text 'Totp.' and event_text 'Challenged.'
finished                   the note removed at enroll2                           the row hidden at enroll2
cancelled                  the note removed at clear                             the row hidden at clear
the page is told           {uri, identifier}                                     the same
the page can send          any brownie; only ours opens                          nothing; the page sends only the code
restarted                  the note replaced, in this browser's letter           every earlier start hidden, in every browser
finished elsewhere         recover declines while the stale note ages out        enroll2 hid every start, and get declines while anything is proven
```

### Testing and refactoring steps

The grid tests that walk this flow today are the totp enroll suite — the whole flow from secret to saved enrollment, cancel and wrong code and enrolling twice, notes scoped by owner on a shared browser, and recover for the person who started it — plus two that test the letter itself, "totp in the brownie," one shared with otp that puts an email, a phone, and an enrollment in one letter, and two that read the secret back through credentialTotpGet, set-re-enroll-remove above them and per-type writes below the browser tests. The suite keeps proving the same flow against rows, passing a userTag alone where it passed a letter and reading rows back where it read notes; the two letter tests retire with their subject; the shared one loses its enrollment and stays an otp test until otp's turn; and the two that read the secret back read .secret. Where a case is about time, ageNow moves the simulated clock past the twenty minutes, as the expiry cases do today.

1. In level3: _totpRead; credentialTotpGet returns {secret, enrollment}; credentialTotpRecover leaves; credentialTotpEnroll1 hides earlier starts and writes the challenged row; credentialTotpEnroll2 reads through _totpRead and hides the start it finished; credentialTotpClear hides starts and becomes async. The three that stay lose the letter parameter, and the essay above them is rewritten around rows.
2. The endpoint: attachState reads get's two fields, and its enrollment line leaves the letter block; the TotpEnroll1., TotpEnroll2., and TotpClear. branches stop passing door.brownie, defaulting an empty letter, or gating on one; TotpValidate. reads .secret.
3. The page: credentialStore's enrollment ref and totpClear say row where they said note and brownie; TotpEnrollment's comment at enroll2 says nothing rides up but the code. TotpPanel's recovering ghost stays until the removal, since a brownie held for otp still sends the follow-up Get.
4. The grid tests, with these cases: the whole flow, secret to saved enrollment, the start hidden beside the proven row at the end; cancel, wrong code, and enrolling twice; a restart leaves one visible start, and a code from the earlier qr code hears BadCode.; a second browser of hers sees the same qr code in its snapshot and can finish; a housemate at the same browser hears Expired. and sees no enrollment; she walks away past twenty minutes and hears Expired., with no enrollment in her snapshot; she enrolls and removes the enrollment inside twenty minutes, and no enrollment resurfaces; she starts on two browsers and finishes on the second, and the first's snapshot shows an ordinary panel. Every case reads the table back through credentialTotpGet, and through queryGet where the hide flag is the point.
5. Smoke, local: start an enrollment, refresh, and see the qr code on first paint; cancel and see it go; start, start again, and see one visible challenged row in the dashboard; sign in as the same user at a second browser and see the same qr code, and finish there; finish the enrollment and see the challenged row hidden beside the new proven row; remove the enrollment straight away and see an ordinary panel, not the old qr code.

The brownie stays in place through this step, unused by totp, so it can ship alone and soak.

### Additional notes

- Already enrolled is a toss, not an outcome. Both enroll1 and enroll2 read credential_table first and toss with a state error if a proven row exists, because the page should never have offered enrollment; that is the programmer-error path on purpose.
- A wrong first code is not rate limited, deliberately. enroll2 answers BadCode. and leaves the start standing, since the secret is already on screen in the qr code, so guarding guesses would defend nothing.
- A housemate and a stale row both hear Expired. at enroll2, with no outcome telling them apart, as today, where a letter with nothing of theirs arrived empty. Neither is an attacker, and the remedy is the same: start over.
- Hidden challenged rows are the evidence the rules at the top ask for. A finished, cancelled, restarted, or abandoned start stays in the table with its time, and only its hide flag says which; which browser started it is the ledger's to record, in a later pass. The credential_table pass decides what a challenged row becomes when the table holds current state.
- The two-tab race stays as the brownie's essay accepted it: two tabs starting at once leave the later start standing, and the earlier tab's code hears BadCode. against a secret it never scanned. It costs at worst a restarted twenty-minute flow.
- Database operations per action, today and after. credentialTotpSet is a hide and an insert, so enroll2 was three operations and becomes four, on a path where a person just typed six digits:

```
enroll1                 1 read                          1 read, 1 hide, 1 insert
enroll2                 1 read, 1 hide, 1 insert        1 read, 1 hide, 1 insert, 1 hide
clear                   nothing                         1 hide
the render, no flow     1 read                          1 read
the render, mid-flow    2 reads and the name lookup     1 read and the name lookup
```

- The account name in the uri comes from her Name. credential, so the authenticator entry reads "cold3.cc: @alice [w4]"; a user without a name gets "@anon", which totpEnroll in core substitutes when no account text arrives. A ttd there says to use email later.
- The identifier, w4 here, is the first two characters of a hash of the secret, and the server hands it to the page beside the uri on purpose. The page could derive it while enrolling, since the uri carries the secret, but peeling a secret out of a uri is fiddlier than composing one, nothing on the page parses uris today, and once enrolled the page never sees the secret again and has to be told the identifier anyway, through task.totpIdentifier. So it stays as it is, a convenience the server computes for free in both states.
- A third action exists, TotpValidate., which checks a code against the proven row outside enrollment and today only logs that it succeeded, with a ttd saying this is where letting someone in, or elevating for a sudo transaction, would begin. It touches no brownie, so this step changes only how it reads the secret, but it is the hook the sudo hour would hang from. The brownie's essay reserved the sudo hour as its next tenant; when it arrives it is a row too, or, once credential_table holds current state, a column on the Browser. row saying until when this browser is elevated, which is what browser_table's abandoned `level` column in data-cleanup.md was reaching for. Either way a database fact, readable by any request and any staff tool, not a note only the elevated browser can present.
- The proven row already holds the secret in plaintext, forever, so the challenged row's twenty minutes add nothing to what the dashboard shows. Sealing the secret at rest, on both rows, would be a hardening of its own and applies to the proven row first.

## wallet

### How it works today

wallet uses credential_table and a page-held envelope. It uses no brownie note and no trail messages.

**Alice connects a wallet.** The page connects through wagmi with one of two connectors: injected, a browser extension like MetaMask that put window.ethereum on the page, or WalletConnect, a relay the page shows as a qr code for a phone's wallet app to scan, with a deep link for the same device. Either way the connection ends as an address in wagmi's state, and from there the proof is one flow: when the address isn't proven and there is room, the page starts it by itself. It sends `WalletProve1.` with the address, checksummed, because the endpoint's checkWallet from level1 corrects the case and passes that face down; credentialWalletProve1's own validateWallet lowercases it for f0. It writes the mention before any rule can refuse, so a refused attempt still leaves its trace:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Mentioned.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:       {}
```

Then it reads credential_table twice for the refusal rules, another holder of the address and her own proven wallets against the limit, and refuses here rather than after she has signed. Passing, it mints the nonce and seals the envelope:

```
envelope letter
	nonce:       'ygJTo9qkhSTeRoUQg44Kx'
	address:     '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	browserHash: 'LS3EXO6W6XTR6N6FYZJAY56WBDOV2XHPJSSF2I2BRUAKWLCJANBA'     # prove2 refuses an envelope from another browser
	action:      'ProveWallet.'
	expiration:  1788559050091
```

And writes the challenge:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Challenged.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:       {}
```

The response carries the nonce and the sealed envelope. The page holds both in memory only, embeds the nonce in the SIWE message it builds, and asks the wallet to sign it, in the extension or over the relay to the phone. A refresh here drops the page's memory of the nonce and the envelope and orphans any signature request the wallet was showing. wagmi reconnects the wallet on its own from notes it keeps in localStorage, but WalletPanel's mount disconnects any connection whose address isn't already proven, so she lands on the connect buttons: one click for an injected wallet, which reconnects and starts the proof over by itself, and a fresh qr scan for WalletConnect. Nothing outside the page was created that a restart would orphan, which is the difference from totp and otp, and why the envelope never needed to survive a refresh.

**She signs.** The page sends `WalletProve2.` with the message, the signature, and the envelope. credentialWalletProve2 opens the envelope, checks its expiration, that its browserHash is the request's, and that its address is the one being claimed, then verifies the signature around the nonce it holds: offline for an ordinary wallet, and through the chain provider for a contract wallet. credentialWalletSet runs the refusal rules again, since minutes have passed, and writes the proof:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Proven.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:       {}
```

The envelope is discarded with the response; nothing the page held survives. The flow never hides a Mentioned. or Challenged. wallet row; remove and close-account hide Proven. rows alone. The hosted table shows one user's history: a mention, a challenge, and a proof from July 24, 2026, visible beside the hidden proof they replaced, and thirty hidden mentions and challenges from March and April that predate the July integration.

### How it works brownieless

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Mentioned.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:       {}

credential_table                                  # hidden by prove2 the moment the signature checks out, so the nonce works once
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Challenged.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:
		nonce:     'ygJTo9qkhSTeRoUQg44Kx'                               # new
		connector: 'Injected.'                                          # new: how she connected, wagmi's injected connector for an extension or WalletConnect. for the relay to a phone app

credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Ethereum.'
	event_text: 'Proven.'
	f0_text:    '0x8ba1f109551bd432803012645ac136ddd64dba72'
	f1_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	f2_text:    '0x8ba1f109551bD432803012645Ac136ddd64DBA72'
	hash_text:  ''
	json:
		nonce:     'ygJTo9qkhSTeRoUQg44Kx'                               # new: which challenge proved it, so the proof points at its history
```

No trail messages. The envelope is gone, and prove1 returns the nonce alone. Of the envelope's five fields only the nonce needed a home: the address is the row's f triad, the action is the row's type and event_text, the expiration is row_tick plus twenty minutes, and the browserHash needs none, since the row belongs to its user and the signature is the proof of the wallet. The nonce is not a secret from anyone, since the page embeds it in the message the wallet displays before signing, so it rides json rather than the trail; a trail message would prove we issued it, but the row proves that already, and it would be a second read where the row is one. Two more things ride json that the proof doesn't need, because they tie the rows into a story: the challenge keeps which connector the page used, injected or WalletConnect, and the proof keeps the nonce of the challenge that proved it. From the proven row a person finds the hidden challenge by its nonce, and the two rows together say when the proof started, how she connected, and when it finished, which is the timing story by connector with no ledger row at all, since an ordinary proof involves no third party.

**prove1** takes the connector from the page beside the address, refuses any word but the two it knows, and writes the challenged row with the nonce and the connector in json, returning the nonce. **prove2**, in order:

1. **Parse the nonce out of the signed message** with viem's parseSiweMessage. The parser never throws: garbage comes back as an empty object, so the nonce is undefined, and an edited message comes back with whatever nonce was typed into it. So check the nonce has the shape of a tag, and answer BadSignature. if it doesn't. This check adds no security, since the lookup below finds only nonces we minted, which are well-formed by construction; it is the boundary check that keeps a broken message from reaching the query helper, which throws on an undefined cell, and turns that 500 into the answer the rest of prove2 already gives for a message that doesn't say what it should.
2. **Find the challenge.** Lowercase the address through validateWallet, since the endpoint hands prove2 the checksummed face and f0_text holds the matching form, then read the visible challenged rows for this user, type Ethereum., this f0, carrying this nonce in json. By the nonce, never by newest, so two tabs proving the same address each find their own challenge. No row, or a row older than twenty minutes: Expired. That one answer covers a nonce we never issued, one issued to another user, one past its time, and one already spent.
3. **Validate the message** with viem's validateSiweMessage as today, passing the row's nonce, never the parsed one: the validator skips the nonce check when handed undefined and answers true, so the value it gets must be one the lookup already proved. Then recover the signer with verifyMessage, and for a contract wallet ask the chain, as today.
4. **Spend the nonce.** Once the signature checks out, hide the challenge, by user, address, and nonce, so a captured signature replayed a minute later finds nothing. Then write the proof through credentialWalletSet, whose refusal rules run as today, with the nonce in the proof's json. Hiding before writing means a failure between the two leaves a spent nonce and no proof, and she starts over with a fresh one, which is the safe side to fail on.

The page carries nothing sealed at all: it embeds the nonce in the message it signs, and the server finds the challenge by who, what, and which. On the page, the nonce and the envelope are local variables inside one function in WalletPanel, never a ref and never storage, so the change there is that prove1 stops returning an envelope and prove2 stops sending one. A refresh behaves exactly as it does now: the function's stack is gone, wagmi reconnects, the panel disconnects the unproven address, and she starts over with a click or a rescan, leaving a second challenged row with a second nonce that the lookup by nonce never confuses with the first. The row's survival is left deliberately unused — the snapshot never carries wallet challenges — because offering to resume would mean reconciling the challenged address with whatever account the wallet reconnected as, for the sake of one saved click.

**What the wallet sees is unchanged.** A wallet, whether the MetaMask extension, a phone app over the WalletConnect relay, or the MetaMask mobile app's built-in browser with its injected provider, sees two things from us: a request to connect, and a request to sign the SIWE message text. The envelope traveled from our server to the page and back and never reached a wallet, so no connector, device, or app-switch behavior changes, and the smoke matrix doesn't grow: one connector on one device proves the server change.

The audit of the change, property by property. Nothing gets weaker, one thing gets stricter twice, and one restriction is dropped on purpose.

```
the nonce is authentic       today: sealed under the envelope key            after: exists only as a row the server wrote
for this address             letter.address must match, else toss            the lookup is by user, address, and nonce
fresh                        letter.expiration, sealed                       row_tick plus twenty minutes
for this purpose             action 'ProveWallet.'                           type_text 'Ethereum.' and event_text 'Challenged.'
for this user                not checked                                     the lookup is scoped by the signed-in user
from this browser            letter.browserHash must equal the request's     not checked: the row is not a bearer token, and the signature is the proof
replay after success         WalletAlreadyProven. from the refusal rules     the nonce is spent, so the lookup finds nothing: Expired.
replay after a remove        accepted for the envelope's twenty minutes      the same: the nonce was spent at the first proof
the page is told             the nonce and an opaque envelope                the nonce
the page can send            any envelope; only ours opens                   any message; only an unspent nonce we wrote for this user and address is found
how it went                  not recorded                                    the challenge keeps the connector and its row_tick, the proof keeps the nonce and its own
```

### Testing and refactoring steps

The grid tests that walk this flow today are the wallet prove suite: the whole flow from nonce to saved proof with a real signature, the envelope tying step two to the browser and the address step one was for, only the connected wallet's own signature over our own nonce proving anything, and a refused flow never minting a nonce. The second becomes the row tying step two to the user and the address, with the browser gone; the rest pass a userTag alone where they passed a browserHash and an envelope. Two outcomes change: a signature over a nonce we never issued hears Expired. where it heard BadSignature., because the lookup finds nothing before the validator runs, and a replayed proof hears Expired. where it heard WalletAlreadyProven., because the nonce is spent.

1. credentialWalletProve1 loses its browserHash parameter, takes the connector the page names, checks it against walletConstants.connectors, puts the nonce and the connector on the challenged row's json, and returns {nonce}.
2. credentialWalletProve2 loses its browserHash and envelope parameters, and runs the four steps above: parse and shape-check the nonce, find the challenge, validate and verify with the row's nonce, spend the nonce and write the proof, handing credentialWalletSet the nonce for the proof's json; a proof set directly, as the fixtures in the tests are, carries none.
3. The endpoint's two branches stop passing browserHash and the envelope, and the first passes the connector through; WalletPanel names the connector, Injected. or WalletConnect., from the button that connected, carries it into the prove flow, and stops destructuring an envelope from prove1's answer or passing one to prove2; credentialStore.walletProve1 gains the parameter and walletProve2 loses one. The `'ProveWallet.'` envelope action leaves with its last caller.
4. The grid tests, with these cases: the whole flow, the challenge carrying the connector, the proof carrying the nonce, and the challenge hidden beside the proof at the end; a signature over another address's challenge, and Carol at the same browser after Alice signs out, both hearing Expired.; the wrong wallet's signature hearing BadSignature., the right wallet over a nonce we never issued hearing Expired., and the real thing working; a replay after success hearing Expired., and a replay after a remove hearing Expired. too; a garbage message hearing BadSignature.; two tabs proving the same address, each with its own nonce, the second meeting WalletAlreadyProven.; a refused flow never minting a nonce; and a proof twenty minutes late, by ageNow, hearing Expired.
5. Smoke, local: prove a wallet end to end with each connector at hand; refresh between the steps and start over; remove a proven wallet and prove it again, which mints a fresh nonce; open two tabs and prove in each.

Independent of the other two flows, so it can land in either order beside them.

### Additional notes

- The proof is SIWE. The page builds an EIP-4361 message with viem's createSiweMessage, through wagmiStore, around the nonce the server minted, and the wallet signs the whole text after showing it: domain, address, statement, uri, version, chain, nonce, issued-at, and expiration. prove2 parses and validates it with viem's siwe helpers, checking the domain, the nonce, the address, and the message's own time window, then recovers the signer with verifyMessage. A contract wallet holds no key to recover, so its proof goes to the chain through Alchemy for EIP-1271, and the code asks the chain something trivial first to tell a declined proof from an unreachable provider.
- EIP-4361 says the nonce exists to prevent replay, where an attacker captures a signature and sends it again, and leaves how to the relying party. A stateless envelope could only bound the replay window to twenty minutes and lean on the refusal rules inside it; a row can be spent. Spending it at the first proof is the natural way to honor the spec, and it is stricter than today in the one case the rules didn't cover, a replay after a remove.
- The message carries its own expiration, twenty minutes, the same as the row's, and the server enforces both: defense in depth around one lifetime.
- The refusal rules run at both steps, two reads each, another holder of the address and her own wallets against the limit of two: at prove1 so she is never sent to sign for a proof we would decline, and again inside credentialWalletSet at prove2, because the minutes she spent signing are long enough for another tab or another account to change the answer.
- The mention is written before the refusal rules and the challenge after them, so a refused attempt leaves its trace and only a permitted one carries a nonce.
- The connector is context the page reports, and the one new value crossing the boundary in this move. prove1 accepts exactly the two words walletConstants lists and tosses on any other, the same loud answer the endpoint gives a malformed address, since our own page sends one of the two and anything else is a hand-made request. A tab loaded before the deploy that adds the field would send none and meet that toss once, until its next load, which is the stale-tab window every new required field has, and rare here because wallet proofs are rare.
- Two validators, two forms. level1's checkWallet, which the endpoint runs, returns the checksummed face in all three forms and is what prove1 and prove2 receive as address; level3's validateWallet returns the lowercase f0 beside the checksummed face and is what the rows hold. Every f0 lookup lowercases first, as credentialWalletHolder already does. viem's validator compares addresses case-insensitively, so either form satisfies it.
- refProving in WalletPanel holds the connection still while a signature request is up, so a live account switch can't change the address under it, and an Expired. outcome makes the page disconnect.
- Carol's case, for the record: today, if Alice starts a proof and signs out, and Carol signs in at the same browser within twenty minutes, Carol can submit Alice's envelope with a signature from the wallet and the proof is written for Carol. Whoever produced the signature controls the wallet, so it was never a hole, but the challenge did belong to Alice; with rows the lookup is scoped by the signed-in user, so Carol finds nothing and starts her own.
- Mentioned. rows and hidden challenges accumulate at one row each per attempt, as they do today, and nothing reads them but a person at the dashboard. The credential_table pass decides what they become.
- One implementation rule to hold if the two-query snapshot ever happens: the projection stays explicit per type, so a challenged Ethereum row's json never rides to the page by accident. The nonce is not secret, but the habit is the point.

## otp

### How it works today

otp uses credential_table, trail_table, and the brownie. It uses no page-held envelope.

**Alice asks to prove alice@example.com.** The page sends `OtpSendTurnstile.` with the address and a provider letter, which the endpoint maps to Twilio.; no brownie arrived, so the endpoint starts an empty letter. credentialOtpSend runs in four commented steps.

*Claim.* It reads credential_table for a proven holder of the address, then writes the mention, on every send, even one about to be refused as Held. because someone else holds the address:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Mentioned.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:       {}
```

*Permit.* It reads the trail for one message within five days, and what comes back is a count of the codes this address has had:

```
trail read, within five days
	'OTP opened challenge: address alice@example.com'     # the count decides the hard limit of twenty-four a day, the soft limit of two back to back before a one-minute cooldown, and the code length, four digits for the first code in five days and six after
```

*Compose.* It mints the tag and the answer, derives the prefix letter from the tag, and composes the message: subject `Code B 4471 for e.fans`, the text with the warning after it, and the html.

*Send and record.* It calls the lambda, which hands the message to Twilio and returns the whole task. Then, in this order: it adds the note to the letter, first removing any earlier live note of hers to the same address; it writes the trail messages in one call; it writes the challenged row; and last it writes the ledger row holding the lambda's whole task, a record the hit-melt sprint added in September 2026, so the hosted ledger holds none yet, since the last code went out on August 19. The letter at the end of the request:

```
brownie letter
	browserHash: 'LS3EXO6W6XTR6N6FYZJAY56WBDOV2XHPJSSF2I2BRUAKWLCJANBA'     # the binding: openBrownie empties the notes unless this equals the request's browserHash
	notes:
		- type:       'Email.'
		  expiration: 1788559050091
		  tag:        'swrRT6UA0ZiywklAdfya7'
		  answer:     '4471'
		  start:      1788557850091
		  userTag:    '8quOfIYWkS1cmzj6nsgMm'                          # the owner
		  address:
			ok:   true
			f0:   'alice@example.com'
			f1:   'alice@example.com'
			f2:   'alice@example.com'
			type: 'Email.'
```

The trail messages, three when an earlier live challenge to the same address is being replaced and two otherwise. The trail stores the hash of each, never the message; every row in the hosted table carries expiration 0 and json {}:

```
trail written
	'OTP closed challenge: tag Pmkw6rA0gstWZSDpuPHU3'      # closes the earlier challenge this one replaces
	'OTP opened challenge: address alice@example.com'      # the message the permit step counts
	'OTP opened challenge: tag swrRT6UA0ZiywklAdfya7'      # proof this challenge was opened
```

The challenged row:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Challenged.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:
		provider: 'Twilio.'
```

The response's snapshot carries the live challenge for the page to draw an enter box, projected from the note with the answer left out:

```
task.otps, one entry per live challenge
	- tag:   'swrRT6UA0ZiywklAdfya7'
	  start: 1788557850091
	  address:
		ok:   true
		f0:   'alice@example.com'
		f1:   'alice@example.com'
		f2:   'alice@example.com'
		type: 'Email.'
```

**She types a guess.** The page sends `OtpEnter.` with the tag and the guess, and the brownie comes with it. credentialOtpEnter finds the note by tag, then reads the trail's three tag messages in one call:

```
trail read, within twenty minutes
	'OTP opened challenge: tag swrRT6UA0ZiywklAdfya7'      # must exist
	'OTP closed challenge: tag swrRT6UA0ZiywklAdfya7'      # must not
	'OTP guessed wrong: tag swrRT6UA0ZiywklAdfya7'         # must number fewer than four
```

It refuses anyone but the note's owner with SignedOut., and reads credential_table once more for a holder, closing the challenge with Held. if another user proved the address meanwhile. Then it compares the guess to the note's answer.

A wrong guess writes one trail message and leaves the note for the next try, answering Wrong. with the guesses left:

```
trail written
	'OTP guessed wrong: tag swrRT6UA0ZiywklAdfya7'
```

The fourth wrong guess, a Held. finding, and a right guess all close the challenge the same way, one trail message and the note removed:

```
trail written
	'OTP closed challenge: tag swrRT6UA0ZiywklAdfya7'
```

A right guess then calls credentialOtpProven, which reads for a holder again, reads for a visible challenged row of hers to this address, and writes the proof:

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Proven.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:       {}
```

The note is gone from the letter, and the snapshot in the same response no longer lists the challenge, so the enter box goes.

**What the page does with all this.** On every page render, on the server, credentialStore.load sends `Get.`, and attachState answers with the whole picture from credential_table: eight queries for a signed-in user, one for the Browser. row by hash and one per type by user, including the Email. and Phone. rows at every stage. From door.brownie it adds `task.otps`, the tag, start, and address of each live challenge with the answer left out; `task.enrollment` comes from credential_table since totp moved. But the server render cannot see localStorage, so the page's first paint never shows a live challenge; after hydration, app.vue's second onMounted asks the store whether the browser holds a brownie, and only then sends a second `Get.` carrying it, and OtpEnterList fills in a beat later. The brownie's last tenant: a letter today holds otp notes and nothing else.

### How it works brownieless

```
credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Mentioned.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:       {}

credential_table                                  # hidden when the challenge closes: a right guess, the fourth wrong one, Held., or a resend replacing it
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Challenged.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:
		provider: 'Twilio.'
		tag:      'swrRT6UA0ZiywklAdfya7'                                # new; the start is row_tick, and the answer is in the trail

credential_table
	user_tag:   '8quOfIYWkS1cmzj6nsgMm'
	type_text:  'Email.'
	event_text: 'Proven.'
	f0_text:    'alice@example.com'
	f1_text:    'alice@example.com'
	f2_text:    'alice@example.com'
	hash_text:  ''
	json:
		tag:      'swrRT6UA0ZiywklAdfya7'                                # new: which challenge proved it, so the state points at the history
```

Trail messages at send, two where today there are two or three:

```
trail written
	'OTP opened challenge: address alice@example.com'      # the message the permit step counts, across every user who ever asked for a code to this address
	'OTP answer: tag swrRT6UA0ZiywklAdfya7 answer 4471'    # new: at enter the guess is hashed into this same message, and a row found means the guess is right
```

The brownie note and letter are gone, and so are the two trail messages that carried the challenge's state, opened-tag and closed-tag: the row is the state. A live challenge is a visible Challenged. row carrying a tag in json and under twenty minutes old, and a closed one is hidden. The challenged row is missing exactly two things the note has, the tag and the answer, and everything else the note carried is a copy of a column the row already has: its start is row_tick, its expiration row_tick plus twenty minutes, its owner user_tag, its type type_text, and its address the f triad. So the row gains the tag beside the provider, and the answer goes to the trail as a hash, where the check it needs is a yes or a no, in the same read that counts wrong guesses. Nothing binds the challenge to a browser: the row belongs to its user, and the code in the inbox is the proof.

**Send, after.** The four steps run as today with a different fifth: the challenged row carries the tag beside the provider in json, the trail gets the answer message beside opened-address, and any earlier live challenge of hers to the same address is hidden rather than closed on the trail. No note is added to anything, and the ledger row of the lambda's task is written last, as today, with the tag beside the task in its json. Challenged rows written before this sprint carry no tag, so they never read as live.

**Enter, after.** The page sends `OtpEnter.` with the tag and the guess, and nothing else; the endpoint resolves the signed-in user as today. Then credentialOtpEnter, in order:

1. **Find the challenge**, this user's visible challenged row carrying this tag in json, through credential1 and a json-path filter on the handful of rows that come back. None, or one older than twenty minutes: Expired. Starting from the user is what makes a housemate's guess at her tag find nothing.
2. **Read the trail**, one call, two hashes where today there are three:

```
trail read, within twenty minutes
	'OTP guessed wrong: tag swrRT6UA0ZiywklAdfya7'         # must number fewer than four
	'OTP answer: tag swrRT6UA0ZiywklAdfya7 answer 4471'    # the guess hashed into the answer message; found means the guess is right
```

   Four wrong: Expired., a guard the hide at the fourth wrong guess already makes unreachable.
3. **Holder.** One credential_table read, as today: if another user proved this address while the challenge was live, hide the challenge and answer Held.
4. **Correct means the answer hash was found.** Right: credentialOtpProven as today, which reads for a holder again and for a visible challenged row of hers, then writes the proven row, now with the tag in its json; then hide the challenge, after the proof, since Proven wants to see the start it finishes. Wrong: write guessed-wrong, compute the lives left; none left means hide the challenge and Expired.; otherwise Wrong. with the count. No branch has a note to remove or a closing to record, because hiding is the closing.

**The snapshot.** task.otps keeps its shape, one entry per live challenge with tag, start, and address, and comes from the Email. and Phone. reads attachState already makes. credentialOtpGet widens the way credentialTotpGet did: beside the list of addresses with their highest event, it returns the list of live challenges, one per address where the newest visible challenged row carries a tag and is under twenty minutes old, with start from row_tick and the address rebuilt from the f triad. Same query, sifted twice. attachState joins the two types' challenges, sorted by start, and its letter parameter leaves with the last thing that read it. The enter boxes are on the page at first paint, and the mounted follow-up's second round trip has nothing left to fetch.

**The tag names the challenge everywhere it leaves a mark.** The hidden challenged row carries it, the proven row carries it, the trail's messages contain it, and the ledger rows carry it in json, so from any one of them a person finds the rest by one string: which challenge proved this address, how many guesses it took, what the lambda sent and what the provider said. That is also how round robin will read the seconds from send to proof by provider: the challenged row and the proven row carry the same tag and each carries its own row_tick, and the gap between them is the duration. No row ever records a duration; the tables hold granular facts, and deriving from them is server code's job. The ledger's part in the story, a row at the proof beside the row at the send, is a later sprint's.

**One thing send keeps that the others gave up.** credentialOtpSend keeps its browserHash parameter, not to bind the challenge, which it never does, but for the ledger row it writes last: ledger_table's browser_hash margin is who and where, exactly what data-plan.md wants recorded there, and the endpoint has the hash from the door. Enter never had one.

The audit of the change, property by property. Nothing gets weaker, one restriction is dropped on purpose, and one outcome changes its word.

```
the challenge is authentic    today: a note in a letter sealed under the envelope key    after: exists only as a row the server wrote
for this user                 note.userTag, matched by the flow                          user_tag, in the query
from this browser             the letter's browserHash, compared at the door             not checked: the row is not a bearer token, and the code in the inbox is the proof
fresh                         note.expiration, filtered at open                          row_tick plus twenty minutes
opened                        the opened-tag trail message                               the row exists
closed                        the closed-tag trail message                               the row is hidden
the answer                    note.answer, in the sealed letter                          a hash in the trail, matched against the hashed guess
wrong guesses                 counted in the trail                                       the same
codes to this address         counted in the trail                                       the same
the housemate at her box      SignedOut.                                                 Expired., since the lookup starts from his userTag and finds nothing of his
replay                        the trail refuses a replayed letter's spent guesses         nothing to replay: the count and the row are the state
the page is told              tag, start, and address per live challenge                 the same, on first paint
the page can send             any brownie; only ours opens                               a tag and a guess; only her own live challenge is found
```

### Testing and refactoring steps

The grid tests that walk this flow today are the otp suite near the top of grid.js — sanity, multiple addresses in one letter, expiry, three wrong then right and four wrong exhausting, a replacement code killing the previous, an attacker replaying the envelope getting no more guesses, the hard limit, the soft limit, code length by history, a correct guess closing on the trail, and "otp in the brownie" — and the "otp into credential" suite lower down: lifecycle rows for the signed-in user, a challenge belonging to who started it, a held address refusing everyone else, two users' challenges to one address coexisting with the enter-time claim check, and a removed address not resurrected by a late code. All of them keep proving the same rules against rows. Every test that read the answer out of a note reads it from a simulated inbox instead: in simulation mode send skips the lambda today, and after it also drops what it would have sent into an inbox the simulation database package carries, so a test learns the code the way a person does, by reading the message. "Multiple addresses in one letter" becomes two challenged rows; "two users' challenges coexist in one letter" becomes two rows; the replayed-envelope tests retire with their subject; "otp in the brownie" retires; "a correct guess closes on the trail" becomes a correct guess hiding the row; and the housemate's outcome in "a challenge belongs to the user who started it" changes from SignedOut. to Expired.

1. credentialOtpSend puts the tag beside the provider in the challenged row's json, writes opened-address and the answer to the trail, hides any earlier live challenge of hers to the same address in place of the closed message, fills the simulated inbox when it skips the lambda, puts the tag beside the lambda's task in the ledger row's json, and loses its letter parameter. It keeps browserHash for the ledger row.
2. credentialOtpEnter runs the four steps above and loses its letter parameter, every line that filtered notes, and the opened and closed hashes.
3. credentialOtpGet returns {addresses, challenges}, the list it returns today and the live challenges beside it. credentialOtpProven takes the tag and writes it into the proven row's json. No new ledger rows in this sprint; the ledger-adoption sprint after it adds the row at the proof.
4. attachState reads both fields from each of the two calls it already makes, builds task.otps from the challenges, and loses its letter parameter; the endpoint's `Get.`, `OtpSendTurnstile.`, and `OtpEnter.` branches stop passing door.brownie, and the empty-letter default at send leaves.
5. The page: OtpEnterList's comment says the enter boxes paint with the server render; credentialStore's otps comment says the answers live in the trail as hashes.
6. The grid tests, with these cases: the whole flow, a code sent and entered, the mention, challenge, and proof rows, and the challenge hidden at the end; email and phone in flight at once, two rows, each entered in turn; expiry by ageNow; three wrong then right, and four wrong exhausting with the row hidden; a resend hiding the earlier challenge, whose code then hears Expired.; the hard limit, the soft limit, and code length by history, unchanged but for the inbox; a right guess a second time hearing Expired.; a housemate's guess at her tag hearing Expired., with her challenge still live; a held address refusing everyone else at send and at enter; two users challenged at one address, the second hearing Held. after the first proves it; and a removed address taking its challenge with it, so a late correct code hears Expired. and no proof is saved. Every case reads rows back through credentialOtpGet, and through queryGet where the hide flag is the point.
7. Smoke, local, with the servers running here so their output lands in this session: send a code, see the enter box on first paint, refresh and see it still there, guess wrong and see the count fall, enter right and see the address proven; send to email and phone at once and enter both; send twice to one address and see the first code refused; sign in as the same user at a second browser and see the enter box there too.

**Status, September 7, 2026.** All three moves shipped: totp, wallet, and otp run on Challenged. rows, found by userTag, and the brownie carries nothing. The removal below is deferred, not begun. anonymous-users.md weighs where the state of a person with no account should live, and a sealed letter the browser holds is one of its three candidates, so the brownie stays in the code, empty and running, until that choice is made. If the choice goes to the database, as that document recommends, the removal runs as written here; if it goes to the browser, the brownie gets a new tenant and this section becomes its plan. Either way, nothing in it is load-bearing today: the door opens and reseals an empty letter on every request, the store's follow-up fires only for a browser still holding an old letter and fetches nothing new, and no code writes a note.

**The removal.** otp was the brownie's last tenant, so this is where the machinery leaves, in one focused pass after the three moves have soaked.

- Leaves: the brownie section of level2 whole — the essay, brownieRead, brownieHeld, brownieApply, openBrownie, sealBrownie, brownieCheck, and the five-function note vocabulary with its unit test; the carriage in fetchWorker and the command protocol in the response; the open and seal lines in doorWorker and door.brownie itself; the `'Brownie.'` envelope action; the brownie exports in the icarus barrel and the composable; the store's mounted function and its recovering flag; app.vue's second onMounted and the essay explaining why there are two; the "lands a beat later" comment in OtpEnterList and TotpPanel's ghost on the recovering flag; and the two brownie grid tests near the envelope test, which prove the seal and open that no longer exist. A brownie left in some browser's localStorage by the old build stays there inert and opaque; fetchWorker stops reading the key, and a transitional removeItem is optional tidiness.
- Stays: sealEnvelope and openEnvelope, which keep the media upload permission and the lambda's hashed result, signed parameters between our own machines rather than provisional state a browser carries; the browserTag cookie and the Browser. row, the identity the browser does hold; and the trail, counting codes per address and wrong guesses per tag and holding the answer as a hash.
- The deployed smoke is the three flows themselves, as listed in each section, on a fresh browser and on one that still holds an old brownie.

**The record.** credential.md's fork section records the fourth step of the trajectory — table, cookie, letter, row — and this document retires, its reasoning folded into the comments above the rows and the trail messages that hold the state.

### Additional notes

- The trail, for otp, after: three messages where today there are five. opened-address, one per send, counts codes to an address across every user who ever asked for one, for the hard limit, the soft limit, and the code length; it is the one protection in the flow that is about the address as a target rather than about a user, so it cannot live in any user's rows. guessed-wrong, one per wrong guess, counts toward four. The answer, one per send, is the yes-or-no check. The two that leave, opened-tag and closed-tag, carried state the row now holds. The trail's json column, documented as recoverable information beside the one-way hash proof, still has no production writer.
- The answer rides the trail rather than the row's json because hashes of messages held as proof is what the trail is, its column is named hash and sized for one, and every reader of it already knows so; credential_table's json has never held a hash, and a stranger reading the row would have to learn one more convention.
- A code behind a hash defends the casual view of credential_table — the dashboard scrolled, a coworker's phone camera, a screenshot in a support thread — and not the reader with the database and time, since a six-digit code with a known tag falls to enumeration. The defense is honest but partial while the ledger row of the send holds the lambda's task with the message text, code included, in the clear; that is data-cleanup.md's open item about the code in a ledger note, and this sprint neither fixes nor worsens it.
- The trail's replay defense goes quiet. Today the trail is a necessity because "an attacker could just replay the same valid brownie, guessing sequentially until they hit the correct answer"; a row cannot be replayed, because the row is the state.
- Outcomes and remedies: Held. closes a challenge another user won; Expired. covers a code past its time, the fourth wrong guess, a challenge replaced by a resend, a challenge already answered, an address removed mid-challenge, which takes its challenge with it, and a housemate guessing at someone else's box, which today hears SignedOut. That last case can only arise from a stale tab, since the snapshot never shows a user another user's boxes, and the page's Expired. handling clears the box on the next snapshot either way. SignedOut. stays the endpoint's answer for a request with no session at all.
- Send keeps its four steps and their order, and the claim step still writes the mention on every send, even one refused as Held., because repeated mentions of a held address are the evidence a confused user keeps typing an address that isn't theirs.
- The simulated inbox is a test seam and nothing more, and it lives outside level3: the database package grid.js builds and parks for simulation mode carries an inbox array beside pglite and clear, and send pushes into it through the getDatabase call it already makes, only when it skips the lambda. It holds the address, tag, and answer of each code that would have gone out. It is the honest replacement for reading the answer out of a note, and it lets the tests keep learning the code out of band, as a person does, with nothing test-shaped declared in level3.
- The trajectory, for the record: otp's provisional state began in code_table, a dedicated table with functions to count tries; envelopes in cookies eliminated the table; the brownie eliminated the cookies at the end of July 2026 and took otp on August 12; jsonb entered the menu two days later, credential_table took its json column on August 22, and the objection that decided the August fork — a table per type or a widening column set — no longer applied to a json cell on a row that already exists. The row is the fourth step, and the dedicated table is not coming back.
- The two-query snapshot is deferred to its own exploration after the credential_table pass. attachState's eight queries could become two, the Browser. row by hash and then every row for that user through credential1, sifted once per type, with the live challenges falling out for free; written now, the sift would collapse events over ledger-style rows and the pass would rewrite it over current-state rows. credential.md's section on one query with application logic sifting, and the ttd on attachState, hold the idea until then. This sprint changes only what the existing per-type queries project.
- The credential_table pass inherits challenged rows as a fact. data-plan.md asks what replaces mentioned, challenged, and proven once the table holds current state, and offers a column on the live row, a transient thing in the brownie, or a fact recorded only in the ledger. This sprint removes the middle candidate and weakens the third, since a live challenge is state that enter has to read and ledger_table is queried rarely by design. What remains is a row or a column on a row, which is the pass's question.
