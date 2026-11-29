// Synthesised sound effects with WebAudio: no audio files, nothing copied.
// Every effect is a short oscillator or noise burst, built on the first user
// gesture so browsers allow it; in screenshot mode nothing is ever started.
export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || ctx.state === 'suspended') return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, low) {
    if (!ensure() || ctx.state === 'suspended') return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = low;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t);
  }

  return {
    unlock() { if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    jab() { noise(0.08, 0.5, 1800); tone(180, 0.07, 'square', 0.25, 90); },
    heavy() { noise(0.14, 0.8, 900); tone(120, 0.14, 'square', 0.4, 55); },
    kick() { noise(0.11, 0.7, 1200); tone(150, 0.1, 'triangle', 0.35, 70); },
    block() { tone(320, 0.06, 'square', 0.2, 260); noise(0.05, 0.3, 3000); },
    special() { tone(220, 0.3, 'sawtooth', 0.35, 880); noise(0.25, 0.5, 2400); },
    jump() { tone(300, 0.12, 'sine', 0.18, 520); },
    ko() { tone(90, 0.5, 'sawtooth', 0.5, 40); noise(0.4, 0.8, 600); },
    round() { tone(660, 0.12, 'square', 0.3); setTimeout(() => tone(880, 0.2, 'square', 0.3), 130); },
    win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.35), i * 140)); },
  };
}
