// Deterministic staged scenes for screenshots (?shot=cover|play|goal|fulltime).
// Each scene is the real match state, posed mid-action and frozen.

import { TEAMS } from './config.js';

function setPlayer(match, team, index, x, y, facing = 0) {
  const player = match.teamPlayers(team)[index];
  player.x = x;
  player.y = y;
  player.vx = 0;
  player.vy = 0;
  player.facing = facing;
  return player;
}

function setScoreboard(match, score, minute, stats) {
  match.score = score;
  match.elapsed = ((minute + 0.42) / 90) * 180; // clock reads e.g. 38:25, not a round minute
  match.half = minute >= 45 ? 2 : 1;
  match.stats[0] = { ...match.stats[0], ...stats[0] };
  match.stats[1] = { ...match.stats[1], ...stats[1] };
}

export function applyShot(match, particles, name) {
  match.startMatch(1);
  match.phase = 'play';
  particles.clear();
  const ui = { charge: 0, aim: null };

  if (name === 'cover') {
    // Lanterns break through: Harbor charging a shot, Wren free at the far post.
    match.attackDir = [1, -1];
    setScoreboard(match, [2, 1], 38, [
      { shots: 8, onTarget: 5, passes: 64, tackles: 9, fouls: 3, possession: 54 },
      { shots: 6, onTarget: 3, passes: 52, tackles: 11, fouls: 4, possession: 46 },
    ]);
    setPlayer(match, 0, 0, -48, 2, 0);
    setPlayer(match, 0, 1, -24, -16, 0.4);
    setPlayer(match, 0, 2, -20, 14, -0.3);
    setPlayer(match, 0, 3, 2, -12, 0.2);
    setPlayer(match, 0, 4, 8, 10, -0.2);
    const wren = setPlayer(match, 0, 5, 40, -17, 0.5);
    const harbor = setPlayer(match, 0, 6, 33, -3, 0.08);
    setPlayer(match, 1, 0, 48.5, -2.5, Math.PI);
    setPlayer(match, 1, 1, 38, 6, 2.6);
    setPlayer(match, 1, 2, 36, -11, 2.9);
    setPlayer(match, 1, 3, 18, 4, 3.0);
    setPlayer(match, 1, 4, 14, -14, 2.7);
    setPlayer(match, 1, 5, -2, 18, 3.1);
    setPlayer(match, 1, 6, -14, 2, 3.0);
    match.ball.owner = harbor;
    match.ball.lastTouchPlayer = harbor;
    match.placeBallAtOwner();
    match.activePlayer = harbor;
    harbor.stamina = 0.78;
    ui.charge = 0.68;
    ui.aim = { x: 52, y: 3.4 }; // far corner, away from Bram in goal
    void wren;
    match.commentary = [
      { minute: 36, text: 'Sable threads it between the lines — lovely weight.' },
      { minute: 38, text: 'Harbor drives at the box, Wren free at the far post!' },
    ];
    match.scorers = [
      { team: 0, name: 'Wren', minute: 14 },
      { team: 1, name: 'Gull', minute: 27 },
      { team: 0, name: 'Harbor', minute: 33 },
    ];
  } else if (name === 'play') {
    // Second half pressing battle in midfield, Foghorns on the ball.
    match.attackDir = [-1, 1];
    setScoreboard(match, [1, 1], 57, [
      { shots: 6, onTarget: 3, passes: 88, tackles: 14, fouls: 5, possession: 47 },
      { shots: 7, onTarget: 4, passes: 95, tackles: 12, fouls: 6, possession: 53 },
    ]);
    setPlayer(match, 0, 0, 48, -1, Math.PI);
    setPlayer(match, 0, 1, 30, -15, 2.8);
    setPlayer(match, 0, 2, 28, 16, -2.8);
    const sable = setPlayer(match, 0, 3, 3.5, -4.5, -0.5);
    setPlayer(match, 0, 4, 12, 9, 3.0);
    setPlayer(match, 0, 5, -16, -19, 3.1);
    setPlayer(match, 0, 6, -24, 3, Math.PI);
    setPlayer(match, 1, 0, -48, 1, 0);
    setPlayer(match, 1, 1, -30, 15, 0.3);
    setPlayer(match, 1, 2, -28, -16, -0.3);
    const marlowe = setPlayer(match, 1, 4, -1, -1.5, 0.25);
    setPlayer(match, 1, 3, -12, 11, 0.1);
    setPlayer(match, 1, 5, 16, 19, 0.4);
    setPlayer(match, 1, 6, 22, -6, 0.1);
    match.ball.owner = marlowe;
    match.ball.lastTouchPlayer = marlowe;
    match.placeBallAtOwner();
    match.activePlayer = sable;
    sable.stamina = 0.62;
    match.commentary = [
      { minute: 55, text: 'Crunching challenge — ball won cleanly in midfield.' },
      { minute: 57, text: 'Marlowe turns away from Sable; the press is on!' },
    ];
    match.scorers = [
      { team: 1, name: 'Gull', minute: 21 },
      { team: 0, name: 'Harbor', minute: 44 },
    ];
  } else if (name === 'goal') {
    // Late winner: celebration, confetti and the scorer banner.
    match.attackDir = [-1, 1];
    setScoreboard(match, [3, 2], 84, [
      { shots: 13, onTarget: 8, passes: 141, tackles: 19, fouls: 7, possession: 51 },
      { shots: 11, onTarget: 6, passes: 136, tackles: 21, fouls: 8, possession: 49 },
    ]);
    setPlayer(match, 0, 0, 48, 0, Math.PI);
    setPlayer(match, 0, 1, 26, -14, 2.9);
    setPlayer(match, 0, 2, 24, 15, -2.9);
    setPlayer(match, 0, 3, -6, -10, 3.0);
    setPlayer(match, 0, 4, -12, 8, -3.0);
    const wren = setPlayer(match, 0, 5, -38, -9, 2.6);
    const harbor = setPlayer(match, 0, 6, -43, 4, 2.8);
    setPlayer(match, 1, 0, -49, 3, 0.4);
    setPlayer(match, 1, 1, -34, 12, 0.2);
    setPlayer(match, 1, 2, -33, -13, -0.2);
    setPlayer(match, 1, 3, -16, 3, 0.1);
    setPlayer(match, 1, 4, -4, -16, 0);
    setPlayer(match, 1, 5, 10, 17, 0.2);
    setPlayer(match, 1, 6, 6, -3, 0.1);
    for (const p of match.teamPlayers(0)) p.celebrate = 2.4;
    match.ball.owner = null;
    match.ball.x = -53.4;
    match.ball.y = 2.6;
    match.ball.z = 0.4;
    match.ball.lastTouchPlayer = harbor;
    match.activePlayer = harbor;
    match.phase = 'goal';
    match.phaseTimer = 2.6;
    match.banner = 'GOAL!';
    match.bannerSub = `Harbor scores for ${TEAMS[0].name} — 3-2`;
    match.commentary = [
      { minute: 82, text: 'Off the woodwork! The whole quay gasps.' },
      { minute: 84, text: 'Harbor scores! LAN 3-2 FOG — the lanterns are swinging!' },
    ];
    match.scorers = [
      { team: 0, name: 'Wren', minute: 14 },
      { team: 1, name: 'Gull', minute: 27 },
      { team: 0, name: 'Harbor', minute: 33 },
      { team: 1, name: 'Sorin', minute: 63 },
      { team: 0, name: 'Harbor', minute: 84 },
    ];
    particles.goalConfetti(-46, 0, ['#ffd166', '#0e7c86', '#ffffff', '#ff8c69', '#7bd0d8']);
    particles.update(0.55);
    void wren;
  } else if (name === 'fulltime') {
    match.attackDir = [-1, 1];
    setScoreboard(match, [3, 2], 90, [
      { shots: 14, onTarget: 8, passes: 152, tackles: 21, fouls: 8, possession: 51 },
      { shots: 12, onTarget: 6, passes: 147, tackles: 23, fouls: 9, possession: 49 },
    ]);
    match.elapsed = 180;
    match.phase = 'fulltime';
    match.banner = 'FULL-TIME';
    match.bannerSub = match.resultText();
    match.ball.owner = null;
    match.ball.x = 4;
    match.ball.y = 6;
    match.commentary = [
      { minute: 89, text: 'Bram throws a hand at it — saved at the death!' },
      { minute: 90, text: 'Full-time! The lanterns glow over the quay.' },
    ];
    match.scorers = [
      { team: 0, name: 'Wren', minute: 14 },
      { team: 1, name: 'Gull', minute: 27 },
      { team: 0, name: 'Harbor', minute: 33 },
      { team: 1, name: 'Sorin', minute: 63 },
      { team: 0, name: 'Harbor', minute: 84 },
    ];
    particles.goalConfetti(0, 0, ['#ffd166', '#0e7c86', '#ffffff', '#ff8c69']);
    particles.update(0.4);
  }
  return ui;
}
