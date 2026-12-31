export type Level = 1 | 2 | 3;

/** What the UI should draw next to the question. */
export type Visual =
  | { kind: "base10"; tens: number; ones: number }
  | { kind: "emojis"; emoji: string; count: number; perGroup?: number }
  | { kind: "clock"; hour: number; minute: number }
  | { kind: "numberline"; min: number; max: number; step: number; marks?: number[] }
  | { kind: "table"; headers: string[]; rows: string[][] };

export interface Question {
  skillKey: string;
  level: Level;
  /** Dutch, shown to the child. */
  prompt: string;
  input: "choice" | "number" | "text";
  options?: string[];
  answer: string;
  /** Shown one at a time when the child asks for help, from small nudge to full strategy. */
  hints: string[];
  /** Dutch, shown after answering. */
  explanation: string;
  visual?: Visual;
  /** Text the child reads before answering (reading comprehension). */
  passage?: string;
  /** Text for the browser to read aloud (dictation, listening). */
  audio?: string;
}

export type Draft = Omit<Question, "skillKey" | "level">;
export type Generator = (rand: () => number, level: Level) => Draft;
