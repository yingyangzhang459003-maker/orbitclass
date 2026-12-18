"use client";

let sharedCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) sharedCtx = new Ctx();
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * 3-second unmistakable attention chime for hall monitors / classroom teachers
 * alerting a distracted student even when they are not looking at the screen.
 */
export function playDisciplineAlertChime() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const pulses = [
    { start: 0.0, freq: 880, dur: 0.24 },
    { start: 0.34, freq: 660, dur: 0.24 },
    { start: 0.95, freq: 880, dur: 0.24 },
    { start: 1.29, freq: 660, dur: 0.24 },
    { start: 1.9, freq: 932, dur: 0.3 },
    { start: 2.3, freq: 698, dur: 0.45 },
  ];
  for (const p of pulses) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(p.freq, now + p.start);
    gain.gain.setValueAtTime(0.001, now + p.start);
    gain.gain.exponentialRampToValueAtTime(0.22, now + p.start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + p.start + p.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + p.start);
    osc.stop(now + p.start + p.dur + 0.02);
  }
}

/**
 * Soft two-tone bell when focus timer hits 1 minute remaining or completes.
 */
export function playTimerBell(final = false) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = final ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 880];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    const t = now + idx * 0.16;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.45);
  });
}
