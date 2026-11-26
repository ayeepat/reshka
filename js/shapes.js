// Pixel drawings for the cube sculptures and the little stories they play.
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
const EYE_OPEN = [
  '....XXXXX....',
  '..XX.....XX..',
  '.X...GGG...X.',
  'X...GGDGG...X',
  'X...GGGGG...X',
  '.X...GGG...X.',
  '..XX.....XX..',
  '....XXXXX....',
];
const EYE_SHUT = [
  '.............',
  '.............',
  '.............',
  'X...........X',
  '.XX.......XX.',
  '...XXXXXXX...',
  '..X..X.X..X..',
  '.............',
];
const BOX = [
  'XXXXXXXXX',
  'X.......X',
  'X.......X',
  'X.......X',
  'X.......X',
  'X.......X',
  'X.......X',
  'X.......X',
  'XXXXXXXXX',
];
const BOX_TICKED = [
  'XXXXXXXXX',
  'X.......X',
  'X.....GGX',
  'X....GG.X',
  'XG..GG..X',
  'XGGGG...X',
  'X.GG....X',
  'X.......X',
  'XXXXXXXXX',
];
const ROOT = [
  '.....XXXXX',
  '.....X....',
  '.....X....',
  'X....X....',
  '.X...X....',
  '..X..X....',
  '...X.X....',
  '....XX....',
  '.....X....',
];
const PI = [
  'XXXXXXXXX',
  'XXXXXXXXX',
  '..X...X..',
  '..X...X..',
  '..X...X..',
  '..X...X..',
  '.XX...X..',
  'XX....XX.',
];
const SIGMA = [
  'XXXXXXXX',
  'XX......',
  '.XX.....',
  '..XX....',
  '...XX...',
  '..XX....',
  '.XX.....',
  'XX......',
  'XXXXXXXX',
];
const TWO = [
  '.XXXXX.',
  'XX...XX',
  '.....XX',
  '....XX.',
  '...XX..',
  '..XX...',
  '.XX....',
  'XX.....',
  'XXXXXXX',
];
const TWO_TICKS = [
  '.....G.......G',
  '....GG......GG',
  'G..GG...G..GG.',
  'GGGG....GGGG..',
  '.GG......GG...',
];
const PUZZLE = [
  '...XX.....',
  '...XX.....',
  'XXXXXXXX..',
  'XXXXXXXX..',
  'XXXXXXXXXX',
  'XXXXXXXXXX',
  'XXXXXXXX..',
  'XXXXXXXX..',
  'XXXXXXXX..',
  'XXXXXXXX..',
];
const RUBLE = [
  '.XXXXXX..',
  '.XX...XX.',
  '.XX...XX.',
  '.XX...XX.',
  'XXXXXXX..',
  '.XX......',
  'XXXXXX...',
  '.XX......',
  '.XX......',
  '.XX......',
];
const BUBBLE_DOTS = [
  '.XXXXXXXXXX.',
  'X..........X',
  'X..........X',
  'X.GG.GG.GG.X',
  'X..........X',
  'X..........X',
  '.XXXXXXXXXX.',
  '..XX........',
  '..X.........',
];
const BUBBLE_TICK = [
  '.XXXXXXXXXX.',
  'X.......G..X',
  'X......GG..X',
  'X.G...GG...X',
  'X.GG.GG....X',
  'X..GGG.....X',
  '.XXXXXXXXXX.',
  '..XX........',
  '..X.........',
];

// signal bars: 1 to 4 bars, the full set turns green
function bars(n) {
  const heights = [2, 4, 6, 9], rows = [];
  for (let y = 0; y < 9; y++) {
    let r = '';
    for (let b = 0; b < 4; b++) {
      const on = b < n && y >= 9 - heights[b];
      r += (on ? (n === 4 ? 'GG' : 'XX') : '..') + (b < 3 ? '.' : '');
    }
    rows.push(r);
  }
  return rows;
}

// a ring with a gap and an arrowhead: "update"
function refresh() {
  const N = 12, c = 5.5, rows = [];
  for (let y = 0; y < N; y++) {
    let r = '';
    for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c, d = Math.hypot(dx, dy), a = Math.atan2(-dy, dx) * 180 / Math.PI;
      const ring = d > 3.7 && d < 5.9 && !(a > 20 && a < 75);
      const head = y >= 0 && y <= 4 && x >= 8 && x <= 11 && (x - 8) + (4 - y) <= 4 && (x - 8) >= (4 - y) - 1;
      r += ring || head ? (head ? 'G' : 'X') : '.';
    }
    rows.push(r);
  }
  return rows;
}

export const GLYPHS = {
  // home hero: a question, the solve, a green tick, the next question
  hero: {
    shapes: [QUESTION, CHECK], push: true, shadows: true, fill: .74,
    steps: [
      {name: 'back', to: 0, dur: 1.1, hold: 0},
      {name: 'question', to: 0, hold: 3.2},
      {name: 'thinking', to: 0, hold: 1.2, shake: true},
      {name: 'answer', to: 1, dur: 1.3, hold: 2.8},
    ],
  },
  fields: {shapes: [BOX, BOX_TICKED], steps: [{to: 0, hold: 1.4}, {to: 1, dur: .9, hold: 2.4}, {to: 0, dur: .8, hold: 0}]},
  formula: {shapes: [ROOT, PI, SIGMA], steps: [{to: 0, hold: 1.6}, {to: 1, dur: 1, hold: 1.6}, {to: 2, dur: 1, hold: 1.6}, {to: 0, dur: 1, hold: 0}]},
  eye: {shapes: [EYE_OPEN, EYE_SHUT], steps: [{to: 0, hold: 2.4}, {to: 1, dur: .35, hold: .12}, {to: 0, dur: .35, hold: 0}]},
  duo: {shapes: [TWO, TWO_TICKS], steps: [{to: 0, hold: 1.6}, {to: 1, dur: 1.1, hold: 2.4}, {to: 0, dur: 1, hold: 0}]},
  signal: {shapes: [bars(1), bars(2), bars(3), bars(4)], steps: [{to: 0, hold: .7}, {to: 1, dur: .5, hold: .4}, {to: 2, dur: .5, hold: .4}, {to: 3, dur: .6, hold: 2.2}, {to: 0, dur: .7, hold: 0}]},
  refresh: {shapes: [refresh()], spin: 'z', steps: [{to: 0, hold: Infinity}]},
  puzzle: {shapes: [PUZZLE, CHECK], steps: [{to: 0, hold: 2}, {to: 1, dur: 1.1, hold: 2.2}, {to: 0, dur: 1.1, hold: 0}]},
  ruble: {shapes: [RUBLE], spin: 'y', steps: [{to: 0, hold: Infinity}]},
  bubble: {shapes: [BUBBLE_DOTS, BUBBLE_TICK], steps: [{to: 0, hold: 1.8}, {to: 1, dur: 1, hold: 2.4}, {to: 0, dur: .9, hold: 0}]},
};
