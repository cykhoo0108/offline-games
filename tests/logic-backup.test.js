// Save backup and restore (v1.225.1): js/backup.js. Round trip (file JSON, plain code, packed code), a changed code
// fails its checksum, keys outside 'og.' are refused, Replace all keeps an undo copy and Undo puts the old saves back,
// a full phone leaves the old saves in place, and the 7-day tidy.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const B = require('../js/backup.js');

// A localStorage stand-in. `cap` (characters, keys + values) makes setItem throw like a full phone.
function mem(init, cap) {
  const m = new Map(Object.entries(init || {}));
  const size = () => { let n = 0; for (const [k, v] of m) n += k.length + v.length; return n; };
  return {
    get length() { return m.size; },
    key(i) { return Array.from(m.keys())[i] ?? null; },
    getItem(k) { return m.has(k) ? m.get(k) : null; },
    setItem(k, v) {
      v = String(v);
      const old = m.has(k) ? k.length + m.get(k).length : 0;
      if (cap && size() - old + k.length + v.length > cap) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; }
      m.set(k, v);
    },
    removeItem(k) { m.delete(k); },
    dump() { return Object.fromEntries(m); }
  };
}
const OLD = {
  'og.dice.v2': JSON.stringify({ hp: 7, floor: 3, name: 'Pip ☃ ç' }),
  'og.dice.meta.v1': '{"xp":120}',
  'og.pipswap.v1': '{"lv":12}',
  'og.theme.v1': 'dark',
  'other.site.key': 'not ours'
};

test('collect takes og. keys only, sorted, with a checksum', () => {
  const d = B.collect(mem(OLD), 'v1.225.1', Date.UTC(2026, 11, 27));
  assert.strictEqual(d.app, 'pip-games');
  assert.strictEqual(d.version, 'v1.225.1');
  assert.strictEqual(d.date, '2026-12-27T00:00:00.000Z');
  assert.deepStrictEqual(Object.keys(d.keys), ['og.dice.meta.v1', 'og.dice.v2', 'og.pipswap.v1', 'og.theme.v1']);
  assert.strictEqual(d.n, 4);
  assert.match(d.sum, /^[0-9a-f]{8}$/);
  assert.deepStrictEqual(B.ids(d.keys), ['dice', 'pipswap', 'theme']);
});

test('round trip: file JSON and plain code', () => {
  const d = B.collect(mem(OLD), 'v1.225.1');
  const f = B.unwrap(JSON.stringify(d, null, 1));
  assert.ok(f.json);
  assert.deepStrictEqual(B.read(f.json).data, d);
  const code = B.plainCode(d);
  assert.ok(code.startsWith('PG1.'));
  const u = B.unwrap('  ' + code.slice(0, 40) + '\n' + code.slice(40) + '\n');   // pasted with breaks
  assert.ok(u.json);
  const r = B.read(u.json);
  assert.ok(r.ok);
  assert.deepStrictEqual(r.data.keys, d.keys);
});

test('round trip: packed code (deflate-raw, as the page makes it)', async () => {
  const d = B.collect(mem(OLD), 'v1.225.1');
  const pack = async (bytes, S) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
  const code = B.CODE_Z + B.toB64(await pack(B.utf8(JSON.stringify(d)), CompressionStream));
  const u = B.unwrap(code);
  assert.ok(u.z);
  const r = B.read(B.unutf8(await pack(u.z, DecompressionStream)));
  assert.ok(r.ok);
  assert.deepStrictEqual(r.data, d);
});

test('base64 matches node for every tail length', () => {
  for (let n = 0; n < 9; n++) {
    const b = Uint8Array.from({ length: n }, (_, i) => (i * 97 + 13) & 255);
    assert.strictEqual(B.toB64(b), Buffer.from(b).toString('base64'));
    assert.deepStrictEqual(Array.from(B.fromB64(B.toB64(b))), Array.from(b));
  }
  assert.strictEqual(B.fromB64('ab$d'), null);
});

test('a changed or cut code fails the checksum', () => {
  const d = B.collect(mem(OLD), 'v1.225.1');
  const bad = JSON.parse(JSON.stringify(d));
  bad.keys['og.dice.meta.v1'] = '{"xp":999999}';
  assert.deepStrictEqual(B.check(bad), { ok: false, why: 'checksum' });
  const fewer = JSON.parse(JSON.stringify(d));
  delete fewer.keys['og.theme.v1'];
  assert.strictEqual(B.check(fewer).why, 'checksum');
  const code = B.plainCode(d);
  const cut = B.unwrap(code.slice(0, code.length - 30));
  assert.ok(cut.why === 'checksum' || !B.read(cut.json).ok);
  assert.strictEqual(B.unwrap('hello').why, 'not-backup');
  assert.strictEqual(B.read('{"app":"x"}').why, 'not-backup');
  assert.strictEqual(B.read('{"app":"pip-games","format":9,"keys":{}}').why, 'format');
});

test('keys outside og. (or our own og.backup.) are refused', () => {
  const keys = { 'og.dice.v2': '{}', 'evil.key': 'x' };
  const d = { app: 'pip-games', format: 1, version: 'v1', date: '', n: 2, sum: B.sum(keys), keys };
  assert.deepStrictEqual(B.check(d), { ok: false, why: 'unknown-key', key: 'evil.key' });
  const own = { 'og.backup.undo.v1': '{}' };
  assert.strictEqual(B.check({ app: 'pip-games', format: 1, n: 1, sum: B.sum(own), keys: own }).why, 'unknown-key');
  const num = { 'og.dice.v2': 5 };
  assert.strictEqual(B.check({ app: 'pip-games', format: 1, n: 1, sum: '0', keys: num }).why, 'bad-value');
});

test('Replace all swaps every save, keeps an undo copy; Undo puts them back', () => {
  const src = mem({ 'og.dice.v2': '{"hp":20}', 'og.pipfarm.v1': '{"day":9}' });
  const data = B.read(JSON.stringify(B.collect(src, 'v1.223.0'))).data;
  const dst = mem(OLD);
  const r = B.replace(dst, data, 1000);
  assert.deepStrictEqual(r, { ok: true, n: 2 });
  assert.deepStrictEqual(B.keysOf(dst), data.keys);   // og.dice.meta.v1, og.pipswap.v1, og.theme.v1 are gone
  assert.strictEqual(dst.getItem('other.site.key'), 'not ours');
  assert.ok(B.undoCopy(dst));
  assert.strictEqual(JSON.parse(dst.getItem(B.JUST_KEY)).n, 2);
  // A new backup never carries our own keys.
  assert.deepStrictEqual(Object.keys(B.collect(dst).keys), Object.keys(data.keys));
  const u = B.undo(dst);
  assert.deepStrictEqual(u, { ok: true, n: 4 });
  const back = dst.dump();
  assert.deepStrictEqual(back, OLD);
  assert.strictEqual(B.undo(dst).why, 'no-undo');
});

test('a full phone: no room for undo asks first; no room for the saves leaves the old ones', () => {
  const big = B.read(JSON.stringify(B.collect(mem({ 'og.dice.v2': 'x'.repeat(400) }), 'v'))).data;
  const dst = mem(OLD, 250);
  assert.deepStrictEqual(B.replace(dst, big, 1), { ok: false, why: 'undo-full' });
  assert.deepStrictEqual(dst.dump(), OLD);
  const tiny = mem(OLD, 300);
  assert.deepStrictEqual(B.replace(tiny, big, 1, true), { ok: false, why: 'full' });
  assert.deepStrictEqual(B.keysOf(tiny), B.keysOf(mem(OLD)));
  const fits = mem(OLD, 600);
  assert.deepStrictEqual(B.replace(fits, big, 1, true), { ok: true, n: 1 });
  assert.strictEqual(B.undoCopy(fits), null);
});

test('the undo copy is dropped after 7 days', () => {
  const src = mem({ 'og.dice.v2': '{}' });
  const data = B.collect(src, 'v');
  const dst = mem(OLD);
  B.replace(dst, data, 1000);
  B.tidy(dst, 1000 + 6 * 864e5);
  assert.ok(B.undoCopy(dst));
  B.tidy(dst, 1000 + 8 * 864e5);
  assert.strictEqual(B.undoCopy(dst), null);
  assert.strictEqual(dst.getItem(B.JUST_KEY), null);
});
