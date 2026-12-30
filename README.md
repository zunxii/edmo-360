# EDMO 360 · Connected University

EDMO 360 is a campaign planning prototype for Connected University. A Marketing operator turns an event brief into a six-channel strategy, generates and reviews campaign assets, enforces compliance rules, and confirms a simulated launch.

## Setup

Use Node 26 and a Supabase project (PostgreSQL 15+) with email/password auth and the Data API enabled. Disable public signups for the demo. Run the three migrations in `supabase/migrations/` in order in the Supabase SQL editor:

1. `20261230074336_planner.sql`
2. `20261230080218_campaign_planning.sql`
3. `20261230090000_assets_and_launch.sql`

Local setup (5 commands):

1. `npm ci`
2. `cp .env.example .env.local` (fill in Supabase URL, publishable key, `SUPABASE_SECRET_KEY`, and two distinct demo passwords of 12+ characters)
3. `npm run seed` (provisions `marketing@example.edu` and `advisor@example.edu`)
4. `npm run test`
5. `npm run dev` (open `http://localhost:3000/login`)

## Architecture & Data Model

- **Next.js 16 App Router + React 19 + TypeScript**: Server Components load persisted data via Supabase SSR; thin Server Actions (`app/planning-actions.ts`, `app/asset-actions.ts`) validate payloads with Zod and call `SECURITY INVOKER` PostgreSQL RPCs using the server-only secret key.
- **PostgreSQL + RLS**:
  - `profiles`: user role (`marketing` or `advisor`) linked to `auth.users`.
  - `campaigns`: brief details, integer `budget_cents`, UTC `event_at`, workflow `status`, optimistic `version`.
  - `recommendations`: six channels per campaign with server-computed spend and registration estimates.
  - `assets`: one `ad` per selected channel, one shared `landing_page`, one shared `registration_form`, with `revision`, `approved_by`, and `approved_at`.
  - `audit_logs`: transactional actor, timestamp, action, and entity metadata for every plan change, draft edit, regeneration, approval, and launch.
  - `launches`: unique immutable JSONB snapshot per launched campaign.

## Assumptions & Tradeoffs

- **Offline template generator**: Asset drafts and alternative variants (`0–2`) are generated deterministically from offline Connected University templates (`lib/assets.ts`) rather than calling an external LLM, keeping the prototype fast and reproducible.
- **Fictional channel rates**: Paid forecasts round down per channel ($20 Meta, $30 Google Search, $50 LinkedIn, $10 Retargeting); Email (25) and Organic social (15) use fixed non-paid estimates.
- **Simulated launch**: Confirming launch persists an immutable snapshot and locks the campaign read-only without calling external ad network APIs.

## Verification

Run:

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Vitest verifies access control, planning math, compliance rules, and PostgreSQL RLS + RPC transactions on embedded PostgreSQL (`PGlite`).

## Next Steps

- Connect live ad platform APIs (Meta, Google Ads, LinkedIn) behind the launch snapshot boundary.
- Add optional LLM-assisted copy suggestions while keeping the deterministic compliance gate.

_AI assistance disclosure: Built with assistance from coding agents for scaffolding, database migrations, UI polish, and automated tests._
