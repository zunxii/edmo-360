<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# EDMO 360 Campaign Planner

Build a two-day prototype for Connected University. A Marketing user turns an event brief into campaigns, reviews each asset and explicitly confirms a simulated launch. Use fictional data and example.edu addresses only. Prioritize a working end-to-end flow, server enforcement, readable code, tests and UX polish. Defer chat, optional LLM generation and real ad integrations.

## Working agreements

Use npm and a Next.js-compatible Node runtime (locally, run `nvm use 26` if the shell defaults to Node 18). Keep Next.js 16 App Router, React 19, strict TypeScript and Tailwind CSS v4. Use shadcn/ui, Lucide, React Hook Form, Zod, Supabase Auth and PostgreSQL, Vitest and Vercel. Some dependencies and scripts are planned and still need setup.

Read the matching project skill before starting a task. Paths below are relative to `.agents/skills/`.

| Work | Guide |
| --- | --- |
| UI design, components, copy and review | `impeccable/SKILL.md` |
| Supabase Auth, SSR, clients and security | `supabase/SKILL.md` |
| Schema, migrations, RLS, functions, indexes and queries | Both `supabase/SKILL.md` and `supabase-postgres-best-practices/SKILL.md` |
| Next.js framework changes | Relevant installed guide in `node_modules/next/dist/docs/` |

Prefer Server Components for data reads and small Client Components for interactions. Keep route handlers thin. Put workflow rules, calculations, validation and generation in testable TypeScript modules outside React. Use descriptive names, avoid `any`, duplicate logic and speculative abstractions. Justify new dependencies and keep the code explainable in a review.

## Product and design

Run `$impeccable init` before the first design pass. Use critique, audit and polish during UI review. Design for a marketing operator comparing spend, forecasts and approval status. Keep one clear primary action per step and preserve progress on reload.

- Use a light neutral workspace, white surfaces, charcoal text, restrained deep indigo accents, Geist Sans and consistent Lucide icons. Centralize tokens for color, 4px-based spacing, 6–12px radii and subtle motion.
- Use a campaign list, brief form, channel comparison, draft review and launch summary suited to each task. Keep budget and registration progress visible while selecting channels. Show persisted data and useful empty states.
- Avoid decorative gradients, glow, glass effects, heavy shadows, nested cards, oversized headings, emoji controls, generic promotional copy and invented metrics.
- Check desktop, tablet and mobile layouts. Include labels, keyboard access, visible focus, readable contrast, reduced motion, inline errors, character counts and loading, empty, failure and success states.

## Workflow invariants

1. Validate event type, program, title, future date/time, audience, positive integer goal and nonnegative USD budget. Display US Eastern time and persist UTC.
2. Recommend Meta, Google Search, LinkedIn, retargeting, email and organic social. Explain audience and rationale per channel. Recompute selected spend and forecasts on the server. Sum whole registrations rounded down per paid channel using budget divided by channel cost. Document fictional rates and free-channel estimates. Require a selection, positive spend for selected paid channels and no overspend. Warn on a missed goal.
3. After explicit plan approval, generate one ad per selected channel, one shared landing page and one shared registration form. Use a single generator interface and offline templates with alternative variants. Support preview, edit, regeneration and individual approval.
4. Allow saving invalid drafts. Block approval for channel limit violations (Google headline 30 characters, description 90), admission or outcome promises, and forms missing a visible, initially unchecked email consent field. Share validation with the UI and enforce it server-side.
5. Editing or regenerating an asset clears its approval. Brief or strategy changes invalidate dependent approvals and drafts. Protect against stale writes with revision checks.
6. Require explicit launch confirmation. Recheck strategy approval, expected asset set, current approvals and compliance atomically. Persist a unique immutable launch snapshot, list what went live and make the campaign read-only. Repeated requests must never launch twice.

## Access and persistence

- Authenticate protected pages and every API operation. Resolve roles from protected server data. Marketing has full planner access. Deny Admissions advisors all planner pages, data and mutations. Return 401 for unauthenticated requests and 403 for forbidden access.
- Validate payloads with Zod. Never trust client roles, totals or workflow states. Keep privileged credentials server-only and out of Git. Supply placeholders in `.env.example`.
- Use versioned migrations for profiles, campaigns, recommendations, assets, audit logs and launches. Use UUID keys, foreign keys, integer cents, UTC timestamps and indexes justified by queries.
- Enable RLS and restrict direct database writes so clients cannot bypass gates. Commit each edit, regeneration, approval and launch with its audit entry in a transaction. Record authenticated actor, server time, action and target.

## Delivery order and verification

1. Verify local skills and guidance, initialize design context, then set up dependencies and scripts.
2. Configure Supabase, migrations, demo accounts and role enforcement.
3. Build the dashboard, brief, recommendations, drafts, compliance checks, approvals, launch and activity history.
4. Test and visually review the workflow, deploy to Vercel, smoke-test production and finalize the README.

Add `typecheck` and `test` scripts during application setup. For application changes run `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. Report any skipped or failing checks.

Target 16 meaningful tests (assignment minimum 8). Cover copy boundaries, prohibited claims, consent, estimates, budgets, role denial through the API, approval order, invalidation, missing assets, duplicate launch and atomic audit writes. Manually verify reload persistence, direct access denial and the confirmed launch flow.

Keep README setup to five commands or fewer. Include prerequisites, architecture sketch, data model, assumptions, tradeoffs, AI assistance disclosure and next steps. Provide the GitHub and deployed prototype links for submission.
