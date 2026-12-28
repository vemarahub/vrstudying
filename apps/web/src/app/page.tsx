import { connection } from "next/server";
import { getDb } from "@/lib/db";
import Link from "next/link";

export const instant = false;

const AVATARS = ["🦁", "🐱", "🐶", "🦊", "🐰", "🐻", "🐼", "🦄"];

export default async function HomePage() {
  await connection();
  const sql = getDb();
  const children = await sql`
    SELECT id, display_name, groep, avatar FROM child_profile ORDER BY created_at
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
            href="/parent/setup"
            className="inline-block bg-blue-600 text-white px-8 py-4 rounded-2xl text-xl font-semibold hover:bg-blue-700 transition shadow-md"
          >
            Set up first child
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

      <Link
        href="/parent"
        className="text-base font-medium text-slate-500 hover:text-blue-600 transition underline underline-offset-4"
      >
        Parent area →
      </Link>
    </main>
  );
}
