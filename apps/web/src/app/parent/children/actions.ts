"use server";

import { getDb } from "@/lib/db";
import { getOwnedChild, requireViewer } from "@/lib/session";
import { AVATARS } from "@/lib/avatars";
import { revalidatePath } from "next/cache";

function parse(formData: FormData) {
  const name = String(formData.get("display_name") ?? "").trim().slice(0, 30);
  const groep = Number(formData.get("groep"));
  const avatar = Number(formData.get("avatar"));
  if (!name) return { error: "Please enter a nickname." as const };
  if (!Number.isInteger(groep) || groep < 1 || groep > 8) return { error: "Invalid groep." as const };
  if (!Number.isInteger(avatar) || avatar < 0 || avatar >= AVATARS.length) return { error: "Invalid avatar." as const };
  return { name, groep, avatar: String(avatar) };
}

export type FormState = { error?: string; ok?: boolean } | null;

export async function addChild(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const p = parse(formData);
  if ("error" in p) return { error: p.error };
  const sql = getDb();
  const [{ count }] = await sql`SELECT count(*)::int AS count FROM child_profile WHERE family_id = ${viewer.familyId}`;
  if (count >= 10) return { error: "A family can have at most 10 profiles." };
  await sql`
    INSERT INTO child_profile (family_id, display_name, groep, avatar)
    VALUES (${viewer.familyId}, ${p.name}, ${p.groep}, ${p.avatar})`;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateChild(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const child = await getOwnedChild(formData.get("child_id"), viewer.familyId);
  if (!child) return { error: "Profile not found." };
  const p = parse(formData);
  if ("error" in p) return { error: p.error };
  const sql = getDb();
  await sql`
    UPDATE child_profile SET display_name = ${p.name}, groep = ${p.groep}, avatar = ${p.avatar}
    WHERE id = ${child.id} AND family_id = ${viewer.familyId}`;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deleteChild(_prev: FormState, formData: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const child = await getOwnedChild(formData.get("child_id"), viewer.familyId);
  if (!child) return { error: "Profile not found." };
  const sql = getDb();
  try {
    await sql.transaction([
      sql`DELETE FROM attempt WHERE child_id = ${child.id}`,
      sql`DELETE FROM mastery WHERE child_id = ${child.id}`,
      sql`DELETE FROM pinned_skill WHERE child_id = ${child.id}`,
      sql`DELETE FROM session WHERE child_id = ${child.id}`,
      sql`DELETE FROM child_profile WHERE id = ${child.id} AND family_id = ${viewer.familyId}`,
    ]);
  } catch {
    return { error: "Could not delete this profile. Other data still refers to it." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
