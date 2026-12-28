import { getDb } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const body = await request.json();
  const { display_name, groep, avatar } = body;

  if (
    !display_name ||
    typeof display_name !== "string" ||
    display_name.trim().length === 0
  ) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }
  if (!groep || groep < 1 || groep > 8) {
    return NextResponse.json({ error: "Invalid groep" }, { status: 400 });
  }

  const sql = getDb();

  // For now (family-only MVP), create a default family if none exists
  let family = await sql`SELECT id FROM family LIMIT 1`;
  if (family.length === 0) {
    family = await sql`INSERT INTO family DEFAULT VALUES RETURNING id`;
  }

  const child = await sql`
    INSERT INTO child_profile (family_id, display_name, groep, avatar)
    VALUES (${family[0].id}, ${display_name.trim()}, ${groep}, ${avatar || "0"})
    RETURNING id, display_name, groep, avatar
  `;

  return NextResponse.json(child[0], { status: 201 });
}
