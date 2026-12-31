# VRStudying

A Dutch basisschool practice app for children with an English-language parent view.

## What it does

- **Child:** picks a profile, gets a short daily session (10-15 min) matched to their groep level. Child-facing content is in Dutch.
- **Parent:** sees what their child's groep covers, tracks progress, and gets suggestions for what to practise next. English by default.

## Current scope

- **Groep 4** rekenen (maths) and spelling
- **Family-only** — single household, no school integration yet
- **Web app** — works on Android tablet in Chrome

## Tech stack

- **Frontend:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Database:** Neon Postgres (EU Frankfurt)
- **Auth:** Neon Auth (Managed Better Auth) — planned
- **Monorepo:** npm workspaces

## Project structure

```
apps/web/            Next.js web app (child + parent)
packages/curriculum/ Skill definitions, types, constants
packages/engine/     Maths generators, mastery rules, session builder
docs/                Decisions log, curriculum sources
```

## Accounts and invites

Parents sign in with Neon Auth (email + password). Registration is invite-only: the admin
(emails in `ADMIN_EMAILS`) creates one-time codes on `/admin`. Each parent sees only their own
family's children. The admin's first sign-in adopts the original pre-auth family.

One-time setup:

1. Enable Auth in the Neon console and copy the Auth URL.
2. Copy `apps/web/.env.example` to `apps/web/.env.local` and fill it in.
3. `node --env-file=apps/web/.env.local scripts/migrate.mjs` (add `--inspect` to list tables and columns first).
4. `node scripts/seed-skills.mjs --dry-run`, then without `--dry-run`: adds the missing Groep 4 topics and fills empty parent texts (Node >= 22.18, same `--env-file`).
5. Open `/admin/content` and review the spelling, reading and vocabulary items. Approve what is correct.
6. Add your production domain under Neon Auth trusted domains before deploying.

## Practice features (Groep 4 rekenen)

- 17 topics, each with 3 levels. The level adapts to the child's history; level 3 asks for a typed answer.
- Visual aids (tens blocks, groups, clock, number line, tables), step-by-step hints, a second try after a mistake.
- "Leren" shows worked examples per topic; "Baasronde" is a 10-question level-3 challenge.
- Spelling (10 topics), reading comprehension and vocabulary: three levels (choose, listen and choose, listen and type), read-aloud for texts, rule cards and examples in "Leren".
- Items are AI-drafted and hidden until an adult approves them on `/admin/content`.
- Weekly coach report per child (`/parent/report`): focus areas, strengths, next topics, short coaching guide, English or Dutch terms.
- Daily streak and stickers (topic stars, streaks, perfect round, boss).
- Question generators and tests: `packages/engine/src/questions` (`npm test --workspace=packages/engine`).
- Skill catalog and parent texts: `packages/curriculum/src/groep4.ts` (all `verified: false`).

## Getting started

```bash
npm install
npm run dev          # starts Next.js dev server
```

Requires Node.js 22+. Database connection is configured in `apps/web/.env.local`.

## Curriculum sources

All curriculum data is based on SLO national guidelines and LOWAN leerlijnen. See `docs/CURRICULUM_SOURCES.md` for details. Each skill carries a `source` field and a `verified` flag — no skill is marked verified until checked against the original source.
