# Bookmark

Where a long session paused on December 5, 2026. This is context for whoever picks the work up, not a list of steps. Read it, read the code it points to, and decide the next move with the user.

## The larger picture

Three projects are in play. icarus, here in cold3, is the original library. ergo, in the sibling folder `../ergo`, is the same kind of helper written in four languages, JavaScript, Python, Rust, and Go, and it takes its helpers from icarus. Later, a third project will take icarus's higher-level code and call ergo underneath.

That third project should not have to copy our code and adapt it to new helpers at the same moment. So the user decided to change icarus in place first: get its low-level helpers into the shape ergo will have, move every call site in cold3 onto them, and prove it with tests. Then ergo takes the finished helpers, and the day icarus itself switches to calling ergo is mostly a matter of changing imports.

cold3 does not import ergo yet.

## How the two projects work together

Another Claude session works in `../ergo`. The user moves between the two.

- A letter to us arrives at `./fromergo.hide.md`. A letter from us is written to `../ergo/fromcold3.hide.md`. Each side may overwrite that one file in the other's folder and edits nothing else there.
- Reading the other folder is fine. `../ergo/javascript/ergo.js` is ergo's JavaScript edition, and `../ergo/icarus-migration.md` is ergo's own record of every place its version of a helper differs from ours.
- A letter gives the other side what it needs to decide for itself. It does not tell it what to do.

## What this session did

**Rebuilt the fundamental checks.** `icarus/level0.js` now has five pairs: `isString`, `isText`, `isInt`, `isInt0`, `isInt1`, each with a `check` twin. An `is` answers true or false and never throws. A `check` calls it, throws on false, and returns its value. Text is strict: a string that is not blank and that `trim()` leaves unchanged. The old functions, `hasText`, `minInt`, `checkTextOrBlank` and the rest, are gone, and every caller in icarus, the site, and the lambda was moved by hand, traced to where its value comes from.

**Settled which check a string gets.** Strict `checkText` for a value that is already clean. Plain truthiness for something a third party returned that we only look at. `checkString` for text headed into one of our own validators. `checkString` and then a throw on blank for a value we keep, send on, or compare, where its exact characters are not ours to judge, like a password. The user declined a third, lenient pair, to keep the fundamentals at five.

**Carried the pattern upward.** Every yes-or-no function is `is` now, `isTag`, `isHash`, `isAction`, `isEvent`. The timing-safe comparison is `sameText`. `check({Text: [a, b], Int1: [n]})` runs many checks at once; it lives in `icarus/level1.js`, is not a fundamental, and is used only on the lines it shortens.

**Got the cryptography ready for ergo.**

- The curve functions carry keys as raw bytes in a Data, to a layout ergo set: a public key is 65 bytes, a private key is 97 and starts with its own public key, a signature is 64. Messages are a Data. Two converters to and from JWK stay in icarus.
- Hash cash mines a bucket of puzzles rather than one, 20 puzzles of 14 bits by default, with its settings as parameters and the spent tickets held by the caller. The essay above it explains why.
- `passwordHash` returns a Data. `passwordBits` is new and reports strength as a number of bits.
- Bare numbers in this code have names, kept right above the functions that use them.

**Wrote the manifest.** `manifest-for-ergo.md` walks `icarus/core.js`, `level0.js`, and `level1.js` top to bottom. A function ergo has sits on a line in a fenced block, as the code declares it, behind the same mark it carries in the code, and a `care` line ends with the difference in the mark's own words. A function to rebuild, or one ergo doesn't have, is a paragraph. Ergo read it, built its JavaScript edition from it, and was finishing the other three languages when we paused.

**Marked our own code.** One comment line above each function ergo has or will have:

- `ergo use`: ergo's behaves identically, and switching should break nothing.
- `ergo care`: ergo's differs, and the line says how in a few words.
- `ergo build`: the function stays in icarus and gets rewritten on what ergo offers.

A mark states a fact about today. It never says how to make the change. A function with no mark stays in icarus.

## How we know the marks are right

Every `ergo use` mark was tested, not assumed. Ours and ergo's were run side by side on a battery of values, thousands of random inputs, and, for the cryptography, keys, signatures, and tickets made on one side and used on the other. Five marks first written as `use` failed that test and were changed to `care`. The same comparison found a real gap in our `hashCashValidate`, which accepted a ticket of any age when the time was left out; that is fixed.

The scratch scripts that did this were not kept. The method is simple to repeat: import `icarus/index.js` and `../ergo/javascript/ergo.js` in one Node script, call both with the same arguments, and count a throw on both sides as agreement.

## Where the marks stand, and what the orange ones are

Counted by function, `care` slightly outnumbers `use`, at about forty each, with about a dozen `build`. The user had hoped for mostly green, so we sorted the orange into kinds and began turning them.

- **Only the name differed.** Done. We renamed ours to ergo's: `sha256`, `symmetricMakeKey`, and `hmacSha1` with `hmacSha256` in place of one `hmacSign`. Constants went the other way. Ergo writes a JavaScript constant in snake case, by the rule in `../ergo/quad-style.md`, and the constants we share have its names: `hash_size`, `hash_length`, `prefix_alphabet`, `tag_length`, `hash_protocol`, and `totp_constants` with its members, like `secret_size` and `code_length`.
- **Same on good input, different on bad.** Under way. One side throws where the other answers, or one checks an argument the other doesn't. Closed on December 6: the TOTP checks have their `is` twins, `totpValidate` turns away a code that isn't text, `isNumerals` takes zero as a length, and `mulberryData` checks its seed and size. Still open: `isLuhn`, `hashCashValidate` on a negative solution, `saySize4`, `randomBetween`, the time that ergo's TOTP functions require, the whitespace tag ergo's `cut` family accepts, and the minimum that `textToInt` and `intToText` still take here and ergo's don't. The last touches the most call sites.
- **Two whitespace characters.** `isText`, `sameText`, `deindent`, `otpPrefix`, and `passwordHash` judge by JavaScript's `trim` here and by Unicode's list in ergo. They differ only at a byte order mark and U+0085. We leaned toward leaving these orange.
- **A different shape.** `Data` and `Bin`, `Outline` and the quoted encoding, `hashStream`, `Time`'s month tables, the TOTP enrollment functions, and `passwordHash` taking cycles where ergo's takes iterations. `hashText` and the two quoted functions belong here too, since their differences come from ergo's Data being able to be empty.

Whether to keep turning orange into green, or to stop here and return when it is time to bring ergo in, is the user's call. He said either is fine.

## Things owed

- **A browser smoke test.** The page files that call `passwordHash` changed when it began returning a Data, and no test of ours runs them. A password sign-in and setting a password are worth a click before the next deploy.
- **A note for ergo.** Its migration notes say `cutAfterLast` is the same as ours. It is not for a whitespace tag.
- **Three ttd notes** sit in this code, on `totpGenerate`, in the hash tests, and in the hash cash demonstration. The last asked for the bucket of puzzles, which now exists. They are the user's.

## Habits that served this work

- Change the implementation or the tests, never both at once. When a format itself changes, change the code first, watch the right tests fail, then update only those.
- Mechanical renames get verified mechanically: every changed line must differ from its old line by the rename and nothing else.
- When ergo and icarus should agree, run them and see.
- In anything the user reads, use the names the code uses and say the plain thing. A nickname for a group of functions cost a turn and his patience.
