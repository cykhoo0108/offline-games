// RPG UI last part: starts the page with the scenario the page loaded (window.RPGScenario).
(function (root) {
  'use strict';
  root.RPGUI.start(root.RPGScenario);
})(typeof window !== 'undefined' ? window : globalThis);
