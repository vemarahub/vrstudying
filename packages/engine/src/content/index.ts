import type { Draft, Level, Question } from "../questions/types";
import { makeRandom, shuffle } from "../questions/rng";
import { SPELLING, type SpellingSkill, type SpellingRecord } from "./spelling";
import { READING } from "./reading";
import { VOCABULARY } from "./vocabulary";

export { SPELLING } from "./spelling";

export type BankKind = "spelling" | "reading" | "vocabulary";

export interface BankItemInfo {
  id: string;
  skillKey: string;
  /** Short text for the review screen. */
  preview: string;
  /** Intrinsic difficulty for reading/vocabulary, undefined for spelling (level changes the question type). */
  level?: Level;
}

interface BankEntry extends BankItemInfo {
  build: (level: Level, rand: () => number) => Draft;
}

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** Keys of skills that use a content bank. */
export const BANK_KIND: Record<string, BankKind> = {
  begrijpend_lezen: "reading",
  woordenschat: "vocabulary",
  ...Object.fromEntries(SPELLING.map((s) => [s.key, "spelling" as const])),
};

const blank = (s: string) => s.replace("___", "＿＿＿");

function spellingEntry(skill: SpellingSkill, rec: SpellingRecord): BankEntry {
  const [word, sentence, ...wrong] = rec;
  const id = `${skill.key}:${hash(skill.key + "|" + word)}`;
  const options = (r: () => number) => shuffle(r, [word, ...wrong]);

  if (skill.mode === "sentence") {
    return {
      id, skillKey: skill.key, preview: `${word}  |  fout: ${wrong.join("  |  ")}`,
      build: (_level, r) => ({
        prompt: "Welke zin is goed geschreven?", input: "choice", options: options(r), answer: word,
        hints: skill.hints, explanation: `Goed: ${word} ${skill.rule}`,
      }),
    };
  }
  return {
    id, skillKey: skill.key, preview: `${word}: ${sentence}  |  fout: ${wrong.join(", ")}`,
    build: (level, r) => {
      const full = sentence.replace("___", word);
      const explanation = `Goed: ${word}. ${skill.rule}`;
      if (level === 1) {
        return { prompt: `Welk woord past in de zin?\n${blank(sentence)}`, input: "choice", options: options(r), answer: word, hints: skill.hints, explanation };
      }
      if (level === 2) {
        return { prompt: `Luister naar de zin. Welke spelling past?\n${blank(sentence)}`, input: "choice", options: options(r), answer: word, audio: full, hints: skill.hints, explanation };
      }
      return { prompt: `Luister en schrijf het woord op dat in de zin ontbreekt.\n${blank(sentence)}`, input: "text", answer: word, audio: `${word}. ${full}. ${word}.`, hints: skill.hints, explanation };
    },
  };
}

const READING_HINTS: Record<string, string[]> = {
  letterlijk: ["Het antwoord staat in de tekst. Zoek de woorden uit de vraag.", "Lees het stukje om die woorden heen nog een keer."],
  afleiden: ["Het staat er niet letterlijk. Denk na: wat gebeurt er, en wat past daarbij?", "Zoek een aanwijzing in de tekst die het antwoord laat zien."],
  woord: ["Lees de zin om het woord heen. Wat past daar?", "Probeer elk antwoord in de zin. Welke klopt?"],
};

function readingEntries(): BankEntry[] {
  return READING.map((rec) => ({
    id: `begrijpend_lezen:${hash(rec.text + "|" + rec.q)}`,
    skillKey: "begrijpend_lezen",
    level: rec.level,
    preview: `[${rec.level}] ${rec.q}  →  ${rec.a}  (${rec.text.slice(0, 50)}...)`,
    build: (_level, r) => ({
      prompt: rec.q, passage: rec.text, audio: rec.text, input: "choice" as const,
      options: shuffle(r, [rec.a, ...rec.d]), answer: rec.a, hints: READING_HINTS[rec.kind], explanation: rec.e,
    }),
  }));
}

function vocabEntries(): BankEntry[] {
  return VOCABULARY.map((rec) => ({
    id: `woordenschat:${hash(rec.q)}`,
    skillKey: "woordenschat",
    level: rec.level,
    preview: `[${rec.level}] ${rec.q}  →  ${rec.a}`,
    build: (_level, r) => ({
      prompt: rec.q, input: "choice" as const, options: shuffle(r, [rec.a, ...rec.d]), answer: rec.a,
      hints: ["Lees de vraag goed. Welk woord past het best?", "Zeg de zin in je hoofd met elk antwoord erin."], explanation: rec.e,
    }),
  }));
}

const ENTRIES: BankEntry[] = [
  ...SPELLING.flatMap((s) => s.records.map((rec) => spellingEntry(s, rec))),
  ...readingEntries(),
  ...vocabEntries(),
];
const BY_ID = new Map(ENTRIES.map((e) => [e.id, e]));

export function bankItems(skillKey: string): BankItemInfo[] {
  return ENTRIES.filter((e) => e.skillKey === skillKey).map(({ id, skillKey, preview, level }) => ({ id, skillKey, preview, level }));
}

export function bankSkillKeys(): string[] {
  return [...new Set(ENTRIES.map((e) => e.skillKey))];
}

/**
 * Chooses an item from the approved ids. Reading and vocabulary prefer items of the child's level, then easier ones.
 * Returns null when nothing is approved for this skill.
 */
export function pickBankItem(skillKey: string, approved: ReadonlySet<string>, level: Level, rand: () => number): string | null {
  const pool = bankItems(skillKey).filter((i) => approved.has(i.id));
  if (pool.length === 0) return null;
  const exact = pool.filter((i) => i.level === undefined || i.level === level);
  const easier = pool.filter((i) => i.level !== undefined && i.level < level);
  const choices = exact.length > 0 ? exact : easier.length > 0 ? easier : pool;
  return choices[Math.floor(rand() * choices.length)].id;
}

export function bankQuestion(itemId: string, level: Level, seed: number): Question {
  const e = BY_ID.get(itemId);
  if (!e) throw new Error(`Unknown content item "${itemId}"`);
  return { skillKey: e.skillKey, level, ...e.build(level, makeRandom(seed)) };
}

