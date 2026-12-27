// Pip Rails: write the result of tools/piprails-startfix.js into a map's data file (v1.222.0). Dev-only, not shipped.
// The shapes rows and the starts are replaced, ver goes up by one (saved games on the map get the 'map was updated'
// note) and a comment line names the edits. Run: node tools/piprails-startfix.js --map shores > out.txt;
// node tools/piprails-startfix-apply.js out.txt
'use strict';
const fs = require('fs');
const path = require('path');
const res = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').split('\n').find((l) => l.startsWith('{')));
if (!res.edits.length) { console.log(res.map, 'no edits'); process.exit(0); }
const id = res.map, file = path.join(__dirname, '..', 'games', 'piprails', 'data', 'maps', id.endsWith('b') && id !== 'b' && !require('../games/piprails/logic/map.js').MAP_IDS.includes(id) ? id.slice(0, -1) + '-b.js' : id + '.js');
let src = fs.readFileSync(file, 'utf8');
const old = require(file);
const rows = res.shapes.map((r, i) => {
  const was = old.shapes[i];
  return was === r ? null : r;
});
// shapes rows: replace each changed row (its old text, quoted, inside the shapes block)
const a = src.indexOf('shapes: ['), b = src.indexOf(']', a);
let block = src.slice(a, b);
rows.forEach((r, i) => {
  if (r == null) return;
  const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  const n = block.split(q(old.shapes[i])).length - 1;
  if (n !== 1) throw new Error(id + ' row ' + i + ' found ' + n + ' times');
  block = block.replace(q(old.shapes[i]), q(r));
});
src = src.slice(0, a) + block + src.slice(b);
src = src.replace(/starts: \{[^}]*\}/, 'starts: { ' + ['blue', 'green', 'orange', 'purple'].map((c) => c + ': ' + JSON.stringify(res.starts[c]).replace(/,/g, ', ')).join(', ') + ' }');
src = src.replace(/ver: (\d+),/, (m, v) => 'ver: ' + (+v + 1) + ',');
const note = '// v1.222.0 (ver ' + (old.ver + 1) + '): start areas opened up (tools/piprails-startfix.js): ' + res.edits.join('; ') + '.\n';
src = src.replace(/\(function \(root\) \{/, note + '(function (root) {');
fs.writeFileSync(file, src);
console.log(id, '->', path.basename(file), res.edits.length, 'edits');
