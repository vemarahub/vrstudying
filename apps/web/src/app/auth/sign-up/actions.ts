"use server";

import { auth } from "@/lib/auth/server";
import { getDb } from "@/lib/db";
import { normalizeInviteCode } from "@/lib/invite";
import { redirect } from "next/navigation";

export async function signUpWithInvite(_prev: { error: string } | null, formData: FormData) {
  const code = normalizeInviteCode(String(formData.get("invite") ?? ""));
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!code || !email || !name) return { error: "Please fill in all fields." };
  if (password.length < 8) return { error: "Password must be at least 8 characters." };

  const sql = getDb();

  // Claim the invite atomically so one code cannot be used twice.
  const claimed = await sql`
    UPDATE invite SET used_at = now(), used_by_email = ${email}
    WHERE code = ${code} AND used_at IS NULL AND expires_at > now()
    RETURNING code`;
  if (claimed.length === 0) return { error: "This invite code is invalid, already used, or expired." };

  const { error } = await auth.signUp.email({ email, name, password });
  if (error) {
    // Give the code back so the parent can try again.
    await sql`UPDATE invite SET used_at = NULL, used_by_email = NULL WHERE code = ${code}`;
    return { error: error.message || "Could not create the account." };
  }
  redirect("/parent/children");
}
