import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { apiViewer, getOwnedChild } from "@/lib/session";
import { buildQuestion, engineKeyFor, chooseBankItem, levelFor, signToken } from "@/lib/questions";
import type { Level } from "@vrstudying/engine";
import { ALL_GROEP4 } from "@vrstudying/curriculum";

const TOKEN_TTL_MS = 6 * 60 * 60 * 1000;

function shuffled<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function POST(request: Request) {
  const viewer = await apiViewer();
  if (viewer instanceof NextResponse) return viewer;

  const { child_id, skill_id, mode } = await request.json();
  if (!child_id) return NextResponse.json({ error: "child_id required" }, { status: 400 });

  const child = await getOwnedChild(child_id, viewer.familyId);
  if (!child) return NextResponse.json({ error: "Child not found" }, { status: 404 });

  const sql = getDb();
  const boss = mode === "boss";

  const skills = (skill_id
    ? await sql`
        SELECT s.id, s.name_nl, s.domain_id, d.name_nl AS domain_name_nl FROM skill s
        JOIN domain d ON d.id = s.domain_id
        WHERE s.id = ${skill_id} AND s.groep = ${child.groep} ORDER BY s.sort_order`
    : await sql`
        SELECT s.id, s.name_nl, s.domain_id, d.name_nl AS domain_name_nl FROM skill s
        JOIN domain d ON d.id = s.domain_id
        WHERE s.groep = ${child.groep} ORDER BY s.sort_order`) as Array<{
    id: string; name_nl: string; domain_id: string; domain_name_nl: string;
  }>;

  const pool = boss ? skills.filter((s) => engineKeyFor(s)) : skills;
  if (pool.length === 0) {
    return NextResponse.json({ error: "No questions available for this selection" }, { status: 404 });
  }

  const mastery = await sql`SELECT skill_id, total_attempts, correct_attempts FROM mastery WHERE child_id = ${child.id}`;
  const masteryBySkill = new Map(mastery.map((m) => [m.skill_id as string, m]));

  const [{ id: sessionId }] = await sql`INSERT INTO session (child_id) VALUES (${child.id}) RETURNING id`;

  const target = 10;
  const emojiByKey = new Map(ALL_GROEP4.map((s) => [s.key, s.emoji]));
  const approved = new Set((await sql`SELECT item_id FROM content_review`).map((r) => r.item_id as string));
  const items: Array<Record<string, unknown>> = [];
  const seen = new Set<string>();
  const order = shuffled(pool);

  // Round-robin over the skills so every topic gets a turn in a mixed session.
  for (let round = 0, guard = 0; items.length < target && guard < 400; guard++) {
    const skill = order[round % order.length];
    round++;
    const m = masteryBySkill.get(skill.id);
    const level: Level = boss ? 3 : levelFor(Number(m?.total_attempts ?? 0), Number(m?.correct_attempts ?? 0));
    const seed = Math.floor(Math.random() * 2 ** 31);
    const itemId = chooseBankItem(skill, level, approved);
    const q = buildQuestion(skill, level, seed, itemId);
    const sig = JSON.stringify([q.prompt, q.visual, q.passage, q.answer]);
    if (seen.has(sig)) continue;
    seen.add(sig);

    items.push({
      token: signToken({ sid: skill.id, seed, level, ...(itemId ? { item: itemId } : {}), child: child.id, session: sessionId, exp: Date.now() + TOKEN_TTL_MS }),
      skill_id: skill.id,
      skill_name: skill.name_nl,
      domain_name: skill.domain_name_nl,
      emoji: q.skillKey ? emojiByKey.get(q.skillKey) : undefined,
      level,
      prompt: q.prompt,
      passage: q.passage,
      audio: q.audio,
      input: q.input,
      options: q.options,
      hints: q.hints,
      visual: q.visual,
    });
  }

  return NextResponse.json({ session_id: sessionId, items, child_name: child.display_name });
}
