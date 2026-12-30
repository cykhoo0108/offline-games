// Spot the Difference art: Train Station (Halftone Line). Its object kinds and backdrop; the boxes are in
// spotdiff.js (K), the kit and shape helpers in spotdiff-art.js.
(function (root) {
  'use strict';
  var A = root.SpotDiffArt, D = A.D, P = A.P, R = P.R, RR = P.RR;

  D.hangclock = function (S, c) {
    S.line([[0, -52], [0, -39]], 0.9); S.poly(R(-4, -40, 4, -36), 'dark');
    S.ell(0, -19, 36, 36, c); S.ell(0, -19, 27, 27, 'white');
    S.line([[0, -19], [0, -29]], 1.2); S.line([[0, -19], [-8, -15]], 1.2); S.dot(0, -19, 1.8);
  };
  D.departures = function (S, c) {
    S.line([[-24, -52], [-24, -35]], 0.8); S.line([[24, -52], [24, -35]], 0.8);
    S.poly(R(-31, -36, 31, 0), c);
    S.poly(R(-26, -30, 10, -24), 'white'); S.poly(R(-26, -20, 2, -14), 'white'); S.poly(R(-26, -10, 16, -4), 'white');
    S.poly(R(16, -30, 26, -24), 'white');
  };
  D.loco = function (S, c) {
    S.ell(26, -61, 12, 9, 'white'); S.poly(R(18, -58, 28, -46), 'dark');
    S.poly(R(-30, -46, 34, -14), c); S.poly([[34, -46], [44, -30], [44, -14], [34, -14]], c);
    S.poly(R(-46, -60, -18, -14), c); S.poly(R(-49, -65, -15, -59), 'dark'); S.poly(R(-40, -54, -26, -42), 'white');
    S.poly(R(-48, -16, 46, -10), 'dark'); S.poly([[44, -14], [49, -2], [40, -2]], 'dark');
    S.ell(-32, -10, 20, 20, 'dark'); S.ell(-32, -10, 8, 8, 'white');
    S.ell(-6, -9, 16, 16, 'dark'); S.ell(16, -9, 16, 16, 'dark');
  };
  D.carriage = function (S, c) {
    S.poly(R(-44, -56, 44, -50), 'dark'); S.poly(RR(-46, -51, 46, -10, 6), c);
    [-38, -18, 2].forEach(function (x) { S.poly(R(x, -44, x + 14, -30), 'white'); });
    S.poly(R(26, -46, 38, -12), 'white'); S.line([[-46, -24], [24, -24]], 0.6);
    [-30, -14, 14, 30].forEach(function (x) { S.ell(x, -7, 14, 14, 'dark'); });
  };
  D.signal = function (S, c) {
    S.poly(R(-2, -58, 2, 0), 'dark'); S.line([[6, -50], [10, 0]], 0.7); S.line([[2, -40], [8, -40]], 0.6); S.line([[2, -24], [9, -24]], 0.6);
    S.poly(RR(-9, -86, 9, -56, 4), c);
    S.ell(0, -78, 9, 9, 'white'); S.ell(0, -70, 9, 9, 'dark'); S.ell(0, -62, 9, 9, 'white');
    S.poly([[-9, -82], [-13, -78], [-9, -76]], 'dark');
  };
  D.suitcase = function (S, c) {
    S.curve([[-6, -32], [-5, -38], [5, -38], [6, -32]], 1.2);
    S.poly(RR(-21, -32, 21, -2, 4), c); S.line([[-10, -32], [-10, -2]], 0.7); S.line([[10, -32], [10, -2]], 0.7);
    S.poly([[14, -30], [20, -24], [17, -21], [12, -26]], 'white'); S.dot(-16, -1, 2.2); S.dot(16, -1, 2.2);
  };
  D.trolley = function (S, c) {
    S.line([[-20, -6], [-24, -54]], 1.3); S.line([[-24, -54], [-29, -54]], 1.3);
    S.poly(R(-20, -8, 26, -4), 'dark'); S.ell(-16, -3, 6, 6, 'dark'); S.ell(22, -3, 6, 6, 'dark');
    S.poly(RR(-16, -30, 24, -8, 3), c); S.poly(RR(-14, -46, 14, -30, 3), 'l');
  };
  D.pigeon = function (S, c) {
    S.line([[0, -4], [0, 0]], 0.8); S.line([[5, -4], [6, 0]], 0.8);
    S.poly([[13, -12], [17, -5], [11, -6]], c); S.ell(2, -11, 28, 16, c); S.ell(-10, -19, 13, 13, c);
    S.poly([[-16, -20], [-17, -18], [-15, -17]], 'dark'); S.dot(-11, -21, 1.5); S.curve([[-2, -13], [5, -10], [11, -12]], 0.6);
  };
  D.newsstand = function (S, c) {
    S.poly(R(-14, -72, 14, -60), 'white'); S.line([[-10, -66], [10, -66]], 0.7); S.line([[-4, -60], [-4, -58]], 0.8); S.line([[4, -60], [4, -58]], 0.8);
    S.poly(R(-22, -50, 22, 0), c); S.poly([[-25, -50], [25, -50], [22, -58], [-22, -58]], 'dark');
    S.poly(R(-18, -44, -2, -30), 'white'); S.poly(R(2, -44, 18, -30), 'white'); S.poly(R(2, -26, 18, -12), 'white');
    S.line([[-15, -40], [-5, -40]], 0.5); S.line([[5, -40], [15, -40]], 0.5); S.line([[5, -20], [15, -20]], 0.5);
  };
  D.ticketm = function (S, c) {
    S.poly(RR(-15, -64, 15, 0, 3), c); S.poly(R(-10, -56, 10, -42), 'white');
    S.dot(-6, -36, 1.8); S.dot(0, -36, 1.8); S.dot(6, -36, 1.8);
    S.poly(R(-9, -26, 3, -22), 'dark'); S.poly(R(6, -28, 11, -18), 'dark');
  };

  A.BG.train = function (S) {
    S.curve([[-5, 36], [100, 12], [200, 6], [300, 12], [405, 36]], 0.8);
    S.line([[-5, 30], [405, 30]], 0.6);
    for (var x = 30; x < 400; x += 60) S.line([[x, 30], [x + 30, 14]], 0.4);
    for (var y = 120; y < 184; y += 16) S.line([[-5, y], [405, y]], 0.25);
    S.line([[-5, 188], [405, 188]], 0.9); S.line([[-5, 194], [405, 194]], 0.9);
    for (var x2 = 6; x2 < 400; x2 += 22) S.line([[x2, 186], [x2 + 6, 198]], 0.4);
    S.poly(R(-6, 200, 406, 207), 'm'); S.line([[-5, 292], [405, 292]], 0.9);
    for (var x3 = 10; x3 < 400; x3 += 16) S.dot(x3, 212, 1);
  };
})(this);
