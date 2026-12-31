import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { apiViewer, getOwnedChild } from "@/lib/session";
import { getStreak } from "@/lib/progress";
import { stickerInfo, STREAK_STICKERS } from "@/lib/stickers";
import { skillKeyFromName, ALL_GROEP4 } from "@vrstudying/curriculum";

export async function POST(request: Request) {
  const viewer = await apiViewer();
  if (viewer instanceof NextResponse) return viewer;

  const { child_id, session_id, skill_id, mode } = await request.json();
  const child = await getOwnedChild(child_id, viewer.familyId);
  if (!child) return NextResponse.json({ error: "Child not found" }, { status: 404 });

  const sql = getDb();
  const own = await sql`SELECT id, finished_at FROM session WHERE id = ${session_id} AND child_id = ${child.id}`;
  if (own.length === 0) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const [{ total, correct }] = await sql`
    SELECT count(*)::int AS total, count(*) FILTER (WHERE correct)::int AS correct
    FROM attempt WHERE session_id = ${session_id}`;
  const pct = total > 0 ? correct / total : 0;
  const stars = pct >= 0.9 ? 3 : pct >= 0.7 ? 2 : pct >= 0.4 ? 1 : 0;

  const alreadyFinished = Boolean(own[0].finished_at);
  if (!alreadyFinished) await sql`UPDATE session SET finished_at = now() WHERE id = ${session_id}`;
  const { streak } = await getStreak(sql, child.id);

  const earned: string[] = [];
  if (!alreadyFinished && total >= 5) {
    const [{ done }] = await sql`
      SELECT count(*)::int AS done FROM session WHERE child_id = ${child.id} AND finished_at IS NOT NULL`;
    if (done === 1) earned.push("first");
    if (pct === 1 && total >= 8) earned.push("perfect");
    if (mode === "boss" && pct >= 0.7) earned.push("boss");
    if (skill_id && total >= 8 && pct >= 0.9) {
      const sk = await sql`SELECT name_nl, domain_id FROM skill WHERE id = ${skill_id}`;
      const key = sk[0] ? skillKeyFromName(sk[0].name_nl as string, sk[0].domain_id as string) : null;
      earned.push(`topic:${key ?? skill_id}`);
    }
    for (const days of Object.keys(STREAK_STICKERS).map(Number)) if (streak >= days) earned.push(`streak:${days}`);
  }

  const fresh: string[] = [];
  for (const key of earned) {
    const r = await sql`
      INSERT INTO sticker (child_id, sticker_key) VALUES (${child.id}, ${key})
      ON CONFLICT (child_id, sticker_key) DO NOTHING RETURNING sticker_key`;
    if (r.length > 0) fresh.push(key);
  }

  const emoji = (k: string) => ALL_GROEP4.find((s) => s.key === k)?.emoji;
  return NextResponse.json({
    total, correct, stars, streak,
    stickers: fresh.map((key) => ({ key, ...stickerInfo(key, emoji) })),
  });
}
