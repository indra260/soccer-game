// Ball physics: rolling friction, shots that rise and dip, post bounces,
// goal detection and out-of-bounds classification for restarts.

import { PITCH } from './config.js';
import { clamp } from './random.js';

export const BALL_RADIUS = 0.55;
const ROLL_FRICTION = 0.62; // velocity kept per second while rolling
const AIR_DRAG = 0.9;
const GRAVITY = 22;

export function makeBall() {
  return {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, // player dribbling the ball, or null when loose
    lastTouchTeam: 0,
    lastTouchPlayer: null,
    spin: 0,
    trail: [],
  };
}

export function kickBall(ball, dirX, dirY, power, loft = 0) {
  ball.vx = dirX * power;
  ball.vy = dirY * power;
  ball.vz = loft;
  ball.owner = null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

// Advance a loose ball. Returns an event string when something notable
// happens: 'goal0' / 'goal1' (team that scored), 'post', 'out-side',
// 'out-end', or null. The match layer decides the restart.
export function stepBall(ball, dt) {
  if (ball.owner) {
    ball.trail.length = 0;
    return null;
  }
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  const airborne = ball.z > 0.02 || ball.vz > 0;
  const drag = Math.pow(airborne ? AIR_DRAG : ROLL_FRICTION, dt);
  ball.vx *= drag;
  ball.vy *= drag;
  if (airborne) {
    ball.vz -= GRAVITY * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 3.2 ? -ball.vz * 0.42 : 0; // one honest bounce
      ball.vx *= 0.86;
      ball.vy *= 0.86;
    }
  }
  const prevX = ball.x;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.spin += ballSpeed(ball) * dt * 1.4;

  // Goalposts: four circles the ball can clang off.
  for (const side of [-1, 1]) {
    for (const postY of [-PITCH.goalHalfWidth, PITCH.goalHalfWidth]) {
      const px = side * PITCH.halfLength;
      const dx = ball.x - px;
      const dy = ball.y - postY;
      const d = Math.hypot(dx, dy);
      const minD = BALL_RADIUS + 0.28;
      if (d < minD && d > 0.0001 && ball.z < 3.4) {
        const nx = dx / d;
        const ny = dy / d;
        ball.x = px + nx * minD;
        ball.y = postY + ny * minD;
        const dot = ball.vx * nx + ball.vy * ny;
        if (dot < 0) {
          ball.vx -= 1.72 * dot * nx;
          ball.vy -= 1.72 * dot * ny;
          return 'post';
        }
      }
    }
  }

  // Crossing a goal line: goal, or out for a corner / goal kick.
  for (const side of [-1, 1]) {
    const lineX = side * PITCH.halfLength;
    const crossed = side > 0 ? prevX <= lineX && ball.x > lineX : prevX >= lineX && ball.x < lineX;
    if (crossed) {
      if (Math.abs(ball.y) < PITCH.goalHalfWidth && ball.z < 3.4) {
        return side > 0 ? 'goal-right' : 'goal-left';
      }
      if (Math.abs(ball.y) >= PITCH.goalHalfWidth) return 'out-end';
    }
  }
  if (Math.abs(ball.y) > PITCH.halfWidth + BALL_RADIUS) return 'out-side';
  // Safety net so a ball can never wander into the harbor.
  ball.x = clamp(ball.x, -PITCH.halfLength - 14, PITCH.halfLength + 14);
  ball.y = clamp(ball.y, -PITCH.halfWidth - 12, PITCH.halfWidth + 12);
  return null;
}

// Keep players from stacking: soft pairwise separation.
export function separatePlayers(players, dt) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const minD = 1.55;
      if (d < minD && d > 0.0001) {
        const push = ((minD - d) / d) * 0.5 * Math.min(1, dt * 14);
        a.x -= dx * push;
        a.y -= dy * push;
        b.x += dx * push;
        b.y += dy * push;
      }
    }
  }
}

// Where a rolling ball will roughly stop — used to judge through balls.
export function predictBallStop(ball) {
  const speed = ballSpeed(ball);
  if (speed < 0.1) return { x: ball.x, y: ball.y };
  const travel = speed / (1 - ROLL_FRICTION) * 0.42;
  return { x: ball.x + (ball.vx / speed) * travel, y: ball.y + (ball.vy / speed) * travel };
}

export function clampToPitch(player, margin = 1.2) {
  player.x = clamp(player.x, -PITCH.halfLength - 2.5, PITCH.halfLength + 2.5);
  player.y = clamp(player.y, -PITCH.halfWidth - margin, PITCH.halfWidth + margin);
}
