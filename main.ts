// Top-10 word frequency (count desc, ties byte-ascending). Exact counting:
// words of <=11 letters are base-27 integers (digits 1..26, exact in
// float64) in an open-addressing table; left-aligned, key order is word
// order. Shorter words use direct counters, longer ones a string Map, and
// a mostly-long text a sampled-hash table with full string comparison.
const fs = require('fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = fs.readdirSync(inDir)[0];
const buf = fs.readFileSync(inDir + '/' + name);
const n = buf.length;
const POW27 = [1, 27, 729, 19683, 531441, 14348907, 387420489, 10460353203,
  282429536481, 7625597484987, 205891132094649, 5559060566555523];

function decode27(k) { // left-aligned base-27 key -> word
  let out = '';
  for (let p = 10; p >= 0; p--) {
    const d = Math.floor(k / POW27[p]) % 27;
    if (d === 0) break;
    out += String.fromCharCode(d + 96);
  }
  return out;
}
const top = [];
function consider(count, k, w) {
  if (top.length === 10) {
    const last = top[9];
    if (count < last[0]) return;
    if (count === last[0]) {
      if (w === null && last[2] === null) { if (k >= last[1]) return; }
      else {
        const a = w === null ? decode27(k) : w;
        const b = last[2] === null ? (last[2] = decode27(last[1])) : last[2];
        if (a >= b) return;
      }
    }
  }
  let i = top.length < 10 ? top.length : 9;
  while (i > 0) {
    const e = top[i - 1];
    if (e[0] > count) break;
    if (e[0] === count) {
      if (w === null && e[2] === null) { if (e[1] < k) break; }
      else {
        const a = w === null ? decode27(k) : w;
        const b = e[2] === null ? (e[2] = decode27(e[1])) : e[2];
        if (b < a) break;
      }
    }
    i--;
  }
  top.splice(i, 0, [count, k, w]);
  if (top.length > 10) top.length = 10;
}
function growTable(keys, cnts, size) {
  const newSize = size * 2, mask = newSize - 1;
  const newKeys = new Float64Array(newSize), newCnts = new Int32Array(newSize);
  for (let h = 0; h < size; h++) {
    const k = keys[h];
    if (k === 0) continue;
    let hh = (Math.imul(k | 0, 2654435761) ^ ((k / 4294967296) | 0)) & mask;
    while (newKeys[hh] !== 0) hh = (hh + 1) & mask;
    newKeys[hh] = k; newCnts[hh] = cnts[h];
  }
  return [newKeys, newCnts, newSize];
}
function longPath() {
  const words = buf.toString('latin1').split(/[ \t\r\n]+/);
  let size = 8192;
  while (size <= words.length) size *= 2;
  const mask = size - 1;
  const table = new Array(size), cnts = new Int32Array(size);
  for (let wi = 0; wi < words.length; wi++) {
    const w = words[wi], L = w.length;
    if (L === 0) continue;
    let h = Math.imul((w.charCodeAt(0) << 24) ^ (w.charCodeAt(L - 1) << 16) ^
      (w.charCodeAt(L >> 1) << 8) ^ w.charCodeAt(L >> 2) ^ L, 2654435761) & mask;
    while (true) {
      const ew = table[h];
      if (ew === w) { cnts[h]++; break; }
      if (ew === undefined) { table[h] = w; cnts[h] = 1; break; }
      h = (h + 1) & mask;
    }
  }
  for (let h = 0; h < size; h++) {
    if (!cnts[h]) continue;
    const w = table[h], count = cnts[h];
    if (top.length === 10) {
      const last = top[9];
      if (count < last[0] || (count === last[0] && w >= last[2])) continue;
    }
    let j = top.length < 10 ? top.length : 9;
    while (j > 0 && (top[j - 1][0] < count ||
      (top[j - 1][0] === count && top[j - 1][2] > w))) j--;
    top.splice(j, 0, [count, 0, w]);
    if (top.length > 10) top.length = 10;
  }
}

let pos = 0, seps = 0;
for (let k = 0; k < 100; k++) {
  const a = buf.indexOf(32, pos), b = buf.indexOf(10, pos);
  const nxt = a < 0 ? b : (b < 0 ? a : (a < b ? a : b));
  if (nxt < 0) break;
  pos = nxt + 1; seps++;
}
const avgBytes = seps ? pos / seps : n;

function tablePath(size) {
  let mask = size - 1, inserts = 0;
  let keys = new Float64Array(size), cnts = new Int32Array(size);
  const direct = new Int32Array(19683), directUsed = []; // <=3 letters, by key
  const longCounts = new Map(); // words of >11 letters
  let i = 0;
  while (i < n) {
    let c = buf[i];
    if (c < 97) { i++; continue; }
    let key = 0, len = 0;
    do { key = key * 27 + (c - 96); len++; i++; c = buf[i]; } while (c >= 97 && len < 11);
    if (c >= 97) { // over 11 letters
      while (c >= 97) { len++; i++; c = buf[i]; }
      const w = buf.toString('latin1', i - len, i);
      longCounts.set(w, (longCounts.get(w) || 0) + 1);
    } else if (len <= 3) {
      if (direct[key] === 0) directUsed.push(key);
      direct[key]++;
    } else {
      let h = (Math.imul(key | 0, 2654435761) ^
        ((key / 4294967296) | 0)) & mask;
      while (true) {
        const ek = keys[h];
        if (ek === key) { cnts[h]++; break; }
        if (ek === 0) {
          if (++inserts * 4 >= size * 3) {
            const g = growTable(keys, cnts, size);
            keys = g[0]; cnts = g[1]; size = g[2]; mask = size - 1;
            h = (Math.imul(key | 0, 2654435761) ^
              ((key / 4294967296) | 0)) & mask;
            while (keys[h] !== 0) h = (h + 1) & mask;
          }
          keys[h] = key; cnts[h] = 1; break;
        }
        h = (h + 1) & mask;
      }
    }
  }
  for (const k of directUsed) {
    consider(direct[k], k * POW27[11 - (k < 27 ? 1 : k < 730 ? 2 : 3)], null);
  }
  for (let h = 0; h < size; h++) {
    const cnt = cnts[h];
    if (cnt === 0) continue;
    const k = keys[h];
    const len = k < 19711 ? 3 : k < 532171 ? 4 : k < 14348908 ? 5
      : k < 387420490 ? 6 : k < 10460353204 ? 7 : k < 282429536482 ? 8
      : k < 7625597484988 ? 9 : k < 205891132094650 ? 10 : 11;
    consider(cnt, k * POW27[11 - len], null);
  }
  longCounts.forEach((count, w) => consider(count, 0, w));
}
if (avgBytes > 13) longPath();
else tablePath(avgBytes <= 4.5 ? 16384 : (n < 1100000 ? 131072 : 65536));
let out = '';
for (const e of top) out += (e[2] === null ? decode27(e[1]) : e[2]) + ' ' + e[0] + '\n';
fs.writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out);
