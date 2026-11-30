"use client";

/**
 * Synthesised ambience (no audio files): a low drone with slow filter movement,
 * plus a short "ignite" swell. Off by default; only starts after a user gesture.
 */
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let droneNodes: AudioNode[] = [];
let on = false;
const subs = new Set<(v: boolean) => void>();

export function isSoundOn() {
  return on;
}

export function onSoundChange(fn: (v: boolean) => void) {
  subs.add(fn);
  return () => {
    subs.delete(fn);
  };
}

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return ctx;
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
  if (!on || !ctx || !master) return;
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
  g.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.25);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
  src.connect(bp).connect(g).connect(master);
  src.start();
}

export function setSound(next: boolean) {
  const c = ensure();
  if (!c || !master) return;
  on = next;
  if (next) {
    void c.resume();
    if (!droneNodes.length) startDrone();
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0.55, c.currentTime + 1.2);
  } else {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.5);
    window.setTimeout(() => {
      if (!on) stopDrone();
    }, 600);
  }
  subs.forEach((fn) => fn(on));
}

/** Distant thunder: a cracked transient, then a long low rumble. */
export function thunder(pan = 0) {
  if (!on || !ctx || !master) return;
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
  g.gain.value = 0.7;
  const panner = c.createStereoPanner ? c.createStereoPanner() : null;
  if (panner) {
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    src.connect(lp).connect(g).connect(panner).connect(master);
  } else {
    src.connect(lp).connect(g).connect(master);
  }
  src.start(c.currentTime + 0.25 + Math.random() * 0.4);
}
