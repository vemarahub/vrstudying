import { auth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";
import { redirect } from "next/navigation";

export interface Viewer {
  userId: string;
  email: string;
  familyId: string;
  isAdmin: boolean;
}

function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Current viewer with their family (created on first call), or null if signed out. */
export async function getViewer(): Promise<Viewer | null> {
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user) return null;

  const email = user.email.toLowerCase();
  const isAdmin = adminEmails().includes(email);
  const sql = getDb();

  let rows = await sql`SELECT id FROM family WHERE auth_user_id = ${user.id}`;
  if (rows.length === 0 && isAdmin) {
    // The admin adopts the pre-auth family (the original child profiles) once.
    rows = await sql`
      UPDATE family SET auth_user_id = ${user.id}, owner_email = ${email}
      WHERE id = (SELECT id FROM family WHERE auth_user_id IS NULL LIMIT 1)
        AND auth_user_id IS NULL
      RETURNING id`;
  }
  if (rows.length === 0) {
    await sql`
      INSERT INTO family (auth_user_id, owner_email) VALUES (${user.id}, ${email})
      ON CONFLICT (auth_user_id) DO NOTHING`;
    rows = await sql`SELECT id FROM family WHERE auth_user_id = ${user.id}`;
  }
  return { userId: user.id, email, familyId: rows[0].id, isAdmin };
}

/** For server pages: redirect to sign-in when signed out. */
export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/auth/sign-in");
  return viewer;
}

export async function requireAdmin(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (!viewer.isAdmin) redirect("/");
  return viewer;
}

/** For API routes: returns the viewer or a 401 response. */
export async function apiViewer(): Promise<Viewer | NextResponse> {
  const viewer = await getViewer();
  return viewer ?? NextResponse.json({ error: "Not signed in" }, { status: 401 });
}

/** Returns the child row if it belongs to the family, otherwise null. */
export async function getOwnedChild(childId: unknown, familyId: string) {
  if (typeof childId !== "string" || childId.length === 0) return null;
  const sql = getDb();
  const rows = await sql`
    SELECT id, display_name, groep, avatar FROM child_profile
    WHERE id = ${childId} AND family_id = ${familyId}`;
  return rows[0] ?? null;
}
