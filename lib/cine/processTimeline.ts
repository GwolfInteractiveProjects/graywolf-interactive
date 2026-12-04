/**
 * Scroll timeline of the 3D process section, shared by the DOM callouts and the scene.
 * The mark never stops turning: every step is half a revolution, so the steps alternate
 * between its front (01, 03) and its back (02, 04). A step's callout is up while that
 * face is turned towards the viewer.
 */
export const INTRO_END = 0.12;
export const STEP_LEN = (1 - INTRO_END) / 4;
/** half-width of the facing window, as a share of the step */
const WINDOW = 0.36;

export type StepState = {
  /** -1 during the intro */
  step: number;
  /** progress through the current step, 0..1 (0.5 = face square on) */
  t: number;
  /** continuous step position: step + t, negative during the intro */
  f: number;
  /** the step's callout is up */
  shown: boolean;
};

export function stepAt(p: number): StepState {
  const f = (p - INTRO_END) / STEP_LEN;
  if (f < 0) return { step: -1, t: 0, f, shown: false };
  const step = Math.min(3, Math.floor(f));
  const t = Math.min(1, f - step);
  const shown = step === 3 ? t > 0.5 - WINDOW : Math.abs(t - 0.5) < WINDOW;
  return { step, t, f, shown };
}

/** steps that face the viewer with the mark's back */
export const isBack = (step: number) => step % 2 === 1;
