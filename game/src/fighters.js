// The two fighters and every move they can throw. All numbers are in frames
// at 60 fps: startup (before the hit lands), active (the hit is out), recovery
// (after it, before you can act again). Reach is in arena pixels from the
// fighter's centre; damage is hit points out of 100.
export const MOVE = {
  jab: { startup: 5, active: 3, recovery: 8, reach: 78, damage: 6, knockback: 130, hitstun: 13, hitstop: 0.05, meter: 8, label: 'Jab' },
  heavy: { startup: 12, active: 4, recovery: 17, reach: 88, damage: 12, knockback: 300, hitstun: 20, hitstop: 0.09, meter: 14, label: 'Heavy' },
  kick: { startup: 9, active: 4, recovery: 14, reach: 112, damage: 9, knockback: 210, hitstun: 16, hitstop: 0.07, meter: 11, label: 'Kick' },
  upper: { startup: 15, active: 5, recovery: 22, reach: 84, damage: 16, knockback: 420, hitstun: 26, hitstop: 0.12, meter: 0, label: 'Ember Uppercut', cost: 50 },
};

export const FIGHTERS = [
  {
    id: 'ember',
    name: 'RAYA',
    title: 'Ember',
    fullName: 'Raya Ember',
    tagline: 'The forge-fire brawler',
    color: '#ff5a2a',
    dark: '#c22e12',
    hair: '#ffb03a',
    skin: '#e8a06a',
    pants: '#3a1f2e',
    accent: '#ffd27a',
    specialName: 'Ember Uppercut',
    specialColor: '#ff7a1a',
    // A bulky, square-shouldered brawler with a wild flame crest.
    build: 'bulky',
  },
  {
    id: 'gale',
    name: 'SOREN',
    title: 'Gale',
    fullName: 'Soren Gale',
    tagline: 'The storm-wind duellist',
    color: '#2ec8d8',
    dark: '#0f7d9e',
    hair: '#e8fbff',
    skin: '#c98d5f',
    pants: '#12283a',
    accent: '#bff3ff',
    specialName: 'Gale Uppercut',
    specialColor: '#7fe8ff',
    // A slim, long-limbed duellist with a flowing scarf and tied-back hair.
    build: 'slim',
  },
];

export function moveOf(name) {
  return MOVE[name];
}

/** Meter gained by the attacker on a landed hit, and by the defender on a block. */
export const METER_ON_HIT = 1;
export const METER_ON_BLOCK = 6;
export const CHIP_DAMAGE = 1;
export const BLOCK_DAMAGE_FACTOR = 0;
