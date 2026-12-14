# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kikuk00/makefun-u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/rank.svg)](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/Kikuk00/makefun-u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/reward.svg)](https://make.fun/c/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Top-10 word frequency for lowercase ASCII text, in Node.js 22
(standard library only, `fs` only). Output is `<word> <count>` lines,
count descending, ties in ascending lexicographic order.

Algorithm:

- The head of the text is sampled to pick a strategy (speed only;
  every path is exact).
- Mostly-short text: a raw byte scan encodes words of up to 11 letters
  as base-27 integers (exact in float64), counted in a custom
  open-addressing hash table with full-key comparison — never
  hash-only, so crafted hash collisions cannot merge words.
  Left-aligned keys sort numerically in lexicographic order, so
  tie-breaking is a numeric comparison. Words of up to 3 letters use
  direct counters; longer words use a string `Map` (so `constructor`
  and 3,000-letter words are handled exactly).
- Mostly-long text: a latin1 split plus a sampled-letter hash table
  with full string comparison on every hit.
- Selection scans the table keeping the best ten; words are
  materialised lazily only for the answer.

Reads the single file in `MAKEFUN_INPUT_DIR` (fallback `/input`) and
writes the corresponding `.out` file to `MAKEFUN_OUTPUT_DIR`
(fallback `/output`).
