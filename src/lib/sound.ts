let ctx: AudioContext | null = null;

/** Call from a user gesture (e.g. ticking a set) so iOS lets us play audio later. */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    // play a silent blip to fully unlock on iOS
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    /* audio not available */
  }
}

export function restDoneAlert(sound: boolean) {
  try {
    navigator.vibrate?.([200, 100, 200]); // Android / some browsers; iOS ignores it
  } catch {
    /* ignore */
  }
  if (!sound || !ctx) return;
  const t0 = ctx.currentTime;
  [0, 0.22, 0.44].forEach((dt, i) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.frequency.value = i === 2 ? 1320 : 880;
    o.type = 'sine';
    g.gain.setValueAtTime(0.0001, t0 + dt);
    g.gain.exponentialRampToValueAtTime(0.4, t0 + dt + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18);
    o.connect(g).connect(ctx!.destination);
    o.start(t0 + dt);
    o.stop(t0 + dt + 0.2);
  });
}
