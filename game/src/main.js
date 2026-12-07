// Lantern Quay Derby — entry point: canvas scaling, the game loop,
// human controls (pass / charged shot / switch / tackle) and event juice.

import { MatchAudio } from './audio.js';
import { Input } from './input.js';
import { Match } from './match.js';
import { Particles } from './particles.js';
import { makeRandom } from './random.js';
import { VIEW_H, VIEW_W, drawGame, screenToWorld } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const random = makeRandom(seed);
const audio = new MatchAudio();
const particles = new Particles(random);

let difficultyIndex = 1;
let charge = 0;
let charging = false;

const match = new Match(random, (type, data) => {
  if (type === 'whistle') audio.whistle(data.blasts || 1);
  else if (type === 'kick') audio.kick(data.power);
  else if (type === 'pass') audio.pass();
  else if (type === 'tackle') {
    audio.tackle();
    particles.grassSpray(data.x, data.y, 0.4, 0.2);
  } else if (type === 'grass') particles.grassSpray(data.x, data.y, data.dx, data.dy);
  else if (type === 'post') {
    audio.post();
    particles.burst(data.x, data.y, 18, ['#ffffff', '#ffd166'], 6, 0.7, 9);
  } else if (type === 'save') {
    audio.crowdSwell(0.55);
    particles.burst(data.x, data.y, 22, ['#ffffff', '#7bd0d8'], 7, 0.8, 8);
  } else if (type === 'goal') {
    audio.goalHorn();
    particles.goalConfetti(data.x, data.y, ['#ffd166', '#0e7c86', '#ffffff', '#ff8c69', '#7bd0d8']);
  } else if (type === 'fulltime') audio.crowdSwell(0.8);
});

const input = new Input(canvas);
const shotName = params.get('shot');
let shotUi = null;
if (shotName) {
  shotUi = applyShot(match, particles, shotName);
  charge = shotUi.charge || 0;
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = Math.round(VIEW_W * scale * (window.devicePixelRatio || 1));
  canvas.height = Math.round(VIEW_H * scale * (window.devicePixelRatio || 1));
  canvas.style.width = `${Math.round(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.round(VIEW_H * scale)}px`;
  canvas.style.position = 'fixed';
  canvas.style.left = `${Math.round((window.innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.round((window.innerHeight - VIEW_H * scale) / 2)}px`;
}
window.addEventListener('resize', resize);
resize();

function mouseWorld() {
  const rect = canvas.getBoundingClientRect();
  const px = ((input.mouseX) / rect.width) * VIEW_W;
  const py = ((input.mouseY) / rect.height) * VIEW_H;
  return screenToWorld(px, py);
}

function handleKeys() {
  if (input.anyKey) audio.ensure();
  if (match.phase === 'title' || match.phase === 'fulltime') {
    if (input.wasPressed('1')) difficultyIndex = 0;
    if (input.wasPressed('2')) difficultyIndex = 1;
    if (input.wasPressed('3')) difficultyIndex = 2;
    if (input.wasPressed('enter', ' ')) {
      audio.ensure();
      audio.uiClick();
      match.startMatch(difficultyIndex);
      particles.clear();
    }
    return;
  }
  if (input.wasPressed('p', 'escape')) match.paused = !match.paused;
  if (input.wasPressed('m')) audio.toggleMute();
  if (input.wasPressed('r')) {
    match.startMatch(difficultyIndex);
    particles.clear();
  }
  if (match.paused || match.phase !== 'play') return;
  if (input.wasPressed('q', 'tab')) match.switchPlayer();
  if (input.wasPressed('e', 'l')) match.humanTackle();
  const aim = mouseWorld();
  if (input.clicked || input.wasPressed('j')) match.humanPass(aim.x, aim.y);
  // Charged shot: hold to build power, release to strike.
  if (input.charging && match.ball.owner && match.ball.owner.team === 0) {
    charging = true;
    charge = Math.min(1, charge + 1 / 55);
  }
  if (input.releasedShoot && charging) {
    match.humanShoot(charge, aim.x, aim.y);
    charging = false;
    charge = 0;
  }
  if (!match.ball.owner || match.ball.owner.team !== 0) {
    charging = false;
    charge = 0;
  }
}

let last = performance.now();
let time = 0;
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  time += dt;
  if (!shotName) {
    handleKeys();
    const move = input.moveVector();
    const aim = mouseWorld();
    match.update(dt, {
      moveX: move.x,
      moveY: move.y,
      sprint: input.sprint,
      aimX: aim.x,
      aimY: aim.y,
    });
    particles.update(dt);
    input.endFrame();
  }
  const scaleX = canvas.width / VIEW_W;
  const scaleY = canvas.height / VIEW_H;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  drawGame(ctx, match, {
    time: shotName ? 2.4 : time,
    charge,
    aim: shotUi ? shotUi.aim : mouseWorld(),
    difficultyIndex,
    muted: audio.muted,
    particles,
  });
  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 1.5;
    status.textContent = `Lanterns ${match.score[0]}, Rovers ${match.score[1]}, clock ${match.clockText()}. ${match.commentary.at(-1)?.text || ''}`;
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
