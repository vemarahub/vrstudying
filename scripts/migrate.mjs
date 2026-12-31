#!/usr/bin/env node
// Usage:
//   node --env-file=apps/web/.env.local scripts/migrate.mjs            apply pending migrations
//   node --env-file=apps/web/.env.local scripts/migrate.mjs --inspect  print current table columns
//   node --env-file=apps/web/.env.local scripts/migrate.mjs --skills   print all skills (id, groep, domain, name)
import { neon } from "@neondatabase/serverless";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Run with --env-file=apps/web/.env.local");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

if (process.argv.includes("--inspect")) {
  const rows = await sql`
    SELECT table_name, column_name, data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public'
    ORDER BY table_name, ordinal_position`;
  for (const r of rows) console.log(`${r.table_name}.${r.column_name}  ${r.data_type}  ${r.is_nullable === "YES" ? "null" : "not null"}`);
  process.exit(0);
}

if (process.argv.includes("--report")) {
  // One-shot, read-only: schema + skills + row counts, written to schema-report.txt (no personal data).
  const { writeFileSync } = await import("node:fs");
  const cols = await sql`
    SELECT table_name, column_name, data_type, is_nullable, column_default
    FROM information_schema.columns WHERE table_schema = 'public' ORDER BY table_name, ordinal_position`;
  const fks = await sql`
    SELECT tc.table_name, kcu.column_name, ccu.table_name AS ref_table, rc.delete_rule
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu ON kcu.constraint_name = tc.constraint_name
    JOIN information_schema.referential_constraints rc ON rc.constraint_name = tc.constraint_name
    JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name = tc.constraint_name
    WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'`;
  const skills = await sql`
    SELECT s.id, s.groep, s.domain_id, s.name_nl, s.name_en, s.verified, s.sort_order
    FROM skill s ORDER BY s.groep, s.domain_id, s.sort_order`;
  const domains = await sql`SELECT * FROM domain ORDER BY id`;
  const subjects = await sql`SELECT * FROM subject ORDER BY id`;
  const out = [
    "## columns", ...cols.map((r) => `${r.table_name}.${r.column_name} ${r.data_type} ${r.is_nullable === "YES" ? "null" : "not null"} default=${r.column_default ?? ""}`),
    "## foreign keys", ...fks.map((r) => `${r.table_name}.${r.column_name} -> ${r.ref_table} on delete ${r.delete_rule}`),
    "## subjects", ...subjects.map((r) => JSON.stringify(r)),
    "## domains", ...domains.map((r) => JSON.stringify(r)),
    "## skills", ...skills.map((r) => JSON.stringify(r)),
  ].join("\n");
  writeFileSync("schema-report.txt", out + "\n");
  console.log(`Wrote schema-report.txt (${cols.length} columns, ${skills.length} skills)`);
  process.exit(0);
}

if (process.argv.includes("--skills")) {
  const rows = await sql`
    SELECT s.id, s.groep, d.id AS domain, s.name_nl, s.verified, s.sort_order
    FROM skill s JOIN domain d ON d.id = s.domain_id
    ORDER BY s.groep, d.id, s.sort_order`;
  for (const r of rows) console.log(`G${r.groep}  ${r.domain}  ${r.id}  ${r.name_nl}`);
  process.exit(0);
}

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "db", "migrations");
await sql`CREATE TABLE IF NOT EXISTS schema_migration (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`;
const done = new Set((await sql`SELECT name FROM schema_migration`).map((r) => r.name));

for (const file of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (done.has(file)) { console.log(`skip   ${file}`); continue; }
  const [{ data_type: childIdType }] = await sql`
    SELECT data_type FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'child_profile' AND column_name = 'id'`;
  const typeSql = childIdType === "uuid" ? "uuid" : childIdType === "integer" ? "integer" : childIdType === "bigint" ? "bigint" : "text";
  const statements = readFileSync(join(dir, file), "utf8")
    .replaceAll("{{child_id_type}}", typeSql)
    .split("--> statement-breakpoint")
    .map((s) => s.trim())
    .filter(Boolean);
  await sql.transaction([
    ...statements.map((s) => sql.query(s)),
    sql.query("INSERT INTO schema_migration (name) VALUES ($1)", [file]),
  ]);
  console.log(`apply  ${file} (${statements.length} statements)`);
}
console.log("done");
