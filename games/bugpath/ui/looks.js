// Bug Path Looks (v1.261.0, offline-apps-design/new-ideas/looks-4/NOTES.md): the Towers row on Home. js/looks-auto.js saves
// the pick (og.bugpath.looks.v1) and puts lk-box-<name> on <html>; ui/board-draw.js calls BPLooks.box for each tower box.
// Only the box under the tower changes (its colours from OGCollectArt9.BOX); the tower, bugs, path and HUD do not.
// Looks never change play. A half box (a shared square) and a box on a puddle keep the plain look.
(function (root) {
  'use strict';
  var key = null, cur = null;
  function look() {
    var c = root.document.documentElement.className;
    if (c === key) return cur;
    var m = /(?:^|\s)lk-box-([a-z]+)/.exec(c), A9 = root.OGCollectArt9;
    key = c; cur = m && A9 && A9.BOX[m[1]] || null;
    return cur;
  }
  // g: the board's 2D context; x, y, z: the box (a square); plain: keep the default box.
  function box(g, x, y, z, plain) {
    var b = look();
    if (!b || plain || z < 8) return;
    var lw = g.lineWidth, i, n;
    g.save();
    g.fillStyle = b.a; g.fillRect(x, y, z, z);
    g.beginPath(); g.rect(x, y, z, z); g.clip();
    if (b.fx === 'check') {   // gingham: soft bands both ways
      g.fillStyle = b.c; g.globalAlpha = 0.16; n = 5;
      for (i = 0; i < n; i += 2) { g.fillRect(x + i * z / n, y, z / n, z); g.fillRect(x, y + i * z / n, z, z / n); }
    } else if (b.fx === 'fold') {   // a folded paper: two creases and a fold line
      g.strokeStyle = b.c; g.lineWidth = 1; g.globalAlpha = 0.7;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + z, y + z); g.moveTo(x + z, y); g.lineTo(x, y + z); g.moveTo(x + z / 2, y); g.lineTo(x + z / 2, y + z); g.stroke();
    } else if (b.fx === 'bevel') {   // a stone block: light top-left, shade bottom-right
      g.lineWidth = Math.max(1.5, z * 0.06);
      g.strokeStyle = '#ffffff'; g.beginPath(); g.moveTo(x + 1, y + z - 1); g.lineTo(x + 1, y + 1); g.lineTo(x + z - 1, y + 1); g.stroke();
      g.strokeStyle = '#b9b6ad'; g.beginPath(); g.moveTo(x + z - 1, y + 1); g.lineTo(x + z - 1, y + z - 1); g.lineTo(x + 1, y + z - 1); g.stroke();
    } else if (b.fx === 'frost') {   // snow along the top edge, a small flake in a corner
      var h = z * 0.14;
      g.fillStyle = '#ffffff'; g.strokeStyle = b.c; g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + z, y); g.lineTo(x + z, y + h);
      for (i = 4; i > 0; i--) g.quadraticCurveTo(x + (i - 0.5) * z / 4, y + h * (i % 2 ? 1.9 : 1.2), x + (i - 1) * z / 4, y + h);
      g.closePath(); g.fill(); g.stroke();
      var fx = x + z * 0.84, fy = y + z * 0.84, r = z * 0.08;
      g.beginPath(); for (i = 0; i < 3; i++) { var a = i * Math.PI / 3; g.moveTo(fx - Math.cos(a) * r, fy - Math.sin(a) * r); g.lineTo(fx + Math.cos(a) * r, fy + Math.sin(a) * r); } g.stroke();
    }
    g.restore();
    g.strokeStyle = b.k; g.lineWidth = lw; g.strokeRect(x + 0.5, y + 0.5, z - 1, z - 1);
  }
  root.BPLooks = { box: box, look: look };
  // Draw again when the look changes while a stage is on screen.
  if (root.addEventListener) root.addEventListener('oglook', function () { var b = root.BugPathBoard; if (b && b.draw && b.UI && b.UI.s) { try { b.draw(); } catch (e) { /* the next frame draws it */ } } });
})(typeof window !== 'undefined' ? window : globalThis);
