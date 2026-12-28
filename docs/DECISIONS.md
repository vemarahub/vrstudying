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
