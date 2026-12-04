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
  if (!running()) {
    // iOS suspends or "interrupts" the context on screen lock and app switches: the next gesture
    // has to resume it again
    if (on) bindUnlock();
    return;
  }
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
  // a suspended context does not advance time: queued one-shots would all fire at the unlock
  if (!on || !ctx || !fxBus || !running()) return;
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

function getNoise(c: BaseAudioContext) {
  if (noiseBuf && noiseBuf.sampleRate === c.sampleRate) return noiseBuf;
  const len = Math.floor(c.sampleRate * 0.6);
  noiseBuf = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

let pinkBuf: AudioBuffer | null = null;
/** softer, darker noise (≈ -3 dB/oct): air sounds made from it read as wind, not hiss */
function getPink(c: BaseAudioContext) {
  if (pinkBuf && pinkBuf.sampleRate === c.sampleRate) return pinkBuf;
  const len = Math.floor(c.sampleRate * 0.8);
  pinkBuf = c.createBuffer(1, len, c.sampleRate);
  const d = pinkBuf.getChannelData(0);
  // Paul Kellet's economy pink filter
  let b0 = 0,
    b1 = 0,
    b2 = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
  }
  return pinkBuf;
}

let roomBuf: AudioBuffer | null = null;
/** a short, dark stereo room: just enough tail that the slash sits in a space */
function getRoom(c: BaseAudioContext) {
  if (roomBuf && roomBuf.sampleRate === c.sampleRate) return roomBuf;
  const len = Math.floor(c.sampleRate * 0.9);
  roomBuf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = roomBuf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / c.sampleRate;
      // darker as it decays, like air absorbing the highs
      const k = 0.35 + 0.5 * Math.exp(-t * 6);
      lp += k * (Math.random() * 2 - 1 - lp);
      d[i] = lp * Math.exp(-t * 7.5);
    }
  }
  return roomBuf;
}

/**
 * Builds one claw slash into `dest`, starting at `now`. Kept apart from the live context so
 * it can be rendered offline and measured.
 */
function buildSlash(c: BaseAudioContext, dest: AudioNode, now: number, fromX: number, toX: number, claws: number, force: number) {
  const level = 0.6 + 0.4 * Math.max(0, Math.min(1, force));
  const panOf = (x: number) => Math.max(-0.7, Math.min(0.7, (x * 2 - 1) * 0.7));
  const pink = getPink(c);
  const white = getNoise(c);

  const dry = c.createGain();
  dry.gain.value = 1;
  const wet = c.createGain();
  wet.gain.value = 0.28;
  const room = c.createConvolver();
  room.buffer = getRoom(c);
  const pan = c.createStereoPanner ? c.createStereoPanner() : null;
  if (pan) {
    pan.pan.setValueAtTime(panOf(fromX), now);
    pan.pan.linearRampToValueAtTime(panOf(toX), now + 0.18);
    dry.connect(pan).connect(dest);
  } else dry.connect(dest);
  dry.connect(room).connect(wet).connect(dest);

  // 1 — the swipe through the air: a dark, rounded whoosh that rises and falls away
  {
    const src = c.createBufferSource();
    src.buffer = pink;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.1;
    bp.frequency.setValueAtTime(260, now);
    bp.frequency.exponentialRampToValueAtTime(1250, now + 0.075);
    bp.frequency.exponentialRampToValueAtTime(320, now + 0.32);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.5 * level, now + 0.07);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    src.connect(bp).connect(g).connect(dry);
    src.start(now, Math.random() * 0.3, 0.36);
  }

  // 2 — one clean cut per claw: a soft-edged hiss with a falling resonant "shk" inside it,
  // so each mark has a tone instead of raw static
  for (let i = 0; i < claws; i++) {
    const t = now + 0.05 + i * (0.024 + Math.random() * 0.008);
    const air = c.createBufferSource();
    air.buffer = white;
    const hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1800;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(7000, t);
    lp.frequency.exponentialRampToValueAtTime(2600, t + 0.09);
    const ga = c.createGain();
    const peak = (0.075 - i * 0.012) * level;
    ga.gain.setValueAtTime(0.0001, t);
    ga.gain.exponentialRampToValueAtTime(peak, t + 0.008);
    ga.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    air.connect(hp).connect(lp).connect(ga).connect(dry);
    air.start(t, Math.random() * 0.4, 0.13);

    const ring = c.createBufferSource();
    ring.buffer = white;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 9;
    const f = 3300 - i * 260 + Math.random() * 180;
    bp.frequency.setValueAtTime(f, t);
    bp.frequency.exponentialRampToValueAtTime(f * 0.62, t + 0.12);
    const gr = c.createGain();
    gr.gain.setValueAtTime(0.0001, t);
    gr.gain.exponentialRampToValueAtTime(0.32 * level, t + 0.006);
    gr.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    ring.connect(bp).connect(gr).connect(dry);
    ring.start(t, Math.random() * 0.4, 0.16);
  }

  // 3 — weight as the surface splits: a short sub drop under the cuts
  {
    const t = now + 0.06;
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.2);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.42 * level, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
    osc.connect(g).connect(dry);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  return [dry, wet, room] as AudioNode[];
}

/**
 * Claw slash: a dark whoosh through the air, one tuned cut per claw a few ms apart, a short
 * sub drop as the page splits, all in a small dark room and panned along the swipe.
 *
 * @param fromX swipe start, 0–1 across the screen
 * @param toX swipe end, 0–1 across the screen
 * @param claws number of marks (3–4)
 * @param force 0–1, how hard the swipe was
 */
export function slash(fromX: number, toX: number, claws = 3, force = 0.5) {
  if (!on || !ctx || !fxBus || !running()) return;
  const out = ctx.createGain();
  out.gain.value = SLASH_GAIN;
  out.connect(fxBus);
  const nodes = buildSlash(ctx, out, ctx.currentTime + 0.005, fromX, toX, claws, force);
  window.setTimeout(() => {
    nodes.forEach((n) => n.disconnect());
    out.disconnect();
  }, 1400);
}

/** overall slash level into the fx bus; measured offline: -14 dBFS peak on the hardest 4-claw swipe, -18 on a light one */
const SLASH_GAIN = 0.58;

/** dev only: render a slash offline and report its peak and RMS in dBFS */
async function measureSlash(claws = 3, force = 0.6) {
  const sr = 44100;
  const oc = new OfflineAudioContext(2, Math.floor(sr * 1.3), sr);
  const out = oc.createGain();
  out.gain.value = SLASH_GAIN;
  out.connect(oc.destination);
  buildSlash(oc, out, 0.02, 0.2, 0.8, claws, force);
  const buf = await oc.startRendering();
  let peak = 0;
  let sum = 0;
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) {
      const v = Math.abs(d[i]);
      if (v > peak) peak = v;
      sum += d[i] * d[i];
    }
  }
  const db = (v: number) => Math.round(20 * Math.log10(Math.max(v, 1e-9)) * 10) / 10;
  return { peak: db(peak), rms: db(Math.sqrt(sum / (buf.length * 2))) };
}

/** Distant thunder: a cracked transient, then a long low rumble. */
export function thunder(pan = 0) {
  if (!on || !ctx || !fxBus || !running()) return;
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

// dev handle: `await __gwMeasureSlash()` in the console while tuning the slash level
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as unknown as { __gwMeasureSlash?: typeof measureSlash }).__gwMeasureSlash = measureSlash;
}
