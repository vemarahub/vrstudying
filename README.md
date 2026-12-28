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

## Getting started

```bash
npm install
npm run dev          # starts Next.js dev server
```

Requires Node.js 22+. Database connection is configured in `apps/web/.env.local`.

## Curriculum sources

All curriculum data is based on SLO national guidelines and LOWAN leerlijnen. See `docs/CURRICULUM_SOURCES.md` for details. Each skill carries a `source` field and a `verified` flag — no skill is marked verified until checked against the original source.
