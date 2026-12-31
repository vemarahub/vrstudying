import { connection } from "next/server";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { createInvite, revokeInvite } from "./actions";

export const instant = false;

export default async function AdminPage() {
  await connection();
  await requireAdmin();
  const sql = getDb();

  const invites = await sql`
    SELECT code, note, created_at, expires_at, (expires_at < now()) AS expired, used_at, used_by_email
    FROM invite ORDER BY created_at DESC LIMIT 50`;
  const families = await sql`
    SELECT f.id, f.owner_email,
           count(c.id)::int AS children,
           coalesce(string_agg(c.display_name || ' (G' || c.groep || ')', ', ' ORDER BY c.created_at), '') AS names
    FROM family f LEFT JOIN child_profile c ON c.family_id = f.id
    GROUP BY f.id, f.owner_email ORDER BY f.owner_email NULLS LAST`;
  const [{ week }] = await sql`
    SELECT count(DISTINCT s.child_id)::int AS week FROM session s
    WHERE s.started_at > now() - interval '7 days'`;

  const status = (i: (typeof invites)[number]) =>
    i.used_at ? "Used" : i.expired ? "Expired" : "Open";

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Admin</h1>
          <p className="text-slate-600 mt-1">
            {families.length} families, {families.reduce((n, f) => n + f.children, 0)} children,{" "}
            {week} active in the last 7 days.
          </p>
        </div>
        <Link href="/" className="text-slate-500 hover:text-blue-600 underline underline-offset-4">← Home</Link>
      </div>

      <Link href="/admin/content" className="block rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 font-semibold text-amber-900 hover:bg-amber-100">
        📝 Review spelling, reading and vocabulary items →
      </Link>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Invite codes</h2>
        <form action={createInvite} className="flex flex-wrap items-end gap-3 p-4 rounded-2xl border border-slate-200 bg-white">
          <label className="flex-1 min-w-48">
            <span className="block text-sm font-semibold text-slate-700 mb-1">Note (who is it for?)</span>
            <input name="note" maxLength={100} className="w-full border-2 border-slate-300 rounded-xl px-3 py-2 text-slate-900" />
          </label>
          <label>
            <span className="block text-sm font-semibold text-slate-700 mb-1">Valid (days)</span>
            <input name="days" type="number" min={1} max={90} defaultValue={14} className="w-24 border-2 border-slate-300 rounded-xl px-3 py-2 text-slate-900" />
          </label>
          <button className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-blue-700 transition">
            Create code
          </button>
        </form>

        <div className="space-y-2">
          {invites.length === 0 && <p className="text-slate-500">No invites yet.</p>}
          {invites.map((i) => (
            <div key={i.code} className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-slate-200 bg-white">
              <code className="text-lg font-bold tracking-widest text-slate-900">{i.code}</code>
              <span className={`text-sm font-semibold px-2.5 py-0.5 rounded-full ${
                status(i) === "Open" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
                {status(i)}
              </span>
              <span className="text-sm text-slate-600 flex-1">
                {i.note}
                {i.used_by_email && ` → ${i.used_by_email}`}
              </span>
              <span className="text-sm text-slate-500">
                expires {new Date(i.expires_at).toLocaleDateString("en-GB")}
              </span>
              {!i.used_at && (
                <form action={revokeInvite}>
                  <input type="hidden" name="code" value={i.code} />
                  <button className="text-sm text-red-600 font-semibold underline underline-offset-4">Revoke</button>
                </form>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-800">Families</h2>
        <div className="space-y-2">
          {families.map((f) => (
            <div key={f.id} className="p-3 rounded-xl border border-slate-200 bg-white">
              <p className="font-semibold text-slate-900">{f.owner_email ?? "(no owner yet)"}</p>
              <p className="text-sm text-slate-600">{f.children === 0 ? "No children" : f.names}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
