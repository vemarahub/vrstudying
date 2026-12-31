import { connection } from "next/server";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { bankItems, bankSkillKeys } from "@vrstudying/engine";
import { ALL_GROEP4 } from "@vrstudying/curriculum";
import { setItemApproval, setSkillApproval } from "./actions";

export const instant = false;

export default async function ContentReviewPage() {
  await connection();
  await requireAdmin();
  const sql = getDb();
  const approved = new Set((await sql`SELECT item_id FROM content_review`).map((r) => r.item_id as string));

  const skills = bankSkillKeys().map((key) => {
    const cat = ALL_GROEP4.find((c) => c.key === key);
    const items = bankItems(key);
    return { key, name: cat?.name_nl ?? key, emoji: cat?.emoji ?? "📘", items, done: items.filter((i) => approved.has(i.id)).length };
  });

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Content review</h1>
          <p className="text-slate-600 mt-1 max-w-2xl">
            Spelling, reading and vocabulary items were drafted by AI. Children only see items you approve.
            Until a topic has at least one approved item, it keeps using the older questions.
            Check the spelling of every word, that each wrong option is really wrong, and that the sentence fits.
          </p>
        </div>
        <Link href="/admin" className="text-slate-500 hover:text-blue-600 underline underline-offset-4 whitespace-nowrap">← Admin</Link>
      </div>

      {skills.map((s) => (
        <details key={s.key} className="rounded-2xl border border-slate-200 bg-white p-4" open={s.done < s.items.length && s.done > 0}>
          <summary className="flex cursor-pointer flex-wrap items-center gap-3">
            <span className="text-2xl">{s.emoji}</span>
            <span className="text-lg font-bold text-slate-900">{s.name}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${s.done === s.items.length ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
              {s.done}/{s.items.length} approved
            </span>
          </summary>
          <div className="mt-4 space-y-3">
            <div className="flex gap-3">
              <form action={setSkillApproval}>
                <input type="hidden" name="skill" value={s.key} />
                <input type="hidden" name="approve" value="1" />
                <button className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white">Approve all</button>
              </form>
              <form action={setSkillApproval}>
                <input type="hidden" name="skill" value={s.key} />
                <input type="hidden" name="approve" value="0" />
                <button className="rounded-xl bg-slate-200 px-4 py-2 text-sm font-bold text-slate-800">Remove all</button>
              </form>
            </div>
            {s.items.map((i) => {
              const ok = approved.has(i.id);
              return (
                <form key={i.id} action={setItemApproval} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                  <input type="hidden" name="skill" value={s.key} />
                  <input type="hidden" name="item" value={i.id} />
                  <input type="hidden" name="approve" value={ok ? "0" : "1"} />
                  <p className="flex-1 text-sm text-slate-800">{i.preview}</p>
                  <button className={`rounded-lg px-3 py-1.5 text-sm font-bold ${ok ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900"}`}>
                    {ok ? "✓ Approved" : "Approve"}
                  </button>
                </form>
              );
            })}
          </div>
        </details>
      ))}
    </main>
  );
}
