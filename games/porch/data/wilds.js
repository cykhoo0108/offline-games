// Pip Porch Wild cards: data only, our own words. A Wild is a small act, not a question.
// { id, name, text, kind, style?, group? }. kind tells porch.js what the next card gets:
//   'both' (the asker answers the next card too), 'swap' (someone else answers the next card), 'first' (Group: the
//   reader answers the next card first), 'quiet' (a 30 s timer on the card), 'plain' (nothing more).
//   style: only dealt in that play style ('pairs' or 'group'); none: both. group: the text in Group style, when the
//   Pairs text names 'the one who asked'. Never reorder: the id is saved.
(function (root) {
  'use strict';
  var W = [
    { id: 'swap', name: 'Swap', kind: 'swap', style: 'pairs', text: 'Pick anyone. They answer the next card instead of you.' },
    { id: 'ask', name: 'Your turn to ask', kind: 'plain', text: 'Make up your own question for anyone here. Keep it kind.' },
    { id: 'both', name: 'Both answer', kind: 'both', style: 'pairs', text: 'You and the one who asked both answer the next card.' },
    { id: 'quiet', name: 'Quiet minute', kind: 'quiet', text: 'Phone down. Look at each other for 30 seconds. No talking. Smiles are fine.' },
    { id: 'thanks', name: 'Thank you', kind: 'plain', text: 'Say one thing you want to thank the one who asked for.',
      group: 'Say one thing you want to thank the one on your left for. Then they do the same, round the table.' },
    { id: 'double', name: 'Double back', kind: 'plain', text: 'Ask one more question about the last answer you heard.' },
    { id: 'three', name: 'Three kind words', kind: 'plain', text: 'Say three kind words about the one who asked. Just three.',
      group: 'Everyone says three kind words about the one who reads this card. Just three each.' },
    { id: 'same', name: 'Same here', kind: 'plain', text: 'Find one thing you both like that you have not said yet. Talk until you find it.',
      group: 'Find one thing you all like that nobody has said yet. Talk until you find it.' },
    { id: 'pocket', name: 'Pocket story', kind: 'plain', text: 'Show one small thing you have on you, and tell its story.' },
    { id: 'first', name: 'You go first', kind: 'first', style: 'group', text: 'You read the next card, and you answer it first. Then round the table.' },
    { id: 'word', name: 'One word round', kind: 'plain', style: 'group', text: 'Round the table: everyone says one word for how they feel right now.' },
    { id: 'left', name: 'Look left', kind: 'plain', style: 'group', text: 'Tell the one on your left something you noticed about them today. Then they tell theirs.' }
  ];
  var QUIET_S = 30;
  var PorchW = { W: W, QUIET_S: QUIET_S };
  if (typeof module !== 'undefined' && module.exports) module.exports = PorchW;
  else root.PorchW = PorchW;
})(typeof window !== 'undefined' ? window : globalThis);
