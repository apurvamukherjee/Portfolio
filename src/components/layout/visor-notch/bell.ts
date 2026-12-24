import { audio } from '../../../lib/sound';

// A short two-tone bell made with Web Audio, so no sound file ships with the site.
export function ringBell() {
  const a = audio();
  if (!a) return;
  const { ctx, out } = a;
  [880, 1320].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    const t = ctx.currentTime + i * 0.18;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + 1.3);
  });
}
