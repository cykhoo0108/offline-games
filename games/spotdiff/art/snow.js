// Spot the Difference art: Snowy Street (Halftone Line). Its object kinds and backdrop; the boxes are in
// spotdiff.js (K), the kit and shape helpers in spotdiff-art.js. The sky is light dots, so snow is paper.
(function (root) {
  'use strict';
  var A = root.SpotDiffArt, D = A.D, P = A.P, R = P.R, arc = P.arc, star = P.star;

  D.snowflake = function (S, c) {
    S.poly(star(0, -17, 16, 6, 6), c); S.dot(0, -17, 2.2, 'white');
  };
  D.house = function (S, c) {
    S.poly(R(14, -80, 22, -62), 'dark'); S.poly(R(13, -84, 23, -80), 'white');
    S.poly(R(-30, -50, 30, 0), c);
    S.poly([[-36, -48], [0, -80], [36, -48]], 'dark');
    S.poly([[-37, -48], [0, -82], [37, -48], [30, -46], [0, -74], [-30, -46]], 'white');
    S.poly(R(-22, -30, -8, 0), 'dark'); S.dot(-11, -15, 1.4, 'white');
    S.poly(R(2, -40, 22, -24), 'white'); S.line([[12, -40], [12, -24]], 0.6); S.line([[2, -32], [22, -32]], 0.6);
  };
  D.snowpine = function (S, c) {
    S.poly(R(-4, -14, 4, 0), 'wood');
    [[-14, 26, -50], [-40, 21, -72], [-62, 16, -92]].forEach(function (t) {
      var y = t[0], w = t[1];
      S.poly([[-w, y], [w, y], [0, t[2]]], c);
      S.poly([[-w, y], [w, y], [w * 0.7, y - 5], [w * 0.35, y - 3], [0, y - 6], [-w * 0.35, y - 3], [-w * 0.7, y - 5]], 'white');
    });
    S.poly([[-5, -84], [0, -92], [5, -84]], 'white');
  };
  D.snowman = function (S, c) {
    S.line([[-13, -38], [-20, -46]], 0.9); S.line([[13, -38], [20, -44]], 0.9);
    S.ell(0, -14, 36, 28, 'white'); S.ell(0, -36, 28, 22, 'white'); S.ell(0, -53, 20, 18, 'white');
    S.poly([[-10, -46], [10, -46], [10, -42], [6, -42], [8, -32], [3, -32], [2, -42], [-10, -42]], c);
    S.poly([[1, -53], [9, -51], [1, -50]], 'l'); S.dot(-3, -56, 1.5); S.dot(4, -56, 1.5);
    S.dot(0, -30, 1.5); S.dot(0, -22, 1.5);
    S.poly(R(-11, -62, 11, -59), 'dark'); S.poly(R(-8, -72, 8, -61), 'dark');
  };
  D.sled = function (S, c) {
    S.curve([[-26, -2], [22, -2], [28, -6], [26, -10]], 1.2);
    S.line([[-16, -10], [-16, -2]], 1); S.line([[10, -10], [10, -2]], 1);
    S.poly(R(-24, -16, 18, -10), c); S.curve([[18, -14], [24, -20], [28, -14]], 0.7);
  };
  D.gift = function (S, c) {
    S.poly(R(-15, -28, 15, 0), c); S.poly(R(-17, -32, 17, -26), c); S.poly(R(-3, -32, 3, 0), 'white');
    S.ell(-5, -35, 9, 6, 'white'); S.ell(5, -35, 9, 6, 'white');
  };
  D.postbox = function (S, c) {
    S.poly(R(-3, -30, 3, 0), 'dark');
    S.poly([[-13, -30], [13, -30]].concat(arc(0, -46, 13, 10, 360, 180, 8)), c);
    S.poly(arc(0, -47, 13, 9, 200, 340, 6), 'white');
    S.poly(R(-6, -44, 6, -41), 'dark'); S.poly(R(12, -54, 15, -40), 'dark');
  };
  D.dog = function (S, c) {
    S.shadeEll(2, 0, 40, 5);
    S.poly(R(-10, -12, -5, 0), c); S.poly(R(10, -12, 15, 0), c);
    S.curve([[19, -20], [24, -28], [22, -32]], 1);
    S.ell(3, -18, 34, 20, c); S.poly(R(-4, -26, 6, -10), 'dark');
    S.ell(-13, -26, 18, 16, c); S.poly([[-17, -32], [-19, -22], [-13, -28]], 'dark');
    S.ell(-19, -23, 9, 7, c); S.dot(-23, -24, 1.8); S.eyes(-12, -29, 2.4);
  };
  D.hydrant = function (S, c) {
    S.poly(R(-3, -40, 3, -34), 'dark');
    S.poly(R(-15, -22, -11, -16), 'dark'); S.poly(R(11, -22, 15, -16), 'dark');
    S.poly(R(-11, -28, 11, -4), c); S.ell(0, -30, 22, 12, c); S.ell(0, -33, 16, 5, 'white');
    S.poly(R(-13, -4, 13, 0), 'dark');
  };
  D.shovel = function (S, c) {
    S.poly(R(-1.5, -62, 1.5, -22), 'wood'); S.poly(R(-6, -66, 6, -62), 'dark');
    S.poly([[-11, -24], [11, -24], [11, -4], [0, 0], [-11, -4]], c); S.ell(0, -8, 14, 6, 'white');
  };

  A.BG.snow = function (S) {
    S.fill(R(-5, -5, 405, 206), 'l');
    [[20, 20], [60, 50], [100, 14], [140, 80], [180, 36], [230, 64], [270, 18], [310, 90], [350, 40], [385, 76], [40, 110], [120, 140], [200, 120], [280, 150], [360, 130], [80, 180], [240, 176], [330, 190]].forEach(function (p) {
      S.dot(p[0], p[1], 2.2, 'white');
    });
    S.poly([[-8, 206], [80, 200], [200, 208], [320, 198], [408, 204], [408, 306], [-8, 306]], 'white');
    S.poly(R(-6, 214, 406, 220), 'm');
    S.curve([[10, 250], [80, 244], [150, 252]], 0.5); S.curve([[230, 258], [300, 250], [390, 256]], 0.5);
    S.line([[-5, 292], [405, 292]], 0.9);
  };
})(this);
