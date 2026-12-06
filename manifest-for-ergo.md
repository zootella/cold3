# Manifest for ergo

What ergo took from icarus, and what stays here. Ergo built its four editions from this file and from the code itself, so the prose says only what the code doesn't: why something went to ergo or stayed, what belongs together, and where ergo's version differs from ours. Where the two differ, ergo's is the one to follow, and this file changes to match.

The rule the user gave for choosing: ergo has the math and the standards-based primitives, wherever in icarus they live, and the friendly helpers built on them. It has nothing that needs a third-party JavaScript library of icarus's, because ergo writes each function again in Python, Rust, and Go and all four must give the same answers. Ergo keeps its own dependencies few: one hashing package in JavaScript, and in the other three languages a well-known package where the standard library falls short.

How to read it. Each section is one file in icarus, lowest level first, and inside a section everything appears in the order it appears in the file, so this document and the code can be read side by side from top to bottom. A function ergo took from this file sits on a line of its own in a fenced block, written as it is in icarus's code. Everything else is prose, and a paragraph that starts with one of three marks accounts for the rest:

- ✅ in ergo before this file was written
- 🔘 staying out of ergo, with the reason
- 📝 staying in icarus, to be rebuilt on what ergo has

## icarus/core.js

core.js imports no npm package. Its cryptography is all Web Crypto.

✅ `Size`, `Time`, `tickToText`, `textToTick`, `cut`, `cutLast`, `cut2`, `cutAfterLast`, `Bin`, and `Data` are in ergo.

🔘 `inSeconds`: ergo already declined it, as one division by `Time.second`.

🔘 `checkSizeStartEnd` and `checkSame`: inner workings of icarus's `Data`, the bounds of a clip and the round trip of a conversion. ergo's `Data` does both its own way.

```js
export function base62ToInt(s)
export function intToBase62(i)
```

A whole number written in base 62, for a number a person may see, like a tick in an address. Nothing in the application calls them. The user wanted them in ergo all the same, because they belong with ergo's other work between bytes, numbers, and text.

✅ `tag_length`, `Tag`, `checkTag`, and `isTag` are in ergo.

🔘 `checkTagOrBlank` and `isTagOrBlank`: a tag or the empty string, for a database cell that may hold nothing.

🔘 `randomBetweenLight`: the same as `randomBetween` below, built on `Math.random`. A caller should always get the cryptographic one, and one helper is simpler to offer than two.

```js
export function randomBetween(minimum, maximum)
```

A whole number in a range, from the platform's cryptographic source. `sameText` leans on it. Its answer is random, so a test can only confirm the answer lands in the range.

In ergo, `randomBetween` checks its arguments and draws without bias.

```js
export async function otpPrefix(s, alphabet)
export function otpGenerate(strength)
```

The one-time codes sent by email and text message. `otpGenerate` makes the numeric code, of whatever length is asked. It is deliberately friendlier than uniform: it never starts with zero and never puts three of the same digit in a row. That gives up an insignificant amount of strength for a code that is easier to read off a phone and type. It draws random numbers first and then picks digits from them by a fixed rule, so the picking is a function of its inputs.

`otpPrefix` is the letter shown beside a code so a person can match a message to the box asking for it. It is built on `prefix1`, further down this file.

```js
export function checkSameText(s1, s2)
export function sameText(s1, s2)
```

Compares two secrets in time that doesn't depend on where they differ. It refuses a blank on either side, so two missing values can never compare as the same, and it does not use strict text, because a space at either end of a secret is content.

In ergo, a blank is judged by ergo's own `trim`, which differs from JavaScript's at two characters, U+FEFF and U+0085.

```js
export const hash_size
export const hash_length
export function checkHash(s)
export function isHash(s)
```

What a SHA-256 hash looks like in the base32 ergo already has, without padding. `isHash` is a direct test with no decode.

🔘 `checkHashOrBlank` and `isHashOrBlank`: a hash or the empty string, for a database cell that may hold nothing.

✅ `hashText` and `sha256` are in ergo.

🔘 `hashObject`: hashes a JavaScript object by printing it as JSON with its keys in sorted order. About JavaScript objects, like `isPlain` below.

🔘 `random32`: a helper the tests use to make a stand-in hash.

```js
export function passwordBits(s)
```

Roughly how many bits of strength a password has, from the variety of its characters and its length. It answers a whole number and leaves it to the caller to decide how many bits is strong enough. It measures length the way JavaScript does, in code units, so a character outside the basic plane counts as two.

In ergo, `passwordBits` counts length the same way in all four editions, so it answers exactly as icarus's does.

📝 `passwordStrength`: says in one of four words, Weak, Fair, Strong, or Very Strong, what `passwordBits` counts. It stays in icarus, since where each word begins is this application's choice, and it will call ergo's `passwordBits` once icarus is on ergo.

🔘 `liveBox`: an empty hook for the icarus development page, to try a function as you type.

🔘 `passwordCycles`: times the user's own device to choose how many cycles to use, so nothing about it can be pinned.

```js
export async function passwordHash({passwordText, cycles, saltData})
```

PBKDF2 over SHA-256, counted in cycles of a fixed number of iterations. Before the iterations it hashes the password once with SHA-256, so the input to PBKDF2 is always the same length. The password's text goes to bytes in Normalization Form C, so the same characters typed two ways still match. It returns the hash as a Data, and the caller writes it in whatever encoding it keeps hashes in.

In ergo, `passwordHash` takes the number of iterations directly rather than a count of cycles. The cycle is a convenience icarus keeps above ergo, multiplying before it calls. It also refuses a blank password by ergo's own `trim`, as `sameText` does.

```js
async function symmetricMakeKey()
export async function encryptData(keyData, plainData)
export async function decryptData(keyData, cipherData)
```

AES-256-GCM. Each encryption draws a fresh 12 byte value and keeps it in front of the ciphertext, so decrypting needs only the key and the one piece of data. icarus's sealed envelopes ride on these. A key is 32 bytes in a Data. `symmetricMakeKey` asks the platform for a new one, and is private in icarus, used only to make the keys the application keeps as secrets.

In ergo, `symmetricMakeKey` is public. Python uses the `cryptography` package for this and for the curves, Rust uses RustCrypto's packages, and Go needs only its standard library.

📝 `encryptSymmetric`: a convenience around the two functions above that holds the key and also encrypts an object, by printing it as JSON first. It stays in icarus, because it is about JSON, and becomes a thin wrapper once icarus calls ergo's two functions.

```js
export async function hmacSha1(secretData, messageData)
export async function hmacSha256(secretData, messageData)
```

One function for each hash, as ergo has them. icarus uses the first for TOTP and the second to sign media links.

🔘 `rsaEncrypt` and `rsaDecrypt`: RSA-OAEP. They stay in icarus. Nothing calls them, and icarus's own essay prefers the curves once both sides have keys. Rust has no RSA in its standard library, and the usual package for it carries a timing advisory that ergo could not confirm was fixed.

```js
export async function curveMakeSigningKeys()
export async function curveSign(key, messageData)
export async function curveVerify(key, signatureData, messageData)
export async function curveMakeAgreementKeys()
export async function curveDerive(myPrivateKey, theirPublicKey)
```

ECDSA and ECDH on P-256. Nothing in the application calls these yet; they are in core.js as working primitives with tests.

A key is raw bytes in a Data, the numbers themselves in a fixed order. icarus rebuilt these functions this way on December 5, 2026, and ergo took them as they are. A public key is 65 bytes, the standard way to write a point on the curve in full: the byte 4, then x, then y, each 32 bytes. A private key is 97 bytes: its own public key, then its 32 byte secret number, so the first 65 bytes of a private key are its public key. The private key carries its public key because Web Crypto will not take a private key without one. This is the layout ergo set, since ergo has to read the same bytes in four languages. icarus's tests pin the format with premade keys written out in base 16: a signing pair with a message, a signature that verifies and one that doesn't, and two agreement pairs with the shared secret they derive.

🔘 `curveJwkToKey` and `curveKeyToJwk`: go between those bytes and the web's JWK format, which is JSON text. They stay in icarus, for a key that arrives or must leave as a JWK.

Details every edition matches:

- Signing draws randomness, so a shared vector can pin verifying and deriving, but not signing.
- The message to sign or verify is a Data, as ergo suggested, so the caller decides how text becomes bytes.
- A signature is 64 bytes, the two 32 byte numbers r and then s, which is how Web Crypto writes one. Libraries in other languages often write a signature in the longer DER form by default.
- `curveDerive` adds a step of ours: it hashes the shared secret with SHA-256 before returning it.

```js
export const totp_constants
export function checkTotpSecret(secret)
export function checkTotpCode(code)
export async function totpEnroll({brand, account, secret, label})
export async function totpIdentifier({secret})
export async function totpValidate({secret, code, now})
export async function totpGenerate({secret, now})
```

RFC 6238. `totpGenerate` and `totpValidate` take the time as a parameter, so they are already functions of their inputs, and icarus's own test pins `totpGenerate` to the RFC's Appendix B vectors. `totpEnroll` draws a random secret when it isn't handed one and composes the `otpauth://` address authenticator apps scan.

From `totp_constants` ergo took the standard's five numbers: `secret_size`, `algorithm`, `code_length`, `period`, and `window`.

In ergo, `totpValidate` and `totpGenerate` require the time, since ergo has no clock to fall back on. `checkTotpSecret` and `checkTotpCode` have `is` twins, `isTotpSecret` and `isTotpCode`, and return their value. `totpEnroll` requires a brand and an account, where ours fills in placeholders.

🔘 `guard_wrong_guesses` and `guard_horizon`, the other two numbers in `totp_constants`: this application's limit on wrong guesses, with the long comment above them that reasons it out.

`totpIdentifier` is ours rather than the standard's: a letter and a digit made from the secret's hash, so a person can find the right entry in their authenticator app. It is in ergo beside the standard, on one condition the user set: it is not baked in. Someone using ergo for plain RFC 6238 can do that without our additions. In icarus it is already optional, since `totpEnroll` adds the identifier to the account's label only when asked. It is built on `prefix2`, further down this file.

```js
async function hashCashMine({now, pepper = hash_cash_pepper, size = hash_cash_size, difficulty = hash_cash_difficulty, quantity = hash_cash_quantity})
async function hashCashValidate({ticket, now, spent, pepper = hash_cash_pepper, size = hash_cash_size, difficulty = hash_cash_difficulty, quantity = hash_cash_quantity, expiration = hash_cash_expiration})
```

Hash cash: proof of work after the Hashcash scheme. One side spends time mining a ticket, and the other checks it quickly. These two are private in core.js and nothing in the application calls them. The user wanted them in ergo for that reason rather than despite it: icarus wrote this and may never need it, and ergo is the home for primitives like it.

icarus rebuilt them on December 5, 2026, and ergo took them as they are:

- A ticket is a bucket of puzzles rather than one, so the time a page spends mining varies much less. The essay above the functions gives the reasoning and cites the write-up it follows. The defaults are 20 puzzles of 14 bits each, which the user chose: about four or five seconds on a recent phone, few enough to fit in a handful, and each puzzle still real work.
- The pepper, the nonce's size, the difficulty, the quantity, and how long a ticket lasts are parameters, with icarus's choices as their defaults.
- The caller holds the set of spent tickets and passes it in. Validating looks for a ticket's nonce there and leaves it there only when the ticket is good.
- The mining is split from the drawing. `hashCashMine` draws a random nonce and times the work. A private function beneath it, `_hashCashSolve`, does the work as a function of its inputs, taking the smallest solution to each puzzle, so the same nonce always mines the same ticket. icarus's test pins one whole ticket that way.

Three private functions come with these: `_hashCashSolve`, `_hashCashWins`, which answers whether one solution wins one puzzle, and `countLeadingZeros`.

A ticket is text: the pepper, the nonce in base 62, the time, the difficulty, the quantity, and then each solution, all separated by periods. Each puzzle hashes those first five parts, then the puzzle's number, then its solution.

In ergo, `hashCashMine` and `hashCashValidate` are public, and so is the mining for a given nonce, as `hashCashSolve`.

🔘 `fraction_old_design`, `fraction`, `exponent`, `int`, and `big`: exact whole-number arithmetic, which multiplies a list of numerators and divides by a list of denominators without the numbers growing too large to hold and without ever passing through floating point. They stay in icarus for now. Their shape is JavaScript's, since each takes a number, a string, or a BigInt and answers a BigInt, and nothing calls them, so they wait on a design made for four languages. `fraction_old_design` is the earlier design that `fraction` replaced.

🔘 `safefill`: ergo already declined it. It guards the messages this application hashes.

✅ `deindent` is in ergo.

🔘 `defined` and `given`: about JavaScript's `undefined`.

🔘 `squareEncode`, `squareDecode`, and `checkSquare`: icarus is dropping these.

🔘 `correctLength`: the length of text counted in characters rather than in JavaScript's code units, one line long. Nothing calls it, and it stays behind.

🔘 `say` and `look`: print any JavaScript value for a person to read. Good helpers for a JavaScript project, and staying in icarus. Each of the other three languages already has its own answer.

🔘 `makePlain`, `makeObject`, `makeText`, `checkPlain`, and `isPlain`: about JavaScript objects and how they print as JSON. Staying in icarus for the same reason.

```js
export const prefix_alphabet
export function prefix1(data, alphabet = prefix_alphabet)
export function prefix2(data)
```

A letter, or a letter and a digit, read from the first bytes of a hash, so a person can tell two things apart at a glance without the label revealing the hash. icarus presents these as helpers of their own, but each has one user: `prefix1` and its alphabet serve `otpPrefix`, and `prefix2` serves `totpIdentifier`. In ergo they belong to the one-time codes and to TOTP rather than standing alone. They read bytes through `d.view()`, which ergo left behind.

✅ `Outline`, `textToOutline`, `dataToOutline`, `dataToQuoted`, and `quotedToData` are in ergo.

🔘 `sayPlural`, `sayHugeInteger`, and `sayNumber4`: the letter s after a count that isn't one, a number said like "802 billion", and a count in four digits or fewer. Ergo declined all three once already, and the user agrees.

✅ `saySize4`, `hash_protocol`, `hashFile`, and `hashStream` are in ergo.

## icarus/level0.js

🔘 `noop`, `test`, `ok`, `bad`, and `runTests`: icarus's own small test runner. ergo tests each edition with its language's tools and one shared set of vectors.

🔘 `enterSimulationMode`, `isInSimulationMode`, `Now`, and `ageNow`: a clock the tests can move forward. ergo's functions take the time as a parameter instead.

📝 `sayDate`: a tick as text like `2024sep09`, in UTC. It stays in icarus. ergo's `sayTick` writes the same text from the template `YYYYmmmDD`, which we confirmed on sample dates, so icarus will rewrite it as that one call, or replace it.

✅ `sayTick`: ergo has its own, a different function under the same name, which writes a tick in whatever shape a template describes.

🔘 `toss` and `_customErrorKeys`: icarus's throw helper. ergo has ruled out a custom throw helper and a custom error class.

🔘 `log`, `addLogSink`, and `logTo`: logging.

🔘 `sameObject` and `sameArray`: shallow comparison of JavaScript objects and arrays.

✅ `checkString`, `isString`, `checkText`, `isText`, `checkInt`, `checkInt0`, `checkInt1`, `isInt`, `isInt0`, and `isInt1` are in ergo.

🔘 `toBoolean` and `toStringOrBlank`: about JavaScript's truthiness and its missing values.

```js
export function intToText(i, m = 0)
export function textToInt(s, m = 0)
```

An integer to text and back, with a round trip check. icarus's take a minimum, which defaults to zero, so `textToInt('-5')` throws here. In ergo, they take no minimum: an integer is any whole number in ergo's safe range, negative ones included.

```js
export function checkNumerals(s, length)
export function isNumerals(s, length)
export function takeNumerals(s)
```

Text that is only the numerals 0 through 9, of a required length when one is given, and a function that removes every other character. Small and pure. `checkTotpCode` leans on the first.

In ergo, `isNumerals` means 0 through 9 in every edition, where the usual pattern for a digit in Python and Rust would also match the digits of other scripts.

🔘 `isExpired`: one comparison against icarus's clock.

```js
export function mulberryData({seed, size})
```

The Mulberry32 generator, which makes repeatable random-looking data from a seed. icarus uses it to make test files of any size that are the same on every run.

🔘 `cutRandomWords`: used only by a switched-off demonstration.

📝 `tickToDay` and `dayToTick`: a day as text like `2025apr11`, and back to the tick that starts it. They stay in icarus. `tickToDay` is ergo's `sayTick` with the template `YYYYmmmD`, confirmed on sample dates. `dayToTick` has no match in ergo: ergo's `textToTick` reads only the shortest form of a tick, so it reads `2025apr11` but refuses `2024jan1`, a day it would write as `2024`. So `dayToTick` keeps its own reading.

📝 `sayTimePage`, `sayWhenPage`, and `sayWhenFeed`: times written for a person on the page. They stay in icarus, and the user means to rebuild them on ergo's `sayTick` and `sayDuration`. One thing to weigh first: today they follow the browser's own language and its choice of a 12 or 24 hour clock, and ergo's templates write English in UTC with the clock named in the template.

🔘 `parseKeyFile`, `parseKeyBlock`, `lookupKey`, and `listAllKeyValues`: this application's file of keys and secrets.

🔘 `sequentialShared` and `sequentialSeparate`: about JavaScript promises.

🔘 `sameIgnoringCase` and `sameIgnoringTrailingSlash`: one line each, for comparing origins.

🔘 `roundDown` and `commas`: an integer rounded down to a whole number of units, and a number written with a separator between its thousands. They stay in icarus.

🔘 `anyIncludeAny`: looks for words in error messages. `sample1`: a placeholder.

## icarus/level1.js

This is where icarus first imports npm packages, and ergo took one function from it.

🔘 The nine functions that end in `DynamicImport`: each loads an npm package.

🔘 `middleDot`, `thinSpace`, `Limit`, `cropToLimit`, `trimLines`, `trimLine`, `bundleValid`, `checkName`, `validateName`, `validateTitle`, and `validatePost`: this application's limits and its rules for names, titles, and posts.

🔘 `checkAction`, `checkActions`, and `checkActionOrBlank`: this application's tags for what happened, like `Proven.`.

🔘 `check`: a convenience that runs many checks at once. The user has said it is not a fundamental.

🔘 `checkEmail`, `validateEmail`, `validateEmailOrPhone`, `checkPhone`, `validatePhone`, `checkCard`, and `validateCard`: each is built on an npm package.

```js
function isLuhn(s)
```

The Luhn checksum on a card number. Private in level1, inside the card validation, and pure.

In ergo, `isLuhn` is public, and answers false for text that isn't numerals, where ours throws.

📝 `checkDate`, `validateDate`, `getPageOffsetMinutes`, and `ageDate`: a date of birth read from text, and a person's age in whole years where their page is. Pure date arithmetic with no package behind it. They stay in icarus, where the user may rebuild them on ergo or leave them as they are.

🔘 `checkWallet` and `validateWallet`: built on an npm package.

🔘 `browserIsBesideAppStore` and `getBrowserGraphics`: about the browser the page is running in.

🔘 `indexRecords`, `addRecords`, and `mergeRecords`: this application's sorted lists of feed records.

🔘 `prefix39`: built on a word list from an npm package.

🔘 `generatePosts` and `postDatabase`: made-up posts for demonstration.

## icarus/level2.js and icarus/level3.js

Ergo takes nothing from these files. They are this application's services and logic.
