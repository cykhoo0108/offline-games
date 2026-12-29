// Pip Swap Looks (v1.261.0, offline-apps-design/new-ideas/looks-4/NOTES.md): the Buttons row under the map. js/looks-auto.js
// saves the pick (og.pipswap.looks.v1) and puts lk-buttons-<name> on <html>; ps-art.js draws buttons from it. Here: draw
// again when the look changes ('oglook'). Looks never change play.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI;
  if (!ui || !root.addEventListener) return;
  root.addEventListener('oglook', function () {
    var vPlay = root.document.getElementById('v-play'), vMap = root.document.getElementById('v-map');
    if (vPlay && !vPlay.hidden && ui.S && ui.draw) ui.draw();
    else if (vMap && !vMap.hidden && ui.buildMap) {   // the world cards' buttons; the carousel stays where it was
      var car = root.document.getElementById('wcar'), x = car ? car.scrollLeft : 0;
      ui.buildMap();
      if (car) car.scrollLeft = x;
    }
    if (ui.deco) ui.deco();
  });
})(typeof window !== 'undefined' ? window : globalThis);
