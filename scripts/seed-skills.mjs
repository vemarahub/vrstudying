#!/usr/bin/env node
// Adds the Groep 4 catalog skills that are missing from the database and fills empty parent texts
// on skills that already exist. Never renames or deletes anything. Idempotent.
//
//   node --env-file=apps/web/.env.local scripts/seed-skills.mjs --dry-run
//   node --env-file=apps/web/.env.local scripts/seed-skills.mjs
//
// Needs Node >= 22.18 (runs the TypeScript catalog directly).
import { neon } from "@neondatabase/serverless";
import { ALL_GROEP4, NEDERLANDS_DOMAINS } from "../packages/curriculum/src/groep4.ts";

const dry = process.argv.includes("--dry-run");
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set. Run with --env-file=apps/web/.env.local");
  process.exit(1);
}
const sql = neon(process.env.DATABASE_URL);

const [{ data_type: idType }] = await sql`
  SELECT data_type FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'skill' AND column_name = 'id'`;
const domains = new Set((await sql`SELECT id FROM domain`).map((d) => d.id));
const existing = await sql`SELECT id, domain_id, name_nl, description_en, why_it_matters_en, home_tip_en FROM skill WHERE groep = 4`;
const taken = new Set();

for (const c of ALL_GROEP4) {
  const hit = existing.find((e) => !taken.has(e.id) && NEDERLANDS_DOMAINS.includes(e.domain_id) === NEDERLANDS_DOMAINS.includes(c.domain_id) && c.match_nl.some((m) => e.name_nl.toLowerCase().includes(m)));
  if (hit) {
    taken.add(hit.id);
    const fill = {
      description_en: hit.description_en ?? c.description_en,
      why_it_matters_en: hit.why_it_matters_en ?? c.why_it_matters_en,
      home_tip_en: hit.home_tip_en ?? c.home_tip_en,
    };
    const changed = Object.keys(fill).some((k) => fill[k] !== hit[k]);
    console.log(`${changed ? "fill  " : "ok    "} ${c.key.padEnd(22)} = "${hit.name_nl}"`);
    if (changed && !dry) {
      await sql`UPDATE skill SET description_en = ${fill.description_en}, why_it_matters_en = ${fill.why_it_matters_en},
                home_tip_en = ${fill.home_tip_en} WHERE id = ${hit.id}`;
    }
    continue;
  }
  if (!domains.has(c.domain_id)) {
    console.log(`SKIP   ${c.key}: domain "${c.domain_id}" does not exist`);
    continue;
  }
  console.log(`insert ${c.key.padEnd(22)} "${c.name_nl}"`);
  if (dry) continue;
  const common = [c.domain_id, c.groep, c.name_nl, c.name_en, c.description_en, c.why_it_matters_en, c.home_tip_en, c.source, c.verified, c.sort_order];
  const cols = "domain_id, groep, name_nl, name_en, description_en, why_it_matters_en, home_tip_en, source, verified, sort_order";
  if (idType === "uuid") {
    await sql.query(`INSERT INTO skill (id, ${cols}) VALUES (gen_random_uuid(), $1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, common);
  } else if (idType === "text" || idType === "character varying") {
    await sql.query(`INSERT INTO skill (id, ${cols}) VALUES ($11,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, [...common, `g4-${c.key}`]);
  } else {
    await sql.query(`INSERT INTO skill (${cols}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`, common);
  }
}
console.log(dry ? "dry run, nothing written" : "done");
