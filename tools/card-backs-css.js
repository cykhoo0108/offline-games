// Writes css/card-backs.css from the BACKS table in js/collect-art6.js (Linked games Phase 6, v1.232.0).
// Each back: a card colour and a motif tiled as an inline SVG (a data: URL, no file, no request), light and dark.
// Run: node tools/card-backs-css.js   (then check the diff of css/card-backs.css)
const fs = require('fs');
const path = require('path');
const { BACKS } = require('../js/collect-art6.js');

const enc = (s) => 'url("data:image/svg+xml,' + s.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E') + '")';
const tile = (m, fill, base) => enc('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="' + fill + '">' +
  m.replace(/#[0-9a-f]{6}/g, (c) => (c === '#3f7a4a' || c === '#2f8a8a' ? base : c === '#fff0b8' ? fill : c)) + '</svg>');

// Every face-down card the card games draw: Klondike, Spider (.pc.back, stock .bk), Golf (stock .back), Crazy Eights
// (.pc.back, the bots' fans), Gin Rummy (.gc.back), Pip Flip (.pc.back).
const SEL = ':is(.pc.back, .gc.back, .stock:not(.empty) .back, .stock .bk, .fan i)';
let css = '/* Linked games Phase 6 (v1.232.0): the shared card backs for every card game (js/looks-auto.js puts\n' +
  '   lk-back-<name> on <html>). Made by tools/card-backs-css.js from js/collect-art6.js BACKS: do not edit by hand.\n' +
  '   Looks only: the cards, their order and every rule stay the same. Light and dark. */\n';
css += 'html[class*="lk-back-"] ' + SEL + ' {\n  background-color: var(--cb-a); background-image: var(--cb-m); background-size: 12px 12px; background-position: center;\n' +
  '  border-color: var(--cb-edge, var(--cb-a)); box-shadow: inset 0 0 0 2px var(--cb-rim), 0 1px 1px rgba(0, 0, 0, .18);\n}\n';
css += 'html[class*="lk-back-"] .pc.back i { display: none; }\n';
css += 'html[class*="lk-back-"] { --cb-rim: #fbf8ef; }\nhtml[data-theme="dark"][class*="lk-back-"] { --cb-rim: #2a2925; }\n';
for (const [n, x] of Object.entries(BACKS)) {
  css += 'html.lk-back-' + n + ' { --cb-a: ' + x.a + '; --cb-m: ' + tile(x.m, x.b, x.a) + '; }\n';
  css += 'html[data-theme="dark"].lk-back-' + n + ' { --cb-a: ' + x.da + '; --cb-m: ' + tile(x.m, x.db, x.da) + '; }\n';
}
fs.writeFileSync(path.join(__dirname, '..', 'css', 'card-backs.css'), css);
console.log('css/card-backs.css: ' + css.length + ' bytes, ' + Object.keys(BACKS).length + ' backs');
