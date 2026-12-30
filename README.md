# EDMO 360 Campaign Planner

[Live prototype](https://edmo-360.vercel.app/login) · [GitHub repository](https://github.com/zunxii/edmo-360)

A Connected University Marketing operator can plan a fictional event, compare six channels, review the generated copy and explicitly confirm a simulated launch. No ads are purchased, no messages are sent and no sign-ups are collected.

![A sample webinar brief with the event details, registration goal and paid budget](docs/brief.jpg)

## Try the demo

Use the demo passwords supplied privately. The [sign-in screen](docs/login.jpg) offers shortcuts that fill in the email address.

| Account | Expected access |
| --- | --- |
| `marketing@example.edu` | Create, review, approve and launch campaigns |
| `advisor@example.edu` | Restricted page and a 403 response from the [campaign API](https://edmo-360.vercel.app/api/campaigns) |

1. Sign in as Marketing. Choose **New campaign** and **Use sample brief**, then **Generate strategy**.
2. The $4,000 Online MBA webinar projects 204 registrations against a goal of 200. Raise a paid budget to see the overspend warning. Restore the allocation and choose **Approve strategy**.
3. Choose **Generate drafts**. With all six channels selected, expect six ads, a landing page and a registration form.
4. Edit the Google Search description to “You will be admitted.” Save the draft and reload. The warning persists and approval stays disabled. Regenerate or fix the copy, then approve each asset. Skipping leaves the asset pending.
5. Review the totals, tick the confirmation box and choose **Launch campaign**. The dialog lets you go back. **Confirm launch** permanently records a simulated launch. Reload to see the read-only receipt, eight revisions and activity history.
6. Sign out and try the advisor account. A direct visit to `/campaigns/new` also shows the restricted page.

## Local setup

Use Node.js 26, npm and a Supabase project with PostgreSQL, the Data API and email/password authentication. Disable public sign-ups for the demo. In the Supabase SQL editor apply the three files in [supabase/migrations](supabase/migrations) in filename order, starting with `20261230074336_planner.sql` and ending with `20261230090000_assets_and_launch.sql`.

1. `npm ci`
2. `cp .env.example .env.local` (PowerShell also supports `Copy-Item .env.example .env.local`). Fill in the project URL, publishable key, server secret and two distinct demo passwords. The seed script accepts 10 or more characters. Prefer unique generated passwords of at least 12 characters.
3. `npm run seed` provisions the two demo users and their roles. Repeating the command preserves passwords on managed accounts. To change a password, update Supabase Auth and the local browser-test value together.
4. `npm test` runs the offline checks against an embedded PostgreSQL instance.
5. `npm run dev` serves the [local login](http://localhost:3000/login).

To deploy on Vercel, import the repository, use the Next.js preset and configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` from the same migrated project. Only the URL and publishable key are browser-visible. The demo passwords are used locally for seeding and browser tests. Keep secrets out of Git.

## How it works

```mermaid
flowchart LR
  Browser -->|read| Pages[Next.js Server Components and API]
  Browser -->|mutation| Actions[Server Actions]
  Pages --> Access[Supabase Auth and profile role]
  Actions --> Access
  Access -->|user session| DB[(PostgreSQL with RLS)]
  Actions -->|authorized input| Rules[Zod, planning, generation and compliance]
  Rules -->|server-only client| RPC[Transactional database functions]
  RPC -->|state, audit and snapshot| DB
```

The app uses Next.js 16 App Router, React 19 and strict TypeScript. Server Components load persisted state. React Hook Form handles the brief. Small components own the strategy, asset editor, preview, review navigation and launch receipt. The generator interface in [lib/generation.ts](lib/generation.ts) selects deterministic [offline templates](lib/templates.ts) with three variants. No model API key is required.

| Table | Responsibility |
| --- | --- |
| `profiles` | Protected role keyed to a Supabase Auth user |
| `campaigns` | Event brief, UTC time, integer cents, status and optimistic version |
| `recommendations` | Six channel rows per campaign with selected flag, allocation and forecast |
| `assets` | Ad per selected channel and two shared assets, with content, revision, approver and approval time |
| `audit_logs` | Actor, server time, action, target and metadata in the same transaction as the change |
| `launches` | One immutable snapshot per campaign, including the exact approved copy and totals |

The API returns 401 for signed-out requests and 403 for advisors. Server Actions resolve identity and role before accepting mutations. Browser roles cannot write to the tables or invoke the workflow functions directly. The server recomputes forecasts and checks persisted content before approval and launch. PostgreSQL locks the campaign, checks versions and required approvals, and commits each change with its audit record.

## Planning and review rules

- All data and rates are fictional. Enter event times in US Eastern time. Invalid or ambiguous daylight-saving times are rejected. Campaigns store UTC timestamps and integer USD cents.
- Paid forecasts use the floor of each allocation divided by its cost per registration. Meta costs $20, Google Search $30, LinkedIn $50 and retargeting $10. Email adds 25 registrations and organic social adds 15 at zero spend when selected.
- [Event guidance](lib/event-guidance.ts) adjusts the initial split, rationale and draft wording by event and audience. For example, a professional webinar uses 30%, 30%, 30% and 10% in the paid-channel order above. A campus tour uses 50%, 30%, 5% and 15%. Operators can override each allocation. A goal shortfall is a warning. Empty selection, overspend and zero allocation to a selected paid channel block approval.
- Invalid copy can be saved for revision. [Compliance checks](lib/assets.ts) cover channel limits including Google’s 30-character headline and 90-character description, admission and outcome promises, and visible, initially unchecked email consent. The [English phrase rules](lib/claims.ts) can miss novel wording or flag ambiguous text. Human review remains required.
- Editing or regenerating an asset clears its approval. Reopening an approved strategy clears dependent drafts and approvals. Launch requires the current asset set, valid approvals and explicit confirmation. A unique launch record and version checks prevent duplicate launches.

## Verification

`npm run check` runs lint, TypeScript, Vitest and the production build in order. Individual commands are `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.

| Test location | What it checks |
| --- | --- |
| [Planning](tests/planning.test.ts) | Brief validation, Eastern time, rounding, free channels, budget limits and user overrides |
| [Generation](tests/generation.test.ts), [assets](tests/assets.test.ts) and [claims](tests/claims.test.ts) | Channel variants, boundary lengths, consent and prohibited language |
| [Access](tests/access.test.ts) and [actions](tests/actions.test.ts) | API denial, forged inputs, persisted copy, missing assets, confirmation and expiry |
| [Database policies](tests/policies) | Separate role, plan, asset and launch suites, with migrations applied in PGlite and rollback after each test. Includes stale revisions, invalidation, duplicate launch and rollback on audit failure |
| [Browser tests](e2e) | Real Chrome sessions for both roles, direct navigation, responsive layout, reload persistence and launch |

With Chrome installed, the local app running and the two demo passwords set, `npm run test:e2e` runs the read-only checks. Set `PLAYWRIGHT_BASE_URL` to the live prototype origin to check the deployment. The write test requires explicit opt-in with `EDMO_RUN_LAUNCH=1`. It creates or resumes **Online MBA | Webinar Demo** and verifies its receipt on later runs. Use a dedicated demo database for this test. A confirmed snapshot is permanent.

## Tradeoffs and next steps

This prototype uses shared Marketing access, deterministic forecasts and simulated publishing. The next steps are to validate forecasts against historical campaigns, expand the reviewed copy examples and add more browser coverage for editing and reopening a plan. Chat, model-driven copy and ad-network integrations are outside the prototype.

**AI assistance.** Coding agents helped scaffold the app, implement SQL migrations and workflow checks, refine the interface and illustrations, write tests and prepare this documentation.
