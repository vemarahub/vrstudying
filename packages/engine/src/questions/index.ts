import type { Generator, Level, Question } from "./types";
import { makeRandom } from "./rng";
import * as g from "./generators";

export type { Question, Level, Visual } from "./types";

export const GENERATORS: Record<string, Generator> = {
  getallen: g.getallen,
  optellen_aftrekken: g.optellenAftrekken,
  tafels: g.tafels,
  delen: g.delen,
  verdubbelen_halveren: g.verdubbelenHalveren,
  reeksen: g.reeksen,
  schatten: g.schatten,
  woordsommen: g.woordsommen,
  breuken: g.breuken,
  meter_centimeter: g.meterCentimeter,
  gewicht: g.gewicht,
  liter: g.liter,
  klok: g.klok,
  geld: g.geld,
  kalender: g.kalender,
  vormen: g.vormen,
  tabellen: g.tabellen,
};

export function generateQuestion(skillKey: string, level: Level, seed: number): Question {
  const gen = GENERATORS[skillKey];
  if (!gen) throw new Error(`No generator for skill "${skillKey}"`);
  return { skillKey, level, ...gen(makeRandom(seed), level) };
}

/** Choices must match exactly (capitals matter for spelling). Typed answers ignore case and spaces. */
export function isCorrect(q: Pick<Question, "answer" | "input">, given: string): boolean {
  if (q.input === "choice") return given === q.answer;
  const clean = (s: string) => {
    const t = s.trim().toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, " ");
    return q.input === "number" ? t.replace(",", ".") : t;
  };
  return clean(given) === clean(q.answer);
}
