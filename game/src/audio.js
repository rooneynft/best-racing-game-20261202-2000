// Sound, generated with WebAudio: engine hum, skid, countdown beeps, finish jingle.
// No audio files. Silent until the first user gesture, and never crashes headless.
export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let skidGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'square';
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineOsc.connect(filter);
      engineOsc2.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      engineOsc2.start();
      // Skid: looped noise through a bandpass.
      const len = ctx.sampleRate * 0.5;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1100;
      skidGain = ctx.createGain();
      skidGain.gain.value = 0;
      noise.connect(band);
      band.connect(skidGain);
      skidGain.connect(ctx.destination);
      noise.start();
      return true;
    } catch {
      return false;
    }
  }

  function beep(freq, dur, when = 0, vol = 0.18) {
    if (!ctx || muted) return;
    try {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, ctx.currentTime + when);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(ctx.currentTime + when);
      o.stop(ctx.currentTime + when + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setMuted(m) { muted = m; if (engineGain) engineGain.gain.value = 0; },
    isMuted() { return muted; },
    engine(speedPercent, drifting, nitro) {
      if (!ctx || muted || !engineGain) return;
      try {
        const f = 55 + speedPercent * 165 + (nitro ? 25 : 0);
        engineOsc.frequency.setTargetAtTime(f, ctx.currentTime, 0.05);
        engineOsc2.frequency.setTargetAtTime(f * 0.5 + 3, ctx.currentTime, 0.05);
        engineGain.gain.setTargetAtTime(0.05 + speedPercent * 0.05, ctx.currentTime, 0.1);
        skidGain.gain.setTargetAtTime(drifting ? 0.06 : 0, ctx.currentTime, 0.08);
      } catch { /* ignore */ }
    },
    countdownBeep(step) { if (step > 0) beep(440, 0.12); else beep(880, 0.35); },
    lapBeep() { beep(660, 0.1); beep(990, 0.16, 0.12); },
    finishJingle() {
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, i * 0.14, 0.2));
    },
    click() { beep(700, 0.05, 0, 0.1); },
  };
}
