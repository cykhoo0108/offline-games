// Explore games (v1.247.0): the player profiles and their FIXED lists (data only, no logic).
// Each profile: id, name, blurb (one line), icon (a 64 x 64 inline SVG: Pip with a prop), and games: 15 entries in rank
// order, { id: a game id in js/menu/games.js, why: one short line on why this player will like it }.
// A new game? Add it to the lists where it fits and drop the 15th. tests/logic-explore.test.js checks every list:
// 15 games, real ids, no game twice in one list. The rules (which 4 show) are in js/menu/explore.js.
(function (root) {
  'use strict';
  // Pip, small, bottom left of the icon: the Outlined Cartoon Pip of js/town-art.js (v1.286.0): cream body in an ink
  // line, big white eyes, an open smile, pink cheeks, orange feet.
  var K = '#1e1b1b', SW = ' stroke="' + K + '" stroke-width="2" stroke-linejoin="round"';
  function pipAt(x, y) {   // shortcut: a tiny template, not rules; the data stays tables of strings
    return '<g transform="translate(' + x + ' ' + y + ')">' +
      '<ellipse cx="-6" cy="15" rx="4.4" ry="2.6" fill="#e8a65a"' + SW + '/><ellipse cx="6" cy="15" rx="4.4" ry="2.6" fill="#e8a65a"' + SW + '/>' +
      '<circle r="14" fill="#fbf1d6"' + SW + '/>' +
      '<ellipse cx="-4.8" cy="-3.4" rx="2.8" ry="3.3" fill="#fff" stroke="' + K + '" stroke-width="1"/><ellipse cx="4.8" cy="-3.4" rx="2.8" ry="3.3" fill="#fff" stroke="' + K + '" stroke-width="1"/>' +
      '<circle cx="-4.2" cy="-2.8" r="1.6" fill="' + K + '"/><circle cx="5.4" cy="-2.8" r="1.6" fill="' + K + '"/>' +
      '<ellipse cx="-9" cy="2.6" rx="2.2" ry="1.3" fill="#f6a3b6"/><ellipse cx="9" cy="2.6" rx="2.2" ry="1.3" fill="#f6a3b6"/>' +
      '<path d="M-2.8 1.8Q0 2.6 2.8 1.8Q2.4 5.4 0 5.4Q-2.4 5.4-2.8 1.8z" fill="#8a1b1b" stroke="' + K + '" stroke-width="1" stroke-linejoin="round"/></g>';
  }
  function svg(inner) { return '<svg class="ex-ic" viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>'; }
  var PIP = pipAt(22, 40);

  var PROFILES = [
    { id: 'rogue', name: 'Roguelike Lover', blurb: 'Runs, loot and one more try.',
      icon: svg('<path d="M44 6l4 4-16 16-4-4z" fill="#cfd8dc"' + SW + '/><path d="M30 22l-4 6 6-2" fill="#b3201e"' + SW + '/>' +
        '<rect x="40" y="34" width="18" height="18" rx="3.5" fill="#fff"' + SW + ' transform="rotate(12 49 43)"/><g fill="' + K + '"><circle cx="45.5" cy="39.5" r="1.8"/><circle cx="49" cy="43" r="1.8"/><circle cx="52.5" cy="46.5" r="1.8"/></g>' + PIP),
      games: [
        { id: 'dice', why: 'Dice fights, a hero tree and pacts.' },
        { id: 'pipburrow', why: 'Map a pencil maze, roll to beat foes.' },
        { id: 'tile', why: 'Eight hex floors, one careful step a turn.' },
        { id: 'pipparade', why: 'Lead a party through boss fights.' },
        { id: 'pipdelve', why: 'Fight, arm and heal through a deck of rooms.' },
        { id: 'pipswirl', why: 'Orb combos power your heroes.' },
        { id: 'pipdefenders', why: 'A deck of heroes against a villain.' },
        { id: 'bugpath', why: 'Towers, upgrades and wave after wave.' },
        { id: 'kingdoms', why: 'Explore a new map every game.' },
        { id: 'piphatchery', why: 'Draft dice, build a beast park.' },
        { id: 'pipfarm', why: 'Dice that grow your farm while away.' },
        { id: 'piprows', why: 'Push-your-luck dice, beat the bots.' },
        { id: 'pipflip', why: 'Flip or stay: one bust ends it.' },
        { id: 'tiptoe', why: 'One wrong tap and the run is over.' },
        { id: 'fence', why: 'Trap the runner before it slips out.' }
      ] },
    { id: 'numbers', name: 'Number Puzzler', blurb: 'Sudoku and other pure logic grids.',
      icon: svg('<rect x="34" y="6" width="26" height="26" rx="2" fill="#fff"' + SW + '/><path d="M42.7 6v26M51.3 6v26M34 14.7h26M34 23.3h26" stroke="' + K + '" stroke-width="1" fill="none"/>' +
        '<g font-family="Georgia, serif" font-weight="700" font-size="8" text-anchor="middle"><text x="38.4" y="13.2" fill="' + K + '">5</text><text x="55.6" y="21.8" fill="' + K + '">3</text><text x="47" y="30.4" fill="#24548a">9</text></g>' + PIP),
      games: [
        { id: 'sudoku', why: 'Six levels and a daily, Easy to Extreme.' },
        { id: 'calcudoku', why: 'Sudoku with sums in every cage.' },
        { id: 'futoshiki', why: 'Fill the grid by the < and > signs.' },
        { id: 'skyscrapers', why: 'Edge clues count the towers you see.' },
        { id: 'tiptoe', why: 'Mine Sweep with no guessing, ever.' },
        { id: 'nonogram', why: 'Number clues paint a hidden picture.' },
        { id: 'letters', why: 'Crack which digit hides behind each letter.' },
        { id: 'dotlanes', why: 'One clean path for every pair.' },
        { id: 'hidden', why: 'Fill in the missing long-division digits.' },
        { id: 'target', why: 'Six numbers, one target, any order.' },
        { id: 'codewords', why: 'A crossword where numbers are letters.' },
        { id: 'carpark', why: 'Slide the cars in the fewest moves.' },
        { id: 'rollbrick', why: 'Plan each tip of the brick.' },
        { id: 'suitsort', why: 'Free Cells: almost every deal can be won.' },
        { id: '2048', why: 'Merge numbers all the way to 2048.' }
      ] },
    { id: 'quick', name: '3-Minute Break', blurb: 'One short game a day, then go.',
      icon: svg('<circle cx="47" cy="20" r="13" fill="#fff"' + SW + '/><rect x="44" y="3" width="6" height="4" rx="1" fill="' + K + '"/><path d="M47 20V12M47 20l5 3" stroke="#b3201e" stroke-width="2.2" stroke-linecap="round" fill="none"/>' + PIP),
      games: [
        { id: 'word', why: 'Five letters, six tries, done in minutes.' },
        { id: 'tackwheel', why: 'Tap in time, one go is seconds.' },
        { id: 'snake', why: 'A quick round between two things.' },
        { id: '2048', why: 'Slide a few tiles whenever you like.' },
        { id: 'fence', why: 'Each round is a few taps.' },
        { id: 'rollbrick', why: 'Short levels, one at a time.' },
        { id: 'carpark', why: 'Free the red car in a minute.' },
        { id: 'target', why: 'One sum to find, then you are done.' },
        { id: 'pipswap', why: 'Match 3 levels that end fast.' },
        { id: 'spotdiff', why: 'Find the changes in one picture.' },
        { id: 'golf', why: 'A full deal of solitaire in minutes.' },
        { id: 'stacktac', why: 'Tic-tac-toe with cups, fast.' },
        { id: 'pipflip', why: 'A round of flip or stay is quick.' },
        { id: 'hive', why: 'Find a few words, come back later.' },
        { id: 'pippicnic', why: 'Five short picture puzzles, no timer.' }
      ] },
    { id: 'board', name: 'Boardgamer', blurb: 'Strategy, maps and roll-and-write.',
      icon: svg('<rect x="36" y="34" width="24" height="24" fill="#fff"' + SW + '/><path d="M36 46h24M48 34v24" stroke="' + K + '" stroke-width="1"/><rect x="36" y="34" width="12" height="12" fill="#cfc6b2"/><rect x="48" y="46" width="12" height="12" fill="#cfc6b2"/>' +
        '<path d="M44 28h12l-2-4h-8zM46 24c0-6 8-6 8 0zM48 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0" fill="' + K + '"/>' + PIP),
      games: [
        { id: 'chess', why: 'Play a friend or a friendly computer.' },
        { id: 'kingdoms', why: 'Grow, explore and take the capital.' },
        { id: 'xiangqi', why: 'Chinese Chess with mate puzzles.' },
        { id: 'piphatchery', why: 'Dice draft over three seasons.' },
        { id: 'pipatlas', why: 'Flip-and-write maps over four seasons.' },
        { id: 'piprails', why: 'Draw rail lines across Malaysia.' },
        { id: 'mancala', why: 'An old sowing game, deep and calm.' },
        { id: 'gomoku', why: 'Five in a row, easy to learn, hard to win.' },
        { id: 'animalchess', why: 'Small board, big tactics.' },
        { id: 'piprows', why: 'Roll and write, beat the bots.' },
        { id: 'fivemoves', why: 'Two players, five cards, sharp choices.' },
        { id: 'pipdefenders', why: 'A solo co-op hero card game.' },
        { id: 'stacktac', why: 'Cups that cover, more than tic-tac-toe.' },
        { id: 'seabattle', why: 'Hide your ships, hunt theirs.' },
        { id: 'gin', why: 'Classic Gin Rummy, sets and runs.' }
      ] },
    { id: 'cards', name: 'Card Table', blurb: 'Solitaire, rummy and card battles.',
      icon: svg('<g' + SW + '><rect x="34" y="12" width="16" height="22" rx="2" fill="#fff" transform="rotate(-14 42 23)"/><rect x="42" y="10" width="16" height="22" rx="2" fill="#fff" transform="rotate(10 50 21)"/></g>' +
        '<path d="M50 16c-2.4-3.4-7 0-2.4 4.4L50 23l2.4-2.6c4.6-4.4 0-7.8-2.4-4.4z" fill="#b3201e" transform="rotate(10 50 21)"/>' + PIP),
      games: [
        { id: 'klondike', why: 'Classic patience: turn the stock, build down.' },
        { id: 'spider', why: 'One, two or four suits, as hard as you like.' },
        { id: 'suitsort', why: 'Free Cells: think it through, win the deal.' },
        { id: 'gin', why: 'Gin Rummy against the computer or a friend.' },
        { id: 'golf', why: 'Up or down one rank, clear the columns.' },
        { id: 'eights', why: 'Crazy Eights: match suit or rank.' },
        { id: 'pipdefenders', why: 'Hero cards against a villain deck.' },
        { id: 'pipflip', why: 'Flip cards, push your luck.' },
        { id: 'pipdelve', why: 'A solo dungeon crawl with one deck.' },
        { id: 'fivemoves', why: 'A duel of five cards each.' },
        { id: 'pipatlas', why: 'Flip a card, draw its shape on your map.' },
        { id: 'piprails', why: 'Flip a card, draw a rail line.' },
        { id: 'porch', why: 'Talk cards for a night with friends.' },
        { id: 'pipswap', why: 'A calm match 3 between deals.' },
        { id: 'codewords', why: 'A slow puzzle for card-table patience.' }
      ] },
    { id: 'words', name: 'Word Lover', blurb: 'Letters, clues and hidden words.',
      icon: svg('<g' + SW + '><rect x="36" y="8" width="20" height="20" rx="2.5" fill="#d9a521"/><rect x="42" y="32" width="18" height="18" rx="2.5" fill="#1d6b3c"/></g>' +
        '<g font-family="Georgia, serif" font-weight="700" text-anchor="middle"><text x="46" y="24" font-size="15" fill="' + K + '">A</text><text x="51" y="46" font-size="13" fill="#fff">Z</text></g>' + PIP),
      games: [
        { id: 'word', why: 'Five letters, six tries, a new word daily.' },
        { id: 'hive', why: 'Seven letters, how many words can you find?' },
        { id: 'codewords', why: 'A crossword where each number is a letter.' },
        { id: 'wordhunt', why: 'Trace words across a letter grid.' },
        { id: 'letters', why: 'Words hide sums: crack the digits.' },
        { id: 'porch', why: 'Question cards that get people talking.' },
        { id: 'barmodels', why: 'Read a word story, draw it as bars.' },
        { id: 'nonogram', why: 'Clue by clue, a picture appears.' },
        { id: 'spotdiff', why: 'Look closely, like proofreading a page.' },
        { id: 'target', why: 'Numbers instead of letters, same buzz.' },
        { id: 'sudoku', why: 'A daily grid next to your daily word.' },
        { id: 'dotlanes', why: 'A quiet logic puzzle, no clues to read.' },
        { id: 'skyscrapers', why: 'Read the clues around the edge.' },
        { id: 'futoshiki', why: 'Clues written as < and > signs.' },
        { id: 'eights', why: 'A light card game between words.' }
      ] },
    { id: 'together', name: 'Play Together', blurb: 'Two or more on one phone.',
      icon: svg('<g transform="translate(46 38) scale(.8)"><ellipse cx="-6" cy="15" rx="4.4" ry="2.6" fill="#e8a65a"' + SW + '/><ellipse cx="6" cy="15" rx="4.4" ry="2.6" fill="#e8a65a"' + SW + '/>' +
        '<circle r="14" fill="#d6e6f5"' + SW + '/><circle cx="-5" cy="-3" r="1.9" fill="' + K + '"/><circle cx="5" cy="-3" r="1.9" fill="' + K + '"/><path d="M-2.6 2.5q2.6 2.4 5.2 0" fill="none" stroke="' + K + '" stroke-width="1.4" stroke-linecap="round"/></g>' +
        '<path d="M32 8c-3-4-9 0-3 5l3 3 3-3c6-5 0-9-3-5z" fill="#b3201e"/>' + PIP),
      games: [
        { id: 'porch', why: 'Talk cards for 2 to 8 people.' },
        { id: 'pipflip', why: 'Flip or stay, 2 to 4 players.' },
        { id: 'chess', why: 'Pass the phone and play a friend.' },
        { id: 'piprows', why: 'Everyone rolls, everyone writes.' },
        { id: 'seabattle', why: 'Hidden ships, pass the phone.' },
        { id: 'piphatchery', why: 'Draft dice with friends, one phone each.' },
        { id: 'pipatlas', why: 'Everyone draws a map from one card.' },
        { id: 'piprails', why: 'Race to draw the best rail lines.' },
        { id: 'stacktac', why: 'Quick cup battles, great for kids.' },
        { id: 'gin', why: 'Gin Rummy for two.' },
        { id: 'mancala', why: 'Sow seeds side by side.' },
        { id: 'animalchess', why: 'Lead an animal into the other den.' },
        { id: 'gomoku', why: 'Five in a row, face to face.' },
        { id: 'fivemoves', why: 'A short two-player card duel.' },
        { id: 'xiangqi', why: 'Chinese Chess for two.' }
      ] },
    { id: 'brain', name: 'Brain Training', blurb: 'Maths and sharp thinking, a bit a day.',
      icon: svg('<circle cx="48" cy="18" r="11" fill="#ffe08a"' + SW + '/><path d="M44 30h8M45 34h6" stroke="' + K + '" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M48 12v12M42 18h12" stroke="#b3201e" stroke-width="2.4" stroke-linecap="round"/>' + PIP),
      games: [
        { id: 'target', why: 'Mental maths: six numbers, one target.' },
        { id: 'hidden', why: 'Long division and multiplication, solved backwards.' },
        { id: 'letters', why: 'Letter sums train careful logic.' },
        { id: 'barmodels', why: 'Turn word problems into bar models.' },
        { id: 'anglehunt', why: 'Find angle x, step by step.' },
        { id: 'fractions', why: 'Cut and balance fraction pieces.' },
        { id: 'shapearea', why: 'Area and perimeter, shape by shape.' },
        { id: 'calcudoku', why: 'Sums and logic in one grid.' },
        { id: 'skyscrapers', why: 'See the grid from every edge.' },
        { id: 'futoshiki', why: 'Order and logic, no maths needed.' },
        { id: 'carpark', why: 'Plan moves ahead, like chess.' },
        { id: 'codewords', why: 'Letter patterns and good guesses.' },
        { id: 'rollbrick', why: 'Think in 3D, tip by tip.' },
        { id: 'dotlanes', why: 'Find the one path that fills it all.' },
        { id: 'chess', why: 'Train yourself to think moves ahead.' }
      ] }
  ];

  var D = { PROFILES: PROFILES };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.ExploreData = D;
})(typeof window !== 'undefined' ? window : globalThis);
