// Spot the Difference art: Bedroom (Ink Sketch). Its object kinds and backdrop; the boxes are in
// spotdiff.js (K), the kit and shape helpers in spotdiff-art.js. globe is also used by Classroom.
(function (root) {
  'use strict';
  var A = root.SpotDiffArt, D = A.D, P = A.P, R = P.R, T = P.T, star = P.star;

  D.mirror = function (S, c) {
    S.ell(0, -26, 38, 50, c); S.ell(0, -26, 28, 40, 'tile');
    S.line([[-8, -36], [2, -44]], 0.8); S.line([[-10, -28], [-3, -33]], 0.8);
  };
  D.poster = function (S, c) {
    S.poly(R(-19, -50, 19, 0), c); S.poly(R(-14, -44, 14, -12), 'white');
    S.poly(star(-3, -28, 11, 5), 'yellow'); S.poly([[19, 0], [10, 0], [19, -9]], 'cream');
    S.dot(-15, -46, 1.5); S.dot(15, -46, 1.5);
  };
  D.nightlamp = function (S, c) {
    S.poly(T(0, 0, 22, 14, 6), 'wood'); S.line([[0, -6], [0, -30]], 1.3);
    S.line([[10, -31], [10, -18]], 0.7); S.dot(10, -17, 1.8);
    S.poly(T(0, -30, 34, 18, 22), c); S.shade([[8, -32], [15, -32], [10, -50], [6, -50]]);
  };
  D.alarm = function (S, c) {
    S.line([[-10, -6], [-14, 0]], 1.2); S.line([[10, -6], [14, 0]], 1.2);
    S.ell(-12, -36, 13, 10, c); S.ell(12, -36, 13, 10, c);
    S.ell(0, -21, 32, 32, c); S.ell(0, -21, 23, 23, 'white');
    S.line([[0, -21], [0, -30]], 1.1); S.line([[0, -21], [7, -17]], 1.1); S.dot(0, -21, 1.6);
  };
  D.globe = function (S, c) {
    S.poly(T(0, 0, 24, 10, 5), 'wood'); S.line([[0, -5], [0, -13]], 1.2);
    S.curve([[2, -13], [-15, -18], [-16, -38], [-4, -47]], 1.1);
    S.ell(0, -30, 32, 32, c);
    S.poly([[-8, -38], [2, -41], [4, -33], [-4, -26], [-10, -30]], 'green'); S.poly([[6, -22], [12, -26], [11, -18]], 'green');
  };
  D.dresser = function (S, c) {
    S.poly(R(-32, -6, -26, 0), 'dark'); S.poly(R(26, -6, 32, 0), 'dark');
    S.poly(R(-34, -56, 34, -6), c); S.poly(R(-37, -60, 37, -55), 'wood');
    S.poly(R(-29, -50, 29, -36), null); S.poly(R(-29, -31, 29, -12), null);
    S.dot(-12, -43, 2, 'dark'); S.dot(12, -43, 2, 'dark'); S.dot(-12, -21, 2, 'dark'); S.dot(12, -21, 2, 'dark');
    S.shade(R(24, -54, 33, -8));
    S.ell(22, -68, 12, 11, 'leaf'); S.poly(T(22, -60, 10, 13, 7), 'red');
  };
  D.slippers = function (S, c) {
    S.ell(-9, -7, 22, 13, c); S.ell(-13, -9, 10, 6, 'white');
    S.ell(10, -9, 22, 13, c); S.ell(6, -11, 10, 6, 'white');
  };
  D.laundry = function (S, c) {
    S.ell(-8, -36, 18, 12, 'blue'); S.ell(8, -38, 16, 12, 'pink');
    S.poly(T(0, 0, 34, 42, 32), c);
    S.line([[-18, -22], [18, -22]], 0.6); S.line([[-17, -12], [17, -12]], 0.6); S.ell(0, -27, 10, 4, 'dark');
  };
  D.guitar = function (S, c) {
    S.poly(R(-2.5, -76, 2.5, -42), 'wood'); S.poly([[-4, -76], [6, -84], [9, -79], [4, -74]], 'dark');
    S.ell(0, -40, 24, 22, c); S.ell(0, -18, 32, 32, c); S.ell(0, -26, 9, 9, 'dark');
    S.line([[0, -12], [0, -74]], 0.4); S.poly(R(-7, -11, 7, -8), 'dark');
  };

  A.BG.bedroom = function (S) {
    for (var x = 16; x < 400; x += 32) for (var y = 18; y < 226; y += 32) S.dot(x + (y % 64 ? 16 : 0), y, 1.4, 'pink');
    S.poly(R(26, 150, 374, 158), 'wood'); S.poly([[70, 158], [82, 158], [70, 170]], 'wood'); S.poly([[330, 158], [318, 158], [330, 170]], 'wood');
    S.fill(R(-5, 232, 405, 305), 'woodl'); S.line([[0, 232], [400, 232]], 1);
    for (var y2 = 250; y2 < 300; y2 += 18) S.line([[0, y2], [400, y2]], 0.35);
    S.ell(200, 284, 300, 30, 'blue'); S.ell(200, 284, 250, 20, 'cream');
  };
})(this);
