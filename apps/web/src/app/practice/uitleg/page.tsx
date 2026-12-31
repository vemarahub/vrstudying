import { connection } from "next/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { randomInt } from "node:crypto";
import { getDb } from "@/lib/db";
import { requireViewer, getOwnedChild } from "@/lib/session";
import { buildQuestion, engineKeyFor } from "@/lib/questions";
import { QuestionVisual } from "@/components/QuestionVisual";
import { GROEP4_REKENEN } from "@vrstudying/curriculum";

export const instant = false;

export default async function UitlegPage(props: { searchParams: Promise<{ child?: string; skill?: string }> }) {
  await connection();
  const { child: childId, skill: skillId } = await props.searchParams;
  const viewer = await requireViewer();
  const child = await getOwnedChild(childId, viewer.familyId);
  if (!child || !skillId) redirect("/");

  const sql = getDb();
  const rows = await sql`SELECT id, name_nl, domain_id FROM skill WHERE id = ${skillId} AND groep = ${child.groep}`;
  if (rows.length === 0) redirect(`/practice?child=${child.id}`);
  const skill = rows[0] as { id: string; name_nl: string; domain_id: string };
  const key = engineKeyFor(skill);
  if (!key) redirect(`/practice?child=${child.id}`);
  const cat = GROEP4_REKENEN.find((c) => c.key === key);

  const base = randomInt(2 ** 30);
  const examples = [0, 1, 2].map((i) => buildQuestion(skill, 1, base + i * 7919));

  return (
    <main className="max-w-lg mx-auto px-5 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-slate-900">{cat?.emoji} {skill.name_nl}</h1>
        <Link href={`/practice?child=${child.id}`} className="text-3xl" aria-label="Terug">↩️</Link>
      </div>
      <p className="text-lg text-slate-600">Kijk eerst naar deze voorbeelden. Tik op de stappen om te zien hoe het werkt.</p>

      {examples.map((q, i) => (
        <section key={i} className="rounded-2xl border-2 border-sky-200 bg-white p-5 space-y-4 shadow-sm">
          <p className="text-sm font-bold uppercase tracking-wide text-sky-700">Voorbeeld {i + 1}</p>
          <h2 className="text-2xl font-bold text-slate-900">{q.prompt}</h2>
          <QuestionVisual visual={q.visual} />
          <details className="rounded-xl bg-sky-50 p-3">
            <summary className="cursor-pointer text-lg font-semibold text-sky-800">💡 Hoe doe je dat?</summary>
            <ol className="mt-2 list-decimal space-y-1 pl-6 text-base text-sky-900">
              {q.hints.map((h, j) => <li key={j}>{h}</li>)}
            </ol>
          </details>
          <details className="rounded-xl bg-emerald-50 p-3">
            <summary className="cursor-pointer text-lg font-semibold text-emerald-800">✅ Antwoord</summary>
            <p className="mt-2 text-xl font-bold text-emerald-900">{q.answer}</p>
            <p className="text-base text-emerald-900">{q.explanation}</p>
          </details>
        </section>
      ))}

      <Link
        href={`/practice/quiz?child=${child.id}&skill=${skill.id}`}
        className="block rounded-2xl bg-blue-600 py-4 text-center text-xl font-bold text-white shadow-md hover:bg-blue-700 transition active:scale-[0.98]"
      >
        Nu zelf oefenen ⭐
      </Link>
    </main>
  );
}
