// Linked games Phase 6 (v1.232.0, offline-apps-design/linked-games/phase6/NOTES.md): the Looks row for a page whose look
// is not part of its game's own settings. The page has one box:
//   <div class="looks" data-look-game="cards" data-look-key="og.cards.looks.v1" data-look-rec="klondike"></div>
// game: the Collection game (its ROWS in js/collect-data.js), key: the save this page's row writes (the card back is
// one key for every card game), rec: this page's Stats ids (a try ends when one is recorded). The look goes on <html> as
// lk-<kind>-<name> (css/card-backs.css, css/looks6.css). Only an open look is saved (js/look-row.js). Looks never change play.
(function (root) {
  'use strict';
  var doc = root.document, el = doc && doc.querySelector('[data-look-game]');
  if (!el || !root.OGLookRow || !root.OGCollectData) return;
  var game = el.getAttribute('data-look-game'), key = el.getAttribute('data-look-key'), rec = (el.getAttribute('data-look-rec') || game).split(',');
  if (!root.OGCollectData.ROWS[game] || !/^og\.[a-z]+\.looks\.v1$/.test(key || '')) return;
  var saved = null, set = {};
  try { saved = JSON.parse(root.localStorage.getItem(key)); } catch (e) { saved = null; }
  if (!saved || typeof saved !== 'object') saved = {};
  var x = root.OGLookRow.attach({ game: game, main: doc.documentElement, el: el, saved: saved, set: set, rec: rec,
    save: function () { try { root.localStorage.setItem(key, JSON.stringify(set)); } catch (e) { /* private mode: the look lasts this visit */ } } });
  root.OGLooks = { game: game, key: key, looks: x.looks, row: x.row };
})(typeof window !== 'undefined' ? window : globalThis);
