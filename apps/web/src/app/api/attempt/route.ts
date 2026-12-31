import { getDb } from "@/lib/db";
import { apiViewer, getOwnedChild } from "@/lib/session";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const viewer = await apiViewer();
  if (viewer instanceof NextResponse) return viewer;

  const { session_id, child_id, skill_id, answer, correct } = await request.json();

  if (!session_id || !child_id || !skill_id || answer === undefined || correct === undefined) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  if (!(await getOwnedChild(child_id, viewer.familyId))) {
    return NextResponse.json({ error: "Child not found" }, { status: 404 });
  }

  const sql = getDb();

  const ownSession = await sql`
    SELECT id FROM session WHERE id = ${session_id} AND child_id = ${child_id}
  `;
  if (ownSession.length === 0) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  // Find or create a placeholder item for generated questions
  let item = await sql`
    SELECT id FROM item WHERE skill_id = ${skill_id} LIMIT 1
  `;
  if (item.length === 0) {
    item = await sql`
      INSERT INTO item (skill_id, type, status, question_nl, correct_answer)
      VALUES (${skill_id}, 'multiple_choice', 'draft', 'generated', ${answer})
      RETURNING id
    `;
  }

  await sql`
    INSERT INTO attempt (session_id, item_id, child_id, answer, correct)
    VALUES (${session_id}, ${item[0].id}, ${child_id}, ${answer}, ${correct})
  `;

  // Update mastery
  const existing = await sql`
    SELECT id, total_attempts, correct_attempts, correct_streak
    FROM mastery WHERE child_id = ${child_id} AND skill_id = ${skill_id}
  `;

  if (existing.length === 0) {
    await sql`
      INSERT INTO mastery (child_id, skill_id, status, total_attempts, correct_attempts, correct_streak, last_practiced_at)
      VALUES (${child_id}, ${skill_id}, 'practicing', 1, ${correct ? 1 : 0}, ${correct ? 1 : 0}, now())
    `;
  } else {
    const m = existing[0];
    const newStreak = correct ? m.correct_streak + 1 : 0;
    const newTotal = m.total_attempts + 1;
    const newCorrect = m.correct_attempts + (correct ? 1 : 0);
    const newStatus = newTotal >= 20 && newCorrect / newTotal >= 0.8 ? "mastered" : "practicing";

    await sql`
      UPDATE mastery SET
        total_attempts = ${newTotal},
        correct_attempts = ${newCorrect},
        correct_streak = ${newStreak},
        status = ${newStatus},
        last_practiced_at = now()
      WHERE id = ${m.id}
    `;
  }

  return NextResponse.json({ ok: true });
}
