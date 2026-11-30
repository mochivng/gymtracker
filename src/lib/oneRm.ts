/**
 * Estimated 1RM, Strength Level style:
 *  - Brzycki below 8 reps
 *  - Epley above 10 reps
 *  - linear blend of the two for 8–10 reps
 */
export function brzycki(w: number, r: number): number {
  return (w * 36) / (37 - r);
}
export function epley(w: number, r: number): number {
  return r === 1 ? w : w * (1 + r / 30);
}
export function e1rm(w: number, r: number): number {
  if (!(w > 0) || !(r > 0)) return 0;
  if (r === 1) return w;
  if (r < 8) return brzycki(w, r);
  if (r > 10) return epley(w, r);
  const t = (r - 8) / 2;
  return brzycki(w, r) * (1 - t) + epley(w, r) * t;
}

/**
 * Weighted pull-ups → equivalent bodyweight reps.
 * Total load lifted = bodyweight + added. Its e1RM, expressed as a multiple of bodyweight,
 * is converted back to reps at bodyweight with the inverse Epley formula.
 */
export function weightedRepsEquivalent(bw: number, added: number, reps: number): number {
  if (!(bw > 0) || !(reps > 0)) return 0;
  if (!(added > 0)) return reps;
  const ratio = e1rm(bw + added, reps) / bw;
  return Math.max(reps, 30 * (ratio - 1));
}
