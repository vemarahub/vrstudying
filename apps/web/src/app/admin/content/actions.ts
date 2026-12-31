"use server";

import { getDb } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { bankItems } from "@vrstudying/engine";
import { revalidatePath } from "next/cache";

export async function setItemApproval(formData: FormData) {
  const admin = await requireAdmin();
  const skillKey = String(formData.get("skill") ?? "");
  const itemId = String(formData.get("item") ?? "");
  const approve = formData.get("approve") === "1";
  if (!bankItems(skillKey).some((i) => i.id === itemId)) return;
  const sql = getDb();
  if (approve) {
    await sql`
      INSERT INTO content_review (item_id, approved_by) VALUES (${itemId}, ${admin.email})
      ON CONFLICT (item_id) DO NOTHING`;
  } else {
    await sql`DELETE FROM content_review WHERE item_id = ${itemId}`;
  }
  revalidatePath("/admin/content");
}

export async function setSkillApproval(formData: FormData) {
  const admin = await requireAdmin();
  const skillKey = String(formData.get("skill") ?? "");
  const approve = formData.get("approve") === "1";
  const ids = bankItems(skillKey).map((i) => i.id);
  if (ids.length === 0) return;
  const sql = getDb();
  if (approve) {
    await sql`
      INSERT INTO content_review (item_id, approved_by)
      SELECT unnest(${ids}::text[]), ${admin.email}
      ON CONFLICT (item_id) DO NOTHING`;
  } else {
    await sql`DELETE FROM content_review WHERE item_id = ANY(${ids}::text[])`;
  }
  revalidatePath("/admin/content");
}
