// Lantern Quay Derby — match constants, teams, formation and difficulty.
// The pitch is measured in metres: x runs goal to goal, y touchline to touchline.

export const PITCH = {
  halfLength: 52,
  halfWidth: 34,
  goalHalfWidth: 5.2,
  goalDepth: 3.2,
  boxDepth: 15,
  boxHalfWidth: 19,
  sixDepth: 6,
  sixHalfWidth: 10,
  centreRadius: 9.15,
  penaltySpot: 10.5,
};

export const VENUE = 'Lantern Quay';
export const MATCH_SECONDS = 180; // two 90-second halves, shown as 0' to 90'
export const HALF_SECONDS = MATCH_SECONDS / 2;

export const TEAMS = [
  {
    id: 0,
    name: 'Quay Lanterns',
    short: 'LAN',
    shirt: '#0e7c86',
    shirtDark: '#09555e',
    trim: '#ffd166',
    shorts: '#f4f1de',
    socks: '#0e7c86',
    keeper: '#ffd166',
    skin: ['#f2c29b', '#c98a5e', '#8a5a3b', '#f7d7b5', '#a96f47', '#e8b088', '#6f452c'],
    players: [
      ['GK', 1, 'Moss'],
      ['LB', 3, 'Pell'],
      ['RB', 2, 'Rook'],
      ['CM', 8, 'Sable'],
      ['CM', 6, 'Ivo'],
      ['LW', 11, 'Wren'],
      ['ST', 9, 'Harbor'],
    ],
  },
  {
    id: 1,
    name: 'Foghorn Rovers',
    short: 'FOG',
    shirt: '#c63d4e',
    shirtDark: '#8e2736',
    trim: '#ffffff',
    shorts: '#232946',
    socks: '#c63d4e',
    keeper: '#7bd88f',
    skin: ['#e8b088', '#8a5a3b', '#f2c29b', '#6f452c', '#f7d7b5', '#c98a5e', '#a96f47'],
    players: [
      ['GK', 1, 'Bram'],
      ['LB', 4, 'Tarn'],
      ['RB', 5, 'Voss'],
      ['CM', 7, 'Kite'],
      ['CM', 10, 'Marlowe'],
      ['RW', 17, 'Sorin'],
      ['ST', 19, 'Gull'],
    ],
  },
];

// Home spots for a team attacking +x, as fractions of the half-pitch.
// Formation 1-2-2-2: keeper, two backs, two midfielders, winger + striker.
export const FORMATION = [
  { role: 'GK', x: -0.94, y: 0.0 },
  { role: 'LB', x: -0.62, y: -0.52 },
  { role: 'RB', x: -0.62, y: 0.52 },
  { role: 'CM', x: -0.24, y: -0.34 },
  { role: 'CM', x: -0.24, y: 0.34 },
  { role: 'LW', x: 0.14, y: -0.62 },
  { role: 'ST', x: 0.3, y: 0.08 },
];

export const DIFFICULTIES = [
  { id: 'rookie', label: 'ROOKIE', aiSpeed: 0.82, aiReact: 0.55, aiShot: 0.7, pressers: 1, keeper: 0.72 },
  { id: 'pro', label: 'PRO', aiSpeed: 0.97, aiReact: 0.34, aiShot: 0.92, pressers: 2, keeper: 0.9 },
  { id: 'legend', label: 'LEGEND', aiSpeed: 1.1, aiReact: 0.2, aiShot: 1.12, pressers: 2, keeper: 1.08 },
];

export const COMMENTARY = {
  kickoff: ['Under the lanterns, we are under way at the quay!', 'The harbor crowd finds its voice — kickoff!'],
  goal: ['GOAL! The lanterns along the quay are swinging!', 'It nestles in the net — the harbor erupts!'],
  save: ['What a stop! The keeper reads it all the way.', 'Denied! Fingertips round the post.'],
  post: ['Off the woodwork! The whole quay gasps.', 'Clang! Inches from glory.'],
  tackle: ['Crunching challenge — ball won cleanly.', 'Timed to perfection, possession turns over.'],
  foul: ['The whistle goes — that one was late.', 'Free kick. The referee had no choice.'],
  corner: ['Corner kick — bodies pile into the box.', 'It is turned behind. Corner.'],
  throwIn: ['Throw-in on the touchline.', 'Out of play; the throw goes the other way.'],
  goalKick: ['Goal kick — a chance to breathe.', 'Wide of the post. Goal kick.'],
  shotWide: ['Dragged wide of the far post!', 'He leans back and skies it over the bar.'],
  pass: ['Neat triangle of passes through midfield.', 'Threaded between the lines — lovely weight.'],
  halfTime: ['Half-time under the harbor lights.', 'The teams swap ends for the second half.'],
  fullTime: ['Full-time! The lanterns glow over the quay.', 'There goes the final whistle.'],
};
