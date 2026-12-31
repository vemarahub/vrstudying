import { createHmac, timingSafeEqual } from "node:crypto";
import { generateQuestion as engineQuestion, bankQuestion, BANK_KIND, pickBankItem, makeRandom, type Level, type Visual } from "@vrstudying/engine";
import { skillKeyFromName, GROEP4_REKENEN } from "@vrstudying/curriculum";

const ENGINE_KEYS = new Set(GROEP4_REKENEN.map((s) => s.key));
import { generateLegacyQuestion } from "@/lib/legacyQuestions";

export interface SkillRef {
  id: string;
  name_nl: string;
  domain_id: string;
}

export interface BuiltQuestion {
  prompt: string;
  input: "choice" | "number" | "text";
  options?: string[];
  answer: string;
  hints: string[];
  explanation: string;
  visual?: Visual;
  passage?: string;
  audio?: string;
  level: Level;
  skillKey: string | null;
}

/** Catalog key for a skill row (null when it has no catalog entry). */
export function catalogKeyFor(skill: SkillRef): string | null {
  return skillKeyFromName(skill.name_nl, skill.domain_id);
}

/** Key of a rekenen skill that the question engine can generate. */
export function engineKeyFor(skill: SkillRef): string | null {
  const key = catalogKeyFor(skill);
  return key && !(key in BANK_KIND) && ENGINE_KEYS.has(key) ? key : null;
}

/** Key of a spelling, reading or vocabulary skill backed by a reviewed content bank. */
export function bankKeyFor(skill: SkillRef): string | null {
  const key = catalogKeyFor(skill);
  return key && key in BANK_KIND ? key : null;
}

/** An approved bank item for this skill, or null (then the older generators are used). */
export function chooseBankItem(skill: SkillRef, level: Level, approved: ReadonlySet<string>): string | null {
  const key = bankKeyFor(skill);
  return key ? pickBankItem(key, approved, level, makeRandom(Math.floor(Math.random() * 2 ** 31))) : null;
}

export function buildQuestion(skill: SkillRef, level: Level, seed: number, itemId?: string | null): BuiltQuestion {
  if (itemId) {
    const q = bankQuestion(itemId, level, seed);
    return { ...q, skillKey: q.skillKey };
  }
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
  item?: string;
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
