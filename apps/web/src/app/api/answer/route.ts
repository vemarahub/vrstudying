import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { apiViewer, getOwnedChild } from "@/lib/session";
import { buildQuestion, verifyToken } from "@/lib/questions";
import { isCorrect } from "@vrstudying/engine";
import { recordAttempt } from "@/lib/progress";

export async function POST(request: Request) {
  const viewer = await apiViewer();
  if (viewer instanceof NextResponse) return viewer;

  const { token, answer, final } = await request.json();
  const payload = verifyToken(token);
  if (!payload || typeof answer !== "string" || answer.length > 100) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!(await getOwnedChild(payload.child, viewer.familyId))) {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  const sql = getDb();
  const skillRows = await sql`SELECT id, name_nl, domain_id FROM skill WHERE id = ${payload.sid}`;
  if (skillRows.length === 0) return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  const skill = skillRows[0] as { id: string; name_nl: string; domain_id: string };

  const q = buildQuestion(skill, payload.level, payload.seed, payload.item);
  const correct = isCorrect(q, answer);

  // A wrong first try is not recorded: the child gets a second chance. Only the final result counts.
  if (correct || final === true) {
    await recordAttempt(sql, {
      sessionId: payload.session, childId: payload.child, skillId: skill.id, answer, correct,
    });
    return NextResponse.json({ correct, correct_answer: q.answer, explanation: q.explanation });
  }
  return NextResponse.json({ correct: false });
}
