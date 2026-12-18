// Draft notes:
// 1. Input is one file in MAKEFUN_INPUT_DIR (fallback /input); the answer
//    goes to the same base name with .out in MAKEFUN_OUTPUT_DIR (/output).
// 2. About 100k lines per case and ranking is by CPU time, so the whole
//    job is one pass over the input Buffer with no per-line strings,
//    no regex, no BigInt and no allocation inside the line loop.
// 3. A 256-entry table maps each byte to 0-9 for digits, 10-35 for
//    letters (either case) and 255 for everything else, which also
//    rejects punctuation and every byte of a non-ASCII UTF-8 letter.
// 4. Spaces (the only whitespace in tests) are skipped wherever they
//    occur; the first two kept characters must both be letters, else
//    the answer is XX INVALID, and the next two must be digits.
// 5. Rearranging an IBAN moves its first four characters to the end,
//    so I accumulate those four as one six-digit chunk while the body
//    (position 4 on) feeds a running remainder; at end of line the
//    chunk is appended with 10^6 mod 97 = 27, avoiding a second pass.
// 6. A digit multiplies the remainder by 10, a letter by 100 (its
//    two-digit value); reducing mod 97 only once it passes 10^7 keeps
//    every intermediate inside V8's small-integer range.
// 7. Length must be 15-34 kept characters; reaching a 35th kept
//    character or any bad character settles INVALID at once, and the
//    native indexOf for the newline lets the loop skip the rest.
// 8. Answers are written as raw bytes into a preallocated buffer
//    (grown only if many short lines overflow it), 9 or 11 per line.
const { readFileSync, writeFileSync, readdirSync } = require('node:fs');

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
const buf = readFileSync(inDir + '/' + name);

const table = new Uint8Array(256).fill(255);
const mult = new Uint8Array(256);
for (let i = 0; i < 10; i++) { table[48 + i] = i; mult[48 + i] = 10; }
for (let i = 0; i < 26; i++) {
  table[65 + i] = 10 + i;
  table[97 + i] = 10 + i;
  mult[65 + i] = 100;
  mult[97 + i] = 100;
}

let out = Buffer.allocUnsafe(Math.max(1024, buf.length));
let op = 0;
const n = buf.length;
let start = 0;

while (start < n) {
  let end = buf.indexOf(10, start);
  if (end === -1) end = n;

  let pos = 0;      // kept (non-space) characters so far
  let c0 = 88;      // 'X'
  let c1 = 88;
  let head = 0;     // first four characters as a six-digit chunk
  let rem = 0;      // body value mod 97, reduced lazily
  let bad = 0;      // 1 = XX INVALID, 2 = CC INVALID

  for (let j = start; j < end; j++) {
    const b = buf[j];
    if (b === 32) continue;
    const v = table[b];
    if (pos >= 4) {
      if (v > 35 || pos === 34) { bad = 2; break; }
      if (rem > 10000000) rem %= 97;
      rem = rem * mult[b] + v;
      pos++;
    } else if (pos === 0) {
      if (v < 10 || v > 35) { bad = 1; break; }
      c0 = b > 90 ? b - 32 : b;
      head = v;
      pos = 1;
    } else if (pos === 1) {
      if (v < 10 || v > 35) { bad = 1; break; }
      c1 = b > 90 ? b - 32 : b;
      head = head * 100 + v;
      pos = 2;
    } else {
      if (v > 9) { bad = 2; break; }
      head = head * 10 + v;
      pos++;
    }
  }

  if (op + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger, 0, 0, op);
    out = bigger;
  }

  let valid = false;
  if (bad === 0) {
    if (pos < 2) bad = 1;
    else if (pos < 15) bad = 2;
    else valid = ((rem % 97) * 27 + head) % 97 === 1;
  }

  if (valid) {
    out[op] = c0; out[op + 1] = c1; out[op + 2] = 32;
    out[op + 3] = 86; out[op + 4] = 65; out[op + 5] = 76;
    out[op + 6] = 73; out[op + 7] = 68; out[op + 8] = 10;
    op += 9;
  } else {
    if (bad === 1) { c0 = 88; c1 = 88; }
    out[op] = c0; out[op + 1] = c1; out[op + 2] = 32;
    out[op + 3] = 73; out[op + 4] = 78; out[op + 5] = 86;
    out[op + 6] = 65; out[op + 7] = 76; out[op + 8] = 73;
    out[op + 9] = 68; out[op + 10] = 10;
    op += 11;
  }

  start = end + 1;
}

const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
writeFileSync(outDir + '/' + outName, out.subarray(0, op));
