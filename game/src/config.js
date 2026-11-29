// Ember Fists — every tuning number and colour in one place.
// The arena is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 612 };
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;

export const FIGHTER = {
  width: 56,
  height: 132,
  crouchHeight: 92,
  walkSpeed: 260,
  jumpSpeed: 760,
  gravity: 2100,
  pushRadius: 34,
};

export const PALETTE = {
  backdrop: '#14101f',
  skyTop: '#2b1a4d',
  skyMid: '#7a2e4d',
  skyLow: '#e2723f',
  sun: '#ffd27a',
  mountainFar: '#4a2b5e',
  mountainNear: '#33204a',
  ground: '#241a33',
  groundLine: '#3d2b52',
  lantern: '#ff9d3c',
  panel: '#1c1428',
  panelEdge: '#ff9d3c',
  text: '#fff3e0',
  muted: '#c9b8d6',
  ember: '#ff5a2a',
  emberDark: '#c22e12',
  emberHair: '#ffb03a',
  gale: '#2ec8d8',
  galeDark: '#0f7d9e',
  galeHair: '#e8fbff',
  spark: '#ffe066',
  sparkHot: '#ff7a1a',
  hpHigh: '#7ee081',
  hpMid: '#ffc93c',
  hpLow: '#ff4d4d',
  chip: '#ffffff',
  meter: '#ffb03a',
  meterFull: '#ffe066',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'ember-fists.wins';
