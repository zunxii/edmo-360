# EDMO 360 · Connected University

The first two phases provide the project foundation and Marketing access controls. The signed-in page confirms the account. Campaign creation, approvals and simulated launch are later work.

## Setup

Use Node 26 and a dedicated Supabase project with email/password auth and the Data API enabled. Disable public signups for the demo. Run the [planner migration](supabase/migrations/20261230074336_planner.sql) once in the Supabase SQL editor as the project owner. It requires PostgreSQL 15 or newer.

1. Run `npm ci`.
2. Run `cp .env.example .env.local` on first setup. Fill in the project URL, publishable key, server secret key and two distinct demo passwords of at least 12 characters. Never commit this file.
3. Run `npm run seed` to provision marketing@example.edu and advisor@example.edu. Repeating setup repairs missing profiles for managed demo accounts and preserves existing passwords.
4. Run `npm run dev` and open [the sign-in page](http://localhost:3000/login).

Only provisioning needs the secret key and demo passwords. Remove them from the local environment after seeding. Vercel needs only the URL and publishable key for these phases.

## Access model

Next.js Proxy refreshes session cookies. Server pages and route handlers verify the user through Supabase Auth, then read the user's protected profile. Marketing can open the workspace and list campaigns through `GET /api/campaigns`. Advisors see an access-denied page and receive HTTP 403 from the API. Anonymous requests receive HTTP 401. Missing configuration fails closed with HTTP 503.

Profiles reference Auth users. Campaigns own recommendations, channel and shared assets, audit entries and one launch snapshot. Approval is represented by the asset's approver and timestamp. RLS filters reads to Marketing and direct client writes are disabled. Future workflow transactions must validate changes and record audit entries together.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Vitest checks the route with mocked Auth responses and runs the migration on embedded PostgreSQL via PGlite with a minimal Auth schema. For a hosted smoke test, sign in with each account, reload the page, check the API response, sign out and verify anonymous access is denied.

Codex assisted with project setup, authentication, schema design and automated tests.
