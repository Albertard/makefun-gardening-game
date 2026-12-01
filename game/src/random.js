// Kebun Senja — a tiny deterministic random number generator.
// The same seed always gives the same garden, so screenshots are repeatable.

/** Mulberry32: a small, fast seeded PRNG. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick a value in [min, max) from the rng. */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Pick one item from an array with the rng. */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** Read the ?seed= parameter; fall back to a fixed seed so a plain open is stable too. */
export function seedFromLocation(search) {
  const params = new URLSearchParams(search);
  const raw = Number.parseInt(params.get('seed') ?? '', 10);
  return Number.isFinite(raw) ? raw : 20261201;
}
