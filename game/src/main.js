// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. Screens: title, fight, paused, match over.
// ?seed=N fixes the random sparks. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL, PHASE_MATCH_END, PHASE_ROUND_END } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
window.__emberFists = world;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the count then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  // Keep repainting: a late window resize clears the canvas, and the shot
  // must still show the scene when the screenshot is taken after it.
  function paint() {
    renderer.draw(world.state, scene.screen, performance.now() / 1000);
    painted += 1;
    if (painted === 2) window.__shotReady = true;
    requestAnimationFrame(paint);
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startMatch() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Fight! Raya Ember versus Soren Gale. First to two rounds.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    const w = world.state.winner;
    if (w >= 0) {
      best += 1;
      saveBest(best);
    }
    announce(w >= 0 ? `${world.state.fighters[w].def.fullName} wins the match.` : 'Match over.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startMatch();
    else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playEvents(events) {
    if (events & EVENT_SPECIAL) audio.special();
    else if (events & EVENT_KO) audio.ko();
    else if (events & EVENT_HIT) audio.heavy();
    else if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_ROUND) audio.round();
    if (events & EVENT_MATCH) { audio.win(); endMatch(); }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const [p1, p2] = input.readPads();
    const events = world.step(STEP, p1, p2);
    playEvents(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else if (screen === SCREEN_TITLE) {
      // The title backdrop idles: fighters breathe on the stage.
      while (accumulator >= STEP) {
        world.step(STEP, { move: 0, jump: false, crouch: false, block: false, attack: null }, { move: 0, jump: false, crouch: false, block: false, attack: null });
        accumulator -= STEP;
        if (world.state.phase === PHASE_MATCH_END || world.state.phase === PHASE_ROUND_END) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Ember Fists. Press Space or click to fight. Player 1: A D W S F G H T. Player 2: arrows, K L M N.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
