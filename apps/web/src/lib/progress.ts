import type { getDb } from "@/lib/db";
import { streakFromDays } from "@/lib/stickers";

type Sql = ReturnType<typeof getDb>;

/** Stores one finished attempt and updates mastery for the skill. */
export async function recordAttempt(
  sql: Sql,
  a: { sessionId: string; childId: string; skillId: string; answer: string; correct: boolean },
) {
  let item = await sql`SELECT id FROM item WHERE skill_id = ${a.skillId} LIMIT 1`;
  if (item.length === 0) {
    item = await sql`
      INSERT INTO item (skill_id, type, status, question_nl, correct_answer)
      VALUES (${a.skillId}, 'multiple_choice', 'draft', 'generated', ${a.answer})
      RETURNING id`;
  }
  await sql`
    INSERT INTO attempt (session_id, item_id, child_id, answer, correct)
    VALUES (${a.sessionId}, ${item[0].id}, ${a.childId}, ${a.answer}, ${a.correct})`;

  const existing = await sql`
    SELECT id, total_attempts, correct_attempts, correct_streak
    FROM mastery WHERE child_id = ${a.childId} AND skill_id = ${a.skillId}`;
  if (existing.length === 0) {
    await sql`
      INSERT INTO mastery (child_id, skill_id, status, total_attempts, correct_attempts, correct_streak, last_practiced_at)
      VALUES (${a.childId}, ${a.skillId}, 'practicing', 1, ${a.correct ? 1 : 0}, ${a.correct ? 1 : 0}, now())`;
    return;
  }
  const m = existing[0];
  const total = m.total_attempts + 1;
  const correct = m.correct_attempts + (a.correct ? 1 : 0);
  const status = total >= 20 && correct / total >= 0.8 ? "mastered" : "practicing";
  await sql`
    UPDATE mastery SET total_attempts = ${total}, correct_attempts = ${correct},
      correct_streak = ${a.correct ? m.correct_streak + 1 : 0}, status = ${status}, last_practiced_at = now()
    WHERE id = ${m.id}`;
}

export async function getStreak(sql: Sql, childId: string): Promise<{ streak: number; today: string }> {
  const rows = await sql`
    SELECT DISTINCT to_char((started_at AT TIME ZONE 'Europe/Amsterdam')::date, 'YYYY-MM-DD') AS day
    FROM session WHERE child_id = ${childId} AND finished_at IS NOT NULL
      AND started_at > now() - interval '60 days'`;
  const [{ today }] = await sql`SELECT to_char((now() AT TIME ZONE 'Europe/Amsterdam')::date, 'YYYY-MM-DD') AS today`;
  return { streak: streakFromDays(rows.map((r) => r.day as string), today as string), today: today as string };
}
