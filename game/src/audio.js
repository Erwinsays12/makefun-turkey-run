// Sound, synthesised with WebAudio: no audio files, no network. The context is
// created on the first user gesture, so autoplay rules never block the game.
// Every effect is a short oscillator or noise burst; a gobble is a run of
// descending square-wave blips, because that is what a turkey sounds like.

export function createAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      const length = Math.floor(context.sampleRate * 0.25);
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function noise(duration, volume, filterFreq, when = 0) {
    const ctx = ensure();
    if (!ctx || muted || !noiseBuffer) return;
    const start = ctx.currentTime + when;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start(start);
    source.stop(start + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    jump() {
      tone(280, 620, 0.14, 'sine', 0.16);
    },
    doubleJump() {
      tone(420, 880, 0.12, 'sine', 0.14);
    },
    corn() {
      tone(880, 880, 0.07, 'triangle', 0.16);
      tone(1318, 1318, 0.1, 'triangle', 0.14, 0.06);
    },
    feather() {
      tone(660, 660, 0.08, 'triangle', 0.16);
      tone(990, 990, 0.08, 'triangle', 0.16, 0.07);
      tone(1320, 1320, 0.12, 'triangle', 0.14, 0.14);
    },
    hit() {
      tone(160, 60, 0.22, 'sawtooth', 0.22);
      noise(0.18, 0.2, 300);
    },
    hide() {
      noise(0.3, 0.12, 1200);
    },
    stage() {
      tone(523, 523, 0.1, 'triangle', 0.14);
      tone(659, 659, 0.1, 'triangle', 0.14, 0.09);
      tone(784, 784, 0.16, 'triangle', 0.14, 0.18);
    },
    gobble() {
      for (let i = 0; i < 5; i += 1) tone(320 - i * 28, 220 - i * 20, 0.09, 'square', 0.09, i * 0.09);
    },
    caught() {
      tone(300, 55, 0.7, 'sawtooth', 0.22);
      tone(150, 40, 0.7, 'square', 0.1, 0.1);
    },
    escaped() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      notes.forEach((note, i) => tone(note, note, 0.14, 'triangle', 0.15, i * 0.11));
    },
  };
}
