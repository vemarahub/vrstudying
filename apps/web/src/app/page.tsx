import { connection } from "next/server";
import { getDb } from "@/lib/db";
import Link from "next/link";
import { requireViewer } from "@/lib/session";
import { AVATARS } from "@/lib/avatars";
import { SignOutButton } from "@/components/SignOutButton";

export const instant = false;

export default async function HomePage() {
  await connection();
  const viewer = await requireViewer();
  const sql = getDb();
  const children = await sql`
    SELECT id, display_name, groep, avatar FROM child_profile
    WHERE family_id = ${viewer.familyId} ORDER BY created_at
  `;

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-10">
      <div className="text-center space-y-2">
        <h1 className="text-5xl font-bold tracking-tight text-slate-900">
          VRStudying
        </h1>
        <p className="text-xl text-slate-600">Wie ben jij?</p>
      </div>

      {children.length === 0 ? (
        <div className="text-center space-y-5 max-w-md">
          <p className="text-lg text-slate-600">
            No child profiles yet. Add one to get started.
          </p>
          <Link
            href="/parent/children"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl text-xl font-semibold hover:bg-blue-700 transition shadow-md"
          >
            Add your first child
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 max-w-lg w-full">
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/practice?child=${child.id}`}
              className="flex flex-col items-center gap-3 p-8 rounded-2xl border-2 border-slate-200 hover:border-blue-400 hover:shadow-xl transition-all bg-white shadow-sm"
            >
              <span className="text-7xl">
                {AVATARS[parseInt(child.avatar) || 0]}
              </span>
              <span className="text-2xl font-bold text-slate-800">
                {child.display_name}
              </span>
              <span className="text-base font-medium text-slate-500">
                Groep {child.groep}
              </span>
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-6 text-base font-medium text-slate-500">
        <Link href="/parent" className="hover:text-blue-600 transition underline underline-offset-4">
          Parent area →
        </Link>
        {viewer.isAdmin && (
          <Link href="/admin" className="hover:text-blue-600 transition underline underline-offset-4">
            Admin
          </Link>
        )}
        <SignOutButton className="hover:text-blue-600 transition underline underline-offset-4" />
      </div>
    </main>
  );
}
