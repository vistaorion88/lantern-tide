// Lantern Tide — tiny synthesized sounds, no audio files. A lazy
// WebAudio context: cast whoosh, splash, the bite plink, reel clicks,
// a little fanfare for a landed fish and a sad slide for an escape.
let ctx = null;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  const a = ac();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * dur);
  const buffer = a.createBuffer(1, len, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t0);
}

export function playSound(kind, muted) {
  if (muted) return;
  switch (kind) {
    case 'cast': noise(0.35, 0.06, 1600); break;
    case 'splash': noise(0.28, 0.14, 700); tone(320, 0.18, 'sine', 0.05, 140); break;
    case 'bite': tone(1180, 0.12, 'triangle', 0.16); tone(1560, 0.16, 'triangle', 0.14, null, 0.09); break;
    case 'hook': tone(520, 0.14, 'triangle', 0.15, 880); noise(0.2, 0.1, 900); break;
    case 'surge': noise(0.3, 0.09, 1100); break;
    case 'caught':
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, null, i * 0.11));
      break;
    case 'escape': case 'miss': case 'scare': tone(420, 0.4, 'sine', 0.1, 190); break;
    case 'snap': noise(0.12, 0.2, 2400); tone(300, 0.35, 'sawtooth', 0.06, 120, 0.05); break;
    case 'buy': tone(880, 0.12, 'triangle', 0.13); tone(1320, 0.18, 'triangle', 0.12, null, 0.09); break;
    case 'deny': tone(190, 0.2, 'square', 0.06); break;
    case 'dayend': [392, 494, 587, 784].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.16)); break;
    case 'start': tone(659, 0.16, 'triangle', 0.12); tone(988, 0.22, 'triangle', 0.11, null, 0.1); break;
  }
}
