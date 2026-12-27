// Save backup and restore (v1.225.1). Pure logic (no DOM): collect every 'og.' save key into one checked
// object, turn it into a file or a text code and back, check it, and put it in place with an undo copy.
// Loaded by index.html (window.OGBackup, drawn by js/backup-ui.js) and by tests/logic-backup.test.js.
// Why: on iPhone each 'Add to Home Screen' icon has its own storage, so saves do not move to a new icon by themselves.
// `storage` is anything with length, key(i), getItem, setItem, removeItem (localStorage, or a stand-in in tests).
(function (root) {
  'use strict';
  var B = {};
  B.APP = 'pip-games';
  B.FORMAT = 1;
  B.PREFIX = 'og.';
  // Our own keys: never backed up, never replaced by a restore.
  B.OWN = 'og.backup.';
  B.UNDO_KEY = 'og.backup.undo.v1';
  B.JUST_KEY = 'og.backup.just.v1';
  B.CODE = 'PG1.';      // code text: PG1. + base64 of the JSON (UTF-8)
  B.CODE_Z = 'PG1z.';   // code text: PG1z. + base64 of the JSON, deflate-raw packed (smaller)

  function saveKey(k) { return typeof k === 'string' && k.indexOf(B.PREFIX) === 0 && k.indexOf(B.OWN) !== 0; }
  B.saveKey = saveKey;

  // Every save key and its text, sorted by key.
  function keysOf(storage) {
    var out = {}, names = [], i, k;
    for (i = 0; i < storage.length; i++) { k = storage.key(i); if (saveKey(k)) names.push(k); }
    names.sort();
    for (i = 0; i < names.length; i++) { var v = storage.getItem(names[i]); if (v !== null) out[names[i]] = v; }
    return out;
  }
  B.keysOf = keysOf;

  // FNV-1a 32-bit over the sorted keys and values: catches a cut or changed code, not an attacker.
  function sum(keys) {
    var h = 0x811c9dc5, names = Object.keys(keys).sort();
    function eat(s) {
      for (var j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 0x01000193) >>> 0; }
    }
    for (var i = 0; i < names.length; i++) { eat(names[i]); eat('\u0000'); eat(keys[names[i]]); eat('\u0001'); }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  B.sum = sum;

  // One backup object: { app, format, version, date (ISO), n, sum, keys: { key: text } }.
  B.collect = function (storage, version, now) {
    var keys = keysOf(storage);
    return { app: B.APP, format: B.FORMAT, version: String(version || ''), date: new Date(now || Date.now()).toISOString(),
      n: Object.keys(keys).length, sum: sum(keys), keys: keys };
  };

  // Check a parsed backup. Returns { ok: true, data } or { ok: false, why }.
  B.check = function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { ok: false, why: 'not-backup' };
    if (o.app !== B.APP) return { ok: false, why: 'not-backup' };
    if (o.format !== B.FORMAT) return { ok: false, why: 'format' };
    var keys = o.keys;
    if (!keys || typeof keys !== 'object' || Array.isArray(keys)) return { ok: false, why: 'not-backup' };
    var names = Object.keys(keys);
    for (var i = 0; i < names.length; i++) {
      if (!saveKey(names[i])) return { ok: false, why: 'unknown-key', key: names[i] };
      if (typeof keys[names[i]] !== 'string') return { ok: false, why: 'bad-value', key: names[i] };
    }
    if (o.n !== names.length || o.sum !== sum(keys)) return { ok: false, why: 'checksum' };
    return { ok: true, data: o };
  };

  // Game ids a backup holds saves for, from 'og.<id>.…' (app-wide keys such as og.theme.v1 are in it too;
  // the page keeps the ids it knows as games).
  B.ids = function (keys) {
    var seen = {}, out = [];
    Object.keys(keys).forEach(function (k) {
      var id = k.slice(B.PREFIX.length).split('.')[0];
      if (id && !seen[id]) { seen[id] = 1; out.push(id); }
    });
    return out;
  };

  // ---- text: UTF-8 and base64, by hand so it is the same in node and every browser ----
  var A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  B.toB64 = function (bytes) {
    var s = '', i;
    for (i = 0; i + 2 < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
      s += A[n >> 18] + A[(n >> 12) & 63] + A[(n >> 6) & 63] + A[n & 63];
    }
    var r = bytes.length - i;
    if (r === 1) { var a = bytes[i] << 16; s += A[a >> 18] + A[(a >> 12) & 63] + '=='; }
    else if (r === 2) { var b = (bytes[i] << 16) | (bytes[i + 1] << 8); s += A[b >> 18] + A[(b >> 12) & 63] + A[(b >> 6) & 63] + '='; }
    return s;
  };
  B.fromB64 = function (s) {
    s = String(s).replace(/[\s]/g, '').replace(/=+$/, '');
    if (/[^A-Za-z0-9+/]/.test(s) || s.length % 4 === 1) return null;
    var out = new Uint8Array(Math.floor(s.length * 3 / 4)), o = 0, bits = 0, acc = 0;
    for (var i = 0; i < s.length; i++) {
      acc = (acc << 6) | A.indexOf(s[i]); bits += 6;
      if (bits >= 8) { bits -= 8; out[o++] = (acc >> bits) & 255; }
    }
    return out.subarray(0, o);
  };
  B.utf8 = function (s) { return new TextEncoder().encode(s); };
  B.unutf8 = function (bytes) { try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { return null; } };

  // The file / code text the player pasted or picked, one step at a time (packing is async, so the page does it):
  // { json: text } for a .json file or a PG1. code, { z: bytes } for a PG1z. code (inflate, then unutf8),
  // or { why } when it is neither.
  B.unwrap = function (text) {
    var t = String(text || '').trim();
    if (t.charAt(0) === '{') return { json: t };
    var z = t.indexOf(B.CODE_Z) === 0, p = !z && t.indexOf(B.CODE) === 0;
    if (!z && !p) return { why: 'not-backup' };
    var bytes = B.fromB64(t.slice(z ? B.CODE_Z.length : B.CODE.length));
    if (!bytes) return { why: 'checksum' };
    if (z) return { z: bytes };
    var json = B.unutf8(bytes);
    return json === null ? { why: 'checksum' } : { json: json };
  };
  // JSON text to a checked backup: { ok, data } or { ok: false, why }.
  B.read = function (json) {
    var o;
    try { o = JSON.parse(json); } catch (e) { return { ok: false, why: 'checksum' }; }
    return B.check(o);
  };
  // Plain code (no packing): PG1. + base64. The page packs it when the browser can (PG1z.).
  B.plainCode = function (data) { return B.CODE + B.toB64(B.utf8(JSON.stringify(data))); };

  // ---- put a backup in place ----
  function wipe(storage) {
    var names = [], i;
    for (i = 0; i < storage.length; i++) { var k = storage.key(i); if (saveKey(k)) names.push(k); }
    for (i = 0; i < names.length; i++) storage.removeItem(names[i]);
  }
  function put(storage, keys) {
    var names = Object.keys(keys);
    for (var i = 0; i < names.length; i++) storage.setItem(names[i], keys[names[i]]);
  }
  // Replace every save with `data.keys`. First keeps the current saves in UNDO_KEY (unless noUndo).
  // Returns { ok: true, n } or { ok: false, why: 'undo-full' | 'full' }. On 'full' the old saves are put back.
  B.replace = function (storage, data, now, noUndo) {
    var before = B.collect(storage, data.version, now);
    if (!noUndo) {
      try { storage.setItem(B.UNDO_KEY, JSON.stringify(before)); } catch (e) { return { ok: false, why: 'undo-full' }; }
    } else {
      try { storage.removeItem(B.UNDO_KEY); } catch (e) { /* none */ }
    }
    try { wipe(storage); put(storage, data.keys); } catch (e) {
      try { storage.removeItem(B.UNDO_KEY); wipe(storage); put(storage, before.keys); } catch (e2) { /* as much as fits */ }
      return { ok: false, why: 'full' };
    }
    try { storage.setItem(B.JUST_KEY, JSON.stringify({ at: now || Date.now(), n: data.n, undo: !noUndo })); } catch (e) { /* only the toast */ }
    return { ok: true, n: data.n };
  };
  // The undo copy, checked, or null.
  B.undoCopy = function (storage) {
    var t = storage.getItem(B.UNDO_KEY);
    if (!t) return null;
    var r = B.read(t);
    return r.ok ? r.data : null;
  };
  // Put the saves from before the last restore back, and drop the undo copy.
  B.undo = function (storage) {
    var d = B.undoCopy(storage);
    if (!d) return { ok: false, why: 'no-undo' };
    try { wipe(storage); put(storage, d.keys); } catch (e) { return { ok: false, why: 'full' }; }
    storage.removeItem(B.UNDO_KEY);
    storage.removeItem(B.JUST_KEY);
    return { ok: true, n: d.n };
  };
  // shortcut: the undo copy doubles the saves' size, so it is dropped after 7 days; make it longer if players ask.
  B.UNDO_DAYS = 7;
  B.tidy = function (storage, now) {
    var d = B.undoCopy(storage), t = storage.getItem(B.UNDO_KEY);
    var j = null;
    try { j = JSON.parse(storage.getItem(B.JUST_KEY)); } catch (e) { /* none */ }
    var at = j && j.at ? j.at : (d ? Date.parse(d.date) : 0);
    if (t && (!d || (now || Date.now()) - at > B.UNDO_DAYS * 864e5)) { storage.removeItem(B.UNDO_KEY); storage.removeItem(B.JUST_KEY); }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.OGBackup = B;
})(typeof window !== 'undefined' ? window : globalThis);
