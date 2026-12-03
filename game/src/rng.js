// Seeded RNG (mulberry32) so screenshot staging and self-tests are deterministic.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rand, arr) { return arr[Math.floor(rand() * arr.length)]; }
export function range(rand, lo, hi) { return lo + rand() * (hi - lo); }
export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function increase(start, inc, max) {
  let v = start + inc;
  while (v >= max) v -= max;
  while (v < 0) v += max;
  return v;
}
export function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
export function easeIn(a, b, t) { return a + (b - a) * t * t; }
export function easeOut(a, b, t) { return a + (b - a) * (1 - (1 - t) * (1 - t)); }
export function percentRemaining(n, total) { return (n % total) / total; }
export function overlap(x1, w1, x2, w2, percent = 1) {
  const half1 = (w1 * percent) / 2, half2 = (w2 * percent) / 2;
  return !(x1 + half1 < x2 - half2 || x1 - half1 > x2 + half2);
}
