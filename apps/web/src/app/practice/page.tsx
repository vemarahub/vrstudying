import { connection } from "next/server";
import { getDb } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireViewer, getOwnedChild } from "@/lib/session";
import { getStreak } from "@/lib/progress";
import { levelFor } from "@/lib/questions";
import { stickerInfo } from "@/lib/stickers";
import { GROEP4_REKENEN, skillKeyFromName } from "@vrstudying/curriculum";

export const instant = false;

const SKILL_DISPLAY: Record<string, { emoji: string; bg: string; border: string; accent: string }> = {
  getallen:  { emoji: "🔢", bg: "bg-blue-50",   border: "border-blue-200",   accent: "blue" },
  optellen:  { emoji: "➕", bg: "bg-violet-50",  border: "border-violet-200",  accent: "violet" },
  tafels:    { emoji: "✖️",  bg: "bg-purple-50",  border: "border-purple-200",  accent: "purple" },
  delen:     { emoji: "➗", bg: "bg-fuchsia-50", border: "border-fuchsia-200", accent: "fuchsia" },
  reeksen:   { emoji: "🔄", bg: "bg-cyan-50",    border: "border-cyan-200",    accent: "cyan" },
  schatten:  { emoji: "🎯", bg: "bg-lime-50",    border: "border-lime-200",    accent: "lime" },
  meter:     { emoji: "📏", bg: "bg-green-50",   border: "border-green-200",   accent: "green" },
  kilogram:  { emoji: "⚖️",  bg: "bg-teal-50",    border: "border-teal-200",    accent: "teal" },
  uren:      { emoji: "🕐", bg: "bg-orange-50",  border: "border-orange-200",  accent: "orange" },
  geld:      { emoji: "💰", bg: "bg-amber-50",   border: "border-amber-200",   accent: "amber" },
  vormen:    { emoji: "🔷", bg: "bg-sky-50",     border: "border-sky-200",     accent: "sky" },
  tabellen:  { emoji: "📊", bg: "bg-indigo-50",  border: "border-indigo-200",  accent: "indigo" },
  begrijpend:{ emoji: "📖", bg: "bg-rose-50",    border: "border-rose-200",    accent: "rose" },
  woordenschat:{ emoji: "📚", bg: "bg-yellow-50", border: "border-yellow-200", accent: "yellow" },
};

const SPELLING_DISPLAY = { emoji: "✏️", bg: "bg-pink-50", border: "border-pink-200", accent: "pink" };

function getDisplay(skillNameNl: string, domainId: string) {
  if (domainId === "spelling") return SPELLING_DISPLAY;
  if (domainId === "lezen") return SKILL_DISPLAY["begrijpend"] || SPELLING_DISPLAY;
  if (domainId === "woordenschat") return SKILL_DISPLAY["woordenschat"] || SPELLING_DISPLAY;
  for (const [key, val] of Object.entries(SKILL_DISPLAY)) {
    if (skillNameNl.toLowerCase().includes(key)) return val;
  }
  return { emoji: "📖", bg: "bg-slate-50", border: "border-slate-200", accent: "slate" };
}

function getLearnMode(skillNameNl: string): string | null {
  const lower = skillNameNl.toLowerCase();
  if (lower.includes("uren")) return "clock";
  if (lower.includes("getallen")) return "numberline";
  return null;
}

export default async function TopicPickerPage(props: { searchParams: Promise<{ child?: string }> }) {
  await connection();
  const searchParams = await props.searchParams;
  const childId = searchParams.child;
  if (!childId) redirect("/");

  const viewer = await requireViewer();
  const child = await getOwnedChild(childId, viewer.familyId);
  if (!child) redirect("/");

  const sql = getDb();

  const skills = await sql`
    SELECT s.id, s.name_nl, s.domain_id, d.name_nl as domain_name_nl,
           sub.name_nl as subject_name_nl
    FROM skill s
    JOIN domain d ON d.id = s.domain_id
    JOIN subject sub ON sub.id = d.subject_id
    WHERE s.groep = ${child.groep}
    ORDER BY sub.name_nl, d.name_nl, s.sort_order
  `;

  const mastery = await sql`
    SELECT skill_id, status, correct_attempts, total_attempts
    FROM mastery WHERE child_id = ${childId}
  `;
  const masteryMap = new Map(mastery.map((m) => [m.skill_id, m]));
  const { streak } = await getStreak(sql, childId);
  const stickers = await sql`SELECT sticker_key FROM sticker WHERE child_id = ${childId} ORDER BY earned_at DESC`;
  const topicEmoji = (k: string) => GROEP4_REKENEN.find((x) => x.key === k)?.emoji;

  const bySubject: Record<string, typeof skills> = {};
  for (const skill of skills) {
    const key = skill.subject_name_nl || skill.domain_name_nl;
    if (!bySubject[key]) bySubject[key] = [];
    bySubject[key].push(skill);
  }

  const subjectEmoji: Record<string, string> = { Rekenen: "🧮", Nederlands: "📝", Taal: "📝", Spelling: "✏️" };
  const subjectOrder = ["Rekenen", "Nederlands", "Taal", "Spelling"];
  const sortedSubjects = Object.entries(bySubject).sort(
    ([a], [b]) => (subjectOrder.indexOf(a) === -1 ? 99 : subjectOrder.indexOf(a)) - (subjectOrder.indexOf(b) === -1 ? 99 : subjectOrder.indexOf(b)),
  );

  return (
    <main className="max-w-lg mx-auto px-5 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Hoi {child.display_name}!
          </h1>
          <p className="text-lg text-slate-600 mt-1">Wat wil je oefenen?</p>
        </div>
        <Link
          href="/"
          className="text-3xl hover:scale-110 transition-transform"
          aria-label="Terug"
        >
          🏠
        </Link>
      </div>

      {(streak > 0 || stickers.length > 0) && (
        <section className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4 space-y-2">
          {streak > 0 && (
            <p className="text-lg font-bold text-orange-600">
              🔥 {streak} {streak === 1 ? "dag" : "dagen"} op rij!
            </p>
          )}
          {stickers.length > 0 && (
            <div className="flex flex-wrap gap-2 text-4xl" aria-label="Je stickers">
              {stickers.map((st) => {
                const info = stickerInfo(st.sticker_key as string, topicEmoji);
                return <span key={st.sticker_key as string} title={info.label}>{info.emoji}</span>;
              })}
            </div>
          )}
        </section>
      )}

      <Link
        href={`/practice/quiz?child=${childId}&mode=boss`}
        className="flex items-center gap-4 rounded-2xl bg-gradient-to-r from-purple-600 to-fuchsia-600 p-5 text-white shadow-md hover:shadow-xl transition active:scale-[0.98]"
      >
        <span className="text-5xl">🐉</span>
        <span>
          <span className="block text-xl font-bold">Baasronde</span>
          <span className="block text-sm text-purple-100">10 uitdagende vragen. Versla de draak!</span>
        </span>
      </Link>

      {sortedSubjects.map(([subject, subjectSkills]) => (
        <section key={subject} className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <span className="text-2xl">{subjectEmoji[subject] || "📚"}</span>
            {subject}
          </h2>

          <div className="grid gap-4">
            {subjectSkills.map((skill) => {
              const baseDisplay = getDisplay(skill.name_nl, skill.domain_id);
              const catKey = ["spelling", "lezen", "woordenschat"].includes(skill.domain_id) ? null : skillKeyFromName(skill.name_nl);
              const cat = GROEP4_REKENEN.find((x) => x.key === catKey);
              const display = cat ? { ...baseDisplay, emoji: cat.emoji } : baseDisplay;
              const m = masteryMap.get(skill.id);
              const pct = m && m.total_attempts > 0
                ? Math.round((m.correct_attempts / m.total_attempts) * 100)
                : null;
              const learnMode = getLearnMode(skill.name_nl);
              const level = levelFor(Number(m?.total_attempts ?? 0), Number(m?.correct_attempts ?? 0));
              const learnHref = learnMode
                ? `/practice/learn?child=${childId}&skill=${skill.id}&mode=${learnMode}`
                : catKey
                ? `/practice/uitleg?child=${childId}&skill=${skill.id}`
                : null;

              return (
                <div
                  key={skill.id}
                  className={`${display.bg} ${display.border} border-2 rounded-2xl p-5 space-y-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{display.emoji}</span>
                      <div>
                        <h3 className="font-bold text-lg text-slate-900 leading-tight">
                          {skill.name_nl}
                        </h3>
                        {catKey && (
                          <p className="text-xs font-semibold text-slate-500" aria-label={`Niveau ${level} van 3`}>
                            Niveau {"●".repeat(level)}{"○".repeat(3 - level)}
                          </p>
                        )}
                        {pct !== null && (
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-20 bg-white/60 rounded-full h-2">
                              <div
                                className="h-2 rounded-full bg-emerald-400 transition-all"
                                style={{ width: `${Math.min(pct, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-500">{pct}%</span>
                          </div>
                        )}
                      </div>
                    </div>
                    {m?.status === "mastered" && <span className="text-2xl">⭐</span>}
                  </div>

                  <div className="flex gap-3">
                    {learnHref && (
                      <Link
                        href={learnHref}
                        className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/80 border border-white text-slate-700 font-semibold text-base hover:bg-white hover:shadow-md transition active:scale-[0.97]"
                      >
                        <span className="text-lg">📖</span> Leren
                      </Link>
                    )}
                    <Link
                      href={`/practice/quiz?child=${childId}&skill=${skill.id}`}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-white/80 border border-white text-slate-700 font-semibold text-base hover:bg-white hover:shadow-md transition active:scale-[0.97]"
                    >
                      <span className="text-lg">⭐</span> Oefenen
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* CITO Oefentoets */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <span className="text-2xl">📝</span>
          CITO Oefentoets
        </h2>
        <div className="bg-indigo-50 border-2 border-indigo-200 rounded-2xl p-5 space-y-4">
          <p className="text-base text-indigo-800 leading-relaxed">
            Oefen voor de CITO M4-toets met een echte oefentoets van 40 vragen.
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <Link
                key={n}
                href={`/practice/toets?child=${childId}&exam=${n}`}
                className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-white/80 border border-white text-slate-700 font-semibold text-base hover:bg-white hover:shadow-md transition active:scale-[0.97]"
              >
                <span className="text-lg">📋</span>
                Toets {n}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-4 text-center">
        <Link
          href={`/practice/quiz?child=${childId}`}
          className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl text-lg font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]"
        >
          Alles oefenen
        </Link>
      </div>
    </main>
  );
}
