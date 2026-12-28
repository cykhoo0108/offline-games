// Pip Porch Wild cards: data only, our own words. A Wild is a small act, not a question.
// { id, name, text, kind }. kind tells porch.js what the next card gets:
//   'both' (the asker answers the next card too), 'swap' (someone else answers the next card), 'quiet' (a 30 s timer
//   on the card), 'plain' (nothing more). Never reorder: the id is saved.
(function (root) {
  'use strict';
  var W = [
    { id: 'swap', name: 'Swap', kind: 'swap', text: 'Pick anyone. They answer the next card instead of you.' },
    { id: 'ask', name: 'Your turn to ask', kind: 'plain', text: 'Make up your own question for anyone here. Keep it kind.' },
    { id: 'both', name: 'Both answer', kind: 'both', text: 'You and the one who asked both answer the next card.' },
    { id: 'quiet', name: 'Quiet minute', kind: 'quiet', text: 'Phone down. Look at each other for 30 seconds. No talking. Smiles are fine.' },
    { id: 'thanks', name: 'Thank you', kind: 'plain', text: 'Say one thing you want to thank the one who asked for.' },
    { id: 'double', name: 'Double back', kind: 'plain', text: 'Ask one more question about the last answer you heard.' },
    { id: 'three', name: 'Three kind words', kind: 'plain', text: 'Say three kind words about the one who asked. Just three.' },
    { id: 'same', name: 'Same here', kind: 'plain', text: 'Find one thing you both like that you have not said yet. Talk until you find it.' },
    { id: 'pocket', name: 'Pocket story', kind: 'plain', text: 'Show one small thing you have on you, and tell its story.' }
  ];
  var QUIET_S = 30;
  var PorchW = { W: W, QUIET_S: QUIET_S };
  if (typeof module !== 'undefined' && module.exports) module.exports = PorchW;
  else root.PorchW = PorchW;
})(typeof window !== 'undefined' ? window : globalThis);
