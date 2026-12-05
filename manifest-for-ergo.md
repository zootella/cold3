# Manifest for ergo

What icarus suggests ergo take next. Ergo reads this file from the next room, then reads the code itself, so the prose here says only what the code doesn't: why something is suggested or not, what belongs together, and what the user has decided ergo's version should do differently.

The rule the user gave for choosing: ergo should have the math and the standards-based primitives, wherever in icarus they live, and the friendly helpers built on them. It should not have anything that needs a third-party JavaScript library, because ergo writes each function again in Python, Rust, and Go and all four must give the same answers.

How to read it. Each section is one file in icarus, lowest level first, and inside a section everything appears in the order it appears in the file, so this document and the code can be read side by side from top to bottom. A function we suggest sits on a line of its own in a fenced block, written as it is in the code. Everything else is prose, and a paragraph that starts with one of three marks accounts for functions we are not suggesting:

- ✅ already in ergo
- 🔘 not suggested, with the reason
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

A whole number written in base 62, for a number a person may see, like a tick in an address. Nothing in the application calls them. The user wants them in ergo all the same, because they belong with ergo's other work between bytes, numbers, and text.

✅ `tagLength`, `Tag`, `checkTag`, and `isTag` are in ergo.

🔘 `checkTagOrBlank` and `isTagOrBlank`: a tag or the empty string, for a database cell that may hold nothing.

🔘 `randomBetweenLight`: the same as `randomBetween` below, built on `Math.random`. A caller should always get the cryptographic one, and one helper is simpler to offer than two.

```js
export function randomBetween(minimum, maximum)
```

A whole number in a range, from the platform's cryptographic source. `sameText` leans on it. Its answer is random, so a test can only confirm the answer lands in the range. The user wants it in all four languages.

```js
export async function otpPrefix(s, alphabet)
export function otpGenerate(strength)
```

The one-time codes sent by email and text message. `otpGenerate` makes the numeric code, of whatever length is asked. It is deliberately friendlier than uniform: it never starts with zero and never puts three of the same digit in a row. That gives up an insignificant amount of strength for a code that is easier to read off a phone and type, and the user wants ergo to present it that way. It draws random numbers first and then picks digits from them by a fixed rule, so the picking is a function of its inputs.

`otpPrefix` is the letter shown beside a code so a person can match a message to the box asking for it. It is built on `prefix1`, further down this file.

```js
export function checkSameText(s1, s2)
export function sameText(s1, s2)
```

Compares two secrets in time that doesn't depend on where they differ. It refuses a blank on either side, so two missing values can never compare as the same, and it does not use strict text, because a space at either end of a secret is content.

```js
export const hash_size
export const hash_length
export function checkHash(s)
export function isHash(s)
```

What a SHA-256 hash looks like in the base32 ergo already has, without padding. `isHash` is a direct test with no decode.

🔘 `checkHashOrBlank` and `isHashOrBlank`: a hash or the empty string, for a database cell that may hold nothing.

✅ `hashText` and `hashData` are in ergo, `hashData` as `sha256`.

🔘 `hashObject`: hashes a JavaScript object by printing it as JSON with its keys in sorted order. About JavaScript objects, like `isPlain` below.

🔘 `random32`: a helper the tests use to make a stand-in hash.

```js
export function passwordBits(s)
```

Roughly how many bits of strength a password has, from the variety of its characters and its length. It answers a whole number and leaves it to the caller to decide how many bits is strong enough. It measures length the way JavaScript does, in code units, so a character outside the basic plane counts as two.

📝 `passwordStrength`: says in one of four words, Weak, Fair, Strong, or Very Strong, what `passwordBits` counts. It stays in icarus, since where each word begins is this application's choice, and it will call ergo's `passwordBits` once icarus is on ergo.

🔘 `liveBox`: an empty hook for the icarus development page, to try a function as you type.

🔘 `passwordCycles`: times the user's own device to choose how many cycles to use, so nothing about it can be pinned.

```js
export async function passwordHash({passwordText, cycles, saltData})
```

PBKDF2 over SHA-256, counted in cycles of a fixed number of iterations. Before the iterations it hashes the password once with SHA-256, so the input to PBKDF2 is always the same length. The password's text goes to bytes in Normalization Form C, so the same characters typed two ways still match.

```js
export async function encryptData(keyData, plainData)
export async function decryptData(keyData, cipherData)
```

AES-256-GCM. Each encryption draws a fresh 12 byte value and keeps it in front of the ciphertext, so decrypting needs only the key and the one piece of data. icarus's sealed envelopes ride on these. The function that makes a new key, `createKey`, is private in icarus.

📝 `encryptSymmetric`: a convenience around the two functions above that holds the key and also encrypts an object, by printing it as JSON first. It stays in icarus, because it is about JSON, and becomes a thin wrapper once icarus calls ergo's two functions.

```js
export async function hmacSign(hashAlgorithm, secretData, messageData)
```

Takes the hash algorithm by name. icarus calls it with SHA-1, for TOTP, and with SHA-256, to sign media links.

```js
export async function rsaEncrypt(publicKey, plain)
export async function rsaDecrypt(privateKey, cipher)
export async function curveMakeSigningKeys()
export async function curveSign(key, plainText)
export async function curveVerify(key, signatureData, plainText)
export async function curveMakeAgreementKeys()
export async function curveDerive(myPrivateKey, theirPublicKey)
```

RSA-OAEP, and ECDSA and ECDH on P-256, all long-established standards with trusted implementations in every language ergo ships. Nothing in the application calls these yet; they are in core.js as working primitives with tests. Three details of icarus's versions that another edition has to match:

- Keys travel in the web's JWK format, as JSON text inside a Data.
- Encrypting and signing draw randomness, so a shared vector can pin decrypting, verifying, and deriving, but not encrypting or signing.
- `curveDerive` adds a step of ours: it hashes the shared secret with SHA-256 before returning it.

The function that makes an RSA key pair, `rsaMakeKeys`, is private in icarus.

```js
export const totpConstants
export function checkTotpSecret(secret)
export function checkTotpCode(code)
export async function totpEnroll({brand, account, secret, label})
export async function totpIdentifier({secret})
export async function totpValidate({secret, code, now})
export async function totpGenerate({secret, now})
```

RFC 6238. `totpGenerate` and `totpValidate` take the time as a parameter, so they are already functions of their inputs, and icarus's own test pins `totpGenerate` to the RFC's Appendix B vectors. `totpEnroll` draws a random secret when it isn't handed one and composes the `otpauth://` address authenticator apps scan.

From `totpConstants` we suggest the standard's five numbers: `secretSize`, `algorithm`, `codeLength`, `period`, and `window`.

🔘 `guardWrongGuesses` and `guardHorizon`, the other two numbers in `totpConstants`: this application's limit on wrong guesses, with the long comment above them that reasons it out.

`totpIdentifier` is ours rather than the standard's: a letter and a digit made from the secret's hash, so a person can find the right entry in their authenticator app. The user wants it in ergo beside the standard, with one condition: it must not be baked in. Someone using ergo for plain RFC 6238 must be able to do that without our additions. In icarus it is already optional, since `totpEnroll` adds the identifier to the account's label only when asked. It is built on `prefix2`, further down this file.

```js
async function hashCashMine({pepper, size, difficulty, now})
async function hashCashValidate({ticket, now})
```

Hash cash: proof of work after the Hashcash scheme. One side spends time finding a ticket, and the other checks it quickly. These two are private in core.js, with only a switched-off test, and nothing calls them. The user wants them in ergo for that reason rather than despite it: icarus wrote this and may never need it, and ergo is the home for primitives like it. The settings beside them, a pepper, a size, a difficulty, and how long a ticket lasts, are icarus's own choices.

🔘 `fraction_old_design`: the earlier design that `fraction` replaced.

```js
export function fraction(tops, bottoms)
export function exponent(base, exponent)
export function int(o)
export function big(o)
```

Exact whole-number arithmetic. `fraction` multiplies a list of numerators and divides by a list of denominators, so a calculation can run without its numbers growing too large to hold and without ever passing through floating point. Nothing in the application calls these. The user wants them in ergo as pure math.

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

✅ `saySize4`, `hashProtocol`, `hashFile`, and `hashStream` are in ergo.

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

An integer to text and back, with a round trip check. icarus's take a minimum, which defaults to zero, so `textToInt('-5')` throws here. The user has decided ergo's versions take no minimum: an integer is any whole number in ergo's safe range, negative ones included.

```js
export function checkNumerals(s, length)
export function isNumerals(s, length)
export function takeNumerals(s)
```

Text that is only the numerals 0 through 9, of a required length when one is given, and a function that removes every other character. Small and pure. `checkTotpCode` leans on the first.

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

This is where icarus first imports npm packages, and one function in it is suggested.

🔘 The nine functions that end in `DynamicImport`: each loads an npm package.

🔘 `middleDot`, `thinSpace`, `Limit`, `cropToLimit`, `trimLines`, `trimLine`, `bundleValid`, `checkName`, `validateName`, `validateTitle`, and `validatePost`: this application's limits and its rules for names, titles, and posts.

🔘 `checkAction`, `checkActions`, and `checkActionOrBlank`: this application's tags for what happened, like `Proven.`.

🔘 `check`: a convenience that runs many checks at once. The user has said it is not a fundamental.

🔘 `checkEmail`, `validateEmail`, `validateEmailOrPhone`, `checkPhone`, `validatePhone`, `checkCard`, and `validateCard`: each is built on an npm package.

```js
function isLuhn(s)
```

The Luhn checksum on a card number. Private in level1, inside the card validation, and pure.

📝 `checkDate`, `validateDate`, `getPageOffsetMinutes`, and `ageDate`: a date of birth read from text, and a person's age in whole years where their page is. Pure date arithmetic with no package behind it. They stay in icarus, where the user may rebuild them on ergo or leave them as they are.

🔘 `checkWallet` and `validateWallet`: built on an npm package.

🔘 `browserIsBesideAppStore` and `getBrowserGraphics`: about the browser the page is running in.

🔘 `indexRecords`, `addRecords`, and `mergeRecords`: this application's sorted lists of feed records.

🔘 `prefix39`: built on a word list from an npm package.

🔘 `generatePosts` and `postDatabase`: made-up posts for demonstration.

## icarus/level2.js and icarus/level3.js

Nothing in these files is suggested. They are this application's services and logic.
