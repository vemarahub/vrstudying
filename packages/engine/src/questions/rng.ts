export function makeRandom(seed: number): () => number {
  // mulberry32
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r: () => number, min: number, max: number) => Math.floor(r() * (max - min + 1)) + min;
export const pick = <T>(r: () => number, xs: readonly T[]): T => xs[int(r, 0, xs.length - 1)];

export function shuffle<T>(r: () => number, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, 0, i);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Three wrong numeric options. Likely mistakes (`likely`) come first, then numbers near the answer.
 */
export function numberOptions(
  r: () => number,
  answer: number,
  likely: number[] = [],
  min = 0,
  max = Number.POSITIVE_INFINITY,
): string[] {
  const wrong = new Set<number>();
  for (const x of likely) if (x !== answer && x >= min && x <= max) wrong.add(x);
  const spread = Math.max(3, Math.round(Math.abs(answer) * 0.15));
  for (let tries = 0; wrong.size < 3 && tries < 200; tries++) {
    const x = answer + int(r, -spread, spread);
    if (x !== answer && x >= min && x <= max) wrong.add(x);
  }
  for (let x = min; wrong.size < 3 && x <= max && x < min + 50; x++) if (x !== answer) wrong.add(x);
  return shuffle(r, [answer, ...[...wrong].slice(0, 3)]).map(String);
}

export function textOptions(r: () => number, answer: string, wrong: string[]): string[] {
  return shuffle(r, [answer, ...wrong.filter((w) => w !== answer).slice(0, 3)]);
}

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
