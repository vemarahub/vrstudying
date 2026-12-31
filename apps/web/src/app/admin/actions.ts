"use server";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { newInviteCode } from "@/lib/invite";
import { revalidatePath } from "next/cache";

export async function createInvite(formData: FormData) {
  await requireAdmin();
  const note = String(formData.get("note") ?? "").trim().slice(0, 100) || null;
  const days = Math.min(Math.max(Number(formData.get("days")) || 14, 1), 90);
  const sql = getDb();
  await sql`
    INSERT INTO invite (code, note, expires_at)
    VALUES (${newInviteCode()}, ${note}, now() + make_interval(days => ${days}))`;
  revalidatePath("/admin");
}

export async function revokeInvite(formData: FormData) {
  await requireAdmin();
  const sql = getDb();
  await sql`DELETE FROM invite WHERE code = ${String(formData.get("code") ?? "")} AND used_at IS NULL`;
  revalidatePath("/admin");
}
