# Decisions Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-28 | Web app first (not native Android) | Lenovo Android tablet runs Chrome well; web app is fastest to build and iterate |
| 2026-12-28 | Neon Postgres in EU Frankfurt | Already connected via MCP, EU region for data residency, supports all needed services |
| 2026-12-28 | Neon Auth (Managed Better Auth) for parent login | Integrated with the database, no separate auth service needed |
| 2026-12-28 | Start with Groep 4 only | One child is in Groep 4; build depth before breadth |
| 2026-12-28 | SLO tussendoelen as curriculum baseline | School methods unknown; SLO is the national standard |
| 2026-12-28 | All skills seeded with verified: false | Brief requires each skill to be verified against source before marking true |
| 2026-12-28 | Monorepo with npm workspaces | Simple, no extra tooling; curriculum and engine are separate testable packages |
| 2026-12-28 | Parametric rekenen generators with seed | Reproducible questions; easy to test; infinite variety without storing items |
| 2026-12-28 | Spelling items as hand-reviewed JSON | Brief requires adult approval; AI may draft but items need status: approved before children see them |
| 2026-12-31 | Invite-only registration, admin via ADMIN_EMAILS | Family-only app expanding to a few families; avoids open sign-up and a separate admin role table |
| 2026-12-31 | Family scoping enforced in API routes and pages, not only the proxy | Proxy checks sign-in; ownership of each child is checked per request |
| 2026-12-31 | SQL migrations in db/migrations run by scripts/migrate.mjs | Schema previously existed only in the live database |
| 2026-12-31 | Questions are signed tokens; server regenerates and checks the answer (/api/answer) | The browser never receives the answer, so a child cannot fake a correct result |
| 2026-12-31 | Three levels per topic, chosen from the child's history; level 3 is typed, not multiple choice | Gentle start, real challenge once ready, no guessing at the top level |
| 2026-12-31 | A wrong first try is not recorded; the second try is final | Children learn from retrying without hurting their mastery score |
| 2026-12-31 | Groep 4 rekenen catalog lives in packages/curriculum (groep4.ts); skills are matched to generators by Dutch name until the DB has stable keys | Works with the existing database without a destructive migration |
| 2026-12-31 | Spelling, reading and vocabulary come from a content bank in packages/engine/src/content with stable item ids; children only see items approved on /admin/content (table content_review) | CLAUDE.md requires adult approval of language items; AI-drafted items stay hidden until reviewed |
| 2026-12-31 | A topic with no approved bank item keeps using the older generators | Deploying does not change what the child sees until content is approved |
| 2026-12-31 | Dictation and read-aloud use the browser's Dutch speech (speechSynthesis) | No audio files, no data leaves the device |
| 2026-12-31 | Weekly coach report per child at /parent/report | Parents get focus areas, strengths, next topics and a short coaching guide |
