// Team AI: role homes that shift with the ball, pressing, marking runs,
// a keeper who tracks and dives, and carriers who pass, dribble or shoot.

import { PITCH } from './config.js';
import { clamp, dist, normalize } from './random.js';

export function homeSpot(player, match) {
  const dir = match.attackDir[player.team];
  const shift = clamp(match.ball.x * dir * 0.34, -17, 17); // team slides toward the ball
  const squeeze = clamp(match.ball.y * 0.22, -7, 7);
  return {
    x: player.homeX * dir + shift * dir,
    y: player.homeY + squeeze,
  };
}

function moveToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.35) {
    player.vx *= 0.8;
    player.vy *= 0.8;
    return d;
  }
  const desired = Math.min(speed, d * 2.6);
  const dir = normalize(dx, dy);
  const accel = player.role === 'GK' ? 26 : 34;
  player.vx += clamp(dir.x * desired - player.vx, -accel * dt, accel * dt);
  player.vy += clamp(dir.y * desired - player.vy, -accel * dt, accel * dt);
  player.facing = Math.atan2(dir.y, dir.x);
  return d;
}

export function playerSpeed(player, sprinting, difficultyScale = 1) {
  const base = player.role === 'GK' ? 10.5 : 12.4;
  const staminaFactor = 0.72 + 0.28 * player.stamina;
  return base * (sprinting ? 1.34 : 1) * staminaFactor * difficultyScale;
}

// Decide where an off-ball AI player runs this tick.
export function aiOffBall(player, match, dt) {
  const ball = match.ball;
  const myTeamHasBall = ball.owner && ball.owner.team === player.team;
  const loose = !ball.owner;
  const difficulty = match.difficulty;
  const scale = player.team === 1 ? difficulty.aiSpeed : 0.99;

  if (player.role === 'GK') {
    const dir = match.attackDir[player.team];
    const goalX = -dir * PITCH.halfLength;
    const threat = clamp(1 - Math.abs(ball.x - goalX) / 46, 0, 1);
    const tx = goalX + dir * (2.2 + threat * 4.6);
    const ty = clamp(ball.y * (0.32 + threat * 0.5), -PITCH.goalHalfWidth - 1.5, PITCH.goalHalfWidth + 1.5);
    moveToward(player, tx, ty, playerSpeed(player, threat > 0.72, scale), dt);
    player.facing = Math.atan2(ball.y - player.y, ball.x - player.x);
    return;
  }

  const home = homeSpot(player, match);
  let tx = home.x;
  let ty = home.y;
  let sprint = false;

  if (loose) {
    // The two closest outfielders chase a loose ball; the rest hold shape.
    const chasers = match.closestOutfielders(player.team, 2);
    if (chasers.includes(player) && ballSpeedLoose(ball) < 26) {
      tx = ball.x + ball.vx * 0.22;
      ty = ball.y + ball.vy * 0.22;
      sprint = true;
    }
  } else if (myTeamHasBall) {
    // Offer width and a forward run so passes have somewhere to go.
    const dir = match.attackDir[player.team];
    tx = home.x + dir * 7;
    ty = home.y * 1.18;
    if (player.role === 'ST' || player.role === 'LW' || player.role === 'RW') {
      tx = clamp(ball.x + dir * 20, -PITCH.halfLength + 4, PITCH.halfLength - 4);
      ty = home.y * 0.8;
    }
  } else {
    // Defending: nearest pressers hunt the carrier, others goal-side.
    const pressers = match.closestOutfielders(player.team, player.team === 1 ? difficulty.pressers : 2);
    if (pressers.includes(player)) {
      const carrier = ball.owner;
      tx = carrier.x + carrier.vx * 0.18;
      ty = carrier.y + carrier.vy * 0.18;
      sprint = dist(player.x, player.y, carrier.x, carrier.y) > 7;
      if (dist(player.x, player.y, carrier.x, carrier.y) < 2.3) {
        match.tryAiTackle(player);
      }
    } else {
      const dir = match.attackDir[player.team];
      tx = home.x - dir * 3.5;
      ty = home.y * 0.82 + ball.y * 0.18;
    }
  }
  moveToward(player, tx, ty, playerSpeed(player, sprint, scale), dt);
}

function ballSpeedLoose(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// An AI carrier: dribble into space, pass under pressure, shoot in range.
export function aiCarrier(player, match, dt) {
  const dir = match.attackDir[player.team];
  const goalX = dir * PITCH.halfLength;
  const difficulty = match.difficulty;
  const scale = player.team === 1 ? difficulty.aiSpeed : 0.99;
  player.decisionTimer -= dt;

  const nearestFoe = match.closestOpponent(player);
  const pressure = nearestFoe ? dist(player.x, player.y, nearestFoe.x, nearestFoe.y) : 99;
  const distToGoal = dist(player.x, player.y, goalX, 0);

  if (player.decisionTimer <= 0) {
    player.decisionTimer = (player.team === 1 ? difficulty.aiReact : 0.34) * match.random.range(0.8, 1.5);
    if (player.role === 'GK') {
      // Keepers distribute quickly instead of dribbling into trouble.
      match.aiPass(player);
      return;
    }
    const shootRange = player.team === 1 ? 30 : 28;
    if (distToGoal < shootRange && Math.abs(player.y) < 24 && match.random.chance(0.72)) {
      match.aiShoot(player);
      return;
    }
    if (pressure < 6.5 && match.random.chance(0.78)) {
      match.aiPass(player);
      return;
    }
    if (match.random.chance(0.22)) {
      match.aiPass(player);
      return;
    }
  }

  // Dribble: veer away from the nearest defender, toward goal.
  let tx = goalX;
  let ty = clamp(player.y * 0.55, -16, 16);
  if (nearestFoe && pressure < 9) {
    ty += (player.y < nearestFoe.y ? -1 : 1) * 11;
    tx = player.x + dir * 16;
  }
  const sprint = pressure > 8 && player.stamina > 0.25;
  moveToward(player, tx, ty, playerSpeed(player, sprint, scale) * 0.94, dt);
  player.sprinting = sprint;
}
