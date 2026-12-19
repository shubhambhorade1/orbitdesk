# OrbitDesk

OrbitDesk is a multi-tenant project and issue tracker built with the Next.js App Router. This repository is the capstone implementation scaffold: the public site, authenticated dashboard shell, Prisma data model, tenant-scoped data access, Server Actions, and versioned API are included.

## Stack

- Next.js App Router, React 19, TypeScript strict, Tailwind CSS 4
- Auth.js with GitHub OAuth and Prisma adapter
- PostgreSQL and Prisma ORM 7
- Zod validation; Vitest, Testing Library, and Playwright setup
- Vercel deployment target

## Local setup

1. Install Node.js 20+ and PostgreSQL 15+.
2. Copy `.env.example` to `.env.local` and fill in the database URL, Auth.js secret, and GitHub OAuth credentials. Configure the local GitHub callback as `http://localhost:3000/api/auth/callback/github`; configure the production OAuth app with the deployed origin's `/api/auth/callback/github` callback.
3. Install dependencies with `npm install`.
4. Generate Prisma client and apply migrations: `npm run db:generate`, then `npm run db:migrate`.
5. Start the app with `npm run dev`.

To run Playwright locally, apply migrations, run `npm run db:seed:e2e`, then run `npm run test:e2e`. The E2E seed removes and recreates only the dedicated `owner`, `member`, and `outsider` test accounts and their workspaces, so use those accounts only for E2E. The test-only credentials provider is enabled only when `E2E_TEST_AUTH=true` outside production; use the test password from `E2E_TEST_PASSWORD` (default `orbitdesk-e2e-password`).

The app needs a configured OAuth provider and database for protected workflows. Never commit `.env.local` or expose server secrets with a `NEXT_PUBLIC_` prefix.

## Architecture

```mermaid
flowchart LR
  Browser --> AppRouter[Next.js App Router]
  AppRouter --> Actions[Server Actions]
  AppRouter --> API[/api/v1]
  Actions --> DAL[src/lib/dal.ts]
  API --> DAL
  DAL --> Prisma[Prisma domain/data layer]
  Prisma --> Postgres[(PostgreSQL)]
  Auth[Auth.js GitHub OAuth] --> AppRouter
```

Protected reads and role checks belong in `src/lib/dal.ts`. Domain operations are shared between Server Actions and route handlers. Workspace-owned tables include `workspaceId` with indexes to keep tenant queries efficient.

## Data model

`User` joins one or more `Workspace` records through `Membership` (`OWNER`, `ADMIN`, `MEMBER`). Workspaces own issues, invitations, API keys, and audit logs. Invitation token hashes and API key hashes are persisted; raw secrets are only presented once. Issues use a workspace-scoped unique key and status/priority enums.

## Route map

| Route | Purpose |
| --- | --- |
| `/` | Prerendered marketing home |
| `/pricing`, `/docs` | Public marketing pages |
| `/login` | Auth.js GitHub sign-in |
| `/profile` | Signed-in user profile and workspace list |
| `/app/[workspace]` | Workspace dashboard |
| `/app/[workspace]/issues` | Searchable issue list and CRUD |
| `/app/[workspace]/settings/members` | Role and invitation management |
| `/api/v1/workspaces/[workspace]/issues` | API-key protected issue list/create |
| `/api/webhooks/refresh` | Secret-verified incoming webhook |

## Caching

Public pages are statically rendered with metadata. Tenant data is loaded through authenticated DAL methods. Cached workspace aggregates use workspace-specific tags; Server Actions call `updateTag` after successful mutations so the acting member sees their writes immediately.

## Security notes

- Server Actions and route handlers authenticate and authorize independently of the UI.
- All issue reads and writes include the authorized `workspaceId`.
- API keys and invitation links are random, hashed at rest, revocable/single-use, and expiry checked.
- Webhook secret checks use constant-time comparison.
- Security headers and a baseline Content Security Policy are set in `next.config.ts`. The current policy allows inline scripts and styles, so it is not a strict or nonce-based CSP.
- Sign-in and OAuth callback requests, invitations, API calls, and webhook calls use Upstash Redis when configured. Production rate limits fail closed without Redis; local development uses an in-memory fallback. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` before production use.
- The Vercel proxy header is used for client IP rate limits when deployed on Vercel. On other hosts, trust forwarding headers only when a directly connected trusted proxy strips client-supplied values.

## CI and deployment

Configure separate preview and production PostgreSQL databases and the required environment variables in Vercel. The GitHub Actions workflow installs, typechecks, lints, runs unit/API tests, applies `prisma migrate deploy`, builds, and runs Playwright against a temporary PostgreSQL service. CI uploads the coverage and Playwright reports as workflow artifacts. CI enables a credentials-only test provider for local browser testing; it is disabled in production builds. Keep production migration execution in the protected deployment workflow. A green CI run, deployment URLs, and Lighthouse evidence must come from your connected services.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string |
| `AUTH_SECRET` | Auth.js signing secret |
| `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub OAuth app credentials |
| `APP_URL` | Canonical deployed app URL |
| `INVITATION_BASE_URL` | Base URL used to construct invite links |
| `WEBHOOK_SECRET` | Authenticates incoming webhook calls |
| `RATE_LIMIT_PER_MINUTE` | Request limit policy input |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared production rate limits and webhook replay protection |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional Resend settings for invitation email delivery |

## Capstone follow-up

Before submission, create separate local and production GitHub OAuth apps, provision separate preview and production PostgreSQL databases, configure Vercel environment variables including Upstash, and deploy with `prisma migrate deploy` in the deployment workflow. Confirm a green CI run, capture a Lighthouse report, and record the feature/role-denial/rollback walkthrough. Pricing is a preview; billing and plan limits are not connected.
