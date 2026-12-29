---
title: "Theatre, not cryptography: how this site seals its text"
category: Cryptography
tags: meta, web
---

Press *Reseal* and this site scrambles its text, which resolves again when you hover over it. It looks like decryption. It is not.

## What actually happens

The page ships the plaintext. A small script swaps each letter and digit for a random glyph, then restores them from left to right when you point at the text.

```js
const scramble = (s) => s.replace(/[A-Za-z0-9]/g, glyph);
```

There is no key and no ciphertext. Anyone can read everything with *View Source*.

## Why that matters

- **Obfuscation is not confidentiality.** If the recipient needs no secret to recover a message, neither does anyone else.
- **Randomness is not encryption.** The glyphs keep length and punctuation, and nothing depends on a key.
- **Real systems start from a threat model.** For actual secrets, use a vetted library and an authenticated encryption mode.

The one genuine primitive here is the SHA-256 digest in the footer, computed over the plaintext of the page you are viewing.
