// Save backup and restore, the screens (v1.225.1): ☰ > Configuration > Back up saves / Restore saves, the
// #bk-sheet panel, Undo restore, and the "Saves restored" toast after the reload. Rules in js/backup.js (OGBackup).
// Nothing leaves the phone: the file goes to the share sheet or a download, the code to the clipboard.
(function (root) {
  'use strict';
  var B = root.OGBackup, doc = root.document;
  if (!B || !doc) return;
  function $(id) { return doc.getElementById(id); }
  var LS;
  try { LS = root.localStorage; LS.getItem('og.x'); } catch (e) { LS = null; }
  var sheet = $('bk-sheet'), cfg = $('cfg-sheet');
  if (!sheet || !cfg) return;
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function day(iso) { var d = new Date(iso); return isNaN(d) ? '' : d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function version() { return root.Changelog ? root.Changelog.current : ''; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  // "Pip Climb, Pip Swap, Pip Farm and 9 more": the games a backup has saves for, in menu order.
  function gameNames(keys) {
    var have = {}, list = (root.MenuParts && root.MenuParts.GAMES) || [];
    B.ids(keys).forEach(function (id) { have[id] = 1; });
    var names = list.filter(function (g) { return have[g.id]; }).map(function (g) { return g.name; });
    if (!names.length) return 'No game saves yet';
    return names.length > 3 ? names.slice(0, 3).join(', ') + ' and ' + (names.length - 3) + ' more' : names.join(', ');
  }
  var WHY = {
    'not-backup': 'That is not a Pip Games backup. Pick the .json file or paste the whole code.',
    'format': 'This backup is from a newer version. Update the app, then try again.',
    'unknown-key': 'This backup has data that is not a Pip Games save, so it was not used.',
    'bad-value': 'This backup is broken, so it was not used.',
    'checksum': 'This code is cut off or changed. Copy the whole code again.',
    'pack': 'This phone cannot open packed codes. Use the file instead.',
    'undo-full': 'No room to keep an undo copy. Tap Replace all again to replace without undo.',
    'full': 'Not enough room on this phone for these saves. Nothing was changed.',
    'no-undo': 'There is nothing to undo.',
    'storage': 'Saving is blocked here (private mode?). Nothing was changed.'
  };

  // ---- packing (deflate-raw where the browser has it; else the plain PG1. code) ----
  function pipe(bytes, Stream) {
    var s = new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'));
    return new Response(s).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }
  function makeCode(data) {
    var plain = B.plainCode(data);
    if (typeof root.CompressionStream !== 'function') return Promise.resolve(plain);
    return pipe(B.utf8(JSON.stringify(data)), root.CompressionStream)
      .then(function (z) { return B.CODE_Z + B.toB64(z); }).catch(function () { return plain; });
  }
  // Text from a file or the paste box -> Promise of { ok, data } or { ok: false, why }.
  function readText(text) {
    var u = B.unwrap(text);
    if (u.why) return Promise.resolve({ ok: false, why: u.why });
    if (u.json) return Promise.resolve(B.read(u.json));
    if (typeof root.DecompressionStream !== 'function') return Promise.resolve({ ok: false, why: 'pack' });
    return pipe(u.z, root.DecompressionStream).then(function (b) {
      var j = B.unutf8(b);
      return j === null ? { ok: false, why: 'checksum' } : B.read(j);
    }).catch(function () { return { ok: false, why: 'checksum' }; });
  }

  // ---- the panel ----
  var mode = 'out', current = null, code = '', file = null, picked = null, noUndo = false;
  function open(m) {
    mode = m;
    if (cfg.open && cfg.close) cfg.close(); else cfg.removeAttribute('open');
    $('bk-h').textContent = m === 'out' ? 'Back up saves' : 'Restore saves';
    $('bk-o').hidden = m !== 'out';
    $('bk-i').hidden = m !== 'in';
    if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', '');
    if (m === 'out') startOut(); else startIn();
  }
  function shut() { if (sheet.open) { if (sheet.close) sheet.close(); else sheet.removeAttribute('open'); } }
  $('bk-close').addEventListener('click', shut);
  sheet.addEventListener('click', function (e) { if (e.target === sheet) shut(); });
  sheet.addEventListener('close', function () { var mb = $('menu-open'); if (mb) mb.focus(); });

  // Back up: collect now, make the file and the code.
  function canShareFile(f) { try { return !!(root.navigator.canShare && root.navigator.canShare({ files: [f] })); } catch (e) { return false; } }
  function startOut() {
    var say = $('bk-o-say'), fb = $('bk-file');
    say.textContent = '';
    if (!LS) { $('bk-o-sum').textContent = WHY.storage; fb.disabled = $('bk-copy').disabled = true; return; }
    current = B.collect(LS, version());
    var json = JSON.stringify(current);
    var name = 'pip-games-saves-' + current.date.slice(0, 10) + '.json';
    file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) { /* old browser: download only */ }
    fb.textContent = file && canShareFile(file) ? 'Share file' : 'Download file';
    fb.disabled = $('bk-copy').disabled = !current.n;
    $('bk-o-sum').textContent = current.n ? gameNames(current.keys) + ' · ' + plural(current.n, 'save') : 'No saves on this icon yet.';
    $('bk-code').value = '';
    code = '';
    makeCode(current).then(function (c) { code = c; $('bk-code').value = c; });
    fb.focus();
  }
  $('bk-file').addEventListener('click', function () {
    if (!current) return;
    var say = $('bk-o-say'), json = JSON.stringify(current);
    var name = 'pip-games-saves-' + current.date.slice(0, 10) + '.json';
    if (file && canShareFile(file)) {
      root.navigator.share({ files: [file], title: 'Pip Games saves' }).then(function () {
        say.textContent = 'Shared. Now open the new icon and tap Restore saves.';
      }).catch(function () { /* cancelled */ });
      return;
    }
    var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    var a = doc.createElement('a');
    a.href = url; a.download = name; a.hidden = true;
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    say.textContent = 'Saved as ' + name + '. Now open the new icon and tap Restore saves.';
  });
  $('bk-copy').addEventListener('click', function () {
    var say = $('bk-o-say'), box = $('bk-code');
    function done() { say.textContent = 'Code copied. Now open the new icon, tap Restore saves and paste it.'; }
    function old() {
      box.focus(); box.select(); box.setSelectionRange(0, box.value.length);
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { /* no */ }
      if (ok) done(); else say.textContent = 'The code is selected. Copy it, then paste it in the new icon.';
    }
    (code ? Promise.resolve(code) : makeCode(current)).then(function (c) {
      box.value = code = c;
      if (root.navigator.clipboard && root.navigator.clipboard.writeText) root.navigator.clipboard.writeText(c).then(done, old);
      else old();
    });
  });

  // Restore: a file or a pasted code, checked, then Replace all or Cancel.
  function startIn() {
    picked = null; noUndo = false;
    $('bk-paste').value = '';
    $('bk-pick').value = '';
    $('bk-ok').hidden = true;
    $('bk-i-say').textContent = '';
    $('bk-pick-b').focus();
  }
  function show(r) {
    var say = $('bk-i-say');
    picked = null; noUndo = false;
    $('bk-go').textContent = 'Replace all';
    if (!r.ok) { $('bk-ok').hidden = true; say.textContent = WHY[r.why] || WHY.checksum; return; }
    picked = r.data;
    var here = LS ? Object.keys(B.keysOf(LS)).length : 0;
    $('bk-i-sum').textContent = gameNames(picked.keys) + ' · ' + plural(picked.n, 'save') + ' · backed up ' + day(picked.date) +
      (picked.version ? ' (' + picked.version + ')' : '');
    $('bk-warn').textContent = 'Replace all swaps ' + (here ? 'the ' + plural(here, 'save') + ' on this icon' : 'this icon\'s saves') +
      ' for these. You can undo it.';
    say.textContent = '';
    $('bk-ok').hidden = false;
    $('bk-go').focus();
  }
  $('bk-pick-b').addEventListener('click', function () { $('bk-pick').click(); });
  $('bk-pick').addEventListener('change', function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () { readText(String(rd.result)).then(show); };
    rd.onerror = function () { show({ ok: false, why: 'not-backup' }); };
    rd.readAsText(f);
  });
  $('bk-check').addEventListener('click', function () { readText($('bk-paste').value).then(show); });
  $('bk-paste').addEventListener('input', function () {
    var t = this.value.trim();
    if (t.length > 20) readText(t).then(function (r) { if (r.ok) show(r); });
  });
  $('bk-no').addEventListener('click', function () { picked = null; $('bk-ok').hidden = true; shut(); });
  $('bk-go').addEventListener('click', function () {
    if (!picked) return;
    if (!LS) { $('bk-i-say').textContent = WHY.storage; return; }
    var r = B.replace(LS, picked, Date.now(), noUndo);
    if (!r.ok) {
      $('bk-i-say').textContent = WHY[r.why];
      if (r.why === 'undo-full') { noUndo = true; $('bk-go').textContent = 'Replace without undo'; }
      return;
    }
    root.location.reload();
  });

  // Undo restore: in Configuration while the undo copy is kept, and on the toast after the reload.
  function undo() {
    var r = B.undo(LS);
    if (!r.ok) { $('bk-undo-say').textContent = WHY[r.why]; return; }
    root.location.reload();
  }
  function marks() {
    var u = LS && B.undoCopy(LS);
    $('bk-undo-row').hidden = $('bk-undo').hidden = !u;
  }
  $('bk-out').addEventListener('click', function () { open('out'); });
  $('bk-in').addEventListener('click', function () { open('in'); });
  $('bk-undo').addEventListener('click', undo);
  if (LS) {
    B.tidy(LS, Date.now());
    marks();
    var j = null;
    try { j = JSON.parse(LS.getItem(B.JUST_KEY)); } catch (e) { /* none */ }
    var t = $('bk-toast');
    if (j && !j.shown && t) {
      j.shown = true;
      try { LS.setItem(B.JUST_KEY, JSON.stringify(j)); } catch (e) { /* once more next time */ }
      $('bk-toast-t').textContent = 'Saves restored: ' + plural(j.n || 0, 'save') + '.';
      $('bk-toast-undo').hidden = !j.undo;
      t.hidden = false;
      $('bk-toast-undo').addEventListener('click', undo);
      setTimeout(function () { t.hidden = true; }, 12000);
    }
  }
  root.OGBackupUI = { open: open };
})(typeof window !== 'undefined' ? window : globalThis);
