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
    <main className="flex flex-col items-center justify-center min-h-screen p-6 gap-8">
      <h1 className="text-4xl font-bold">VRStudying</h1>
      <p className="text-lg text-gray-500">Wie ben jij?</p>

      {children.length === 0 ? (
        <div className="text-center space-y-4 max-w-md">
          <p className="text-gray-500">
            No child profiles yet. Add one to get started.
          </p>
          <Link
            href="/parent/setup"
            className="inline-block bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-medium hover:bg-blue-700 transition"
          >
            Set up first child
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-6 max-w-md w-full">
          {children.map((child) => (
            <Link
              key={child.id}
              href={`/practice?child=${child.id}`}
              className="flex flex-col items-center gap-3 p-6 rounded-2xl border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg transition bg-white"
            >
              <span className="text-6xl">
                {AVATARS[parseInt(child.avatar) || 0]}
              </span>
              <span className="text-xl font-semibold">{child.display_name}</span>
              <span className="text-sm text-gray-400">Groep {child.groep}</span>
            </Link>
          ))}
        </div>
      )}

      <Link
        href="/parent"
        className="mt-8 text-sm text-gray-400 hover:text-gray-600 transition"
      >
        Parent area →
      </Link>
    </main>
  );
}
