// Builds games/word/meanings.js: a short meaning for each Word answer that has a
// Codewords clue (games/codewords/clues.js: our own clues and shortened WordNet 3.0
// glosses, licence in LICENSES.md). Shown on the Word result box (W-3). Not shipped.
// Run: node tools/word-lists/meanings.js
// shortcut: about 55% of answers have a meaning; the rest show none. Upgrade with
// WordNet's dict folder (tools/codewords/wordnet-clues.js) or hand-written lines.
const fs = require('fs');
const path = require('path');
const C = require('../../games/codewords/clues.js');
const W = require('../../games/word/word.js');
const { unsafeWords } = require('../codewords/retire.js');
// Child-safe: no retired answer, no meaning with a word from tools/codewords/unsafe.txt (or a few more).
const BAD = new Set(unsafeWords().map((w) => w.toLowerCase()).concat('kill killed kills killing killer weapon weapons bullet bullets gun guns drunk alcohol alcoholic wine sex sexual naked nude drug drugs murder murders attack attacked jail prison criminal cigarette tobacco gamble gambling suicide corpse'.split(' ')));
const out = {};
for (let i = 0; i < W.COUNT; i++) {
  const a = W.answer(i), m = C[a.toUpperCase()];
  if (!m || out[a] || W.isRetired(i)) continue;
  if (m.toLowerCase().includes(a) || m.toLowerCase().split(/[^a-z]+/).some((x) => BAD.has(x))) continue;
  out[a] = m;
}
const keys = Object.keys(out).sort();
const body = keys.map((k) => '    ' + k + ': ' + JSON.stringify(out[k])).join(',\n');
fs.writeFileSync(path.join(__dirname, '../../games/word/meanings.js'),
  '// Word meanings (W-3), built by tools/word-lists/meanings.js from games/codewords/clues.js\n' +
  '// (our own clues and shortened Princeton WordNet 3.0 glosses; licence in LICENSES.md).\n' +
  '// ' + keys.length + ' of ' + W.COUNT + ' answers. Data only.\n' +
  '(function (root) {\n  var M = {\n' + body + '\n  };\n' +
  "  if (typeof module !== 'undefined' && module.exports) module.exports = M;\n" +
  '  else root.WordMeanings = M;\n' +
  "})(typeof window !== 'undefined' ? window : globalThis);\n");
console.log('meanings: ' + keys.length + ' of ' + W.COUNT);
