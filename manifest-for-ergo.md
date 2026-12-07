# Manifest for ergo

What ergo has from icarus, what stays here, and how hard each piece will be to switch on the day icarus calls ergo instead of its own code. Ergo built its four editions from this file and from the code itself. Where the two differ, ergo's is the one to follow, and this file changes to match.

The rule the user gave for choosing: ergo has the math and the standards-based primitives, wherever in icarus they live, and the friendly helpers built on them. It has nothing that needs a third-party JavaScript library of icarus's, because ergo writes each function again in Python, Rust, and Go and all four must give the same answers. Ergo keeps its own dependencies few: one hashing package in JavaScript, and in the other three languages a well-known package where the standard library falls short.

## The marks

Every function that the switch to ergo touches carries a mark. The same mark sits in a comment above the function in icarus's code, and the two always agree.

Two marks mean the switch is a change of import, with nothing else to do:

- ✅ **use.** ergo has a drop-in replacement, identical in name and behavior.
- 🆗 **ok.** ergo's is different, but not in a way that matters to any call path in cold3. The words after the mark say what differs, and then why it doesn't matter here: no caller reaches it, or the one that does is unharmed.

Three marks are work, and each says what kind:

- 🔧 **prepare.** ergo's replaces ours once the code above it changes. The words say what differs, and then what has to change here: a caller passes one more thing, or stops using something ergo's doesn't have. This can be done before cold3 imports ergo, and once it is, the mark becomes a 🆗 or a ✅.
- 🎁 **wrap.** The function stays in icarus under its own name, so nothing that calls it changes, and its body becomes a call to what ergo has. The words say what it calls. This waits for the day cold3 imports ergo.
- 🧹 **remove.** ergo has it inside something else and doesn't offer it alone, and once the switch is made nothing here needs ours.

One more mark is only in this file, never in the code:

- 🔘 **stays.** ergo doesn't have it, and it stays in icarus as it is.

A function whose difference nobody has looked at yet is 🔶, care. None is left as of December 6, 2026, and a difference found later starts there until someone lists who calls it.

How to read the rest. Each section is one file in icarus, lowest level first, and follows the order of the file, keeping a family of functions together. A function ergo has sits on a line of its own in a fenced block: its mark, the function as icarus's code declares it, and for every mark but ✅ the words of the mark in the code. Prose below a block adds what those few words can't. 🎁 and 🔘 are paragraphs.

A ✅ was earned by running icarus's function beside ergo's. A 🆗 was earned by listing every call to the function across cold3, so it holds while those calls stay as they are; a new call is a reason to read the line again. ergo's `icarus-migration.md` holds the differences that run through many functions, like how each side fails and what counts as whitespace.

## icarus/core.js

core.js imports no npm package. Its cryptography is all Web Crypto.

```js
✅ export const Size
🔧 export const Time//ergo leaves Time.months behind; sayDate, tickToDay, dayToTick, and checkDate read it, and need another way to name a month
```

🔘 `inSeconds`: ergo declined it, as one division by `Time.second`.

```js
✅ export function tickToText(t)
✅ export function textToTick(s)
🆗 export function cut(s, t)//ergo's takes a tag that is or has whitespace; every call here passes a literal tag with none
🆗 export function cutLast(s, t)//ergo's takes a tag that is or has whitespace; every call here passes a literal tag with none
🆗 export function cut2(s, t1, t2)//ergo's takes tags that are or have whitespace; every call here passes literal tags with none
🆗 export function cutAfterLast(s, tag)//ergo's takes a tag that is or has whitespace; every call here passes a literal tag with none
🆗 export function Bin(capacity)//ergo's can be empty, and has no clipView, clipCopy, or hash; what stays here calls only add and data, on a Bin of a fixed size
🔧 export function Data(p)//ergo's has no view or hash; passwordCycles, prefix39, and a level1 test call them, and each becomes a line that doesn't
```

`Bin` and `Data` differ in more ways than their lines hold. ergo's `Data` reads text that begins with a byte order mark, fills a random request of any size, and takes the array when handed both an array and a buffer. What a method was is one line in ergo: `d.hash()` is `await sha256(d)`, and a Bin's clips are its `data()`'s.

🔘 `checkSizeStartEnd` and `checkSame`: inner workings of icarus's `Data`, the bounds of a clip and the round trip of a conversion. ergo's `Data` does both its own way.

```js
✅ export function base62ToInt(s)
✅ export function intToBase62(i)
```

A whole number written in base 62, for a number a person may see, like a tick in an address. Nothing in the application calls them. The user wanted them in ergo all the same, because they belong with ergo's other work between bytes, numbers, and text.

```js
✅ export const tag_length
✅ export function Tag()
✅ export function checkTag(s)
✅ export function isTag(s)
```

🔘 `checkTagOrBlank` and `isTagOrBlank`: a tag or the empty string, for a database cell that may hold nothing.

🔘 `randomBetweenLight`: the same as `randomBetween` below, built on `Math.random`. A caller should always get the cryptographic one, and one helper is simpler to offer than two.

```js
🆗 export function randomBetween(minimum, maximum)//ergo's checks its arguments and draws without bias; callers pass whole numbers in order, and an even draw harms nothing
```

A whole number in a range, from the platform's cryptographic source. `sameText` leans on it. Its answer is random, so a test can only confirm the answer lands in the range. ergo's refuses a minimum or maximum that isn't an integer, and a maximum below the minimum, where ours answers something anyway.

```js
🆗 export async function otpPrefix(s, alphabet)//ergo judges text by its own trim, which differs at two characters; both calls here pass a tag
✅ export function otpGenerate(strength)
```

The one-time codes sent by email and text message. `otpGenerate` makes the numeric code, of whatever length is asked. It is deliberately friendlier than uniform: it never starts with zero and never puts three of the same digit in a row. That gives up an insignificant amount of strength for a code that is easier to read off a phone and type. It draws random numbers first and then picks digits from them by a fixed rule, so the picking is a function of its inputs.

`otpPrefix` is the letter shown beside a code so a person can match a message to the box asking for it. It is built on `prefix1`, further down this file. ergo's also counts an alphabet in whole characters, where ours counts code units, which matters only for an alphabet with a character outside the basic plane, like an emoji.

```js
🆗 export function checkSameText(s1, s2)//ergo judges a blank by its own trim, which differs at two characters; a secret that is only one of them is refused either way
🆗 export function sameText(s1, s2)//ergo judges a blank by its own trim, which differs at two characters; a secret that is only one of them is refused either way
```

Compares two secrets in time that doesn't depend on where they differ. It refuses a blank on either side, so two missing values can never compare as the same, and it does not use strict text, because a space at either end of a secret is content.

The two characters are U+FEFF, which ergo's `trim` keeps and JavaScript's takes off, and U+0085, the other way around. ergo's `checkSameText` also keeps both secrets out of its error.

```js
✅ export const hash_size
✅ export const hash_length
✅ export function checkHash(s)
✅ export function isHash(s)
🆗 export async function hashText(s)//ergo's also answers for blank text; every call here passes text that was checked or built not to be blank
✅ export async function sha256(data)
```

What a SHA-256 hash looks like in base32 without padding, and the hash itself. `isHash` is a direct test with no decode.

🔘 `checkHashOrBlank` and `isHashOrBlank`: a hash or the empty string, for a database cell that may hold nothing.

🔘 `hashObject`: hashes a JavaScript object by printing it as JSON with its keys in sorted order. About JavaScript objects, like `isPlain` below.

🔘 `random32`: a helper the tests use to make a stand-in hash.

```js
✅ export function passwordBits(s)
```

Roughly how many bits of strength a password has, from the variety of its characters and its length. It answers a whole number and leaves it to the caller to decide how many bits is strong enough. It measures length the way JavaScript does, in code units, so a character outside the basic plane counts as two, and ergo's counts the same way in all four editions.

🎁 `passwordStrength`: says in one of four words, Weak, Fair, Strong, or Very Strong, what `passwordBits` counts. It stays in icarus, since where each word begins is this application's choice, and it will call ergo's `passwordBits` once icarus is on ergo.

🔘 `liveBox`: an empty hook for the icarus development page, to try a function as you type.

🔘 `passwordCycles`: times the user's own device to choose how many cycles to use, so nothing about it can be pinned.

🎁 `passwordHash`: PBKDF2 over SHA-256, counted in cycles of a fixed number of iterations. Before the iterations it hashes the password once with SHA-256, so the input to PBKDF2 is always the same length. The password's text goes to bytes in Normalization Form C, so the same characters typed two ways still match. It returns the hash as a Data, and the caller writes it in whatever encoding it keeps hashes in.

It stays in icarus under its own name, counting in cycles as its callers in the page do. ergo's `passwordHash` counts iterations, and one cycle here is 100,000 iterations there, with the same bytes. So ours becomes a thin wrapper that multiplies and calls ergo's. ergo's also judges a blank password by its own trim.

```js
✅ async function symmetricMakeKey()
✅ export async function encryptData(keyData, plainData)
✅ export async function decryptData(keyData, cipherData)
```

AES-256-GCM. Each encryption draws a fresh 12 byte value and keeps it in front of the ciphertext, so decrypting needs only the key and the one piece of data. icarus's sealed envelopes ride on these. A key is 32 bytes in a Data. `symmetricMakeKey` asks the platform for a new one. It is private in icarus, used only to make the keys the application keeps as secrets, and public in ergo.

In ergo, Python uses the `cryptography` package for this and for the curves, Rust uses RustCrypto's packages, and Go needs only its standard library.

🎁 `encryptSymmetric`: a convenience around the two functions above that holds the key and also encrypts an object, by printing it as JSON first. It stays in icarus, because it is about JSON, and becomes a thin wrapper once icarus calls ergo's two functions.

```js
✅ export async function hmacSha1(secretData, messageData)
✅ export async function hmacSha256(secretData, messageData)
```

One function for each hash. icarus uses the first for TOTP and the second to sign media links.

🔘 `rsaEncrypt` and `rsaDecrypt`: RSA-OAEP. They stay in icarus. Nothing calls them, and icarus's own essay prefers the curves once both sides have keys. Rust has no RSA in its standard library, and the usual package for it carries a timing advisory that ergo could not confirm was fixed.

```js
✅ export async function curveMakeSigningKeys()
✅ export async function curveMakeAgreementKeys()
✅ export async function curveSign(key, messageData)
✅ export async function curveVerify(key, signatureData, messageData)
✅ export async function curveDerive(myPrivateKey, theirPublicKey)
```

ECDSA and ECDH on P-256. Nothing in the application calls these yet; they are in core.js as working primitives with tests.

A key is raw bytes in a Data, the numbers themselves in a fixed order. A public key is 65 bytes, the standard way to write a point on the curve in full: the byte 4, then x, then y, each 32 bytes. A private key is 97 bytes: its own public key, then its 32 byte secret number, so the first 65 bytes of a private key are its public key. The private key carries its public key because Web Crypto will not take a private key without one. This is the layout ergo set, since ergo has to read the same bytes in four languages. icarus's tests pin the format with premade keys written out in base 16: a signing pair with a message, a signature that verifies and one that doesn't, and two agreement pairs with the shared secret they derive.

Details every edition matches:

- Signing draws randomness, so a shared vector can pin verifying and deriving, but not signing.
- The message to sign or verify is a Data, so the caller decides how text becomes bytes.
- A signature is 64 bytes, the two 32 byte numbers r and then s, which is how Web Crypto writes one. Libraries in other languages often write a signature in the longer DER form by default.
- `curveDerive` adds a step of ours: it hashes the shared secret with SHA-256 before returning it.

🔘 `curveJwkToKey` and `curveKeyToJwk`: go between those bytes and the web's JWK format, which is JSON text. They stay in icarus, for a key that arrives or must leave as a JWK.

```js
🔧 export const totp_constants//ergo's holds the standard's five numbers; our two guard numbers, which level3 and its grid test read, need a home of their own
✅ export function checkTotpSecret(secret)
✅ export function isTotpSecret(secret)
✅ export function checkTotpCode(code)
✅ export function isTotpCode(code)
🔧 export async function totpEnroll({brand, account, secret, label})//ergo's requires a brand and an account; level3 passes no account for a user without a name, and needs a placeholder of its own
✅ export async function totpIdentifier({secret})
🔧 export async function totpValidate({secret, code, now})//ergo's requires the time; both calls in level3 leave it out, and need to pass the clock
🆗 export async function totpGenerate({secret, now})//ergo's requires the time; every call here passes it
```

RFC 6238. `totpGenerate` and `totpValidate` take the time as a parameter, and icarus's own test pins `totpGenerate` to the RFC's Appendix B vectors. `totpEnroll` draws a random secret when it isn't handed one and composes the `otpauth://` address authenticator apps scan. Neither side's `totpValidate` remembers a code it accepted. The standard says a code works once, and that rule is the caller's: in icarus, `credentialTotpVerify` in level3 keeps it.

More on where this family differs:

- `totp_constants` in ergo holds the standard's five numbers: `secret_size`, `algorithm`, `code_length`, `period`, and `window`, with the same values as ours.
- ergo's `totpEnroll` throws without a brand and an account, where ours fills in `example.com` and `@anon`. Given both and a 20 byte secret, the two answer the same, with the label and without.
- icarus's `totpValidate` reads its own clock when the time is left out, which is how both of its callers use it. With the time given, the two answer the same for any code, text or not.
- `totpGenerate` gives the same codes. The two part ways only past the year 6053, since ergo writes the count of periods across all 8 bytes the standard gives it and ours writes the low 4.

🔘 `guard_wrong_guesses` and `guard_horizon`, the other two numbers in icarus's `totp_constants`: this application's limit on wrong guesses, with the long comment above them that reasons it out.

`totpIdentifier` is ours rather than the standard's: a letter and a digit made from the secret's hash, so a person can find the right entry in their authenticator app. It is in ergo beside the standard, on one condition the user set: it is not baked in. Someone using ergo for plain RFC 6238 can do that without our additions. In icarus it is already optional, since `totpEnroll` adds the identifier to the account's label only when asked. It answers the same on both sides. It is built on `prefix2`, further down this file.

```js
🆗 async function hashCashMine({now, pepper = hash_cash_pepper, size = hash_cash_nonce_size, difficulty = hash_cash_difficulty, quantity = hash_cash_quantity})//ergo's times the work by the real clock, where ours follows the simulated one; nothing here calls it
🆗 async function hashCashValidate({ticket, now, spent, pepper = hash_cash_pepper, size = hash_cash_nonce_size, difficulty = hash_cash_difficulty, quantity = hash_cash_quantity, expiration = hash_cash_expiration})//ergo's answers false for a negative solution, where ours throws; nothing here calls it
```

Hash cash: proof of work after the Hashcash scheme. One side spends time mining a ticket, and the other checks it quickly. These two are private in core.js and nothing in the application calls them. The user wanted them in ergo for that reason rather than despite it: icarus wrote this and may never need it, and ergo is the home for primitives like it. In ergo they are public, and so is the mining for a given nonce, as `hashCashSolve`.

- A ticket is a bucket of puzzles rather than one, so the time a page spends mining varies much less. The essay above the functions gives the reasoning and cites the write-up it follows. The defaults are 20 puzzles of 14 bits each, which the user chose: about four or five seconds on a recent phone, few enough to fit in a handful, and each puzzle still real work.
- The pepper, the nonce's size, the difficulty, the quantity, and how long a ticket lasts are parameters, with the same defaults on both sides.
- The caller holds the set of spent tickets and passes it in. Validating looks for a ticket's nonce there and leaves it there only when the ticket is good.
- The mining is split from the drawing. `hashCashMine` draws a random nonce and times the work. A private function beneath it, `_hashCashSolve`, does the work as a function of its inputs, taking the smallest solution to each puzzle, so the same nonce always mines the same ticket. icarus's test pins one whole ticket that way.

Three private functions come with these in icarus: `_hashCashSolve`, `_hashCashWins`, which answers whether one solution wins one puzzle, and `countLeadingZeros`.

A ticket is text: the pepper, the nonce in base 62, the time, the difficulty, the quantity, and then each solution, all separated by periods. Each puzzle hashes those first five parts, then the puzzle's number, then its solution.

🔘 `fraction_old_design`, `fraction`, `exponent`, `int`, and `big`: exact whole-number arithmetic, which multiplies a list of numerators and divides by a list of denominators without the numbers growing too large to hold and without ever passing through floating point. They stay in icarus for now. Their shape is JavaScript's, since each takes a number, a string, or a BigInt and answers a BigInt, so they wait on a design made for four languages. `fraction_old_design` is the earlier design that `fraction` replaced.

🔘 `safefill`: ergo declined it. It guards the messages this application hashes.

```js
🆗 export function deindent(words, ...fields)//ergo trims the end of each line by Unicode's whitespace list; our templates hold neither of the two characters where that differs
```

🔘 `defined` and `given`: about JavaScript's `undefined`.

🔘 `squareEncode`, `squareDecode`, and `checkSquare`: icarus is dropping these.

🔘 `correctLength`: the length of text counted in characters rather than in JavaScript's code units, one line long. Nothing calls it, and it stays behind.

🔘 `say` and `look`: print any JavaScript value for a person to read. Good helpers for a JavaScript project, and staying in icarus. Each of the other three languages already has its own answer.

🔘 `makePlain`, `makeObject`, `makeText`, `checkPlain`, and `isPlain`: about JavaScript objects and how they print as JSON. Staying in icarus for the same reason.

```js
✅ export const prefix_alphabet
🧹 export function prefix1(data, alphabet = prefix_alphabet)//ergo keeps this inside otpPrefix; once otpPrefix is ergo's, only a demonstration in level1 calls ours
🧹 export function prefix2(data)//ergo keeps this inside totpIdentifier; once totpIdentifier is ergo's, only a demonstration in level1 calls ours
```

A letter, or a letter and a digit, read from the first bytes of a hash, so a person can tell two things apart at a glance without the label revealing the hash. icarus presents these as helpers of their own, but each has one user: `prefix1` and its alphabet serve `otpPrefix`, and `prefix2` serves `totpIdentifier`. In ergo they are private, inside those two. They read bytes through `d.view()`, which ergo left behind.

```js
🆗 export function Outline(name, value)//ergo's differs in about a dozen ways, listed in its migration notes; nothing here calls it
🆗 export function textToOutline(s)//ergo's reader has size limits and stricter rules; nothing here calls it
🆗 export function dataToOutline(d)//ergo's reader has size limits and stricter rules; nothing here calls it
🆗 export function dataToQuoted(nullOrData)//ergo's takes only a Data, where ours takes null; nothing here calls it but our own outline
🆗 export function quotedToData(s)//ergo's answers an empty Data, where ours answers null; nothing here calls it but our own outline
```

`Outline` differs the most. ergo's keeps the names and the shapes, and its migration notes give the differences one by one under their own heading: the readers check what they're handed and have size limits, a value is always a Data, the writers sort a copy rather than the outline, the binary reader refuses contents out of order, and more. Beneath icarus's outline, `spanEncode` and `spanDecode` are private. ergo's are public: `spanEncode` answers a Data, and `spanDecode` reads from one.

🔘 `sayPlural`, `sayHugeInteger`, and `sayNumber4`: the letter s after a count that isn't one, a number said like "802 billion", and a count in four digits or fewer. Ergo declined all three, and the user agrees.

```js
🆗 export function saySize4(n)//ergo's says 1 byte, and refuses a negative or a fraction; callers pass whole sizes, and the wording shows only in logs
✅ export const hash_protocol
🆗 export async function hashFile({file, size, protocol = hash_protocol})//ergo's times itself by the real clock, where ours follows the simulated one; outside our tests the two are the same clock
🆗 export async function hashStream({stream, size, protocol = hash_protocol, onProgress, signal})//ergo's reports progress once for each read, not once for each piece; no call here asks for progress
```

A size said in four digits or fewer, and the Fuji hashes, which hash a huge file on the server and the page alike. `hashFile` and `hashStream` give the same hashes on both sides. ergo's `hashStream` also checks the abort signal before each read and before the final hashes, where ours checks before hashing each piece.

## icarus/level0.js

🔘 `noop`, `test`, `ok`, `bad`, and `runTests`: icarus's own small test runner. ergo tests each edition with its language's tools and one shared set of vectors.

🔘 `enterSimulationMode`, `isInSimulationMode`, `Now`, and `ageNow`: a clock the tests can move forward. ergo's functions take the time as a parameter instead.

🎁 `sayDate`: a tick as text like `2024sep09`, in UTC. It stays in icarus. ergo's `sayTick` writes the same text from the template `YYYYmmmDD`, which we confirmed on sample dates, so ours becomes that one call.

🎁 `sayTick`: a tick as text like `Fri04:09p39.470s`, in the local time the wrapper holds, and `(not yet)` for a tick of zero. It stays in icarus. ergo has a different function under the same name, which writes a tick in UTC in whatever shape a template describes. The template `Dddhh12:mmass.ttts` writes our shape exactly, which we confirmed on sample ticks, so ours becomes that one call after it shifts the tick by the local offset and answers for zero itself.

🔘 `toss` and `_customErrorKeys`: icarus's throw helper. ergo has ruled out a custom throw helper and a custom error class.

🔘 `log`, `addLogSink`, and `logTo`: logging.

🔘 `sameObject` and `sameArray`: shallow comparison of JavaScript objects and arrays.

```js
✅ export function checkString(s)
✅ export function isString(s)
🆗 export function checkText(s)//ergo trims by Unicode's list, which differs at two characters; our own values hold neither, and a person's text ending in one is malformed
🆗 export function isText(s)//ergo trims by Unicode's list, which differs at two characters; our own values hold neither, and a person's text ending in one is malformed
✅ export function checkInt(i)
✅ export function checkInt0(i)
✅ export function checkInt1(i)
✅ export function isInt(i)
✅ export function isInt0(i)
✅ export function isInt1(i)
```

The fundamental checks. Text is strict on both sides: a string that isn't blank and that trimming leaves unchanged. The two characters are U+FEFF, which ergo's `trim` keeps and JavaScript's takes off, and U+0085, the other way around.

🔘 `toBoolean` and `toStringOrBlank`: about JavaScript's truthiness and its missing values.

```js
🆗 export function intToText(i, m = 0)//ergo's takes no minimum; no call here leans on ours, since dayToTick checks its own numbers and the hit counter is never negative
🆗 export function textToInt(s, m = 0)//ergo's takes no minimum; no call here leans on ours, since dayToTick checks its own numbers and the hit counter is never negative
```

An integer to text and back, with a round trip check. icarus's take a minimum, which defaults to zero, so `textToInt('-5')` throws here. In ergo an integer is any whole number in the safe range, negative ones included.

```js
✅ export function checkNumerals(s, length)
✅ export function isNumerals(s, length)
✅ export function takeNumerals(s)
```

Text that is only the numerals 0 through 9, of a required length when one is given, and a function that removes every other character. Small and pure. `isTotpCode` leans on the second. A length of zero is a length to require, and no text is numerals of length zero.

In ergo, `isNumerals` means 0 through 9 in every edition, where the usual pattern for a digit in Python and Rust would also match the digits of other scripts.

🔘 `isExpired`: one comparison against icarus's clock.

```js
🔧 export function mulberryData({seed, size})//ergo's bytes differ past about 19 megabytes; a switched-off test pins six hashes of larger files, to make again
```

The Mulberry32 generator, which makes repeatable random-looking data from a seed. icarus uses it to make test files of any size that are the same on every run. The two refuse the same seeds and sizes, and give the same bytes up to about 19 megabytes. Past that they part ways, since ergo wraps the seed at 32 bits as it steps, as the generator does in every other language, and ours lets it grow. A switched-off test in core.js pins the hashes of files larger than that, made with ours, so ours keeps its arithmetic until those are made again.

🔘 `cutRandomWords`: used only by a switched-off demonstration.

🎁 `tickToDay`: a day as text like `2025apr11`. It stays in icarus, and becomes ergo's `sayTick` with the template `YYYYmmmD`, which we confirmed on sample dates.

🔘 `dayToTick`: back from that text to the tick that starts the day. ergo has no match for it: ergo's `textToTick` reads only the shortest form of a tick, so it reads `2025apr11` but refuses `2024jan1`, a day it would write as `2024`. So `dayToTick` keeps its own reading, and stays as it is but for the one place it reads `Time.months`.

🔘 `sayTimePage`, `sayWhenPage`, and `sayWhenFeed`: times written for a person on the page, in the browser's own language and its choice of a 12 or 24 hour clock. They stay as they are, and the switch asks nothing of them. The user may rebuild them later on ergo's `sayTick` and `sayDuration`. That is a piece of work of its own, with one thing to weigh first: ergo's templates write English in UTC with the clock named in the template.

🔘 `parseKeyFile`, `parseKeyBlock`, `lookupKey`, and `listAllKeyValues`: this application's file of keys and secrets.

🔘 `sequentialShared` and `sequentialSeparate`: about JavaScript promises.

🔘 `sameIgnoringCase` and `sameIgnoringTrailingSlash`: one line each, for comparing origins.

🔘 `roundDown` and `commas`: an integer rounded down to a whole number of units, and a number written with a separator between its thousands. They stay in icarus.

🔘 `anyIncludeAny`: looks for words in error messages. `sample1`: a placeholder.

## icarus/level1.js

This is where icarus first imports npm packages, and ergo has one function from it.

🔘 The nine functions that end in `DynamicImport`: each loads an npm package.

🔘 `middleDot`, `thinSpace`, `Limit`, `cropToLimit`, `trimLines`, `trimLine`, `bundleValid`, `checkName`, `validateName`, `validateTitle`, and `validatePost`: this application's limits and its rules for names, titles, and posts.

🔘 `checkAction`, `checkActions`, and `checkActionOrBlank`: this application's tags for what happened, like `Proven.`.

🔘 `check`: a convenience that runs many checks at once. The user has said it is not a fundamental.

🔘 `checkEmail`, `validateEmail`, `validateEmailOrPhone`, `checkPhone`, `validatePhone`, `checkCard`, and `validateCard`: each is built on an npm package.

```js
🆗 function isLuhn(s)//ergo's answers false for text that isn't numerals, where ours throws; its one caller passes only numerals
```

The Luhn checksum on a card number. Private in level1, inside the card validation, and pure. Public in ergo.

🔘 `checkDate`, `validateDate`, `getPageOffsetMinutes`, and `ageDate`: a date of birth read from text, and a person's age in whole years where their page is. Pure date arithmetic with no package behind it, and nothing ergo replaces. They stay as they are but for the one place `checkDate` reads `Time.months`.

🔘 `checkWallet` and `validateWallet`: built on an npm package.

🔘 `browserIsBesideAppStore` and `getBrowserGraphics`: about the browser the page is running in.

🔘 `indexRecords`, `addRecords`, and `mergeRecords`: this application's sorted lists of feed records.

🔘 `prefix39`: built on a word list from an npm package.

🔘 `generatePosts` and `postDatabase`: made-up posts for demonstration.

## icarus/level2.js and icarus/level3.js

Ergo has nothing from these files. They are this application's services and logic.
