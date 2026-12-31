import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireViewer, getOwnedChild } from "@/lib/session";
import { getStreak } from "@/lib/progress";
import { AVATARS } from "@/lib/avatars";

export const instant = false;

const WEEK_GOAL = 3;
const MIN_ATTEMPTS = 6;

const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : null);

export default async function CoachReportPage(props: { searchParams: Promise<{ child?: string; lang?: string }> }) {
  await connection();
  const q = await props.searchParams;
  const viewer = await requireViewer();
  const child = await getOwnedChild(q.child, viewer.familyId);
  if (!child) redirect("/parent");
  const nl = q.lang === "nl";
  const sql = getDb();

  const skills = await sql`
    SELECT s.id, s.name_nl, s.name_en, s.description_en, s.why_it_matters_en, s.home_tip_en, s.sort_order,
           d.name_en AS domain_en
    FROM skill s JOIN domain d ON d.id = s.domain_id
    WHERE s.groep = ${child.groep} ORDER BY s.sort_order`;
  const mastery = await sql`
    SELECT skill_id, status, total_attempts, correct_attempts FROM mastery WHERE child_id = ${child.id}`;
  const weekly = await sql`
    SELECT i.skill_id, (s.started_at > now() - interval '7 days') AS this_week,
           count(*)::int AS total, count(*) FILTER (WHERE a.correct)::int AS correct
    FROM attempt a
    JOIN session s ON s.id = a.session_id
    JOIN item i ON i.id = a.item_id
    WHERE a.child_id = ${child.id} AND s.started_at > now() - interval '14 days'
    GROUP BY 1, 2`;
  const sessions = await sql`
    SELECT started_at, finished_at FROM session
    WHERE child_id = ${child.id} AND finished_at IS NOT NULL AND started_at > now() - interval '7 days'`;
  const { streak } = await getStreak(sql, child.id as string);

  const mBy = new Map(mastery.map((m) => [m.skill_id as string, m]));
  const wk = (thisWeek: boolean) => weekly.filter((w) => w.this_week === thisWeek);
  const sum = (rows: typeof weekly) => ({
    total: rows.reduce((n, r) => n + r.total, 0),
    correct: rows.reduce((n, r) => n + r.correct, 0),
  });
  const thisWeek = sum(wk(true));
  const lastWeek = sum(wk(false));
  const minutes = Math.round(
    sessions.reduce((n, s) => n + Math.min((new Date(s.finished_at).getTime() - new Date(s.started_at).getTime()) / 60000, 20), 0),
  );
  const accNow = pct(thisWeek.correct, thisWeek.total);
  const accBefore = pct(lastWeek.correct, lastWeek.total);

  const title = (s: (typeof skills)[number]) => (nl ? `${s.name_nl} (${s.name_en})` : `${s.name_en} (${s.name_nl})`);

  const rated = skills
    .map((s) => {
      const m = mBy.get(s.id as string);
      const total = Number(m?.total_attempts ?? 0);
      return { s, total, acc: total > 0 ? Number(m!.correct_attempts) / total : null };
    });
  const focus = rated.filter((r) => r.total >= MIN_ATTEMPTS && r.acc !== null && r.acc < 0.65).sort((a, b) => a.acc! - b.acc!).slice(0, 3);
  const strong = rated.filter((r) => r.total >= MIN_ATTEMPTS && r.acc !== null && r.acc >= 0.85).slice(0, 4);
  const notStarted = rated.filter((r) => r.total === 0).slice(0, 3);
  const practicing = rated.filter((r) => r.total > 0 && r.total < MIN_ATTEMPTS).length;

  return (
    <main className="max-w-3xl mx-auto px-6 py-10 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            {AVATARS[parseInt(child.avatar) || 0]} {child.display_name}: weekly coach report
          </h1>
          <p className="text-slate-600 mt-1">Groep {child.groep}, last 7 days</p>
        </div>
        <Link href="/parent" className="text-slate-500 hover:text-blue-600 underline underline-offset-4 whitespace-nowrap">← Dashboard</Link>
      </div>

      <nav className="flex justify-end gap-1 text-sm font-medium">
        <Link href={`/parent/report?child=${child.id}`} className={`px-3 py-1 rounded-lg ${!nl ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600"}`}>English</Link>
        <Link href={`/parent/report?child=${child.id}&lang=nl`} className={`px-3 py-1 rounded-lg ${nl ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-600"}`}>Nederlands</Link>
      </nav>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Sessions", value: `${sessions.length}/${WEEK_GOAL}`, note: sessions.length >= WEEK_GOAL ? "Goal reached 🎉" : "weekly goal" },
          { label: "Practice time", value: `${minutes} min`, note: "about" },
          { label: "Accuracy", value: accNow === null ? "-" : `${accNow}%`, note: accBefore === null || accNow === null ? "" : accNow >= accBefore ? `up from ${accBefore}%` : `down from ${accBefore}%` },
          { label: "Day streak", value: `🔥 ${streak}`, note: "days in a row" },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-500">{c.label}</p>
            <p className="text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="text-xs text-slate-500">{c.note}</p>
          </div>
        ))}
      </section>

      {thisWeek.total === 0 && (
        <p className="rounded-2xl bg-sky-50 border border-sky-200 p-4 text-sky-900">
          No practice yet this week. Three short sessions of about 10 minutes are better than one long one.
        </p>
      )}

      {focus.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold text-slate-800">Where {child.display_name} needs support</h2>
          {focus.map(({ s, acc }) => (
            <div key={s.id as string} className="rounded-2xl border border-amber-300 bg-amber-50 p-5 space-y-2">
              <p className="text-lg font-bold text-amber-900">{title(s)} · {Math.round(acc! * 100)}% correct</p>
              {s.description_en && <p className="text-amber-900">{s.description_en}</p>}
              {s.home_tip_en && <p className="rounded-xl bg-white/70 p-3 text-slate-800"><strong>Try at home (5 minutes):</strong> {s.home_tip_en}</p>}
            </div>
          ))}
        </section>
      )}

      {strong.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-800">Going well</h2>
          <ul className="space-y-1">
            {strong.map(({ s, acc }) => (
              <li key={s.id as string} className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-emerald-900">
                ⭐ {title(s)} · {Math.round(acc! * 100)}%
              </li>
            ))}
          </ul>
          <p className="text-slate-600">Celebrate these. Name one thing they did well, not just the score.</p>
        </section>
      )}

      {notStarted.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-2xl font-bold text-slate-800">Good to try next</h2>
          <ul className="space-y-1">
            {notStarted.map(({ s }) => (
              <li key={s.id as string} className="rounded-xl bg-white border border-slate-200 px-4 py-2 text-slate-800">
                {title(s)}
                {s.why_it_matters_en && <span className="block text-sm text-slate-500">{s.why_it_matters_en}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {practicing > 0 && <p className="text-slate-600">{practicing} more topic{practicing === 1 ? " is" : "s are"} still being learned. Keep going, accuracy settles after about {MIN_ATTEMPTS} questions per topic.</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <h2 className="text-2xl font-bold text-slate-800">How to coach in 10 minutes a day</h2>
        <ul className="list-disc space-y-2 pl-6 text-slate-700">
          <li><strong>Keep it short and regular.</strong> 10 minutes at the same time every day beats an hour on Sunday.</li>
          <li><strong>Praise effort and strategy.</strong> &quot;You used the hint and then got it&quot; builds more confidence than &quot;you&apos;re so smart&quot;.</li>
          <li><strong>Ask, don&apos;t tell.</strong> &quot;How did you work that out?&quot; shows you where the thinking goes wrong.</li>
          <li><strong>Treat mistakes as information.</strong> A wrong answer shows exactly what to practise next.</li>
          <li><strong>Stop on a success.</strong> End with a question your child can answer, so the next session feels good.</li>
          <li><strong>Use Dutch words at home.</strong> The Dutch/English toggle on the dashboard shows the terms your child hears at school.</li>
        </ul>
      </section>
    </main>
  );
}
