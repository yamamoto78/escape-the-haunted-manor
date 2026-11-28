// js/engine/audio.js
// Procedural Web Audio sound engine. No audio files.
// May access AudioContext (browser global) but no other DOM.

let _ctx = null;
let _muted = false;
let _noAudio = false;
let _warningOscillator = null;
let _warningGain = null;
let _warningActive = false;

function getCtx() {
  if (_noAudio) return null;
  if (!_ctx) {
    try {
      _ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
    } catch {
      _noAudio = true;
      return null;
    }
  }
  return _ctx;
}

/**
 * Resume the AudioContext after a user gesture (required by autoplay policy).
 * Call this from the first pointer or keyboard event in main.js.
 */
export function resumeContext() {
  const ctx = getCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

/** Returns true if Web Audio is unavailable on this browser. */
export function isNoAudio() {
  return _noAudio;
}

/** Returns current mute state. */
export function isMuted() {
  return _muted;
}

/**
 * Set muted state. Suspends or resumes the AudioContext accordingly.
 * @param {boolean} val
 */
export function setMuted(val) {
  _muted = val;
  const ctx = getCtx();
  if (!ctx) return;
  if (_muted) {
    stopWarningDrone();
    ctx.suspend().catch(() => {});
  } else {
    ctx.resume().catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Low-level helpers
// ---------------------------------------------------------------------------

function makeGain(ctx, value) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(value, ctx.currentTime);
  return g;
}

function envelope(gainNode, ctx, attack, sustain, release, peakValue = 0.5) {
  const t = ctx.currentTime;
  gainNode.gain.setValueAtTime(0, t);
  gainNode.gain.linearRampToValueAtTime(peakValue, t + attack);
  gainNode.gain.setValueAtTime(peakValue, t + attack + sustain);
  gainNode.gain.linearRampToValueAtTime(0, t + attack + sustain + release);
}

function scheduleOscillator(ctx, type, freq, startOffset, duration, gainNode) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  osc.connect(gainNode);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration);
}

// ---------------------------------------------------------------------------
// Sound recipes
// ---------------------------------------------------------------------------

function playCreak(ctx) {
  const bufferSize = ctx.sampleRate * 0.8;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(300, ctx.currentTime);
  filter.Q.setValueAtTime(8, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(ctx.currentTime);
}

function playClick(ctx) {
  const gain = makeGain(ctx, 0);
  gain.connect(ctx.destination);
  envelope(gain, ctx, 0.002, 0, 0.058, 0.3);
  scheduleOscillator(ctx, "sine", 880, 0, 0.06, gain);
}

function playSuccess(ctx) {
  const freqs = [523, 659, 784];
  freqs.forEach((freq, i) => {
    const gain = makeGain(ctx, 0);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.12;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.01);
    gain.gain.linearRampToValueAtTime(0, t + 0.15);
    scheduleOscillator(ctx, "triangle", freq, i * 0.12, 0.15, gain);
  });
}

function playFail(ctx) {
  const freqs = [220, 207];
  freqs.forEach((freq, i) => {
    const gain = makeGain(ctx, 0);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.18;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.005);
    gain.gain.linearRampToValueAtTime(0, t + 0.15);
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(freq, t);
    osc.detune.setValueAtTime(-10, t);
    osc.connect(gain);
    osc.start(t);
    osc.stop(t + 0.15);
  });
}

function playTick(ctx) {
  const gain = makeGain(ctx, 0);
  gain.connect(ctx.destination);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.001);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.03);
  scheduleOscillator(ctx, "sine", 1200, 0, 0.03, gain);
}

function playWin(ctx) {
  const freqs = [523, 587, 659, 784, 1046];
  freqs.forEach((freq, i) => {
    const gain = makeGain(ctx, 0);
    gain.connect(ctx.destination);
    const t = ctx.currentTime + i * 0.15;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.4, t + 0.01);
    gain.gain.setValueAtTime(0.4, t + 0.21);
    gain.gain.linearRampToValueAtTime(0, t + 0.25);
    scheduleOscillator(ctx, "triangle", freq, i * 0.15, 0.25, gain);
  });
}

function startWarningDrone(ctx) {
  if (_warningActive) return;
  _warningActive = true;

  const osc = ctx.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(55, ctx.currentTime);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(200, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.12, ctx.currentTime);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);

  _warningOscillator = osc;
  _warningGain = gain;
}

export function stopWarningDrone() {
  if (!_warningActive || !_warningOscillator) return;
  try {
    const ctx = getCtx();
    if (ctx) {
      _warningGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.1);
      _warningOscillator.stop(ctx.currentTime + 0.1);
    } else {
      _warningOscillator.stop();
    }
  } catch {
    // already stopped
  }
  _warningOscillator = null;
  _warningGain = null;
  _warningActive = false;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Play a named sound effect.
 * No-op if muted or AudioContext unavailable.
 * @param {"creak"|"click"|"success"|"fail"|"tick"|"warning"|"win"} soundId
 */
export function play(soundId) {
  if (_noAudio || _muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  // Resume in case suspended by autoplay policy
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
    return; // Skip this play; next user interaction will trigger it
  }

  try {
    switch (soundId) {
      case "creak":   playCreak(ctx); break;
      case "click":   playClick(ctx); break;
      case "success": playSuccess(ctx); break;
      case "fail":    playFail(ctx); break;
      case "tick":    playTick(ctx); break;
      case "win":     playWin(ctx); break;
      case "warning":
        startWarningDrone(ctx);
        break;
      case "stop_warning":
        stopWarningDrone();
        break;
      default: break;
    }
  } catch {
    // Audio errors must never crash the game
  }
}
