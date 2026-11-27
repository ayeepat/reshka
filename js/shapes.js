// Pixel drawings for the hero's cube sculpture and the little story it plays.
// X = paper, G = green, D = graphite, . = empty.

const QUESTION = [
  '..XXXX..',
  '.XXXXXX.',
  'XXX..XXX',
  'XX....XX',
  '.....XXX',
  '....XXX.',
  '...XXX..',
  '...XX...',
  '........',
  '...XX...',
  '...XX...',
];
const CHECK = [
  '..........GG',
  '.........GGG',
  '........GGG.',
  'GG.....GGG..',
  'GGG...GGG...',
  '.GGG.GGG....',
  '..GGGGG.....',
  '...GGG......',
  '....G.......',
];

// the home hero: a question, the solve, a green tick, the next question
export const HERO = {
  shapes: [QUESTION, CHECK], push: true, shadows: true, fill: .74,
  steps: [
    {name: 'back', to: 0, dur: 1.1, hold: 0},
    {name: 'question', to: 0, hold: 3.2},
    {name: 'thinking', to: 0, hold: 1.2, shake: true},
    {name: 'answer', to: 1, dur: 1.3, hold: 2.8},
  ],
};
