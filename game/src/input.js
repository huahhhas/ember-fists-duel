// Keyboard and pointer input for two players on one keyboard.
// Player 1: A/D move, W jump, S crouch/block, F jab, G heavy, H kick, T special.
// Player 2: Arrow keys move/jump/crouch-block, K jab, L heavy, M kick, N special.
// Held keys give movement; attack keys are one-shot presses queued as a move
// name and taken once by the loop, so a press between frames is never lost.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1 = {
  left: new Set(['KeyA']), right: new Set(['KeyD']),
  jump: new Set(['KeyW']), block: new Set(['KeyS']),
  jab: new Set(['KeyF']), heavy: new Set(['KeyG']),
  kick: new Set(['KeyH']), special: new Set(['KeyT']),
};
const P2 = {
  left: new Set(['ArrowLeft']), right: new Set(['ArrowRight']),
  jump: new Set(['ArrowUp']), block: new Set(['ArrowDown']),
  jab: new Set(['KeyK']), heavy: new Set(['KeyL']),
  kick: new Set(['KeyM']), special: new Set(['KeyN']),
};
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

function makePad(def) {
  return {
    left: false, right: false, jump: false, block: false,
    attack: null, jumpQueued: false,
    press(code) {
      if (def.left.has(code)) this.left = true;
      else if (def.right.has(code)) this.right = true;
      else if (def.jump.has(code)) { if (!this.jumpHeld) this.jumpQueued = true; this.jumpHeld = true; }
      else if (def.block.has(code)) this.block = true;
      else if (def.jab.has(code)) this.attack = 'jab';
      else if (def.heavy.has(code)) this.attack = 'heavy';
      else if (def.kick.has(code)) this.attack = 'kick';
      else if (def.special.has(code)) this.attack = 'upper';
      else return false;
      return true;
    },
    release(code) {
      if (def.left.has(code)) this.left = false;
      else if (def.right.has(code)) this.right = false;
      else if (def.jump.has(code)) this.jumpHeld = false;
      else if (def.block.has(code)) this.block = false;
      else return false;
      return true;
    },
    read() {
      const out = {
        move: (this.right ? 1 : 0) - (this.left ? 1 : 0),
        jump: this.jumpQueued, crouch: this.block,
        block: this.block, attack: this.attack,
      };
      this.jumpQueued = false; this.attack = null;
      return out;
    },
  };
}

export function createInput(target) {
  const p1 = makePad(P1);
  const p2 = makePad(P2);
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (p1.press(event.code) || p2.press(event.code)) { event.preventDefault(); return; }
    if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; event.preventDefault(); }
  });
  window.addEventListener('keyup', (event) => { p1.release(event.code); p2.release(event.code); });
  window.addEventListener('blur', () => {
    p1.left = p1.right = p1.block = false; p1.attack = null; p1.jumpQueued = false;
    p2.left = p2.right = p2.block = false; p2.attack = null; p2.jumpQueued = false;
  });
  target.addEventListener('pointerdown', () => { actions |= ACTION_CONFIRM; });

  return {
    readPads() { return [p1.read(), p2.read()]; },
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
