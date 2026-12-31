import { connection } from "next/server";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { requireViewer } from "@/lib/session";
import { AVATARS } from "@/lib/avatars";
import { AddChildForm, EditChildForm } from "@/components/ChildForms";

export const instant = false;

export default async function ChildrenPage() {
  await connection();
  const viewer = await requireViewer();
  const sql = getDb();
  const children = await sql`
    SELECT id, display_name, groep, avatar FROM child_profile
    WHERE family_id = ${viewer.familyId} ORDER BY created_at`;

  return (
    <main className="max-w-2xl mx-auto px-6 py-10 space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Your children</h1>
          <p className="text-slate-600 mt-1">
            Only a nickname is stored. Use a nickname, not your child&apos;s full name.
          </p>
        </div>
        <Link href="/parent" className="text-slate-500 hover:text-blue-600 underline underline-offset-4 whitespace-nowrap">
          ← Dashboard
        </Link>
      </div>

      {children.map((child) => (
        <section key={child.id} className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-slate-900">
            {AVATARS[parseInt(child.avatar) || 0]} {child.display_name}
          </h2>
          <EditChildForm child={{ id: child.id, display_name: child.display_name, groep: child.groep, avatar: child.avatar }} />
        </section>
      ))}

      <section className="p-6 rounded-2xl border-2 border-dashed border-slate-300 space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Add a child</h2>
        <AddChildForm />
      </section>
    </main>
  );
}
