# iban-bulk-validator

[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/atu098/iban-bulk-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/atu098/iban-bulk-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

A bulk IBAN checksum validator for Node.js 22 with no dependencies. It reads the single input file from `MAKEFUN_INPUT_DIR` (fallback `/input`) and writes one `CC VALID` / `CC INVALID` line per input line to the matching `.out` file in `MAKEFUN_OUTPUT_DIR` (fallback `/output`).

Each line has its spaces removed and letters upper-cased. The first two characters must be ASCII letters (otherwise `XX INVALID`), the next two digits, the kept length must be 15–34, the rest alphanumeric, and the rearranged number (first four characters moved to the end, letters as 10–35) must be 1 mod 97. No country list or country lengths are checked.

The implementation is a single pass over the input buffer: a 256-entry byte table classifies digits, letters and everything else (including non-ASCII bytes), the body feeds a running remainder that is reduced mod 97 only past 10^7, and the first four characters are appended at the end as one six-digit chunk via 10^6 ≡ 27 (mod 97). Answers are written as raw bytes into a preallocated buffer, so there are no per-line strings, regexes or BigInts.

Run it with `node main.ts` with the input/output directories set as above.
