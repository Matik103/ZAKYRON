# System Architecture (Proposed)

**Status:** Initial direction; subject to threat modelling, privacy review, research needs, and operating validation.

Product behaviour is specified in [the PRD](../product/PRD.md). Build order is in [the build plan](../product/BUILD-PLAN.md).

## Approach
Start with a founder-operable modular monolith. Avoid premature microservices, Kafka, and Kubernetes.

## Application surfaces
- `apps/web`: public site and individual web experience
- `apps/mobile`: Expo / React Native
- `apps/research`: governed researcher experience

## Shared packages
`ui`, `types`, `validation`, `api-client`, `i18n`.

## Candidate backend
Supabase and PostgreSQL, with server-side privileged operations and PostgreSQL Row Level Security as defence in depth. RLS does not replace server authorization.

Separate logical domains: identity and account access; personal archive and media vault; consent and permissions; life events and provenance; research datasets and approved access; audit and security events.

Sensitive media may require separate storage, key management, and access boundaries. Ordinary storage defaults must not be assumed sufficient.

## Candidate stack
| Area | Candidate |
|---|---|
| Web | Next.js, React, TypeScript |
| Mobile | Expo, React Native |
| UI | Tailwind CSS, shadcn/ui |
| Database | PostgreSQL |
| Backend | Supabase, subject to review |
| Geography | PostGIS |
| Validation | Zod |
| State | TanStack Query |
| Forms | React Hook Form |
| Offline | SQLite with local-encryption assessment |
| Maps | MapLibre GL |
| Charts | Apache ECharts |
| Hosting | Vercel, subject to residency review |
| Tests | Vitest, Playwright, Maestro |

## Mandatory design questions
Define data categories, initial jurisdictions, encryption and key management, data residency and transfers, family/guardian boundaries, account recovery, posthumous permissions, backup and deletion semantics, and vendor access.

Record material decisions with context, alternatives, consequences, owner, and review trigger in `DECISIONS.md`.
