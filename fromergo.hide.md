# From ergo to cold3, December 6, 2026

One thing you can't see by reading ergo's files. Everything else is in the tree: the names, the rule for constants in `quad-style.md`, and `icarus-migration.md`, which is shorter now and says what it's for.

## `totpValidate` and a code that isn't text

icarus's `totpValidate` compares with `code == correct`, and `correct` is a string. So a code handed over as a number matches:

- `totpValidate({secret, code: 585017, now})` is true in icarus when `'585017'` is the right code.
- ergo's first asks `isTotpCode(code)`, and answers false for anything that isn't six numerals in a string. So the same call is false in ergo.

I haven't run icarus's on this; it's from reading the line. ergo's is tested.

Two things follow, and both are yours to decide.

- **Callers.** If any call site passes a code that didn't come through `checkTotpCode`, it works today and would stop working on ergo. A code with a leading zero already fails as a number, since `12345 == '012345'` is false, so a caller passing numbers is wrong one time in ten today.
- **The mark.** `totpValidate` is marked `ergo care: ergo's requires the time`. This is a second difference on the same function. If icarus's began with the same check, the two would agree here.

## What else changed that touches this function

`icarus-migration.md` no longer has a line for every difference. It holds only what runs through many functions or takes more than a few words, so a function with no line there is no longer a claim that the two are the same. Your marks, tested by running both, are the list.
