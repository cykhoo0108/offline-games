// Codewords grids that are never a new game or a future daily: each holds a word
// from tools/codewords/unsafe.txt (kids play these games). Per base list (levels
// 5-7 use the grids of 1-3). Made by node tools/codewords/retire.js. Data only.
// A saved game or a past daily on one still opens; a typed code or a link to one does not.
(function (root) {
  var R = {
    1: [6,7,36,42,43,74,89,90,93,103,104,119,125,143,156,172,173,193,194,205,222,244,247,255,266,276,285,289],
    2: [15,35,43,55,61,91,96,108,110,124,127,137,151,152,156,186,193,201,212,236,250,267,279],
    3: [23,35,42,43,56,78,81,84,85,86,90,91,92,113,114,118,142,158,161,162,163,169,171,177,179,181,192,198,208,209,218,235,241,250,257,260,261,262,263,276,280,282,297],
    4: [5,30,47,48,73,84,93,97,108,129,134,142,144,145,156,158,160,162,165,168,172,180,195,198,199,212,217,225,236,237,241,247,248,253,267,280,282,286,292],
    8: [1,11,14,22,27,32,48,50,53,78,111,115,117,139,140,144,156,157,158,165,169,173,174,181,182,188,189,190,192,200,211,221,224,231,233,258,259,261,263,282,294],
    9: [6,36,43,56,82,93,121,126,144,145,163,214,242,263,265,273,282]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.CodewordsRetired = R;
})(typeof window !== 'undefined' ? window : globalThis);
