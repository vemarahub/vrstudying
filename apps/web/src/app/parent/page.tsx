import { connection } from "next/server";
import { getDb } from "@/lib/db";
import Link from "next/link";

export const instant = false;

export default async function ParentPage() {
  await connection();
  const sql = getDb();

  const children = await sql`
    SELECT id, display_name, groep FROM child_profile ORDER BY created_at
  `;

  const skills = await sql`
    SELECT s.id, s.name_en, s.description_en, s.why_it_matters_en, s.home_tip_en,
           s.domain_id, s.groep, s.verified, s.source,
           d.name_en as domain_name, sub.name_en as subject_name
    FROM skill s
    JOIN domain d ON d.id = s.domain_id
    JOIN subject sub ON sub.id = d.subject_id
    WHERE s.groep = 4
    ORDER BY sub.name_en, d.name_en, s.sort_order
  `;

  // Get mastery data for each child
  const masteryData = children.length > 0 ? await sql`
    SELECT m.child_id, m.skill_id, m.status, m.total_attempts, m.correct_attempts,
           m.last_practiced_at
    FROM mastery m
    WHERE m.child_id = ANY(${children.map((c) => c.id)})
  ` : [];

  // Get recent sessions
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

  // Group skills by subject
  const bySubject: Record<string, typeof skills> = {};
  for (const skill of skills) {
    const key = skill.subject_name;
    if (!bySubject[key]) bySubject[key] = [];
    bySubject[key].push(skill);
  }

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Parent Dashboard</h1>
          <p className="text-gray-500">Track your child&apos;s learning progress</p>
        </div>
        <Link href="/" className="text-sm text-gray-400 hover:text-gray-600">
          ← Back to home
        </Link>
      </div>

      {/* Children overview */}
      {children.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Children</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {children.map((child) => {
              const childMastery = masteryData.filter((m) => m.child_id === child.id);
              const practicing = childMastery.filter((m) => m.status === "practicing").length;
              const mastered = childMastery.filter((m) => m.status === "mastered").length;
              const childSessions = recentSessions.filter((s) => s.child_id === child.id);

              return (
                <div key={child.id} className="p-4 rounded-xl border bg-white space-y-2">
                  <h3 className="font-semibold text-lg">{child.display_name}</h3>
                  <p className="text-sm text-gray-500">Groep {child.groep}</p>
                  <div className="flex gap-4 text-sm">
                    <span className="text-green-600">{mastered} mastered</span>
                    <span className="text-blue-600">{practicing} practicing</span>
                    <span className="text-gray-400">{skills.length - practicing - mastered} not started</span>
                  </div>
                  {childSessions.length > 0 && (
                    <p className="text-xs text-gray-400">
                      Last session: {new Date(childSessions[0].started_at).toLocaleDateString()} —{" "}
                      {childSessions[0].correct_count}/{childSessions[0].attempt_count} correct
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Curriculum overview */}
      <section className="space-y-6">
        <div>
          <h2 className="text-xl font-semibold">Groep 4 Curriculum</h2>
          <p className="text-sm text-gray-500">
            What your child learns in Groep 4 of Dutch primary school (basisschool).
            Groep 4 is roughly equivalent to Year 2 (UK) or 2nd Grade (US), age 7-8.
          </p>
        </div>

        {Object.entries(bySubject).map(([subject, subjectSkills]) => (
          <div key={subject} className="space-y-4">
            <h3 className="text-lg font-semibold border-b pb-2">{subject}</h3>
            <div className="space-y-3">
              {subjectSkills.map((skill) => {
                const mastery = masteryData.find(
                  (m) => m.skill_id === skill.id
                );
                const statusColor = !mastery
                  ? "bg-gray-100 text-gray-500"
                  : mastery.status === "mastered"
                  ? "bg-green-100 text-green-700"
                  : "bg-blue-100 text-blue-700";
                const statusLabel = !mastery
                  ? "Not started"
                  : mastery.status === "mastered"
                  ? "Mastered"
                  : "Practicing";

                return (
                  <div
                    key={skill.id}
                    className="p-4 rounded-xl border bg-white space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-medium">{skill.name_en}</h4>
                        <p className="text-xs text-gray-400">
                          {skill.domain_name}
                        </p>
                      </div>
                      <span
                        className={`text-xs px-2 py-1 rounded-full whitespace-nowrap ${statusColor}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                    {skill.description_en && (
                      <p className="text-sm text-gray-600">
                        {skill.description_en}
                      </p>
                    )}
                    {skill.why_it_matters_en && (
                      <p className="text-sm text-blue-700 bg-blue-50 p-2 rounded">
                        <strong>Why it matters:</strong> {skill.why_it_matters_en}
                      </p>
                    )}
                    {skill.home_tip_en && (
                      <p className="text-sm text-green-700 bg-green-50 p-2 rounded">
                        <strong>Try at home:</strong> {skill.home_tip_en}
                      </p>
                    )}
                    {mastery && mastery.total_attempts > 0 && (
                      <p className="text-xs text-gray-400">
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
        <div className="text-center py-8">
          <p className="text-gray-500 mb-4">No child profiles yet.</p>
          <Link
            href="/parent/setup"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition"
          >
            Set up first child
          </Link>
        </div>
      )}
    </main>
  );
}
