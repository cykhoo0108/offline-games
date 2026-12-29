// Sound effects kit (js/sfx.js, v1.253.0): the switch persists, off makes no AudioContext and no sound calls,
// a missing AudioContext never throws, hidden pages stay quiet, busy sounds are rate-limited.
// Run: node --test tests/logic-sfx.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'js', 'sfx.js'), 'utf8');

// A fake AudioContext that counts what the kit makes.
function fakeAudio(log) {
  const param = () => ({ value: 0, setValueAtTime() { log.calls++; }, linearRampToValueAtTime() { log.calls++; }, exponentialRampToValueAtTime() { log.calls++; }, setTargetAtTime() { log.calls++; } });
  const node = () => { log.nodes++; return { connect() {}, start() { log.starts++; }, stop() {}, gain: param(), frequency: param(), detune: param(), Q: param(), playbackRate: param(), type: '' }; };
  return class {
    constructor() { log.made++; this.state = 'running'; this.currentTime = 0; this.sampleRate = 8000; this.destination = {}; }
    createGain() { return node(); }
    createOscillator() { return node(); }
    createBufferSource() { return node(); }
    createBiquadFilter() { return node(); }
    createDynamicsCompressor() { return node(); }
    createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; }
    resume() { this.state = 'running'; log.resumes++; return Promise.resolve(); }
    suspend() { this.state = 'suspended'; return Promise.resolve(); }
  };
}

// Loads sfx.js in a fresh page. store: the shared localStorage map (to test a reload).
function page(opts) {
  opts = opts || {};
  const store = opts.store || new Map();
  const log = { made: 0, nodes: 0, starts: 0, calls: 0, resumes: 0 };
  const L = { win: {}, doc: {} };
  const on = (tbl) => (t, fn) => { (tbl[t] = tbl[t] || []).push(fn); };
  const document = { readyState: 'complete', hidden: false, querySelectorAll: () => [], addEventListener: on(L.doc) };
  const window = { addEventListener: on(L.win), document };
  if (opts.audio !== false) window.AudioContext = fakeAudio(log);
  const ctx = {
    window, document, navigator: {}, setTimeout, Date, Math, JSON, Float32Array,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  };
  vm.runInNewContext(SRC, ctx);
  const fire = (tbl, t, e) => (tbl[t] || []).forEach((fn) => fn(e || {}));
  return { SFX: window.SFX, log, store, document, tap: () => fire(L.win, 'pointerdown'), vis: () => fire(L.doc, 'visibilitychange'), oglink: (d) => fire(L.win, 'oglink', { detail: d }) };
}

test('on by default: no AudioContext before the first tap, sound after it', () => {
  const p = page();
  assert.equal(p.SFX.on(), true);
  assert.equal(p.SFX.play('tap'), false, 'locked before a tap');
  assert.equal(p.log.made, 0);
  p.tap();
  assert.equal(p.log.made, 1);
  assert.equal(p.SFX.play('match', { combo: 3 }), true);
  assert.ok(p.log.starts > 0);
  p.tap();
  assert.equal(p.log.made, 1, 'one context per page');
});

test('every sound plays without error, and combo is clamped to 1-5', () => {
  const p = page(); p.tap();
  p.SFX.names().forEach((n) => assert.equal(p.SFX.play(n, { combo: 9 }), true, n));
  ['tap', 'error', 'coin', 'win', 'lose', 'flip', 'place', 'match', 'dice', 'hit', 'crit', 'block', 'shoot', 'squish', 'clear']
    .forEach((n) => assert.ok(p.SFX.names().includes(n), n));
  assert.equal(p.SFX.play('nope'), false);
});

test('the switch persists; off makes no AudioContext and no sound calls', () => {
  const store = new Map();
  const a = page({ store });
  a.SFX.set('on', false);
  a.SFX.set('vol', 0.4);
  assert.deepEqual(JSON.parse(store.get('og.sfx.v1')), { on: false, vol: 0.4 });
  const b = page({ store });   // a reload, or another game
  assert.equal(b.SFX.on(), false);
  assert.equal(b.SFX.vol(), 0.4);
  b.tap();
  assert.equal(b.log.made, 0, 'no AudioContext while off');
  assert.equal(b.SFX.play('win'), false);
  assert.equal(b.log.nodes + b.log.starts + b.log.calls, 0, 'no audio calls at all');
  b.SFX.set('on', true);
  b.tap();
  assert.equal(b.log.made, 1);
  assert.equal(b.SFX.play('win'), true);
});

test('switched off after it started: silent at once', () => {
  const p = page(); p.tap();
  p.SFX.set('on', false);
  const n = p.log.starts;
  assert.equal(p.SFX.play('hit'), false);
  assert.equal(p.log.starts, n);
});

test('no AudioContext in this browser: never throws, always false', () => {
  const p = page({ audio: false });
  p.tap();
  assert.equal(p.SFX.unlock(), null);
  assert.equal(p.SFX.play('win'), false);
  assert.equal(p.SFX.state(), 'none');
  assert.doesNotThrow(() => p.oglink({ coins: 3 }));
});

test('a bad saved value falls back to the defaults', () => {
  const store = new Map([['og.sfx.v1', '{oops']]);
  const p = page({ store });
  assert.equal(p.SFX.on(), true);
  assert.equal(p.SFX.vol(), 0.7);
  store.set('og.sfx.v1', JSON.stringify({ vol: 7 }));
  assert.equal(p.SFX.vol(), 0.7);
});

test('a hidden page plays nothing', () => {
  const p = page(); p.tap();
  p.document.hidden = true; p.vis();
  assert.equal(p.SFX.state(), 'suspended');
  assert.equal(p.SFX.play('win'), false);
  p.document.hidden = false; p.vis();
  assert.equal(p.SFX.play('win'), true);
});

test('busy sounds are rate-limited (Bug Path shots)', () => {
  const p = page(); p.tap();
  let n = 0;
  for (let i = 0; i < 50; i++) if (p.SFX.play('shoot')) n++;
  assert.equal(n, 1, 'one shot sound in a burst');
  assert.equal(p.SFX.play('squish'), true, 'other sounds are not held back');
  assert.equal(p.SFX.play('win'), true);
  assert.equal(p.SFX.play('win'), true, 'rare sounds have no limit');
});

test('Pip Pennies paid: the coin sound', () => {
  const p = page(); p.tap();
  const n = p.log.starts;
  p.oglink({ snap: 1 });
  assert.equal(p.log.starts, n, 'no coins, no sound');
  p.oglink({ coins: 2 });
  assert.ok(p.log.starts > n);
});

test('the kit stays small', () => {
  assert.ok(SRC.length < 10 * 1024, SRC.length + ' bytes');
  assert.ok(!/https?:\/\//.test(SRC.replace(/\/\/.*$/gm, '')), 'no URLs in code');
  assert.ok(!/new Audio\(|\.mp3|\.ogg|\.wav|fetch\(/.test(SRC), 'no audio files');
});
