// Rendering: a floodlit harbor pitch at night — crowd, lantern strings,
// advertising boards, marked grass, readable kits and a broadcast HUD.

import { DIFFICULTIES, PITCH, TEAMS } from './config.js';
import { clamp, makeRandom } from './random.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const PITCH_RECT = { x: 54, y: 104, w: 1172, h: 512 };
const WORLD = { x: 56.5, y: 38.5 };

export function toScreen(x, y) {
  return {
    x: PITCH_RECT.x + ((x + WORLD.x) / (WORLD.x * 2)) * PITCH_RECT.w,
    y: PITCH_RECT.y + ((y + WORLD.y) / (WORLD.y * 2)) * PITCH_RECT.h,
  };
}

export function screenToWorld(px, py) {
  return {
    x: ((px - PITCH_RECT.x) / PITCH_RECT.w) * WORLD.x * 2 - WORLD.x,
    y: ((py - PITCH_RECT.y) / PITCH_RECT.h) * WORLD.y * 2 - WORLD.y,
  };
}

const crowdRandom = makeRandom(20261207);
const CROWD = Array.from({ length: 900 }, () => ({
  x: crowdRandom.range(8, VIEW_W - 8),
  y: crowdRandom.range(62, 94),
  color: crowdRandom.pick(['#ffd166', '#f4f1de', '#7bd0d8', '#e88ca0', '#a8c8ec', '#f2a65a', '#c9e4c5']),
  size: crowdRandom.range(2.2, 4.2),
  bob: crowdRandom.range(0, Math.PI * 2),
}));
const LANTERNS = Array.from({ length: 26 }, (_, i) => ({
  x: 30 + i * 48.5,
  sag: Math.sin((i / 25) * Math.PI) * 10,
  color: ['#ffb35c', '#ffd166', '#ff8c69', '#ffe8a3'][i % 4],
}));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(6,24,38,0.88)', stroke = 'rgba(255,209,102,0.55)') {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = '#ffffff', align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function drawGame(ctx, match, ui) {
  drawHarborBackdrop(ctx, ui.time);
  drawPitch(ctx);
  drawGoals(ctx);
  drawAimGuide(ctx, match, ui);
  drawBallTrail(ctx, match);
  const sorted = match.players.slice().sort((a, b) => a.y - b.y);
  for (const player of sorted) drawPlayer(ctx, match, player, ui);
  drawBall(ctx, match);
  ui.particles.draw(ctx, toScreen);
  drawTopBar(ctx, match, ui);
  drawBottomBar(ctx, match, ui);
  if (match.phase === 'title') drawTitle(ctx, match, ui);
  if (match.phase === 'goal' || match.phase === 'restart' || match.phase === 'halftime') drawBanner(ctx, match);
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
  if (match.paused && match.phase === 'play') drawPause(ctx);
}

function drawHarborBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#071a2c');
  sky.addColorStop(0.55, '#0a2a3a');
  sky.addColorStop(1, '#06202b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Distant masts and rooftops behind the far stand.
  ctx.fillStyle = 'rgba(10,38,56,0.9)';
  for (let i = 0; i < 14; i++) {
    const x = i * 96 + 12;
    ctx.fillRect(x, 34 + (i % 3) * 7, 58, 30);
    ctx.beginPath();
    ctx.moveTo(x + 8, 36 + (i % 3) * 7);
    ctx.lineTo(x + 29, 18 + (i % 3) * 7);
    ctx.lineTo(x + 50, 36 + (i % 3) * 7);
    ctx.closePath();
    ctx.fill();
  }
  // Crowd stand with a gentle bounce.
  ctx.fillStyle = '#12344a';
  ctx.fillRect(0, 58, VIEW_W, 42);
  for (const fan of CROWD) {
    const bounce = Math.sin(time * 3.2 + fan.bob) * 1.1;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y + bounce, fan.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lantern string over the stand.
  ctx.strokeStyle = 'rgba(255,220,150,0.5)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  LANTERNS.forEach((lantern, i) => {
    const y = 54 + lantern.sag;
    if (i === 0) ctx.moveTo(lantern.x, y);
    else ctx.lineTo(lantern.x, y);
  });
  ctx.stroke();
  for (const lantern of LANTERNS) {
    const y = 54 + lantern.sag;
    const glow = ctx.createRadialGradient(lantern.x, y + 7, 1, lantern.x, y + 7, 17);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lantern.x, y + 7, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lantern.color;
    roundRect(ctx, lantern.x - 5, y + 1, 10, 13, 5);
    ctx.fill();
  }
}

function drawPitch(ctx) {
  const { x, y, w, h } = PITCH_RECT;
  // Apron and mowing stripes.
  ctx.fillStyle = '#1d6b38';
  ctx.fillRect(x - 14, y - 8, w + 28, h + 16);
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? '#2e8b4a' : '#35a355';
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  const light = ctx.createRadialGradient(640, 350, 120, 640, 350, 760);
  light.addColorStop(0, 'rgba(255,246,200,0.16)');
  light.addColorStop(1, 'rgba(0,20,10,0.22)');
  ctx.fillStyle = light;
  ctx.fillRect(x, y, w, h);

  const tl = toScreen(-PITCH.halfLength, -PITCH.halfWidth);
  const br = toScreen(PITCH.halfLength, PITCH.halfWidth);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
  // Halfway line and centre circle.
  const centre = toScreen(0, 0);
  ctx.beginPath();
  ctx.moveTo(centre.x, tl.y);
  ctx.lineTo(centre.x, br.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(centre.x, centre.y, PITCH.centreRadius * 10.37, PITCH.centreRadius * 6.65, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, 4, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'LANTERN QUAY', centre.x, centre.y + 86, 17, 'rgba(255,255,255,0.34)', 'center', 800);

  for (const side of [-1, 1]) {
    drawBox(ctx, side, PITCH.boxDepth, PITCH.boxHalfWidth);
    drawBox(ctx, side, PITCH.sixDepth, PITCH.sixHalfWidth);
    const spot = toScreen(side * (PITCH.halfLength - PITCH.penaltySpot), 0);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.ellipse(spot.x, spot.y, 9.15 * 10.37, 9.15 * 6.65, 0,
      side < 0 ? -0.93 : Math.PI - 0.93, side < 0 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
    for (const cornerY of [-PITCH.halfWidth, PITCH.halfWidth]) {
      const corner = toScreen(side * PITCH.halfLength, cornerY);
      ctx.beginPath();
      ctx.ellipse(corner.x, corner.y, 11, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Corner flag.
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(corner.x, corner.y);
      ctx.lineTo(corner.x, corner.y - 17);
      ctx.stroke();
      ctx.fillStyle = side < 0 ? '#0e7c86' : '#c63d4e';
      ctx.beginPath();
      ctx.moveTo(corner.x, corner.y - 17);
      ctx.lineTo(corner.x + (side < 0 ? 13 : -13), corner.y - 12);
      ctx.lineTo(corner.x, corner.y - 7);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 3;
    }
  }
  drawBoards(ctx);
}

function drawBox(ctx, side, depth, halfWidth) {
  const inner = toScreen(side * (PITCH.halfLength - depth), -halfWidth);
  const outer = toScreen(side * PITCH.halfLength, halfWidth);
  ctx.strokeRect(Math.min(inner.x, outer.x), inner.y, Math.abs(outer.x - inner.x), outer.y - inner.y);
}

function drawBoards(ctx) {
  const boards = [
    ['QUAY LANTERNS', '#0e7c86'], ['HARBOR TEA', '#f4f1de'], ['FOGHORN ROVERS', '#c63d4e'],
    ['LANTERN FESTIVAL', '#ffd166'], ['TIDE & TIMBER', '#12344a'], ['NIGHT MARKET', '#f4f1de'],
  ];
  boards.forEach(([label, color], i) => {
    const x = 70 + i * 193;
    ctx.fillStyle = color;
    roundRect(ctx, x, 622, 182, 24, 4);
    ctx.fill();
    text(ctx, label, x + 91, 635, 14, color === '#f4f1de' || color === '#ffd166' ? '#17324a' : '#ffffff', 'center', 800);
  });
}

function drawGoals(ctx) {
  for (const side of [-1, 1]) {
    const mouthTop = toScreen(side * PITCH.halfLength, -PITCH.goalHalfWidth);
    const mouthBottom = toScreen(side * PITCH.halfLength, PITCH.goalHalfWidth);
    const backX = toScreen(side * (PITCH.halfLength + PITCH.goalDepth), 0).x;
    // Net.
    ctx.fillStyle = 'rgba(235,245,255,0.2)';
    ctx.fillRect(Math.min(mouthTop.x, backX), mouthTop.y, Math.abs(backX - mouthTop.x), mouthBottom.y - mouthTop.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      const nx = mouthTop.x + ((backX - mouthTop.x) / 5) * i;
      ctx.beginPath();
      ctx.moveTo(nx, mouthTop.y);
      ctx.lineTo(nx, mouthBottom.y);
      ctx.stroke();
    }
    for (let i = 1; i < 7; i++) {
      const ny = mouthTop.y + ((mouthBottom.y - mouthTop.y) / 7) * i;
      ctx.beginPath();
      ctx.moveTo(Math.min(mouthTop.x, backX), ny);
      ctx.lineTo(Math.max(mouthTop.x, backX), ny);
      ctx.stroke();
    }
    // Frame and posts.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(mouthTop.x, mouthTop.y);
    ctx.lineTo(backX, mouthTop.y + 5);
    ctx.moveTo(mouthBottom.x, mouthBottom.y);
    ctx.lineTo(backX, mouthBottom.y - 5);
    ctx.moveTo(backX, mouthTop.y + 5);
    ctx.lineTo(backX, mouthBottom.y - 5);
    ctx.stroke();
    for (const post of [mouthTop, mouthBottom]) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(post.x, post.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#c63d4e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawAimGuide(ctx, match, ui) {
  const carrier = match.ball.owner;
  if (!carrier || carrier.team !== 0 || match.phase !== 'play' || !ui.aim) return;
  const from = toScreen(carrier.x, carrier.y);
  const to = toScreen(ui.aim.x, ui.aim.y);
  ctx.save();
  ctx.strokeStyle = ui.charge > 0.02 ? 'rgba(255,120,80,0.85)' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y - 8);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(to.x, to.y, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBallTrail(ctx, match) {
  const trail = match.ball.trail || [];
  trail.forEach((point, i) => {
    const pos = toScreen(point.x, point.y);
    ctx.fillStyle = `rgba(255,255,255,${0.05 + (i / trail.length) * 0.16})`;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - point.z * 7, 3 + i * 0.35, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawBall(ctx, match) {
  const ball = match.ball;
  const pos = toScreen(ball.x, ball.y);
  const lift = ball.z * 7.5;
  const radius = 8.5 + ball.z * 0.9;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 4, radius * (1 - clamp(ball.z * 0.05, 0, 0.4)), radius * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - lift, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#22303c';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#22303c';
  for (let i = 0; i < 5; i++) {
    const angle = ball.spin + (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(pos.x + Math.cos(angle) * radius * 0.58, pos.y - lift + Math.sin(angle) * radius * 0.58, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(pos.x, pos.y - lift, radius * 0.26, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlayer(ctx, match, player, ui) {
  const team = TEAMS[player.team];
  const pos = toScreen(player.x, player.y);
  const speed = Math.hypot(player.vx, player.vy);
  const stride = Math.sin(player.runPhase * 2.4) * clamp(speed / 13, 0, 1);
  const celebrateLift = player.celebrate > 0 ? Math.abs(Math.sin(ui.time * 7 + player.number)) * 9 : 0;
  const baseY = pos.y - celebrateLift;
  const isActive = player === match.activePlayer && player.team === 0 && match.phase !== 'title';
  const hasBall = match.ball.owner === player;

  // Shadow and selection rings.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 5, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (isActive || hasBall) {
    ctx.strokeStyle = isActive ? '#ffd166' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = isActive ? 3.2 : 2;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 4, 18, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (isActive) {
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(pos.x - 7, baseY - 52);
    ctx.lineTo(pos.x + 7, baseY - 52);
    ctx.lineTo(pos.x, baseY - 42);
    ctx.closePath();
    ctx.fill();
    text(ctx, player.name.toUpperCase(), pos.x, baseY - 62, 13, '#ffd166', 'center', 800);
  }

  const lean = clamp(player.vx * 0.22, -4, 4);
  // Legs with socks and boots.
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const swing = stride * 8 * side;
    ctx.strokeStyle = player.skin;
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(pos.x + side * 4.5 + lean * 0.4, baseY - 12);
    ctx.lineTo(pos.x + side * 5 + swing, baseY - 1);
    ctx.stroke();
    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(pos.x + side * 5 + swing * 0.72, baseY - 6);
    ctx.lineTo(pos.x + side * 5 + swing, baseY - 1);
    ctx.stroke();
    ctx.fillStyle = '#1c2430';
    ctx.beginPath();
    ctx.ellipse(pos.x + side * 5 + swing + 2, baseY, 5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shorts.
  ctx.fillStyle = team.shorts;
  roundRect(ctx, pos.x - 9 + lean * 0.4, baseY - 19, 18, 10, 3);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = player.role === 'GK' ? team.keeper : team.shirtDark;
  ctx.lineWidth = 5.5;
  for (const side of [-1, 1]) {
    const armSwing = player.celebrate > 0 ? -13 : -stride * 6 * side;
    ctx.beginPath();
    ctx.moveTo(pos.x + side * 9 + lean, baseY - 31);
    ctx.lineTo(pos.x + side * 14 + lean, baseY - 20 + armSwing * 0.45);
    ctx.stroke();
    ctx.fillStyle = player.skin;
    ctx.beginPath();
    ctx.arc(pos.x + side * 14 + lean, baseY - 19 + armSwing * 0.45, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shirt with trim stripe and number.
  ctx.fillStyle = player.role === 'GK' ? team.keeper : team.shirt;
  roundRect(ctx, pos.x - 10.5 + lean, baseY - 37, 21, 20, 6);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.fillRect(pos.x - 10.5 + lean, baseY - 24, 21, 3.4);
  text(ctx, String(player.number), pos.x + lean, baseY - 30.5, 12.5,
    player.role === 'GK' ? '#17324a' : '#ffffff', 'center', 900);
  // Head and hair.
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(pos.x + lean, baseY - 43, 7.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ['#2b2118', '#4a3220', '#17130f', '#6b4a2a'][player.number % 4];
  ctx.beginPath();
  ctx.arc(pos.x + lean, baseY - 45.5, 7.2, Math.PI, Math.PI * 2);
  ctx.fill();
  // Facing tick.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(pos.x + Math.cos(player.facing) * 15, pos.y + 3 + Math.sin(player.facing) * 6, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Stamina arc for the controlled player.
  if (isActive) {
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(pos.x, baseY - 43, 11.5, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.strokeStyle = player.stamina > 0.3 ? '#7bd88f' : '#ff8c69';
    ctx.beginPath();
    ctx.arc(pos.x, baseY - 43, 11.5, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * player.stamina);
    ctx.stroke();
  }
  // Shot-charge meter over the carrier.
  if (isActive && ui.charge > 0.02) {
    panel(ctx, pos.x - 34, baseY - 86, 68, 13, 'rgba(6,24,38,0.85)', 'rgba(255,255,255,0.5)');
    ctx.fillStyle = ui.charge > 0.82 ? '#ff5d47' : '#ffd166';
    roundRect(ctx, pos.x - 31, baseY - 83, 62 * ui.charge, 7, 3);
    ctx.fill();
  }
}

function drawTopBar(ctx, match, ui) {
  ctx.fillStyle = 'rgba(5,20,33,0.94)';
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 58, VIEW_W, 3);
  // Score bug.
  panel(ctx, 14, 8, 522, 44, 'rgba(10,38,56,0.96)');
  ctx.fillStyle = TEAMS[0].shirt;
  roundRect(ctx, 24, 16, 36, 28, 5);
  ctx.fill();
  text(ctx, 'LAN', 42, 31, 15, '#ffffff', 'center', 900);
  text(ctx, 'Quay Lanterns', 68, 30, 18, '#ffffff', 'left', 800);
  text(ctx, `${match.score[0]} — ${match.score[1]}`, 275, 30, 30, '#ffd166', 'center', 900);
  text(ctx, 'Foghorn Rovers', 322, 30, 18, '#ffffff', 'left', 800);
  ctx.fillStyle = TEAMS[1].shirt;
  roundRect(ctx, 486, 16, 36, 28, 5);
  ctx.fill();
  text(ctx, 'FOG', 504, 31, 15, '#ffffff', 'center', 900);
  // Clock.
  panel(ctx, 546, 8, 196, 44, 'rgba(10,38,56,0.96)');
  text(ctx, match.clockText(), 606, 30, 30, '#ffffff', 'center', 900);
  text(ctx, match.phase === 'fulltime' ? 'FULL-TIME' : match.half === 1 ? '1ST HALF' : '2ND HALF',
    694, 30, 14.5, '#ffd166', 'center', 800);
  // Live stats chips.
  const [possHome] = match.possessionShare();
  const chips = [
    ['SHOTS', `${match.stats[0].shots}-${match.stats[1].shots}`],
    ['ON TARGET', `${match.stats[0].onTarget}-${match.stats[1].onTarget}`],
    ['POSSESSION', `${possHome}%`],
    ['LEVEL', match.difficulty.label],
  ];
  chips.forEach(([label, value], i) => {
    const x = 756 + i * 128;
    panel(ctx, x, 8, 118, 44, 'rgba(10,38,56,0.9)', 'rgba(255,255,255,0.22)');
    text(ctx, label, x + 59, 20, 11, '#9fc6d8', 'center', 800);
    text(ctx, value, x + 59, 39, 19, '#ffffff', 'center', 900);
  });
  if (ui.muted) text(ctx, 'MUTED', 1244, 30, 12, '#ff8c69', 'right', 800);
}

function drawBottomBar(ctx, match, ui) {
  ctx.fillStyle = 'rgba(5,20,33,0.95)';
  ctx.fillRect(0, 650, VIEW_W, 70);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(0, 650, VIEW_W, 3);
  // Commentary log: latest line large, previous line beneath.
  text(ctx, 'COMMENTARY', 22, 666, 11.5, '#ffd166', 'left', 900);
  const lines = match.commentary.slice(-2);
  if (lines[1]) {
    text(ctx, `${lines[1].minute}'  ${lines[1].text}`, 22, 688, 19, '#ffffff', 'left', 750);
    text(ctx, `${lines[0].minute}'  ${lines[0].text}`, 22, 709, 13.5, '#9fc6d8', 'left', 600);
  } else if (lines[0]) {
    text(ctx, `${lines[0].minute}'  ${lines[0].text}`, 22, 692, 19, '#ffffff', 'left', 750);
  }
  text(ctx, 'WASD move · mouse aim · click pass · hold SPACE shoot · Q switch · E tackle · SHIFT sprint',
    700, 709, 13, '#9fc6d8', 'center', 650);
  drawMinimap(ctx, match);
  void ui;
}

function drawMinimap(ctx, match) {
  const x = 1018;
  const y = 666;
  const w = 244;
  const h = 44;
  panel(ctx, x - 6, y - 6, w + 12, h + 12, 'rgba(10,38,56,0.92)', 'rgba(255,255,255,0.25)');
  ctx.fillStyle = '#256b3c';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, 15, 11, 0, 0, Math.PI * 2);
  ctx.stroke();
  const mapX = (wx) => x + ((wx + PITCH.halfLength) / (PITCH.halfLength * 2)) * w;
  const mapY = (wy) => y + ((wy + PITCH.halfWidth) / (PITCH.halfWidth * 2)) * h;
  for (const player of match.players) {
    ctx.fillStyle = TEAMS[player.team].shirt;
    ctx.strokeStyle = player === match.activePlayer ? '#ffd166' : '#ffffff';
    ctx.lineWidth = player === match.activePlayer ? 2 : 1;
    ctx.beginPath();
    ctx.arc(clamp(mapX(player.x), x + 3, x + w - 3), clamp(mapY(player.y), y + 3, y + h - 3), 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(clamp(mapX(match.ball.x), x + 3, x + w - 3), clamp(mapY(match.ball.y), y + 3, y + h - 3), 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(6,24,38,0.75)';
  roundRect(ctx, x + w / 2 - 42, y + 2, 84, 13, 4);
  ctx.fill();
  text(ctx, 'FORMATION', x + w / 2, y + 9, 9.5, '#cfe8f2', 'center', 800);
}

function drawBanner(ctx, match) {
  const isGoal = match.phase === 'goal';
  const w = isGoal ? 620 : 560;
  const x = (VIEW_W - w) / 2;
  const y = isGoal ? 250 : 268;
  panel(ctx, x, y, w, isGoal ? 118 : 96,
    isGoal ? 'rgba(90,38,10,0.92)' : 'rgba(6,24,38,0.9)',
    isGoal ? '#ffd166' : 'rgba(255,209,102,0.6)');
  text(ctx, match.banner, VIEW_W / 2, y + (isGoal ? 40 : 34), isGoal ? 58 : 42,
    isGoal ? '#ffd166' : '#ffffff', 'center', 900);
  text(ctx, match.bannerSub, VIEW_W / 2, y + (isGoal ? 88 : 72), 19, '#ffffff', 'center', 750);
}

function drawTitle(ctx, match, ui) {
  ctx.fillStyle = 'rgba(4,16,27,0.55)';
  ctx.fillRect(0, 58, VIEW_W, VIEW_H - 58);
  panel(ctx, 300, 128, 680, 452, 'rgba(6,26,42,0.94)');
  text(ctx, 'LANTERN QUAY DERBY', VIEW_W / 2, 176, 47, '#ffd166', 'center', 900);
  text(ctx, '7 v 7 harbor soccer under the festival lights — two halves, one trophy lantern',
    VIEW_W / 2, 212, 16.5, '#cfe8f2', 'center', 650);
  // Team crests.
  for (const [i, team] of TEAMS.entries()) {
    const cx = i === 0 ? 470 : 810;
    ctx.fillStyle = team.shirt;
    ctx.beginPath();
    ctx.arc(cx, 272, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, team.short, cx, 272, 21, '#ffffff', 'center', 900);
    text(ctx, team.name, cx, 326, 19, '#ffffff', 'center', 800);
  }
  text(ctx, 'VS', VIEW_W / 2, 272, 30, '#ffd166', 'center', 900);
  const controls = [
    'WASD / arrows — move        Mouse — aim passes and shots',
    'Click / J — pass             Hold SPACE / right mouse — charge shot, release to fire',
    'Q — switch player            E — tackle        SHIFT — sprint (stamina!)',
    'P — pause                    M — mute          R — restart match',
  ];
  controls.forEach((line, i) => text(ctx, line, VIEW_W / 2, 366 + i * 27, 16.5, '#e8f4f8', 'center', 650));
  // Difficulty selector.
  DIFFICULTIES.forEach((difficulty, i) => {
    const x = 442 + i * 148;
    const selected = i === ui.difficultyIndex;
    panel(ctx, x, 482, 132, 40, selected ? 'rgba(255,209,102,0.95)' : 'rgba(10,38,56,0.9)',
      selected ? '#ffffff' : 'rgba(255,255,255,0.3)');
    text(ctx, `${i + 1}  ${difficulty.label}`, x + 66, 503, 17, selected ? '#17324a' : '#ffffff', 'center', 900);
  });
  text(ctx, 'Press ENTER to kick off', VIEW_W / 2, 552, 22, '#ffd166', 'center', 900);
  void match;
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(4,16,27,0.52)';
  ctx.fillRect(0, 58, VIEW_W, VIEW_H - 58);
  panel(ctx, 330, 118, 620, 478, 'rgba(6,26,42,0.95)');
  text(ctx, 'FULL-TIME', VIEW_W / 2, 158, 42, '#ffd166', 'center', 900);
  text(ctx, `${TEAMS[0].name}  ${match.score[0]} — ${match.score[1]}  ${TEAMS[1].name}`,
    VIEW_W / 2, 206, 27, '#ffffff', 'center', 900);
  text(ctx, match.resultText(), VIEW_W / 2, 242, 18, '#cfe8f2', 'center', 700);
  const [possHome, possAway] = match.possessionShare();
  const rows = [
    ['Shots', match.stats[0].shots, match.stats[1].shots],
    ['On target', match.stats[0].onTarget, match.stats[1].onTarget],
    ['Passes', match.stats[0].passes, match.stats[1].passes],
    ['Tackles won', match.stats[0].tackles, match.stats[1].tackles],
    ['Fouls', match.stats[0].fouls, match.stats[1].fouls],
    ['Possession', `${possHome}%`, `${possAway}%`],
  ];
  rows.forEach(([label, home, away], i) => {
    const y = 286 + i * 34;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(390, y - 15, 500, 30);
    }
    text(ctx, String(home), 470, y, 20, '#7bd0d8', 'center', 900);
    text(ctx, label, VIEW_W / 2, y, 17, '#e8f4f8', 'center', 700);
    text(ctx, String(away), 810, y, 20, '#f2a0ae', 'center', 900);
  });
  const scorerLine = match.scorers.length
    ? match.scorers.map((s) => `${s.name} ${s.minute}' (${TEAMS[s.team].short})`).join('   ·   ')
    : 'No goals — the keepers take the lantern home.';
  text(ctx, `Scorers: ${scorerLine}`, VIEW_W / 2, 512, 16.5, '#ffd166', 'center', 750);
  text(ctx, 'Press ENTER for a rematch', VIEW_W / 2, 556, 20, '#ffffff', 'center', 850);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(4,16,27,0.55)';
  ctx.fillRect(0, 58, VIEW_W, VIEW_H - 58);
  panel(ctx, 470, 272, 340, 150, 'rgba(6,26,42,0.94)');
  text(ctx, 'PAUSED', VIEW_W / 2, 322, 40, '#ffd166', 'center', 900);
  text(ctx, 'P to resume · R to restart', VIEW_W / 2, 372, 17, '#e8f4f8', 'center', 700);
}
