import { createHmac, timingSafeEqual } from "node:crypto";
import { generateQuestion as engineQuestion, type Level, type Visual } from "@vrstudying/engine";
import { skillKeyFromName } from "@vrstudying/curriculum";
import { generateLegacyQuestion } from "@/lib/legacyQuestions";

const NL_DOMAINS = new Set(["spelling", "lezen", "woordenschat"]);

export interface SkillRef {
  id: string;
  name_nl: string;
  domain_id: string;
}

export interface BuiltQuestion {
  prompt: string;
  input: "choice" | "number";
  options?: string[];
  answer: string;
  hints: string[];
  explanation: string;
  visual?: Visual;
  level: Level;
  skillKey: string | null;
}

/** Engine key for a skill, or null when it still uses the older generators. */
export function engineKeyFor(skill: SkillRef): string | null {
  if (NL_DOMAINS.has(skill.domain_id)) return null;
  return skillKeyFromName(skill.name_nl);
}

export function buildQuestion(skill: SkillRef, level: Level, seed: number): BuiltQuestion {
  const key = engineKeyFor(skill);
  if (key) {
    const q = engineQuestion(key, level, seed);
    return { ...q, skillKey: key };
  }
  const q = generateLegacyQuestion(skill as unknown as Record<string, string>, seed);
  return {
    prompt: q.question,
    input: "choice",
    options: q.options,
    answer: q.correct_answer,
    hints: [],
    explanation: q.explanation,
    level,
    skillKey: null,
  };
}

/** Level from the child's history on this skill: gentle start, harder when it goes well. */
export function levelFor(total: number, correct: number): Level {
  if (total < 6) return 1;
  const ratio = correct / total;
  if (ratio >= 0.85 && total >= 12) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

// ---- Signed question tokens: the browser never sees the answer, the server regenerates it. ----

export interface TokenPayload {
  sid: string; // skill id
  seed: number;
  level: Level;
  child: string;
  session: string;
  exp: number;
}

function secret(): string {
  const s = process.env.QUESTION_SECRET || process.env.NEON_AUTH_COOKIE_SECRET;
  if (!s) throw new Error("QUESTION_SECRET (or NEON_AUTH_COOKIE_SECRET) is not set");
  return s;
}

const sign = (body: string) => createHmac("sha256", secret()).update(body).digest("base64url");

export function signToken(p: TokenPayload): string {
  const body = Buffer.from(JSON.stringify(p)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function verifyToken(token: unknown): TokenPayload | null {
  if (typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as TokenPayload;
    return p.exp > Date.now() ? p : null;
  } catch {
    return null;
  }
}
