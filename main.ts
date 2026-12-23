// Longest palindromic substring length, one answer per input line.
//
// Input contract (from the bounty rules): the grader mounts a single file
// /input/<id>.in (or hands the directories over as MAKEFUN_INPUT_DIR /
// MAKEFUN_OUTPUT_DIR) and expects /output/<id>.out. Every line ends in LF,
// including the last; the empty piece after that final LF is not a line.
// Characters are printable ASCII, compared exactly: case, spaces and
// punctuation all count as written. An empty line answers 0.
//
// Method: Manacher's algorithm on the raw bytes, computing odd and even
// palindrome radii separately, so no separator/sentinel characters are
// needed (the input may itself contain ^, # and $). Linear time and
// linear extra space per line; the radius buffer is reused across lines.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Reused radius scratch space, grown to the longest line seen.
let radii = new Int32Array(1024);

function longestPalindrome(buf: Buffer, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n;
  if (radii.length < n) radii = new Int32Array(n);
  const d = radii;
  let best = 1;

  // Odd-length palindromes: d[i] = radius count, palindrome length 2*d[i]-1
  // centred at i.
  let l = 0;
  let r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 1 : Math.min(d[l + r - i], r - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      buf[start + i - k] === buf[start + i + k]
    ) {
      k++;
    }
    d[i] = k;
    const len = 2 * k - 1;
    if (len > best) best = len;
    if (i + k - 1 > r) {
      l = i - k + 1;
      r = i + k - 1;
    }
  }

  // Even-length palindromes: d[i] = radius, palindrome length 2*d[i]
  // centred between i-1 and i.
  l = 0;
  r = -1;
  for (let i = 0; i < n; i++) {
    let k = i > r ? 0 : Math.min(d[l + r - i + 1], r - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      buf[start + i - k - 1] === buf[start + i + k]
    ) {
      k++;
    }
    d[i] = k;
    const len = 2 * k;
    if (len > best) best = len;
    if (i + k - 1 > r) {
      l = i - k;
      r = i + k - 1;
    }
  }

  return best;
}

function solve(data: Buffer): string {
  const answers: string[] = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 10) {
      // LF: the line is [lineStart, i). Empty lines are real lines.
      answers.push(String(longestPalindrome(data, lineStart, i)));
      lineStart = i + 1;
    }
  }
  // The file ends with LF, so nothing after the last LF is a line. If a
  // file ever lacked the final LF, treat the tail as one last line.
  if (lineStart < data.length) {
    answers.push(String(longestPalindrome(data, lineStart, data.length)));
  }
  return answers.length === 0 ? "" : answers.join("\n") + "\n";
}

const files = readdirSync(inputDir).filter((name) => name.endsWith(".in"));
mkdirSync(outputDir, { recursive: true });
for (const name of files) {
  const data = readFileSync(join(inputDir, name));
  const outName = name.slice(0, -3) + ".out";
  writeFileSync(join(outputDir, outName), solve(data));
}
