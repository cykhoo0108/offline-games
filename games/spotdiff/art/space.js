// Spot the Difference art: Space Station (Ink Sketch). Its object kinds and backdrop; the boxes are in
// spotdiff.js (K), the kit and shape helpers in spotdiff-art.js. 'night' is the dark window colour.
(function (root) {
  'use strict';
  var A = root.SpotDiffArt, D = A.D, P = A.P, R = P.R, T = P.T, arc = P.arc, RR = P.RR, star = P.star;

  D.planet = function (S, c) {
    S.ell(0, -20, 30, 30, c); S.dot(-5, -25, 2.4, 'white'); S.dot(4, -14, 1.6, 'white');
    S.poly([[-28, -13], [-4, -17], [28, -29], [27, -25], [-2, -12], [-27, -9]], 'yellow');
  };
  D.satellite = function (S, c) {
    S.poly(R(-30, -24, -12, -10), c); S.poly(R(12, -24, 30, -10), c);
    S.line([[-21, -24], [-21, -10]], 0.6); S.line([[21, -24], [21, -10]], 0.6);
    S.line([[-12, -17], [-10, -17]], 1); S.line([[10, -17], [12, -17]], 1);
    S.poly(R(-10, -26, 10, -8), 'metal'); S.line([[6, -26], [12, -33]], 0.9); S.dot(12, -33, 1.8, 'red');
  };
  D.rocket = function (S, c) {
    S.poly([[-6, -10], [0, 0], [6, -10]], 'yellow');
    S.poly([[-9, -24], [-16, -10], [-9, -12]], 'red'); S.poly([[9, -24], [16, -10], [9, -12]], 'red');
    S.poly([[-9, -10], [9, -10], [9, -44], [0, -60], [-9, -44]], c);
    S.ell(0, -38, 10, 10, 'sky'); S.poly(R(-9, -26, 9, -22), 'white');
  };
  D.comet = function (S, c) {
    S.poly([[-27, -20], [6, -22], [6, -4], [-27, -10]], 'white');
    S.line([[-24, -15], [2, -13]], 0.7); S.ell(14, -13, 24, 24, c); S.dot(10, -16, 2, 'white');
  };
  D.monitor = function (S, c) {
    S.poly(T(0, 0, 24, 10, 8), 'dark');
    S.poly(RR(-24, -44, 24, -8, 4), c); S.poly(R(-19, -39, 19, -13), 'night');
    S.poly(R(-14, -22, -9, -15), 'green'); S.poly(R(-6, -30, -1, -15), 'green'); S.poly(R(2, -26, 7, -15), 'green'); S.poly(R(10, -35, 15, -15), 'green');
  };
  D.helmet = function (S, c) {
    S.poly(R(-16, -6, 16, 0), 'metal'); S.ell(0, -22, 40, 34, c); S.ell(0, -24, 28, 22, 'night');
    S.curve([[-8, -30], [-4, -33], [2, -33]], 0.8);
  };
  D.gauge = function (S, c) {
    S.poly(R(-3, -8, 3, 0), 'dark'); S.ell(0, -22, 34, 34, c); S.ell(0, -22, 25, 25, 'white');
    S.line([[0, -22], [8, -30]], 1.2); S.dot(0, -22, 1.8);
    S.dot(-8, -16, 1.2); S.dot(-9, -26, 1.2); S.dot(0, -31, 1.2); S.dot(9, -26, 1.2); S.dot(8, -16, 1.2, 'red');
  };
  D.toolbox = function (S, c) {
    S.poly([[16, -28], [22, -34], [25, -32], [19, -26]], 'metal');
    S.curve([[-8, -28], [-6, -34], [6, -34], [8, -28]], 1.2);
    S.poly(R(-24, -24, 24, 0), c); S.poly(R(-26, -28, 26, -22), c); S.poly(R(-3, -22, 3, -16), 'metal'); S.shade(R(16, -22, 23, -2));
  };
  D.robot = function (S, c) {
    S.poly(R(-12, -16, -5, 0), 'metal'); S.poly(R(5, -16, 12, 0), 'metal');
    S.poly([[-17, -40], [-23, -40], [-23, -22], [-19, -22]], 'metal'); S.poly([[17, -40], [22, -44], [22, -58], [18, -58]], 'metal');
    S.poly(RR(-17, -44, 17, -14, 4), c); S.poly(R(-9, -36, 9, -24), 'white');
    S.dot(-4, -30, 1.8, 'red'); S.dot(3, -30, 1.8, 'green');
    S.line([[0, -62], [0, -67]], 1); S.dot(0, -68, 2, 'yellow');
    S.poly(RR(-12, -62, 12, -46, 4), c); S.eyes(0, -54, 3.4);
  };
  D.astronaut = function (S, c) {
    S.poly(R(-12, -8, -3, 0), 'dark'); S.poly(R(3, -8, 12, 0), 'dark');
    S.poly(R(-11, -32, -3, -8), 'white'); S.poly(R(3, -32, 11, -8), 'white');
    S.poly([[-15, -56], [-21, -50], [-21, -34], [-16, -34]], 'white'); S.poly([[15, -56], [21, -60], [22, -70], [18, -70]], 'white');
    S.poly(RR(-15, -58, 15, -30, 5), 'white'); S.poly(R(-8, -50, 8, -38), c);
    S.ell(0, -68, 22, 22, 'white'); S.ell(1, -68, 15, 12, c);
  };
  D.tank = function (S, c) {
    S.poly(R(-10, -46, -6, -40), 'metal'); S.poly(R(6, -46, 10, -40), 'metal');
    S.poly(RR(-15, -40, -1, 0, 5), c); S.poly(RR(1, -40, 15, 0, 5), c); S.poly(R(-16, -24, 16, -19), 'dark');
  };
  D.rover = function (S, c) {
    S.line([[18, -26], [18, -36]], 1); S.poly(R(12, -40, 26, -35), 'white');
    S.poly(arc(-16, -26, 10, 6, 180, 360, 6), 'metal');
    S.poly(R(-28, -26, 28, -12), c);
    S.ell(-20, -7, 14, 14, 'dark'); S.ell(0, -7, 14, 14, 'dark'); S.ell(20, -7, 14, 14, 'dark');
  };
  D.alien = function (S, c) {
    S.line([[-6, -29], [-10, -37]], 0.9); S.dot(-10, -38, 2, 'yellow'); S.line([[6, -29], [9, -36]], 0.9); S.dot(9, -37, 2, 'yellow');
    S.ell(-8, -2, 10, 5, c); S.ell(8, -2, 10, 5, c); S.ell(0, -16, 32, 28, c);
    S.eyes(0, -20, 4.5); S.curve([[-6, -10], [0, -7], [5, -10]], 0.8);
  };

  A.BG.space = function (S) {
    S.poly(RR(14, 8, 386, 120, 14), 'metal'); S.fill(RR(22, 16, 378, 112, 10), 'night');
    [[40, 30], [70, 80], [110, 40], [150, 96], [190, 24], [230, 66], [270, 34], [300, 90], [340, 50], [360, 100], [90, 60], [250, 100]].forEach(function (p, i) {
      if (i % 3) S.dot(p[0], p[1], 1.3, 'white'); else S.fill(star(p[0], p[1], 3.5, 1.4, 4), 'white');
    });
    for (var x = 20; x < 400; x += 60) S.line([[x, 124], [x, 192]], 0.4);
    S.poly(R(18, 196, 382, 204), 'metal'); S.dot(30, 200, 1.4, 'dark'); S.dot(370, 200, 1.4, 'dark');
    S.fill(R(-5, 240, 405, 305), 'tile'); S.line([[0, 240], [400, 240]], 1);
    for (var x2 = 0; x2 < 400; x2 += 50) S.line([[x2, 241], [x2, 300]], 0.35);
    S.line([[0, 270], [400, 270]], 0.35);
  };
})(this);
