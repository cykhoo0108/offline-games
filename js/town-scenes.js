// Home Pip Town card scenes (v1.240.0, offline-apps-design/linked-games/town-scenes/DESIGN.md). Pure: no DOM, no
// localStorage of its own (the store is passed in ctx). A registry of the scenes the card's window can show, the saved
// pick, and the Town scene (grass, your newest buildings). More scenes add themselves with OGTownScenes.add (Climb Yard:
// js/town-scene-climb.js). The card: js/menu/town-card.js.
//   scene = { id, name, line, cls, open(ctx) -> { open, task }, row(ctx) -> window HTML, words(ctx) -> { n, r, label }, href }
//   ctx = { s: OGLink state, store, L: OGLink, U: OGLinkUI (plural), A: OGTownArt, M: OGMasteryArt }
(function (root) {
  'use strict';
  var KEY = 'og.town.scene.v1', LIST = [], BY = {};
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function add(sc) {
    if (!sc || !sc.id || BY[sc.id]) return;
    BY[sc.id] = sc; LIST.push(sc);
  }
  function get(id) { return BY[id] || null; }
  function list() { return LIST.slice(); }
  function isOpen(sc, ctx) { var o = sc.open ? sc.open(ctx) : { open: true }; return o && o.open ? { open: true } : { open: false, task: (o && o.task) || '' }; }
  // The scene the card shows: the saved one when it is known and open, else Town.
  function pick(saved, ctx) {
    var sc = get(saved);
    return sc && isOpen(sc, ctx).open ? sc : LIST[0];
  }
  function read(store) { try { var v = store && store.getItem(KEY); return typeof v === 'string' && /^[a-z][a-z0-9-]{0,23}$/.test(v) ? v : 'town'; } catch (e) { return 'town'; } }
  function save(store, id) { if (!BY[id]) return false; try { store.setItem(KEY, id); return true; } catch (e) { return false; } }

  // ---- Scene 1: Town (the card as it was, v1.228.0)
  add({
    id: 'town', name: 'Town', line: 'Your newest buildings on the grass', cls: 'sc-town', href: 'town/',
    open: function () { return { open: true }; },
    row: function (ctx) {
      var L = ctx.L, A = ctx.A, list = L.recent(ctx.s, 4);
      return list.length ? list.map(function (b) { return '<span class="twc-b">' + A.building(b.kind, b.stage, A.colours(b.i, b.glyph)) + '</span>'; }).join('')
        : '<span class="twc-b">' + A.building('tower', 0, Object.assign(A.colours(0, '+'), { ready: true })) + '</span>';
    },
    words: function (ctx) {
      var t = ctx.L.townOf(ctx.s), pl = ctx.U && ctx.U.plural || plural;
      return { n: t.built + ' of ' + t.all + ' built',
        r: t.ready ? pl(t.ready, 'lot', 'lots') + ' ready to build or grow' : t.built ? 'Play more days to grow them' : 'Build your first lot',
        label: 'Pip Town: ' + t.built + ' of ' + t.all + ' built' + (t.ready ? ', ' + t.ready + ' ready' : '') };
    }
  });

  var S = { KEY: KEY, add: add, get: get, list: list, isOpen: isOpen, pick: pick, read: read, save: save, plural: plural };
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.OGTownScenes = S;
})(typeof window !== 'undefined' ? window : globalThis);
