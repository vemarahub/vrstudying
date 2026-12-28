# VRStudying - Project Context

## What we're building

VRStudying is a Dutch basisschool (primary school) practice app. "VR" is part of the product name, not virtual reality.

- **Child view (Dutch):** Short daily practice sessions (10-15 min) for rekenen (maths) and spelling
- **Parent view (English):** Curriculum overview, progress tracking, home tips — designed for expat parents
- **Target:** One child in Groep 4 (age 7-8), family-only use

## Current state

- **Phase 0 complete:** Repo, database schema, curriculum seed data, engine package
- **Phase 1 in progress:** Child profiles, practice session flow, web UI

## Tech stack

- Next.js (App Router) + TypeScript + Tailwind CSS in `apps/web/`
- Neon Postgres in EU Frankfurt (project: `dark-leaf-90647883`, db: `vrstudying`)
- Monorepo with npm workspaces: `packages/curriculum/` (types, constants), `packages/engine/` (generators, mastery, session builder)

## Key rules

- **Never invent curriculum facts.** Each skill has a `source` and `verified` flag.
- **Never copy from Squla, Junior Einstein, Cito, IEP, or publishers.** All content is original.
- **No real children's data** in code, tests, or fixtures.
- **No secrets in the repo.** DB connection is in `.env.local` (gitignored).
- **Spelling items need human review** — `status: draft` until approved by an adult.
- **Rekenen items are parametric** — generated from seed, tested for correctness.

## Database

- Neon Postgres, `@neondatabase/serverless` driver
- Tables: `family`, `parent`, `child_profile`, `device_link`, `subject`, `domain`, `skill`, `skill_prerequisite`, `item`, `session`, `attempt`, `mastery`, `pinned_skill`, `consent`
- Groep 4 skills seeded: 7 rekenen (getallen, meten domains) + 7 spelling

## Curriculum sources

- SLO Tussendoelen rekenen-wiskunde 2017 (groep 2-8)
- LOWAN leerlijnen groep 3-8 (spelling)
- SLO leerstoflijnen taalverzorging (cross-reference)
- See `docs/CURRICULUM_SOURCES.md` for full details

## Development

```bash
npm install
npm run dev    # starts Next.js at localhost:3000
```

Requires Node.js 22+.

## Phases

0. ✅ Foundations (repo, schema, seed, engine)
1. 🔄 Practice (child profiles, rekenen generators, session flow)
2. ⬜ Parent view (login, Schoolkaart, progress)
3. ⬜ Language (spelling with audio, begrijpend lezen)
4. ⬜ TV (Android TV layouts, code sign-in)
5. ⬜ Privacy (consent flow, documents, pilot)
