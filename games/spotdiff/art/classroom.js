// Spot the Difference art: Classroom (Ink Sketch). Its object kinds and backdrop; the boxes are in
// spotdiff.js (K), the kit and shape helpers in spotdiff-art.js. backpack is also used by Campsite.
(function (root) {
  'use strict';
  var A = root.SpotDiffArt, D = A.D, P = A.P, R = P.R, T = P.T, RR = P.RR, leaf = P.leaf;

  D.worldmap = function (S, c) {
    S.poly(R(-28, -40, 28, 0), 'sky');
    S.poly([[-22, -30], [-10, -34], [-6, -24], [-14, -10], [-20, -18]], c);
    S.poly([[0, -32], [18, -34], [22, -22], [10, -16], [4, -22]], c); S.poly([[12, -11], [20, -9], [16, -4]], c);
    S.dot(-25, -37, 1.7, 'red'); S.dot(25, -37, 1.7, 'red');
  };
  D.alphabet = function (S, c) {
    S.poly(R(-30, -26, -11, 0), c); S.poly(R(-9, -26, 10, 0), c); S.poly(R(12, -26, 30, 0), c);
    S.line([[-26, -5], [-20.5, -21], [-15, -5]], 1); S.line([[-23.5, -11], [-17.5, -11]], 0.9);
    S.line([[-4, -5], [-4, -21]], 1); S.curve([[-4, -21], [4, -18], [-4, -13]], 0.9); S.curve([[-4, -13], [5, -9], [-4, -5]], 0.9);
    S.curve([[26, -19], [18, -22], [16, -13], [18, -5], [26, -7]], 1);
  };
  D.drawing = function (S, c) {
    S.poly(R(-20, -48, 20, 0), 'white');
    S.poly([[-13, -6], [-13, -22], [-3, -32], [7, -22], [7, -6]], c); S.poly(R(-7, -16, -1, -6), 'dark');
    S.ell(12, -39, 10, 10, 'yellow'); S.line([[-18, -5], [18, -5]], 0.7); S.dot(0, -45, 1.7, 'red');
  };
  D.apple = function (S, c) {
    S.ell(0, -13, 26, 24, c); S.line([[0, -24], [2, -31]], 1.2); S.poly(leaf(2, -28, 12, -31, 3), 'leaf'); S.dot(-6, -17, 1.6, 'white');
  };
  D.pencils = function (S, c) {
    S.poly(R(-9, -40, -4, -20), 'yellow'); S.poly([[-9, -40], [-4, -40], [-6.5, -46]], 'dark');
    S.poly(R(-1, -35, 4, -20), 'red'); S.poly([[-1, -35], [4, -35], [1.5, -40]], 'dark');
    S.poly(R(5, -43, 10, -20), 'blue'); S.poly([[5, -43], [10, -43], [7.5, -46]], 'dark');
    S.poly(T(0, 0, 24, 28, 24), c); S.shade(R(6, -22, 12, -2));
  };
  D.abacus = function (S, c) {
    S.poly(R(-25, -38, -21, 0), 'wood'); S.poly(R(21, -38, 25, 0), 'wood');
    [[-28, 4], [-19, 2], [-10, 3]].forEach(function (r) {
      S.line([[-21, r[0]], [21, r[0]]], 0.6);
      for (var i = 0; i < r[1]; i++) S.ell(-16 + i * 7, r[0], 7, 7, c);
      S.ell(16, r[0], 7, 7, c);
    });
    S.poly(R(-27, -40, 27, -35), 'wood'); S.poly(R(-27, -4, 27, 0), 'wood');
  };
  D.bell = function (S, c) {
    S.poly(R(-3, -40, 3, -28), 'wood');
    S.poly([[-14, -6], [-11, -22], [-6, -28], [6, -28], [11, -22], [14, -6], [17, -4], [-17, -4]], c);
    S.dot(0, -2, 3, 'dark'); S.shade([[6, -26], [10, -22], [12, -7], [7, -7]]);
  };
  D.schooldesk = function (S, c) {
    S.line([[-28, -24], [-30, 0]], 1.4); S.line([[28, -24], [30, 0]], 1.4); S.line([[-29, -10], [29, -10]], 0.8);
    S.poly(R(-30, -34, 30, -24), 'wood');
    S.poly([[-36, -34], [36, -34], [36, -40], [-36, -37]], c);
    S.poly([[10, -41], [28, -42], [28, -47], [10, -45]], 'white');
  };
  D.backpack = function (S, c) {
    S.curve([[-7, -39], [0, -45], [7, -39]], 1.2);
    S.poly([[17, -30], [20, -28], [20, -6], [17, -4]], 'dark');
    S.poly(RR(-17, -40, 17, 0, 8), c); S.poly(RR(-11, -20, 11, -4, 4), c);
    S.line([[-8, -12], [8, -12]], 0.7); S.dot(9, -12, 1.5, 'yellow');
  };
  D.easel = function (S, c) {
    S.line([[0, -60], [0, 0]], 1.1); S.line([[-20, 0], [-4, -82]], 1.3); S.line([[20, 0], [4, -82]], 1.3);
    S.poly(R(-22, -72, 22, -36), 'white');
    S.poly([[-18, -40], [-6, -58], [4, -46], [10, -52], [18, -40]], c); S.ell(-10, -64, 8, 8, 'yellow');
    S.poly(R(-24, -36, 24, -32), 'wood');
  };
  D.chairc = function (S, c) {
    S.line([[-13, -30], [-15, 0]], 1.3); S.line([[13, -30], [15, 0]], 1.3);
    S.poly(R(-16, -60, -11, -30), 'metal'); S.poly(RR(-19, -58, -6, -42, 3), c); S.poly(R(-18, -34, 18, -28), c);
  };

  A.BG.classroom = function (S) {
    S.poly(R(14, 10, 386, 108), 'wood'); S.fill(R(20, 16, 380, 102), 'woodl');
    [[40, 30], [120, 60], [210, 24], [300, 70], [360, 40], [160, 96]].forEach(function (p) { S.dot(p[0], p[1], 1.2, 'dark'); });
    S.poly(R(18, 188, 382, 196), 'wood'); S.poly(R(30, 196, 40, 236), 'wood'); S.poly(R(360, 196, 370, 236), 'wood');
    S.fill(R(-5, 236, 405, 305), 'tile'); S.line([[0, 236], [400, 236]], 1);
    for (var x = 20; x < 400; x += 40) S.line([[x, 237], [x - 10, 300]], 0.35);
    S.line([[0, 266], [400, 266]], 0.35);
  };
})(this);
