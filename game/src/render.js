// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 arena is scaled to fit the window and centred. Fighters are drawn
// as original vector characters — Raya Ember, a bulky flame-crested brawler,
// and Soren Gale, a slim scarf-wearing duellist — over a sunset festival
// arena with lanterns and a crowd. No images, no fonts loaded, no network.
import { FIELD, FONT, MAX_HP, MAX_METER, PALETTE } from './config.js';
import { FIGHTERS, moveOf } from './fighters.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 680, line: 32 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x, y, angle, len, width, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.fillRect(0, -width / 2, len, width);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const shownHp = [MAX_HP, MAX_HP];
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight || 400}-${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight || 400} ${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.fillText(value, x, y);
  }

  function drawArena(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Low sun and its glow.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath(); ctx.arc(640, 470, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,210,122,0.18)';
    ctx.beginPath(); ctx.arc(640, 470, 130, 0, Math.PI * 2); ctx.fill();
    // Mountains, far then near.
    ctx.fillStyle = PALETTE.mountainFar;
    ctx.beginPath(); ctx.moveTo(0, 560);
    ctx.lineTo(180, 380); ctx.lineTo(360, 540); ctx.lineTo(560, 400);
    ctx.lineTo(760, 550); ctx.lineTo(960, 390); ctx.lineTo(1140, 540);
    ctx.lineTo(1280, 470); ctx.lineTo(1280, 612); ctx.lineTo(0, 612); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.mountainNear;
    ctx.beginPath(); ctx.moveTo(0, 612); ctx.lineTo(0, 540);
    ctx.lineTo(220, 470); ctx.lineTo(420, 580); ctx.lineTo(700, 470);
    ctx.lineTo(940, 580); ctx.lineTo(1130, 480); ctx.lineTo(1280, 560);
    ctx.lineTo(1280, 612); ctx.closePath(); ctx.fill();
    // Festival arch over the ring.
    ctx.strokeStyle = '#5e2b3a'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(90, 612); ctx.quadraticCurveTo(90, 300, 640, 300); ctx.quadraticCurveTo(1190, 300, 1190, 612); ctx.stroke();
    ctx.strokeStyle = PALETTE.lantern; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(90, 612); ctx.quadraticCurveTo(90, 300, 640, 300); ctx.quadraticCurveTo(1190, 300, 1190, 612); ctx.stroke();
    // Paper lanterns swaying gently.
    for (let i = 0; i < 7; i += 1) {
      const lx = 200 + i * 150;
      const sway = Math.sin(time * 1.1 + i * 1.7) * 6;
      const ly = 330 + (i % 2) * 26;
      ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, 306); ctx.lineTo(lx + sway, ly - 16); ctx.stroke();
      ctx.fillStyle = i % 2 ? PALETTE.lantern : '#ff5a6e';
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(lx + sway - 2, ly - 14, 4, 28);
    }
    // Ground and ring.
    ctx.fillStyle = PALETTE.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.groundLine;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 4);
    ctx.strokeStyle = 'rgba(255,157,60,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(120, FIELD.groundY + 58); ctx.lineTo(1160, FIELD.groundY + 58); ctx.stroke();
    // Crowd silhouettes along the back of the ring.
    ctx.fillStyle = 'rgba(10,6,18,0.55)';
    for (let i = 0; i < 26; i += 1) {
      const cx = 30 + i * 49;
      const bounce = Math.sin(time * 2 + i * 2.3) * 2;
      ctx.beginPath(); ctx.arc(cx, FIELD.groundY - 14 + bounce, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(cx - 11, FIELD.groundY - 8 + bounce, 22, 12);
    }
  }

  function drawFighter(f, time) {
    const def = f.def;
    const bulky = def.build === 'bulky';
    const h = f.state === 'crouch' || f.state === 'block' ? 92 : 132;
    const w = bulky ? 62 : 48;
    const feetY = f.y;
    const cx = f.x;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(time * 3 + f.index * 2) * 2 : 0;
    const topY = feetY - h + bob;
    ctx.save();
    ctx.translate(cx, feetY);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 4, w * 0.75, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (f.state === 'ko') {
      // Lying flat, face up.
      ctx.rotate(dir * Math.PI * 0.5 * 0.94);
      ctx.translate(0, -h / 2);
      drawBody(f, def, bulky, w, h, topY - feetY, 0);
      ctx.restore();
      return;
    }
    const lean = f.state === 'hit' ? -dir * 0.22 : f.state === 'attack' && f.attack === 'upper' ? dir * 0.12 : 0;
    ctx.rotate(lean);
    if (f.flash > 0) ctx.globalAlpha = 0.65;
    drawBody(f, def, bulky, w, h, topY - feetY, time);
    ctx.restore();
  }

  function drawBody(f, def, bulky, w, h, topOffset, time) {
    const dir = f.facing;
    const crouch = f.state === 'crouch' || f.state === 'block';
    const hipY = -h * 0.42;
    const shoulderY = -h * 0.78;
    const legLen = h * 0.42;
    const armLen = bulky ? 46 : 42;
    // Legs: front leg steps forward when walking, both bend when crouched.
    const walkSwing = f.state === 'walk' ? Math.sin(time * 10 + f.index * 3) * 0.45 : 0;
    const bend = crouch ? 0.5 : 0.12;
    limb(ctx, -6, hipY, Math.PI / 2 + bend + walkSwing, legLen, bulky ? 15 : 11, def.pants);
    limb(ctx, 8, hipY, Math.PI / 2 - bend - walkSwing, legLen, bulky ? 15 : 11, def.pants);
    // Torso.
    ctx.fillStyle = def.color;
    rr(ctx, -w / 2, shoulderY, w, h * 0.42, 10); ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-w / 2, hipY - 8, w, 10);
    ctx.fillStyle = def.accent;
    ctx.fillRect(-w / 2, hipY - 8, w, 3);
    // Belt knot / sash.
    ctx.fillStyle = def.accent;
    ctx.fillRect(dir * w * 0.18, hipY - 6, 8, 14);
    // Arms depend on the pose.
    const shoulderX = dir * (w / 2 - 4);
    if (f.state === 'attack' && f.attack) {
      const move = moveOf(f.attack);
      const frame = f.attackFrame;
      const ext = frame >= move.startup && frame < move.startup + move.active ? 1 : frame < move.startup ? frame / move.startup : 0.6;
      if (f.attack === 'kick') {
        limb(ctx, 0, hipY, dir > 0 ? -0.15 : Math.PI + 0.15, 62 * ext + 18, bulky ? 14 : 11, def.pants);
        limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? 0.5 : Math.PI - 0.5, armLen * 0.7, 11, def.skin);
      } else if (f.attack === 'upper') {
        limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? -Math.PI / 2 + 0.25 : -Math.PI / 2 - 0.25, armLen + 26 * ext, 13, def.skin);
        limb(ctx, -shoulderX, shoulderY + 8, dir > 0 ? 0.9 : Math.PI - 0.9, armLen * 0.7, 11, def.skin);
      } else {
        // Jab / heavy: one fist drives forward, the other guards the chin.
        limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? 0 : Math.PI, armLen + (f.attack === 'heavy' ? 26 : 16) * ext, f.attack === 'heavy' ? 15 : 12, def.skin);
        limb(ctx, -shoulderX, shoulderY + 8, dir > 0 ? -0.7 : Math.PI + 0.7, armLen * 0.6, 11, def.skin);
        if (f.attack === 'heavy') {
          ctx.fillStyle = def.specialColor;
          ctx.beginPath(); ctx.arc(shoulderX + dir * (armLen + 26 * ext), shoulderY + 6, 9, 0, Math.PI * 2); ctx.fill();
        }
      }
    } else if (f.state === 'block' || f.state === 'blockstun') {
      limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? -0.5 : Math.PI + 0.5, armLen * 0.8, 12, def.skin);
      limb(ctx, -shoulderX, shoulderY + 8, dir > 0 ? -0.9 : Math.PI + 0.9, armLen * 0.8, 12, def.skin);
      ctx.fillStyle = 'rgba(127,232,255,0.35)';
      rr(ctx, -w / 2 - 14, shoulderY - 26, 12, 64, 6); ctx.fill();
    } else if (f.state === 'hit') {
      limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? 2.6 : Math.PI - 2.6, armLen, 11, def.skin);
      limb(ctx, -shoulderX, shoulderY + 8, dir > 0 ? 2.2 : Math.PI - 2.2, armLen, 11, def.skin);
    } else {
      // Guard: fists up, ready.
      const guardBob = Math.sin(time * 3 + f.index) * 0.08;
      limb(ctx, shoulderX, shoulderY + 6, dir > 0 ? -0.55 + guardBob : Math.PI + 0.55 - guardBob, armLen * 0.72, 12, def.skin);
      limb(ctx, -shoulderX, shoulderY + 8, dir > 0 ? -0.35 : Math.PI + 0.35, armLen * 0.66, 11, def.skin);
    }
    // Head.
    const headY = shoulderY - 16;
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(0, headY, bulky ? 17 : 15, 0, Math.PI * 2); ctx.fill();
    // Eyes look toward the opponent.
    ctx.fillStyle = '#1a1020';
    ctx.beginPath(); ctx.arc(dir * 6, headY - 2, 2.6, 0, Math.PI * 2); ctx.fill();
    if (bulky) {
      // Raya's flame crest.
      ctx.fillStyle = def.hair;
      ctx.beginPath();
      ctx.moveTo(-14, headY - 8);
      ctx.quadraticCurveTo(-18, headY - 34, -6, headY - 24);
      ctx.quadraticCurveTo(-2, headY - 42, 4, headY - 26);
      ctx.quadraticCurveTo(12, headY - 38, 14, headY - 10);
      ctx.quadraticCurveTo(0, headY - 18, -14, headY - 8);
      ctx.fill();
      ctx.fillStyle = def.dark;
      ctx.fillRect(-16, headY + 4, 32, 4);
    } else {
      // Soren's tied-back hair and flowing scarf.
      ctx.fillStyle = def.hair;
      ctx.beginPath(); ctx.arc(-2, headY - 6, 14, Math.PI * 0.8, Math.PI * 2.1); ctx.fill();
      ctx.fillRect(-16, headY - 10, 8, 22);
      const wave = Math.sin(time * 4 + f.index * 2) * 5;
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.moveTo(-dir * 6, shoulderY + 2);
      ctx.quadraticCurveTo(-dir * 34, shoulderY + 2 + wave, -dir * 52, shoulderY + 10 + wave);
      ctx.quadraticCurveTo(-dir * 34, shoulderY + 14 + wave, -dir * 6, shoulderY + 12);
      ctx.closePath(); ctx.fill();
    }
    // Hit flash overlay.
    if (f.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      rr(ctx, -w / 2, shoulderY - 30, w, h * 0.42 + 34, 10); ctx.fill();
    }
  }

  function drawSparks(state) {
    for (const p of state.particles) {
      const a = Math.max(0, p.life / p.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, (p.size * a + 1) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function healthBar(x, y, w, hp, shown, flip, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x, y, w, 26, 6); ctx.fill();
    const frac = Math.max(0, hp / MAX_HP);
    const shownFrac = Math.max(0, shown / MAX_HP);
    // White chip damage trails behind the real bar.
    ctx.fillStyle = PALETTE.chip;
    if (flip) ctx.fillRect(x + w - shownFrac * w, y + 3, shownFrac * w, 20);
    else ctx.fillRect(x + 3, y + 3, shownFrac * w - 6 > 0 ? shownFrac * w - 6 : 0, 20);
    ctx.fillStyle = frac > 0.5 ? PALETTE.hpHigh : frac > 0.25 ? PALETTE.hpMid : PALETTE.hpLow;
    if (flip) ctx.fillRect(x + w - frac * w, y + 3, frac * w, 20);
    else ctx.fillRect(x + 3, y + 3, Math.max(0, frac * w - 6), 20);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    rr(ctx, x, y, w, 26, 6); ctx.stroke();
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      const target = f.hp;
      shownHp[i] += (target - shownHp[i]) * 0.06;
      if (Math.abs(target - shownHp[i]) < 0.4) shownHp[i] = target;
    }
    // Names and round pips.
    text(FIGHTERS[0].fullName.toUpperCase(), 40, 34, 26, FIGHTERS[0].color, 'left', 800);
    text(FIGHTERS[1].fullName.toUpperCase(), 1240, 34, 26, FIGHTERS[1].color, 'right', 800);
    healthBar(40, 44, 480, a.hp, shownHp[0], false);
    healthBar(760, 44, 480, b.hp, shownHp[1], true);
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.wins ? PALETTE.sun : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(56 + i * 26, 88, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.wins ? PALETTE.sun : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1224 - i * 26, 88, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Timer in a circle.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.stroke();
    text(String(Math.ceil(state.timer)), 640, 74, 34, state.timer <= 10 ? '#ff6b6b' : PALETTE.text, 'center', 800);
    text(`ROUND ${state.round}`, 640, 118, 18, PALETTE.muted, 'center', 700);
    // Meter bars.
    for (let i = 0; i < 2; i += 1) {
      const f = state.fighters[i];
      const mx = i === 0 ? 40 : 760;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, mx, 100, 480, 12, 6); ctx.fill();
      const frac = f.meter / MAX_METER;
      ctx.fillStyle = frac >= 0.5 ? PALETTE.meterFull : PALETTE.meter;
      if (i === 0) ctx.fillRect(mx + 2, 102, Math.max(0, frac * 476), 8);
      else ctx.fillRect(mx + 480 - 2 - Math.max(0, frac * 476), 102, Math.max(0, frac * 476), 8);
      text(i === 0 ? 'EMBER METER — T for Uppercut' : 'GALE METER — N for Uppercut', i === 0 ? 40 : 1240, 132, 13, PALETTE.muted, i === 0 ? 'left' : 'right', 600);
    }
    // Move hint during the fight.
    text('P1: A/D move · W jump · S block · F jab · G heavy · H kick · T special', 40, 700, 15, 'rgba(255,243,224,0.65)', 'left');
    text('P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · M kick · N special', 1240, 700, 15, 'rgba(255,243,224,0.65)', 'right');
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = 150 + lines.length * PANEL.line + 66;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    ctx.fillStyle = 'rgba(10,6,18,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    rr(ctx, x, y, PANEL.width, height, 14); ctx.fill();
    ctx.strokeStyle = accent || PALETTE.panelEdge; ctx.lineWidth = 3;
    rr(ctx, x, y, PANEL.width, height, 14); ctx.stroke();
    ctx.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.text, 'center', 900);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 128 + i * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 23, PALETTE.lantern, 'center', 700);
  }

  function drawBanner(main, sub, color) {
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(10,6,18,0.45)';
    ctx.fillRect(0, 210, FIELD.width, 150);
    text(main, FIELD.width / 2, 300, 84, color || PALETTE.text, 'center', 900);
    if (sub) text(sub, FIELD.width / 2, 344, 26, PALETTE.muted, 'center', 700);
  }

  function draw(state, screen, time) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    const shakeY = state.shake ? (Math.random() - 0.5) * state.shake : 0;
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawArena(time);
    for (const f of state.fighters) drawFighter(f, time);
    drawSparks(state);
    if (screen === SCREEN_TITLE) {
      drawHud(state);
      // Title banner at the top and the prompt at the bottom: the arena and
      // both fighters stay visible between them, nothing is dimmed out.
      const bx = (FIELD.width - 780) / 2;
      ctx.fillStyle = 'rgba(28,20,40,0.88)';
      rr(ctx, bx, 140, 780, 132, 14); ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
      rr(ctx, bx, 140, 780, 132, 14); ctx.stroke();
      ctx.textBaseline = 'alphabetic';
      text('EMBER FISTS', FIELD.width / 2, 208, 58, PALETTE.text, 'center', 900);
      text('Raya Ember  vs  Soren Gale  —  best of three rounds, 60 seconds a round', FIELD.width / 2, 248, 20, PALETTE.muted, 'center');
      text('Jab is fast and short  ·  Kick reaches far  ·  Heavy hits hard  ·  Block with S / ↓', FIELD.width / 2, 596, 19, PALETTE.text, 'center', 600);
      text('Build meter and spend 50 on an Uppercut  —  T for Raya, N for Soren', FIELD.width / 2, 624, 19, PALETTE.muted, 'center');
      text('Press Space or click to fight', FIELD.width / 2, 668, 26, PALETTE.lantern, 'center', 700);
      return;
    }
    drawHud(state);
    if (state.phase === 'intro') {
      drawBanner(`ROUND ${state.round}`, state.phaseTime < 0.55 ? 'Get ready…' : 'FIGHT!', state.phaseTime < 0.55 ? PALETTE.text : PALETTE.sun);
    } else if (state.phase === 'roundEnd') {
      const w = state.roundWinner;
      if (w >= 0) drawBanner(state.fighters[w].hp <= 0 ? 'DOUBLE K.O.' : 'K.O.!', `${FIGHTERS[w].fullName} takes round ${state.round}`, FIGHTERS[w].color);
      else drawBanner('DRAW', 'Nobody takes the round', PALETTE.text);
    } else if (state.phase === 'matchEnd') {
      const w = state.winner;
      drawPanel(`${FIGHTERS[w].name} WINS THE MATCH`, [
        `${FIGHTERS[w].fullName} — ${FIGHTERS[w].tagline}.`,
        `Final rounds: ${state.fighters[0].wins} – ${state.fighters[1].wins}.`,
        'First to two rounds. Rematch and settle it again.',
      ], 'Press Space or click for a rematch', FIGHTERS[w].color);
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The fighters wait for you.'], 'Press P to resume', PALETTE.gale);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
