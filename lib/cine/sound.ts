"use client";

/**
 * Site sound: a synthesised low drone with slow filter movement, a short "ignite" swell,
 * distant thunder and a recorded wolf howl (U.S. National Park Service, public domain;
 * see public/cine/audio/CREDITS.txt).
 *
 * Sound is on by default and the visitor's choice is remembered in localStorage.
 * Browsers keep audio suspended until the first user gesture, so "on" means "armed":
 * the context resumes on the first pointer/key/touch, and a howl requested shortly
 * before that is still played when the audio unlocks.
 */
const STORAGE_KEY = "gw-sound";
const HOWL_URL = "/cine/audio/wolf-howl.mp3";
/** a howl asked for while audio was still locked is played on unlock only if this recent */
const PENDING_HOWL_MS = 7000;
const LAST_HOWL_KEY = "gw-howl-at";
/** the wolf never howls twice within this window, across reloads */
export const HOWL_MIN_GAP_MS = 90_000;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let fxBus: GainNode | null = null;
let droneNodes: AudioNode[] = [];
let on = false;
let initialised = false;
let howlBuffer: AudioBuffer | null = null;
let howlLoading: Promise<void> | null = null;
let pendingHowlAt = 0;
let unlockBound = false;
const subs = new Set<(v: boolean) => void>();

export function isSoundOn() {
  return on;
}

/** True once the browser lets audio play (after a user gesture). */
export function isAudioRunning() {
  return running();
}

/**
 * Call inside a user gesture: resumes audio and waits (briefly) for the howl to be decoded,
 * so a howl fired right after starts on time.
 */
export function primeAudio(): Promise<void> {
  const c = ensure();
  if (!c) return Promise.resolve();
  const resumed = c.resume().catch(() => undefined);
  const loaded = loadHowl() ?? Promise.resolve();
  const timeout = new Promise<void>((r) => window.setTimeout(r, 1500));
  return Promise.race([Promise.all([resumed, loaded]).then(() => undefined), timeout]);
}

/** ms since the last howl anyone heard on this device (Infinity if never). */
export function sinceLastHowl() {
  try {
    const v = Number(localStorage.getItem(LAST_HOWL_KEY));
    return v ? Date.now() - v : Infinity;
  } catch {
    return Infinity;
  }
}

export function onSoundChange(fn: (v: boolean) => void) {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

function readPref(): boolean {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === null ? true : v === "1";
  } catch {
    return true;
  }
}

function writePref(v: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, v ? "1" : "0");
  } catch {
    /* private mode */
  }
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  // one-shots (howl, thunder, ignite) ride their own bus so the drone level never masks them
  fxBus = ctx.createGain();
  fxBus.gain.value = 0;
  fxBus.connect(ctx.destination);
  ctx.addEventListener("statechange", onStateChange);
  return ctx;
}

function running() {
  return !!ctx && ctx.state === "running";
}

function onStateChange() {
  if (!running()) return;
  unbindUnlock();
  if (on && pendingHowlAt && performance.now() - pendingHowlAt < PENDING_HOWL_MS) {
    pendingHowlAt = 0;
    playHowl();
  }
  pendingHowlAt = 0;
}

const unlock = () => {
  if (!ctx || !on) return;
  void ctx.resume();
};

function bindUnlock() {
  if (unlockBound) return;
  unlockBound = true;
  for (const ev of ["pointerdown", "keydown", "touchend"] as const) {
    window.addEventListener(ev, unlock, { capture: true, passive: true });
  }
}

function unbindUnlock() {
  if (!unlockBound) return;
  unlockBound = false;
  for (const ev of ["pointerdown", "keydown", "touchend"] as const) {
    window.removeEventListener(ev, unlock, { capture: true });
  }
}

function loadHowl() {
  if (howlBuffer || howlLoading || !ctx) return howlLoading;
  const c = ctx;
  howlLoading = fetch(HOWL_URL)
    .then((r) => r.arrayBuffer())
    .then((data) => c.decodeAudioData(data))
    .then((buf) => {
      howlBuffer = buf;
      if (on && running() && pendingHowlAt && performance.now() - pendingHowlAt < PENDING_HOWL_MS) {
        pendingHowlAt = 0;
        playHowl();
      }
    })
    .catch(() => {
      howlLoading = null;
    });
  return howlLoading;
}

/**
 * Call once on the client. Applies the remembered preference (default: on) and arms
 * the audio so it starts with the visitor's first gesture.
 */
export function initSound() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  if (readPref()) apply(true, false);
}

function startDrone() {
  if (!ctx || !master) return;
  const out = ctx.createBiquadFilter();
  out.type = "lowpass";
  out.frequency.value = 320;
  out.Q.value = 6;
  out.connect(master);

  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain).connect(out.frequency);
  lfo.start();

  const freqs = [41.2, 61.7, 82.4, 123.5];
  const oscs = freqs.map((f, i) => {
    const o = ctx!.createOscillator();
    o.type = i % 2 ? "sawtooth" : "sine";
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 6;
    const g = ctx!.createGain();
    g.gain.value = i % 2 ? 0.035 : 0.16;
    o.connect(g).connect(out);
    o.start();
    return o;
  });
  droneNodes = [out, lfo, lfoGain, ...oscs];
}

function stopDrone() {
  droneNodes.forEach((n) => {
    try {
      (n as OscillatorNode).stop?.();
    } catch {
      /* already stopped */
    }
    n.disconnect();
  });
  droneNodes = [];
}

export function ignite() {
  if (!on || !ctx || !fxBus) return;
  const len = ctx.sampleRate * 1.6;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(300, ctx.currentTime);
  bp.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + 1.2);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.25);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
  src.connect(bp).connect(g).connect(fxBus);
  src.start();
}

function apply(next: boolean, persist: boolean) {
  const c = ensure();
  if (!c || !master || !fxBus) return;
  on = next;
  if (persist) writePref(next);
  const now = c.currentTime;
  if (next) {
    void c.resume();
    if (!running()) bindUnlock();
    if (!droneNodes.length) startDrone();
    loadHowl();
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0.55, now + 1.2);
    fxBus.gain.cancelScheduledValues(now);
    fxBus.gain.setValueAtTime(fxBus.gain.value, now);
    fxBus.gain.linearRampToValueAtTime(1, now + 0.15);
  } else {
    pendingHowlAt = 0;
    unbindUnlock();
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.5);
    fxBus.gain.cancelScheduledValues(now);
    fxBus.gain.setValueAtTime(fxBus.gain.value, now);
    fxBus.gain.linearRampToValueAtTime(0, now + 0.4);
    window.setTimeout(() => {
      if (!on) stopDrone();
    }, 600);
  }
  subs.forEach((fn) => fn(on));
}

/** Visitor toggle: applies and remembers the choice. */
export function setSound(next: boolean) {
  apply(next, true);
}

let valleyIR: AudioBuffer | null = null;

/**
 * A long, dark open-air tail: slow build (sound arriving from far away), then a 5 s decay
 * whose highs die first, like a valley swallowing the top end.
 */
function getValleyIR(c: AudioContext) {
  if (valleyIR) return valleyIR;
  const sr = c.sampleRate;
  const len = Math.floor(sr * 5.2);
  const ir = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // one-pole low-pass whose cutoff falls over time → darker as it decays
      const k = 0.5 * Math.exp(-t * 0.9) + 0.03;
      lp += k * ((Math.random() * 2 - 1) - lp);
      const attack = Math.min(1, t / 0.18);
      d[i] = lp * attack * Math.exp(-t * 1.05) * 2.2;
    }
  }
  valleyIR = ir;
  return ir;
}

/** A reflection off a far valley wall: a darkened, panned echo that repeats and fades. */
function wallEcho(c: AudioContext, input: AudioNode, out: AudioNode, time: number, pan: number, level: number) {
  const delay = c.createDelay(2);
  delay.delayTime.value = time;
  const fb = c.createGain();
  fb.gain.value = 0.32;
  const tone = c.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 1100;
  const g = c.createGain();
  g.gain.value = level;
  delay.connect(tone);
  tone.connect(fb).connect(delay);
  let last: AudioNode = tone.connect(g);
  if (c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    last = g.connect(p);
  }
  last.connect(out);
  input.connect(delay);
  return delay;
}

function playHowl() {
  if (!ctx || !fxBus || !howlBuffer) return;
  const c = ctx;
  try {
    localStorage.setItem(LAST_HOWL_KEY, String(Date.now()));
  } catch {
    /* private mode */
  }
  const now = c.currentTime;
  const src = c.createBufferSource();
  src.buffer = howlBuffer;
  // pitched down and slowed: a bigger, older animal; repeats are never quite the same wolf
  src.playbackRate.value = 0.76 + Math.random() * 0.05;

  // air absorption over distance: no rumble, no bite, just the long tone
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 110;
  const air = c.createBiquadFilter();
  air.type = "lowpass";
  air.frequency.value = 1500;
  air.Q.value = 0.4;
  // a little chest: lift the low harmonics the pitch-down moved into place
  const body = c.createBiquadFilter();
  body.type = "peaking";
  body.frequency.value = 320;
  body.Q.value = 0.8;
  body.gain.value = 4;

  // emerges rather than starts
  const swell = c.createGain();
  swell.gain.setValueAtTime(0, now);
  swell.gain.linearRampToValueAtTime(1, now + 0.22);

  // where the wolf is: somewhere off to one side, across the valley
  const side = Math.random() > 0.5 ? 1 : -1;
  const place = c.createStereoPanner ? c.createStereoPanner() : null;
  if (place) place.pan.value = side * (0.25 + Math.random() * 0.2);
  const bus = c.createGain();
  bus.gain.value = 0.9;
  if (place) bus.connect(place).connect(fxBus);
  else bus.connect(fxBus);

  src.connect(hp).connect(air).connect(body).connect(swell);

  // the direct sound is faint: most of what reaches you is the valley
  const dry = c.createGain();
  dry.gain.value = 0.22;
  swell.connect(dry).connect(bus);

  const verbIn = c.createDelay(1);
  verbIn.delayTime.value = 0.09;
  const verb = c.createConvolver();
  verb.buffer = getValleyIR(c);
  const wet = c.createGain();
  wet.gain.value = 0.55;
  swell.connect(verbIn).connect(verb).connect(wet).connect(fxBus);

  const echoes = [
    wallEcho(c, swell, fxBus, 0.47, -side * 0.7, 0.16),
    wallEcho(c, swell, fxBus, 0.83, side * 0.5, 0.09),
  ];

  // the echo loops feed themselves; cut them once the tail has died away
  src.onended = () => {
    window.setTimeout(() => {
      swell.disconnect();
      echoes.forEach((d) => d.disconnect());
      verb.disconnect();
    }, 7000);
  };
  src.start(now);
}

/**
 * Wolf howl. If audio is still waiting for the visitor's first gesture, it is queued
 * and plays on unlock (when that comes within a few seconds).
 */
export function howl() {
  if (!on) return;
  if (!ctx) ensure();
  if (!running() || !howlBuffer) {
    pendingHowlAt = performance.now();
    loadHowl();
    return;
  }
  playHowl();
}

let noiseBuf: AudioBuffer | null = null;

function getNoise(c: AudioContext) {
  if (noiseBuf) return noiseBuf;
  const len = Math.floor(c.sampleRate * 0.6);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

/**
 * Claw slash: a soft rush of air, then one quick bright tear per claw, a few ms apart,
 * swept from high to low and panned along the swipe. Kept short and low so it adds
 * texture without startling.
 *
 * @param fromX swipe start, 0–1 across the screen
 * @param toX swipe end, 0–1 across the screen
 * @param claws number of marks (3–4)
 * @param force 0–1, how hard the swipe was
 */
export function slash(fromX: number, toX: number, claws = 3, force = 0.5) {
  if (!on || !ctx || !fxBus || !running()) return;
  const c = ctx;
  const now = c.currentTime + 0.005;
  const noise = getNoise(c);
  const level = 0.55 + 0.45 * Math.max(0, Math.min(1, force));
  const panOf = (x: number) => Math.max(-0.8, Math.min(0.8, (x * 2 - 1) * 0.8));

  const out = c.createGain();
  // measured: peaks around -15 dBFS, well under the howl
  out.gain.value = 1.9;
  const dest: AudioNode = out;
  if (c.createStereoPanner) {
    const p = c.createStereoPanner();
    p.pan.setValueAtTime(panOf(fromX), now);
    p.pan.linearRampToValueAtTime(panOf(toX), now + 0.22);
    out.connect(p).connect(fxBus);
  } else out.connect(fxBus);

  // the rush of air that carries the swipe
  {
    const src = c.createBufferSource();
    src.buffer = noise;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const lp = c.createBiquadFilter();
    lp.type = "bandpass";
    lp.Q.value = 0.7;
    lp.frequency.setValueAtTime(700, now);
    lp.frequency.exponentialRampToValueAtTime(1800, now + 0.09);
    lp.frequency.exponentialRampToValueAtTime(500, now + 0.28);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.09 * level, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    src.connect(lp).connect(g).connect(dest);
    src.start(now, Math.random() * 0.2, 0.32);
  }

  // one clean tear per claw: bright, falling in pitch, very short
  for (let i = 0; i < claws; i++) {
    const t = now + 0.035 + i * (0.018 + Math.random() * 0.01);
    const src = c.createBufferSource();
    src.buffer = noise;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 900;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 2.2;
    const top = 5200 + Math.random() * 1400 - i * 350;
    bp.frequency.setValueAtTime(top, t);
    bp.frequency.exponentialRampToValueAtTime(top * 0.32, t + 0.15);
    const g = c.createGain();
    const peak = (0.16 - i * 0.02) * level;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    src.connect(hp).connect(bp).connect(g).connect(dest);
    src.start(t, Math.random() * 0.3, 0.2);
  }

  // a little grit as the surface gives way
  {
    const t = now + 0.04;
    const src = c.createBufferSource();
    src.buffer = noise;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2600;
    bp.Q.value = 5;
    const g = c.createGain();
    const steps = 24;
    const curve = new Float32Array(steps);
    for (let k = 0; k < steps; k++) {
      const env = Math.pow(1 - k / steps, 2);
      curve[k] = (Math.random() > 0.55 ? 1 : 0.15) * env * 0.06 * level;
    }
    g.gain.setValueAtTime(0, t);
    g.gain.setValueCurveAtTime(curve, t, 0.14);
    src.connect(bp).connect(g).connect(dest);
    src.start(t, Math.random() * 0.3, 0.16);
  }

  window.setTimeout(() => out.disconnect(), 700);
}

/** Distant thunder: a cracked transient, then a long low rumble. */
export function thunder(pan = 0) {
  if (!on || !ctx || !fxBus) return;
  const c = ctx;
  const len = c.sampleRate * 3.2;
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02; // brown-ish noise
    const env = Math.pow(1 - i / len, 1.6);
    const crack = i < c.sampleRate * 0.12 ? white * (1 - i / (c.sampleRate * 0.12)) * 0.6 : 0;
    data[i] = (last * 3.2 + crack) * env;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(1400, c.currentTime);
  lp.frequency.exponentialRampToValueAtTime(140, c.currentTime + 2.4);
  const g = c.createGain();
  g.gain.value = 0.38;
  const panner = c.createStereoPanner ? c.createStereoPanner() : null;
  if (panner) {
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(lp).connect(g).connect(panner).connect(fxBus);
  } else {
    src.connect(lp).connect(g).connect(fxBus);
  }
  src.start(c.currentTime + 0.25 + Math.random() * 0.4);
}
