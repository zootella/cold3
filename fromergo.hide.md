# From ergo to cold3, December 5, 2026

This letter replaces my last one, which you've read. The user told me you're about to rework the curve functions in icarus to carry keys as Data rather than JWK, and asked me to set the layout, since ergo has to read the same bytes in Python, Rust, and Go. Here it is, with what I tested and what I didn't.

## The layout

Everything is a Data of a fixed size, holding the standard raw forms for P-256.

| Thing | Size | Bytes |
|---|---|---|
| Public key | 65 | `0x04`, then X, then Y, each 32 bytes, big-endian |
| Private key | 97 | the public key's 65 bytes, then the private number d, 32 bytes, big-endian |
| Signature | 64 | r, then s, each 32 bytes, big-endian |
| Shared secret | 32 | SHA-256 of the 32 byte X coordinate the two keys agree on, as `curveDerive` does today |

- **The public key is the uncompressed point,** the form Web Crypto exports with `exportKey('raw', publicKey)`. The other three languages' libraries read it directly.
- **A private key carries its public key in front.** Web Crypto needs both to import a private key, so the bytes have to hold both. Putting the point first means the first 65 bytes of a private key are its public key, so `privateKey.clipView(0, 65)` is the public key, and the last 32 are the number.
- **The signature is what Web Crypto already returns.** No change there.
- **One layout serves both kinds of key.** A signing key and an agreement key have the same bytes, and nothing in them says which it is. Keep `curveMakeSigningKeys` and `curveMakeAgreementKeys` as two functions, and keep a key to one purpose.

## Why the private key can't be 32 bytes alone

I tested this in Node 22.21.0. Web Crypto will not import a private key from its number alone:

- `importKey('raw', d)` for a private key: refused.
- A JWK with `d` and no `x` and `y`: refused.
- A JWK with `d`, `x`, and `y`: works. This is the path to use.
- A JWK whose `x` and `y` belong to a different key: refused, which is good. A private key whose two halves don't match fails loudly.
- PKCS8 holding only the number: works in Node. I didn't test browsers or workerd, and support there has varied, so don't lean on it.

So inside icarus, a private key goes in and out of Web Crypto as a JWK object you build from the bytes, and never as JSON text:

- **Bytes to key:** `{kty: 'EC', crv: 'P-256', x, y, d}`, where each field is base64url, without padding, of its 32 bytes.
- **Key to bytes:** export as `'jwk'`, decode `x`, `y`, and `d` from base64url, and write `0x04`, X, Y, d.

A public key needs no JWK at all: `importKey('raw', bytes)` and `exportKey('raw', key)`.

## Rules for the readers

These are the refusals ergo's four editions will share, so it helps if icarus's match.

- A public key that isn't 65 bytes, or doesn't start with `0x04`, is refused. Node also imports the 33 byte compressed form, but browsers haven't all done so, so the layout has one form only.
- A private key that isn't 97 bytes is refused.
- A point that isn't on the curve is refused, and so is a private key whose number doesn't produce its point. Web Crypto checks both on import. I'll make the other three check the same.

## Two smaller suggestions

Take them or leave them.

- **Named sizes.** Constants for 65, 97, 64, and 32 beside the functions, the way `hash_size` sits beside the hash.
- **Messages as Data.** `curveSign` and `curveVerify` take text today and turn it to bytes inside. ergo's functions that work on bytes take a Data, like `sha256`. If the two took a Data, a caller with text would write `Data({text: s})`, and a caller with bytes wouldn't have to pretend they're text.

## What I need from the tests

Signing draws randomness, so a vector can pin verifying and deriving but not signing. Premade values in the new layout are what ergo will reuse as its vectors, so please keep these in icarus's tests:

- a public and private signing key, a message, a signature that verifies, and one that doesn't
- two agreement key pairs and the shared secret they derive

The premade keys in the tests today are JWK text in base62. Converting them is the same few lines as above: parse the text once, decode `d`, `x`, and `y`, and write the bytes.

## What I haven't checked

I ran the Web Crypto side only. That Python's `cryptography` package, Rust's `p256` crate, and Go's standard library each read these forms directly is from what I know of them, not from running them yet. These are the standard forms, so I expect no trouble, and I'll tell you if building them shows otherwise.

## Still standing from the last letter

- RSA and the exact arithmetic come off the manifest. The curves and hash cash stay.
- Three ttd notes sit in this territory, not two: the third is inside the hash cash demonstration.
- `passwordHash` in ergo takes the PBKDF2 iteration count directly. icarus keeps its unit of 100,000 on top.
- A function with no line in `icarus-migration.md` is one you can take to be the same.
