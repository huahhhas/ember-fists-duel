// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// small scripted autopilot that presses real keys (walk in, jab, kick, block,
// uppercut), so every frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { move: 0, jump: false, crouch: false, block: false, attack: null };

function pad(move, attack, block) {
  return { move, jump: false, crouch: false, block: !!block, attack: attack || null };
}

/** P1 walks toward P2 and throws a rotating set of attacks; P2 blocks sometimes. */
function playPilot(state, stepIndex) {
  const [a, b] = state.fighters;
  const dist = Math.abs(b.x - a.x);
  const cycle = Math.floor(stepIndex / 24) % 5;
  if (dist > 95) return [pad(a.x < b.x ? 1 : -1, null, false), pad(0, null, stepIndex % 90 < 20)];
  const attacks = ['jab', 'kick', 'heavy', 'jab', 'upper'];
  const attack = cycle === 4 && a.meter >= 50 ? 'upper' : attacks[cycle];
  return [pad(0, attack, false), pad(0, null, stepIndex % 60 < 18)];
}

/** P1 fights hard and P2 mostly stands and takes it, so the end scene is a K.O. */
function endPilot(state, stepIndex) {
  const [a, b] = state.fighters;
  const dist = Math.abs(b.x - a.x);
  if (state.phase === PHASE_ROUND_END || state.phase === PHASE_MATCH_END) return [IDLE, IDLE];
  if (dist > 90) return [pad(a.x < b.x ? 1 : -1, null, false), IDLE];
  const cycle = Math.floor(stepIndex / 20) % 4;
  const attacks = ['heavy', 'kick', 'jab', 'upper'];
  const attack = cycle === 3 && a.meter >= 50 ? 'upper' : attacks[cycle];
  return [pad(0, attack, false), pad(0, null, false)];
}

export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    // Title: let the fighters idle on the stage for a few seconds.
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, IDLE, IDLE);
    // The intro is over by then; put the title fighters back at their marks.
    state.fighters[0].x = 380; state.fighters[1].x = 1280 - 380;
    return { screen: SCREEN_TITLE };
  }
  const pilot = name === 'end' ? endPilot : playPilot;
  const limit = name === 'end' ? 2400 : 1500;
  for (let i = 0; i < limit; i += 1) {
    const [p1, p2] = pilot(state, i);
    const events = world.step(STEP, p1, p2);
    if (name === 'end' && state.phase === PHASE_MATCH_END) break;
    // Play scene: stop on a landed hit once P2 is hurt, so the frame shows
    // the fighters close together with hit sparks still in the air.
    if (name === 'play' && i > 600 && state.fighters[1].hp < 78 && events & 1) break;
    if (name === 'play' && i > 900 && state.fighters[1].hp < 62) break;
  }
  if (name === 'end') {
    // Make sure the frame shows the match decided, even if the scripted
    // fight ran long: finish the round the honest way if one is still going.
    if (state.phase !== PHASE_MATCH_END) {
      // Force the last round's decision by letting P1 land the final blows.
      for (let i = 0; i < 1200 && state.phase !== PHASE_MATCH_END; i += 1) {
        const [p1, p2] = endPilot(state, 10000 + i);
        world.step(STEP, p1, p2);
      }
    }
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_PLAY };
}
