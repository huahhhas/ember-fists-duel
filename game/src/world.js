// The fight itself, with no drawing and no browser in it: two fighters, their
// health and meter, the moves in fighters.js, blocking, knockback, hitstop,
// the round timer, best-of-three rounds and the particles a hit throws off.
// step() advances one fixed 1/60 s step and returns what happened as bit
// flags, so the caller can play sounds without the world knowing about audio.
import { FIELD, FIGHTER, MAX_HP, MAX_METER, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { CHIP_DAMAGE, FIGHTERS, METER_ON_BLOCK, moveOf } from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;
export const EVENT_SPECIAL = 32;
export const EVENT_JUMP = 64;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const STATE_IDLE = 'idle';
const STATE_WALK = 'walk';
const STATE_JUMP = 'jump';
const STATE_CROUCH = 'crouch';
const STATE_BLOCK = 'block';
const STATE_ATTACK = 'attack';
const STATE_HIT = 'hit';
const STATE_BLOCKSTUN = 'blockstun';
const STATE_KO = 'ko';

function makeFighter(index, def) {
  return {
    index, def,
    x: index === 0 ? 380 : FIELD.width - 380,
    y: FIELD.groundY, vx: 0, vy: 0,
    facing: index === 0 ? 1 : -1,
    hp: MAX_HP, meter: 0, wins: 0,
    state: STATE_IDLE, stateFrame: 0,
    attack: null, attackFrame: 0, hasHit: false,
    buffered: null, bufferFrames: 0,
    onGround: true, ko: false, flash: 0,
  };
}

function fighterHeight(f) {
  return f.state === STATE_CROUCH || f.state === STATE_BLOCK ? FIGHTER.crouchHeight : FIGHTER.height;
}

export function createWorld(random) {
  const fighters = [makeFighter(0, FIGHTERS[0]), makeFighter(1, FIGHTERS[1])];
  const particles = [];
  const state = {
    fighters, particles,
    phase: PHASE_INTRO, phaseTime: 0,
    round: 1, timer: ROUND_TIME,
    winner: -1, roundWinner: -1,
    hitstop: 0, shake: 0, elapsed: 0,
  };

  function resetPositions() {
    fighters[0].x = 380; fighters[1].x = FIELD.width - 380;
    for (const f of fighters) {
      f.y = FIELD.groundY; f.vx = 0; f.vy = 0;
      f.facing = f.index === 0 ? 1 : -1;
      f.hp = MAX_HP; f.state = STATE_IDLE; f.stateFrame = 0;
      f.attack = null; f.attackFrame = 0; f.hasHit = false;
      f.onGround = true; f.ko = false; f.flash = 0;
    }
    particles.length = 0;
  }

  function reset() {
    for (const f of fighters) { f.wins = 0; f.meter = 0; }
    state.round = 1; state.winner = -1; state.roundWinner = -1;
    state.timer = ROUND_TIME; state.hitstop = 0; state.shake = 0; state.elapsed = 0;
    resetPositions();
    state.phase = PHASE_INTRO; state.phaseTime = 0;
  }

  function spawnSparks(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
        life: 0.28 + random() * 0.25, max: 0.5, color,
        size: 3 + random() * 5,
      });
    }
  }

  function startAttack(f, name) {
    const move = moveOf(name);
    if (name === 'upper' && f.meter < 50) return false;
    if (name === 'upper') f.meter -= 50;
    f.attack = name; f.attackFrame = 0; f.hasHit = false;
    f.state = STATE_ATTACK; f.stateFrame = 0; f.vx = 0;
    return true;
  }

  function applyHit(att, def, move, blocked) {
    const dir = att.facing;
    if (blocked) {
      def.hp = Math.max(0, def.hp - CHIP_DAMAGE);
      def.state = STATE_BLOCKSTUN; def.stateFrame = 0;
      def.vx = dir * 90;
      def.meter = Math.min(MAX_METER, def.meter + METER_ON_BLOCK);
      spawnSparks(def.x - dir * 30, def.y - 70, '#7fe8ff', 8, 220);
      state.hitstop = Math.max(state.hitstop, 0.04);
      return EVENT_BLOCK;
    }
    def.hp = Math.max(0, def.hp - move.damage);
    def.flash = 0.12;
    def.stunFrames = move.hitstun;
    att.meter = Math.min(MAX_METER, att.meter + move.meter);
    def.meter = Math.min(MAX_METER, def.meter + 4);
    def.state = STATE_HIT; def.stateFrame = 0;
    def.vx = dir * move.knockback;
    if (att.attack === 'upper') { def.vy = -560; def.onGround = false; }
    spawnSparks(def.x - dir * 26, def.y - 80, att.def.specialColor, 14, 380);
    spawnSparks(def.x - dir * 26, def.y - 80, '#ffe066', 8, 260);
    state.hitstop = Math.max(state.hitstop, move.hitstop);
    state.shake = Math.max(state.shake, att.attack === 'jab' ? 3 : 7);
    if (def.hp <= 0) {
      def.ko = true; def.state = STATE_KO; def.stateFrame = 0;
      def.vx = dir * 160; def.vy = -260; def.onGround = false;
      spawnSparks(def.x, def.y - 70, '#ff4d4d', 26, 480);
      return EVENT_HIT | EVENT_KO;
    }
    return EVENT_HIT;
  }

  function tryHit(att, def) {
    if (!att.attack || att.state !== STATE_ATTACK) return 0;
    const move = moveOf(att.attack);
    const frame = att.attackFrame;
    if (frame < move.startup || frame >= move.startup + move.active || att.hasHit) return 0;
    const reach = move.reach + FIGHTER.width / 2;
    const dx = (def.x - att.x) * att.facing;
    if (dx < -10 || dx > reach) return 0;
    const dy = Math.abs(def.y - att.y);
    if (dy > 110) return 0;
    att.hasHit = true;
    const blocking = def.onGround && !def.ko && def.state === STATE_BLOCK && def.facing === -att.facing;
    let events = applyHit(att, def, move, blocking);
    if (att.attack === 'upper') events |= EVENT_SPECIAL;
    return events;
  }

  function updateFighter(f, other, input) {
    f.stateFrame += 1;
    if (f.flash > 0) f.flash = Math.max(0, f.flash - STEP);
    if (f.ko) {
      if (!f.onGround) {
        f.vy += FIGHTER.gravity * STEP;
        f.y += f.vy * STEP;
        if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; }
      }
      f.x += f.vx * STEP; f.vx *= 0.92;
      f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));
      return;
    }
    if (f.state === STATE_HIT) {
      if (f.stateFrame >= (f.stunFrames || 14) && f.onGround) { f.state = STATE_IDLE; f.stateFrame = 0; }
    } else if (f.state === STATE_BLOCKSTUN) {
      if (f.stateFrame >= 11) { f.state = STATE_IDLE; f.stateFrame = 0; }
    } else if (f.state === STATE_ATTACK) {
      const move = moveOf(f.attack);
      f.attackFrame += 1;
      // A heavy step forward on the heavy and the uppercut.
      if (f.attack !== 'jab' && f.attackFrame <= move.startup) f.x += f.facing * 55 * STEP;
      if (f.attackFrame >= move.startup + move.active + move.recovery) {
        f.attack = null; f.state = STATE_IDLE; f.stateFrame = 0;
      }
    } else {
      // Idle / walk / jump / crouch / block: read the held keys.
      if (!f.onGround) {
        f.state = STATE_JUMP;
      } else if (input.block) {
        f.state = STATE_BLOCK; f.vx = 0;
      } else if (input.crouch) {
        f.state = STATE_CROUCH; f.vx = 0;
      } else if (input.move !== 0) {
        f.state = STATE_WALK;
        f.x += input.move * FIGHTER.walkSpeed * STEP;
      } else {
        f.state = STATE_IDLE; f.vx = 0;
      }
      if (input.jump && f.onGround) {
        f.vy = -FIGHTER.jumpSpeed; f.onGround = false; f.state = STATE_JUMP;
        return EVENT_JUMP;
      }
      // An attack pressed in the air is buffered and comes out on landing.
      if (input.attack && !f.onGround) { f.buffered = input.attack; f.bufferFrames = 45; }
      if (f.bufferFrames > 0) f.bufferFrames -= 1;
      const want = f.onGround ? (input.attack || (f.bufferFrames > 0 ? f.buffered : null)) : null;
      if (want) { f.buffered = null; f.bufferFrames = 0; startAttack(f, want); }
    }
    // Air physics and knockback slide.
    if (!f.onGround) {
      f.vy += FIGHTER.gravity * STEP;
      f.y += f.vy * STEP;
      if (f.y >= FIELD.groundY) { f.y = FIELD.groundY; f.vy = 0; f.onGround = true; if (f.state === STATE_JUMP) { f.state = STATE_IDLE; f.stateFrame = 0; } }
    }
    if (f.state === STATE_HIT || f.state === STATE_BLOCKSTUN) {
      f.x += f.vx * STEP; f.vx *= 0.86;
    }
    f.x = Math.max(50, Math.min(FIELD.width - 50, f.x));
    return 0;
  }

  function faceEachOther() {
    const [a, b] = fighters;
    if (a.onGround && b.onGround && a.state !== STATE_ATTACK && a.state !== STATE_HIT && a.state !== STATE_KO) a.facing = a.x < b.x ? 1 : -1;
    if (b.onGround && a.onGround && b.state !== STATE_ATTACK && b.state !== STATE_HIT && b.state !== STATE_KO) b.facing = b.x < a.x ? 1 : -1;
  }

  function pushApart() {
    const [a, b] = fighters;
    const min = FIGHTER.pushRadius * 2;
    const dx = b.x - a.x;
    if (Math.abs(dx) >= min || Math.abs(a.y - b.y) > 100) return;
    const push = (min - Math.abs(dx)) / 2;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(50, a.x - dir * push);
    b.x = Math.min(FIELD.width - 50, b.x + dir * push);
  }

  function endRound(winnerIndex) {
    state.roundWinner = winnerIndex;
    if (winnerIndex >= 0) fighters[winnerIndex].wins += 1;
    state.phase = PHASE_ROUND_END; state.phaseTime = 0;
    if (winnerIndex >= 0 && fighters[winnerIndex].wins >= ROUNDS_TO_WIN) {
      state.winner = winnerIndex;
    }
    return EVENT_ROUND;
  }

  function step(dt, p1, p2) {
    let events = 0;
    state.elapsed += dt;
    state.phaseTime += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (state.hitstop > 0) {
      state.hitstop = Math.max(0, state.hitstop - dt);
      return events;
    }
    if (state.phase === PHASE_INTRO) {
      if (state.phaseTime >= 1.1) { state.phase = PHASE_FIGHT; state.phaseTime = 0; }
      return events;
    }
    if (state.phase === PHASE_ROUND_END) {
      // Let the loser lie and the winner idle for a beat, then the next round.
      updateFighter(fighters[0], fighters[1], { move: 0, jump: false, crouch: false, block: false, attack: null });
      updateFighter(fighters[1], fighters[0], { move: 0, jump: false, crouch: false, block: false, attack: null });
      if (state.phaseTime >= 2.4) {
        if (state.winner >= 0) { state.phase = PHASE_MATCH_END; state.phaseTime = 0; return events | EVENT_MATCH; }
        state.round += 1; state.timer = ROUND_TIME;
        resetPositions();
        state.phase = PHASE_INTRO; state.phaseTime = 0;
      }
      return events;
    }
    if (state.phase === PHASE_MATCH_END) return events;
    // PHASE_FIGHT
    state.timer = Math.max(0, state.timer - dt);
    events |= updateFighter(fighters[0], fighters[1], p1) || 0;
    events |= updateFighter(fighters[1], fighters[0], p2) || 0;
    faceEachOther();
    pushApart();
    events |= tryHit(fighters[0], fighters[1]);
    events |= tryHit(fighters[1], fighters[0]);
    if (events & EVENT_KO) {
      const loser = fighters[0].ko ? 0 : 1;
      return events | endRound(1 - loser);
    }
    if (state.timer <= 0) {
      const [a, b] = fighters;
      if (a.hp === b.hp) return events | endRound(-1);
      return events | endRound(a.hp > b.hp ? 0 : 1);
    }
    return events;
  }

  reset();
  return { state, reset, step, fighterHeight };
}
