import { connection } from "next/server";
import { getDb } from "@/lib/db";
import Link from "next/link";
import { requireViewer } from "@/lib/session";
import { getStreak } from "@/lib/progress";

export const instant = false;

export default async function ParentPage(props: { searchParams: Promise<{ groep?: string; lang?: string }> }) {
  await connection();
  const viewer = await requireViewer();
  const sql = getDb();
  const query = await props.searchParams;
  const nl = query.lang === "nl";

  const children = await sql`
    SELECT id, display_name, groep FROM child_profile
    WHERE family_id = ${viewer.familyId} ORDER BY created_at
  `;
  const requested = Number(query.groep);
  const groep =
    Number.isInteger(requested) && requested >= 1 && requested <= 8
      ? requested
      : children[0]?.groep ?? 4;
  const langHref = (l: string) => `/parent?groep=${groep}&lang=${l}`;

  const skills = await sql`
    SELECT s.id, s.name_en, s.description_en, s.why_it_matters_en, s.home_tip_en,
           s.domain_id, s.groep, s.verified, s.source,
           s.name_nl, d.name_nl as domain_name_nl, sub.name_nl as subject_name_nl,
           d.name_en as domain_name, sub.name_en as subject_name
    FROM skill s
    JOIN domain d ON d.id = s.domain_id
    JOIN subject sub ON sub.id = d.subject_id
    WHERE s.groep = ${groep}
    ORDER BY sub.name_en, d.name_en, s.sort_order
  `;

  const masteryData = children.length > 0 ? await sql`
    SELECT m.child_id, m.skill_id, m.status, m.total_attempts, m.correct_attempts,
           m.last_practiced_at
    FROM mastery m
    WHERE m.child_id = ANY(${children.map((c) => c.id)})
  ` : [];

  const recentSessions = children.length > 0 ? await sql`
    SELECT s.child_id, s.started_at, s.finished_at,
           COUNT(a.id) as attempt_count,
           COUNT(CASE WHEN a.correct THEN 1 END) as correct_count
    FROM session s
    LEFT JOIN attempt a ON a.session_id = s.id
    WHERE s.child_id = ANY(${children.map((c) => c.id)})
    GROUP BY s.id
    ORDER BY s.started_at DESC
    LIMIT 10
  ` : [];

  const stickerCounts = children.length > 0 ? await sql`
    SELECT child_id, count(*)::int AS n FROM sticker
    WHERE child_id = ANY(${children.map((c) => c.id)}) GROUP BY child_id
  ` : [];
  const streaks = new Map<string, number>();
  for (const c of children) streaks.set(c.id as string, (await getStreak(sql, c.id as string)).streak);

  const bySubject: Record<string, typeof skills> = {};
  for (const skill of skills) {
    const key = nl ? skill.subject_name_nl : skill.subject_name;
    if (!bySubject[key]) bySubject[key] = [];
    bySubject[key].push(skill);
  }

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-slate-900">Parent Dashboard</h1>
          <p className="text-lg text-slate-600 mt-1">
            Track your child&apos;s learning progress
          </p>
        </div>
        <Link
          href="/"
          className="text-base font-medium text-slate-500 hover:text-blue-600 transition whitespace-nowrap underline underline-offset-4"
        >
          ← Back to home
        </Link>
      </div>

      <nav className="flex flex-wrap items-center gap-3 text-base font-medium">
        <Link href="/parent/children" className="px-4 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 transition">
          Manage children
        </Link>
        <span className="ml-auto flex gap-1 rounded-xl border border-slate-200 p-1">
          <Link href={langHref("en")} className={`px-3 py-1 rounded-lg ${!nl ? "bg-slate-800 text-white" : "text-slate-600"}`}>English</Link>
          <Link href={langHref("nl")} className={`px-3 py-1 rounded-lg ${nl ? "bg-slate-800 text-white" : "text-slate-600"}`}>Nederlands</Link>
        </span>
      </nav>

      {/* Children overview */}
      {children.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-slate-800">Children</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {children.map((child) => {
              const childMastery = masteryData.filter((m) => m.child_id === child.id);
              const practicing = childMastery.filter((m) => m.status === "practicing").length;
              const mastered = childMastery.filter((m) => m.status === "mastered").length;
              const notStarted = skills.length - practicing - mastered;
              const childSessions = recentSessions.filter((s) => s.child_id === child.id);

              return (
                <div
                  key={child.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3"
                >
                  <h3 className="font-bold text-xl text-slate-900">
                    {child.display_name}
                  </h3>
                  <p className="text-base text-slate-600">Groep {child.groep}</p>
                  <div className="flex flex-wrap gap-3 text-sm font-medium">
                    <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
                      {mastered} mastered
                    </span>
                    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                      {practicing} practicing
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                      {notStarted} not started
                    </span>
                  </div>
                  <Link href={`/parent/report?child=${child.id}`} className="inline-block text-sm font-semibold text-blue-700 underline underline-offset-4">
                    Weekly coach report →
                  </Link>
                  <p className="text-sm text-slate-600">
                    🔥 {streaks.get(child.id as string) ?? 0}-day streak · ⭐ {stickerCounts.find((x) => x.child_id === child.id)?.n ?? 0} stickers
                  </p>
                  {childSessions.length > 0 && (
                    <p className="text-sm text-slate-500">
                      Last session:{" "}
                      {new Date(childSessions[0].started_at).toLocaleDateString()} —{" "}
                      <strong className="text-slate-700">
                        {childSessions[0].correct_count}/{childSessions[0].attempt_count} correct
                      </strong>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {skills.length === 0 && (
        <p className="text-slate-600">No skills are available for Groep {groep} yet.</p>
      )}

      {/* Curriculum overview */}
      <section className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Groep {groep} Curriculum
          </h2>
          <div className="flex flex-wrap gap-2 mt-3">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
              <Link
                key={g}
                href={`/parent?groep=${g}&lang=${nl ? "nl" : "en"}`}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${g === groep ? "bg-slate-800 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
              >
                Groep {g}
              </Link>
            ))}
          </div>
          <p className="text-base text-slate-600 mt-2 leading-relaxed max-w-2xl">
            What children learn in Groep {groep} of Dutch primary school (basisschool),
            typically age {groep + 3}-{groep + 4}. Switch to Nederlands to see the Dutch
            terms your child hears at school.
          </p>
        </div>

        {Object.entries(bySubject).map(([subject, subjectSkills]) => (
          <div key={subject} className="space-y-5">
            <h3 className="text-xl font-bold text-slate-800 border-b-2 border-slate-200 pb-3">
              {subject}
            </h3>
            <div className="space-y-4">
              {subjectSkills.map((skill) => {
                const mastery = masteryData.find(
                  (m) => m.skill_id === skill.id
                );
                const statusColor = !mastery
                  ? "bg-slate-100 text-slate-600"
                  : mastery.status === "mastered"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-blue-100 text-blue-800";
                const statusLabel = !mastery
                  ? "Not started"
                  : mastery.status === "mastered"
                  ? "Mastered"
                  : "Practicing";

                return (
                  <div
                    key={skill.id}
                    className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-lg font-semibold text-slate-900">
                          {nl ? skill.name_nl : skill.name_en}
                          {nl && <span className="font-normal text-slate-500"> ({skill.name_en})</span>}
                        </h4>
                        <p className="text-sm font-medium text-slate-500 mt-0.5">
                          {nl ? skill.domain_name_nl : skill.domain_name}
                        </p>
                      </div>
                      <span
                        className={`text-sm font-semibold px-3 py-1 rounded-full whitespace-nowrap ${statusColor}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {skill.description_en && (
                      <p className="text-base text-slate-700 leading-relaxed">
                        {skill.description_en}
                      </p>
                    )}

                    {skill.why_it_matters_en && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                        <p className="text-base text-blue-900 leading-relaxed">
                          <strong className="font-semibold">Why it matters:</strong>{" "}
                          {skill.why_it_matters_en}
                        </p>
                      </div>
                    )}

                    {skill.home_tip_en && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                        <p className="text-base text-emerald-900 leading-relaxed">
                          <strong className="font-semibold">Try at home:</strong>{" "}
                          {skill.home_tip_en}
                        </p>
                      </div>
                    )}

                    {mastery && mastery.total_attempts > 0 && (
                      <p className="text-sm font-medium text-slate-600">
                        {mastery.correct_attempts}/{mastery.total_attempts} correct (
                        {Math.round(
                          (mastery.correct_attempts / mastery.total_attempts) * 100
                        )}
                        %)
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* Add child link if no children */}
      {children.length === 0 && (
        <div className="text-center py-12">
          <p className="text-lg text-slate-600 mb-5">No child profiles yet.</p>
          <Link
            href="/parent/children"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl text-lg font-semibold hover:bg-blue-700 transition shadow-md"
          >
            Add your first child
          </Link>
        </div>
      )}
    </main>
  );
}
