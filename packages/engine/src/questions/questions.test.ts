import { describe, expect, it } from "vitest";
import { GENERATORS, generateQuestion, isCorrect } from "./index";
import type { Level } from "./types";

const LEVELS: Level[] = [1, 2, 3];

describe("question generators", () => {
  for (const key of Object.keys(GENERATORS)) {
    it(`${key}: valid, solvable and deterministic across 300 seeds x 3 levels`, () => {
      for (const level of LEVELS) {
        for (let seed = 1; seed <= 300; seed++) {
          const q = generateQuestion(key, level, seed);
          expect(q.prompt.length).toBeGreaterThan(3);
          expect(q.hints.length).toBeGreaterThan(0);
          expect(q.explanation.length).toBeGreaterThan(3);
          expect(q.answer).not.toMatch(/NaN|undefined|Infinity/);
          expect(q.prompt).not.toMatch(/NaN|undefined|Infinity/);
          if (q.input === "choice") {
            expect(q.options).toBeDefined();
            expect(new Set(q.options).size).toBe(q.options!.length);
            expect(q.options!.length).toBeGreaterThanOrEqual(2);
            expect(q.options).toContain(q.answer);
          }
          expect(generateQuestion(key, level, seed)).toEqual(q);
        }
      }
    });
  }

  it("has a spread of questions, not one repeated", () => {
    for (const key of Object.keys(GENERATORS)) {
      const prompts = new Set(Array.from({ length: 100 }, (_, i) => (({ prompt, visual, answer }) => JSON.stringify([prompt, visual, answer]))(generateQuestion(key, 2, i + 1))));
      expect(prompts.size, key).toBeGreaterThan(key === "vormen" ? 5 : 8);
    }
  });

  it("level 3 numeric questions are typed, not guessed", () => {
    const q = generateQuestion("optellen_aftrekken", 3, 5);
    expect(q.input).toBe("number");
    expect(isCorrect(q, ` ${q.answer} `)).toBe(true);
    expect(isCorrect(q, "0.5")).toBe(false);
  });

  it("answers are arithmetically right for add/subtract", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = generateQuestion("optellen_aftrekken", 2, seed);
      const m = q.prompt.match(/^(\d+) ([+−]) (\d+) = \?$/)!;
      const [a, b] = [Number(m[1]), Number(m[3])];
      expect(Number(q.answer)).toBe(m[2] === "+" ? a + b : a - b);
    }
  });

  it("tables answers are right", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const q = generateQuestion("tafels", 2, seed);
      const fwd = q.prompt.match(/^(\d+) × (\d+) = \?$/);
      if (fwd) expect(Number(q.answer)).toBe(Number(fwd[1]) * Number(fwd[2]));
    }
  });
});
