// The match itself: teams, clock, possession, passing, shooting, tackling,
// restarts, goals, halves, statistics and the commentary log.

import { COMMENTARY, DIFFICULTIES, FORMATION, HALF_SECONDS, MATCH_SECONDS, PITCH, TEAMS } from './config.js';
import { aiCarrier, aiOffBall, homeSpot, playerSpeed } from './ai.js';
import { ballSpeed, clampToPitch, kickBall, makeBall, separatePlayers, stepBall } from './physics.js';
import { clamp, dist, normalize } from './random.js';

export class Match {
  constructor(random, onEvent) {
    this.random = random;
    this.onEvent = onEvent || (() => {});
    this.difficulty = DIFFICULTIES[1];
    this.phase = 'title'; // title | play | restart | goal | halftime | fulltime
    this.phaseTimer = 0;
    this.paused = false;
    this.banner = '';
    this.bannerSub = '';
    this.elapsed = 0;
    this.half = 1;
    this.attackDir = [1, -1]; // Lanterns attack right first
    this.score = [0, 0];
    this.ball = makeBall();
    this.players = [];
    this.activePlayer = null;
    this.commentary = [];
    this.scorers = [];
    this.stats = [freshStats(), freshStats()];
    this.restartAction = null;
    this.lastScorer = null;
    this.buildTeams();
    this.resetPositions(0);
    this.say('kickoff');
  }

  buildTeams() {
    this.players = [];
    for (const team of TEAMS) {
      team.players.forEach(([role, number, name], index) => {
        const home = FORMATION[index];
        this.players.push({
          team: team.id,
          role,
          number,
          name,
          skin: team.skin[index],
          homeX: home.x * PITCH.halfLength,
          homeY: home.y * PITCH.halfWidth,
          x: 0, y: 0, vx: 0, vy: 0,
          facing: team.id === 0 ? 0 : Math.PI,
          stamina: 1,
          sprinting: false,
          decisionTimer: this.random.range(0.2, 0.8),
          tackleCooldown: 0,
          kickCooldown: 0,
          celebrate: 0,
          runPhase: this.random.range(0, Math.PI * 2),
        });
      });
    }
  }

  teamPlayers(team) {
    return this.players.filter((p) => p.team === team);
  }

  outfielders(team) {
    return this.teamPlayers(team).filter((p) => p.role !== 'GK');
  }

  keeper(team) {
    return this.teamPlayers(team)[0];
  }

  closestOutfielders(team, count) {
    return this.outfielders(team)
      .slice()
      .sort((a, b) => dist(a.x, a.y, this.ball.x, this.ball.y) - dist(b.x, b.y, this.ball.x, this.ball.y))
      .slice(0, count);
  }

  closestOpponent(player) {
    let best = null;
    let bestD = Infinity;
    for (const foe of this.teamPlayers(1 - player.team)) {
      const d = dist(player.x, player.y, foe.x, foe.y);
      if (d < bestD) {
        bestD = d;
        best = foe;
      }
    }
    return best;
  }

  minute() {
    return Math.min(90, Math.floor((this.elapsed / MATCH_SECONDS) * 90));
  }

  clockText() {
    const m = this.minute();
    const s = Math.floor(((this.elapsed / MATCH_SECONDS) * 90 - m) * 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  say(kind, custom = null) {
    const text = custom || this.random.pick(COMMENTARY[kind] || ['']);
    this.commentary.push({ minute: this.minute(), text });
    if (this.commentary.length > 7) this.commentary.shift();
    return text;
  }

  startMatch(difficultyIndex) {
    this.difficulty = DIFFICULTIES[difficultyIndex] || DIFFICULTIES[1];
    this.elapsed = 0;
    this.half = 1;
    this.attackDir = [1, -1];
    this.score = [0, 0];
    this.stats = [freshStats(), freshStats()];
    this.scorers = [];
    this.commentary = [];
    for (const p of this.players) p.stamina = 1;
    this.say('kickoff');
    this.kickoff(0, 'KICKOFF', 'Quay Lanterns vs Foghorn Rovers — under the harbor lights');
    this.onEvent('whistle', { blasts: 1 });
  }

  resetPositions(kickTeam) {
    for (const player of this.players) {
      const home = homeSpot(player, { ...this, ball: { x: 0, y: 0 } });
      player.x = home.x;
      player.y = home.y;
      player.vx = 0;
      player.vy = 0;
      player.facing = this.attackDir[player.team] > 0 ? 0 : Math.PI;
      player.celebrate = 0;
    }
    const striker = this.teamPlayers(kickTeam)[6];
    striker.x = -this.attackDir[kickTeam] * 1.2;
    striker.y = 0;
    const partner = this.teamPlayers(kickTeam)[5];
    partner.x = -this.attackDir[kickTeam] * 4.5;
    partner.y = -3;
    this.ball = makeBall();
    this.ball.owner = striker;
    this.ball.lastTouchTeam = kickTeam;
    this.ball.lastTouchPlayer = striker;
    this.placeBallAtOwner();
    this.activePlayer = kickTeam === 0 ? striker : this.closestOutfielders(0, 1)[0];
  }

  kickoff(team, banner, sub) {
    this.resetPositions(team);
    this.phase = 'restart';
    this.phaseTimer = 1.15;
    this.banner = banner;
    this.bannerSub = sub;
    this.restartAction = null;
  }

  placeBallAtOwner() {
    const owner = this.ball.owner;
    if (!owner) return;
    const lead = 1.25 + Math.hypot(owner.vx, owner.vy) * 0.055;
    this.ball.x = owner.x + Math.cos(owner.facing) * lead;
    this.ball.y = owner.y + Math.sin(owner.facing) * lead;
    this.ball.z = 0;
    this.ball.vx = owner.vx;
    this.ball.vy = owner.vy;
  }

  // ---- actions -----------------------------------------------------------

  passTo(carrier, receiver, through = 0) {
    const dir = this.attackDir[carrier.team];
    const tx = receiver.x + receiver.vx * 0.35 + dir * through;
    const ty = receiver.y + receiver.vy * 0.35;
    const d = dist(carrier.x, carrier.y, tx, ty);
    const aim = normalize(tx - carrier.x, ty - carrier.y);
    kickBall(this.ball, aim.x, aim.y, clamp(13 + d * 0.85, 15, 34), d > 26 ? 3.2 : 0);
    this.ball.intended = receiver;
    this.ball.noPickup = 0.16;
    this.ball.lastTouchTeam = carrier.team;
    this.ball.lastTouchPlayer = carrier;
    carrier.kickCooldown = 0.3;
    this.stats[carrier.team].passes += 1;
    this.onEvent('pass', { x: carrier.x, y: carrier.y });
    if (carrier.team === 0) this.activePlayer = receiver;
    if (this.random.chance(0.14)) this.say('pass');
  }

  humanPass(aimX, aimY) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.team !== 0 || this.phase !== 'play') return false;
    const aim = normalize(aimX - carrier.x, aimY - carrier.y);
    let best = null;
    let bestScore = -Infinity;
    for (const mate of this.outfielders(0)) {
      if (mate === carrier) continue;
      const to = normalize(mate.x - carrier.x, mate.y - carrier.y);
      const alignment = to.x * aim.x + to.y * aim.y;
      const d = dist(carrier.x, carrier.y, mate.x, mate.y);
      const score = alignment * 3 - d * 0.012 + (mate.role === 'ST' ? 0.12 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (best) this.passTo(carrier, best, dist(carrier.x, carrier.y, aimX, aimY) > 30 ? 5 : 0);
    return Boolean(best);
  }

  aiPass(carrier) {
    const dir = this.attackDir[carrier.team];
    const mates = this.outfielders(carrier.team).filter((p) => p !== carrier);
    mates.sort((a, b) => {
      const score = (p) => (p.x * dir - carrier.x * dir) * 0.06 - dist(carrier.x, carrier.y, p.x, p.y) * 0.02 + this.random.range(0, 0.7);
      return score(b) - score(a);
    });
    if (mates[0]) this.passTo(carrier, mates[0], this.random.chance(0.3) ? 4 : 0);
  }

  shoot(carrier, aimX, aimY, power01) {
    const aim = normalize(aimX - carrier.x, aimY - carrier.y);
    const power = 24 + power01 * 30;
    const loft = power01 > 0.82 ? 7.5 : 1.6 + power01 * 3.4;
    kickBall(this.ball, aim.x, aim.y, power, loft);
    this.ball.intended = null;
    this.ball.noPickup = 0.22;
    this.ball.lastTouchTeam = carrier.team;
    this.ball.lastTouchPlayer = carrier;
    carrier.kickCooldown = 0.4;
    const stats = this.stats[carrier.team];
    stats.shots += 1;
    const goalX = this.attackDir[carrier.team] * PITCH.halfLength;
    const t = Math.abs(aim.x) > 0.05 ? (goalX - carrier.x) / (aim.x * power) : 99;
    const yAtGoal = carrier.y + aim.y * power * Math.max(0, t);
    if (t > 0 && Math.abs(yAtGoal) < PITCH.goalHalfWidth + 1) stats.onTarget += 1;
    this.onEvent('kick', { power: power01, x: carrier.x, y: carrier.y });
    this.say(null, `${carrier.name} lets fly for ${TEAMS[carrier.team].name}!`);
  }

  humanShoot(power01, aimX, aimY) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.team !== 0 || this.phase !== 'play') return false;
    // Aim assist: blend the mouse point toward the far corner a touch.
    const goalX = this.attackDir[0] * PITCH.halfLength;
    const cornerY = carrier.y > 0 ? -PITCH.goalHalfWidth * 0.72 : PITCH.goalHalfWidth * 0.72;
    const blendedX = aimX * 0.72 + goalX * 0.28;
    const blendedY = aimY * 0.72 + cornerY * 0.28;
    this.shoot(carrier, blendedX, blendedY, clamp(power01, 0.15, 1));
    return true;
  }

  aiShoot(carrier) {
    const goalX = this.attackDir[carrier.team] * PITCH.halfLength;
    const keeper = this.keeper(1 - carrier.team);
    const cornerY = (keeper.y > 0 ? -1 : 1) * PITCH.goalHalfWidth * this.random.range(0.45, 0.88);
    const skill = carrier.team === 1 ? this.difficulty.aiShot : 0.9;
    const error = this.random.range(-3.4, 3.4) / skill;
    const d = dist(carrier.x, carrier.y, goalX, cornerY);
    this.shoot(carrier, goalX, cornerY + error, clamp(d / 46, 0.35, 1) * skill);
  }

  switchPlayer() {
    const candidates = this.closestOutfielders(0, 4);
    const next = candidates.find((p) => p !== this.activePlayer) || candidates[0];
    if (next) this.activePlayer = next;
    return this.activePlayer;
  }

  humanTackle() {
    const tackler = this.activePlayer;
    const carrier = this.ball.owner;
    if (!tackler || !carrier || carrier.team === 0 || this.phase !== 'play') return false;
    if (tackler.tackleCooldown > 0) return false;
    tackler.tackleCooldown = 0.85;
    const d = dist(tackler.x, tackler.y, carrier.x, carrier.y);
    this.onEvent('grass', { x: tackler.x, y: tackler.y, dx: carrier.x - tackler.x, dy: carrier.y - tackler.y });
    if (d > 3.1) return true; // lunged at air
    if (this.random.chance(0.16)) {
      this.foul(tackler, carrier);
      return true;
    }
    this.winBall(tackler, carrier);
    return true;
  }

  tryAiTackle(tackler) {
    const carrier = this.ball.owner;
    if (!carrier || carrier.team === tackler.team || tackler.tackleCooldown > 0 || this.phase !== 'play') return;
    tackler.tackleCooldown = this.random.range(0.9, 1.6);
    const carrierIsHuman = carrier.team === 0 && carrier === this.activePlayer;
    const chance = carrierIsHuman ? 0.34 : 0.46;
    if (this.random.chance(0.1)) {
      this.foul(tackler, carrier);
    } else if (this.random.chance(chance)) {
      this.winBall(tackler, carrier);
    } else {
      // Beaten: the tackler stumbles and loses a step.
      tackler.vx *= 0.25;
      tackler.vy *= 0.25;
    }
  }

  winBall(tackler, carrier) {
    this.ball.owner = tackler;
    this.ball.intended = null;
    this.ball.lastTouchTeam = tackler.team;
    this.ball.lastTouchPlayer = tackler;
    tackler.decisionTimer = Math.max(tackler.decisionTimer, 0.45);
    this.stats[tackler.team].tackles += 1;
    if (tackler.team === 0) this.activePlayer = tackler;
    this.placeBallAtOwner();
    this.onEvent('tackle', { x: tackler.x, y: tackler.y });
    this.say('tackle', `${tackler.name} wins it back for ${TEAMS[tackler.team].short}!`);
    void carrier;
  }

  foul(offender, victim) {
    this.stats[offender.team].fouls += 1;
    this.onEvent('whistle', { blasts: 1 });
    this.say('foul', `Foul by ${offender.name} — free kick ${TEAMS[victim.team].short}.`);
    this.restartWith(victim, victim.x, victim.y, 'FREE KICK', `${TEAMS[victim.team].name} ball — ${offender.name} was late`);
  }

  restartWith(player, x, y, banner, sub, action = null) {
    player.x = clamp(x, -PITCH.halfLength + 1, PITCH.halfLength - 1);
    player.y = clamp(y, -PITCH.halfWidth + 1, PITCH.halfWidth - 1);
    player.vx = 0;
    player.vy = 0;
    this.ball = makeBall();
    this.ball.owner = player;
    this.ball.lastTouchTeam = player.team;
    this.ball.lastTouchPlayer = player;
    this.placeBallAtOwner();
    if (player.team === 0 && player.role !== 'GK') this.activePlayer = player;
    this.phase = 'restart';
    this.phaseTimer = 1.25;
    this.banner = banner;
    this.bannerSub = sub;
    this.restartAction = action;
  }

  // ---- flow: goals, restarts, clock ---------------------------------------

  onGoal(scoringTeam) {
    this.score[scoringTeam] += 1;
    const scorer = this.ball.lastTouchPlayer && this.ball.lastTouchPlayer.team === scoringTeam
      ? this.ball.lastTouchPlayer
      : this.teamPlayers(scoringTeam)[6];
    this.lastScorer = scorer;
    this.scorers.push({ team: scoringTeam, name: scorer.name, minute: this.minute() });
    this.phase = 'goal';
    this.phaseTimer = 3.0;
    this.banner = 'GOAL!';
    this.bannerSub = `${scorer.name} scores for ${TEAMS[scoringTeam].name} — ${this.score[0]}-${this.score[1]}`;
    for (const p of this.teamPlayers(scoringTeam)) p.celebrate = 2.6;
    this.say('goal', `${scorer.name} scores! ${TEAMS[0].short} ${this.score[0]}-${this.score[1]} ${TEAMS[1].short}.`);
    this.onEvent('goal', { team: scoringTeam, x: this.ball.x, y: this.ball.y });
    this.ball.owner = null;
    this.ball.vx *= 0.25;
    this.ball.vy *= 0.25;
  }

  onOut(kind) {
    const lastTeam = this.ball.lastTouchTeam;
    const awarded = 1 - lastTeam;
    if (kind === 'out-side') {
      const taker = this.closestOutfielders(awarded, 1)[0];
      this.say('throwIn');
      this.onEvent('whistle', { blasts: 1 });
      this.restartWith(taker, clamp(this.ball.x, -48, 48), Math.sign(this.ball.y || 1) * (PITCH.halfWidth - 1.4),
        'THROW-IN', `${TEAMS[awarded].name} ball on the touchline`);
      return;
    }
    // Over a goal line: corner if the defending team touched it last.
    const endSide = Math.sign(this.ball.x || 1);
    const defendingTeam = this.attackDir[0] === endSide ? 1 : 0;
    if (lastTeam === defendingTeam) {
      const winger = this.teamPlayers(awarded)[5];
      this.say('corner');
      this.onEvent('whistle', { blasts: 1 });
      const cornerX = endSide * (PITCH.halfLength - 1.6);
      const cornerY = Math.sign(this.ball.y || 1) * (PITCH.halfWidth - 1.6);
      this.restartWith(winger, cornerX, cornerY, 'CORNER KICK', `${TEAMS[awarded].name} to swing it in`, () => {
        if (awarded === 1 || winger !== this.activePlayer) {
          const target = this.teamPlayers(awarded)[6];
          this.passTo(winger, target, 0);
          this.ball.vz = 5.5;
        }
      });
    } else {
      const keeper = this.keeper(defendingTeam);
      this.say('goalKick');
      this.restartWith(keeper, endSide * (PITCH.halfLength - 5), clamp(this.ball.y, -8, 8),
        'GOAL KICK', `${keeper.name} restarts for ${TEAMS[defendingTeam].name}`, () => {
        const target = this.teamPlayers(defendingTeam)[4];
        this.passTo(keeper, target, 6);
        this.ball.vz = 6;
      });
    }
  }

  advanceClock(dt) {
    this.elapsed += dt;
    if (this.half === 1 && this.elapsed >= HALF_SECONDS) {
      this.half = 2;
      this.attackDir = [-1, 1];
      this.phase = 'halftime';
      this.phaseTimer = 2.8;
      this.banner = 'HALF-TIME';
      this.bannerSub = `${TEAMS[0].name} ${this.score[0]}-${this.score[1]} ${TEAMS[1].name} — teams swap ends`;
      this.say('halfTime');
      this.onEvent('whistle', { blasts: 2 });
      return true;
    }
    if (this.elapsed >= MATCH_SECONDS) {
      this.elapsed = MATCH_SECONDS;
      this.phase = 'fulltime';
      this.banner = 'FULL-TIME';
      this.bannerSub = this.resultText();
      this.say('fullTime');
      this.onEvent('whistle', { blasts: 3 });
      this.onEvent('fulltime', { score: [...this.score] });
      return true;
    }
    return false;
  }

  resultText() {
    if (this.score[0] > this.score[1]) return `${TEAMS[0].name} win the Lantern Quay Derby!`;
    if (this.score[1] > this.score[0]) return `${TEAMS[1].name} take the derby at the quay.`;
    return 'Honours even under the harbor lanterns.';
  }

  possessionShare() {
    const total = this.stats[0].possession + this.stats[1].possession;
    if (total <= 0) return [50, 50];
    const home = Math.round((this.stats[0].possession / total) * 100);
    return [home, 100 - home];
  }

  // ---- per-tick update ------------------------------------------------------

  update(dt, control) {
    if (this.paused || this.phase === 'title' || this.phase === 'fulltime') return;

    for (const p of this.players) {
      p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      p.kickCooldown = Math.max(0, p.kickCooldown - dt);
      p.celebrate = Math.max(0, p.celebrate - dt);
      p.runPhase += Math.hypot(p.vx, p.vy) * dt * 1.15;
    }
    if (this.ball.noPickup > 0) this.ball.noPickup -= dt;

    if (this.phase === 'restart' || this.phase === 'goal' || this.phase === 'halftime') {
      this.phaseTimer -= dt;
      // Players jog back toward shape while the banner shows.
      for (const p of this.players) {
        if (p === this.ball.owner) continue;
        const home = homeSpot(p, this);
        const d = dist(p.x, p.y, home.x, home.y);
        if (d > 1) {
          const aim = normalize(home.x - p.x, home.y - p.y);
          p.x += aim.x * Math.min(d, 7 * dt);
          p.y += aim.y * Math.min(d, 7 * dt);
          p.facing = Math.atan2(aim.y, aim.x);
        }
      }
      if (this.ball.owner) this.placeBallAtOwner();
      else stepBall(this.ball, dt);
      if (this.phaseTimer <= 0) {
        if (this.phase === 'goal') {
          const conceding = this.lastScorer ? 1 - this.lastScorer.team : 1;
          this.kickoff(conceding, 'KICKOFF', `${TEAMS[conceding].name} restart at the centre spot`);
          this.onEvent('whistle', { blasts: 1 });
        } else if (this.phase === 'halftime') {
          this.kickoff(1, 'SECOND HALF', 'Foghorn Rovers kick off — Lanterns now attack left');
          this.onEvent('whistle', { blasts: 1 });
        } else {
          this.phase = 'play';
          const action = this.restartAction;
          this.restartAction = null;
          if (action) action();
        }
      }
      return;
    }

    if (this.advanceClock(dt)) return;

    const carrier = this.ball.owner;
    if (carrier) this.stats[carrier.team].possession += dt;

    // Human-controlled player.
    const active = this.activePlayer;
    if (active && control) {
      const hasBall = carrier === active;
      const sprinting = control.sprint && active.stamina > 0.04 && (control.moveX || control.moveY);
      const speed = playerSpeed(active, sprinting) * (hasBall ? 0.92 : 1);
      const accel = 46;
      active.vx += clamp(control.moveX * speed - active.vx, -accel * dt, accel * dt);
      active.vy += clamp(control.moveY * speed - active.vy, -accel * dt, accel * dt);
      if (control.moveX || control.moveY) active.facing = Math.atan2(control.moveY, control.moveX);
      else if (hasBall) active.facing = Math.atan2(control.aimY - active.y, control.aimX - active.x);
      active.sprinting = Boolean(sprinting);
    }

    // Everyone else thinks.
    for (const player of this.players) {
      if (player === active && player.team === 0) continue;
      if (player === carrier) aiCarrier(player, this, dt);
      else aiOffBall(player, this, dt);
    }

    // Integrate movement, stamina and bounds.
    for (const player of this.players) {
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      clampToPitch(player);
      const moving = Math.hypot(player.vx, player.vy);
      if (player.sprinting && moving > 8) player.stamina = clamp(player.stamina - dt * 0.16, 0, 1);
      else player.stamina = clamp(player.stamina + dt * 0.055, 0, 1);
      if (player !== active) player.sprinting = moving > 13.5;
    }
    separatePlayers(this.players, dt);

    if (this.ball.owner) {
      this.placeBallAtOwner();
    } else {
      this.stepLooseBall(dt);
    }
  }

  stepLooseBall(dt) {
    const event = stepBall(this.ball, dt);
    if (event === 'post') {
      this.say('post');
      this.onEvent('post', { x: this.ball.x, y: this.ball.y });
    } else if (event === 'goal-right' || event === 'goal-left') {
      const endSide = event === 'goal-right' ? 1 : -1;
      const scoringTeam = this.attackDir[0] === endSide ? 0 : 1;
      this.onGoal(scoringTeam);
      return;
    } else if (event === 'out-side' || event === 'out-end') {
      this.onOut(event);
      return;
    }

    // Keeper save: a fast ball within reach gets parried away.
    for (const team of [0, 1]) {
      const keeper = this.keeper(team);
      const d = dist(keeper.x, keeper.y, this.ball.x, this.ball.y);
      const reach = 2.7 * (team === 1 ? this.difficulty.keeper : 1);
      if (d < reach && this.ball.z < 3.2 && ballSpeed(this.ball) > 13 && this.ball.lastTouchTeam !== team) {
        const away = normalize(this.ball.x - keeper.x + this.attackDir[team] * 6, this.ball.y - keeper.y + (this.ball.y > 0 ? 5 : -5));
        kickBall(this.ball, away.x, away.y, 17, 3.4);
        this.ball.lastTouchTeam = team;
        this.ball.lastTouchPlayer = keeper;
        this.ball.intended = null;
        this.say('save', `${keeper.name} throws a hand at it — saved!`);
        this.onEvent('save', { x: keeper.x, y: keeper.y });
        return;
      }
    }

    // Pickups: intended receiver first, then anyone close to a slow ball.
    if ((this.ball.noPickup || 0) <= 0 && this.ball.z < 1.7) {
      const speed = ballSpeed(this.ball);
      let best = null;
      let bestD = Infinity;
      for (const player of this.players) {
        if (player.kickCooldown > 0.12) continue;
        const d = dist(player.x, player.y, this.ball.x, this.ball.y);
        const reach = player === this.ball.intended ? 2.5 : speed < 15 ? 1.9 : 1.15;
        if (d < reach && d < bestD) {
          best = player;
          bestD = d;
        }
      }
      if (best) {
        if (best.role === 'GK' && speed > 9) {
          // Keeper gathers and will distribute.
          this.ball.owner = best;
          this.ball.lastTouchTeam = best.team;
          this.ball.lastTouchPlayer = best;
          best.decisionTimer = 0.9;
          this.say(null, `${best.name} gathers it safely.`);
        } else {
          this.ball.owner = best;
          this.ball.lastTouchTeam = best.team;
          this.ball.lastTouchPlayer = best;
          best.decisionTimer = Math.max(best.decisionTimer, 0.4);
          if (best.team === 0 && best.role !== 'GK') this.activePlayer = best;
        }
        this.ball.intended = null;
        this.placeBallAtOwner();
      }
    }
  }
}

function freshStats() {
  return { shots: 0, onTarget: 0, passes: 0, tackles: 0, fouls: 0, possession: 0 };
}
