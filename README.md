# ZAKYRON

**Every life is part of humanity's story.**

ZAKYRON is a proposed global human archive and human-development intelligence institution. Its intended mission is to help preserve human histories and contributions, understand how people live and die, and support better decisions that protect future generations.

## Status

`main` is the integration branch. The product specification is [Blueprint v0.1](docs/product/PRD.md). The implementation order is the [build plan](docs/product/BUILD-PLAN.md).

Application code has not started. Legal, scientific, medical, and governance statements in this repository are proposals until a named review adopts them. ZAKYRON is a working name. Trademark clearance and domain confirmation are outstanding.

## Product ecosystem (proposed)

Three experiences, specified in the PRD:

- **Public ZAKYRON:** institutional website and the public Human Atlas.
- **ZAKYRON Archive:** private individual and family records, timelines, stories, media, and permissions.
- **ZAKYRON Intelligence:** mortality research, longevity, and other approved aggregate analysis.

Digital legacy is an optional later layer, not the public purpose. These capabilities are proposals, not claims that the services currently exist.

## Foundational principles

Human dignity; informed and granular consent; privacy by design; data minimisation; truthful provenance; scientific integrity; inclusion; accountability; correction and contestability; secure preservation; and intergenerational stewardship.

No sale of personal memories or identity records is an intended operating principle. No public identification or exact personal location is the default. AI-generated representations must never be described as the person's consciousness or as proof that a person survives death.

## Proposed technology direction

- Web: Next.js, React, TypeScript
- Mobile: Expo and React Native
- Data: PostgreSQL and Supabase, with Row Level Security and PostGIS where appropriate
- UI: Tailwind CSS and shadcn/ui
- Hosting: Vercel (subject to later deployment review)
- Tests: Vitest and Playwright

The stack is provisional. Security, legal, research, residency, and operating requirements must inform final decisions.

## Repository map

Start with the [product requirements](docs/product/PRD.md) and the [build plan](docs/product/BUILD-PLAN.md).

Supporting documents: [founding charter](docs/vision/FOUNDING-CHARTER.md), [product overview](docs/product/PRODUCT-OVERVIEW.md), [system architecture](docs/architecture/SYSTEM-ARCHITECTURE.md), [decision register](docs/architecture/DECISIONS.md), [engineering roadmap](docs/architecture/ENGINEERING-ROADMAP.md), [security foundations](docs/security/SECURITY-FOUNDATIONS.md), [privacy principles](docs/privacy/PRIVACY-PRINCIPLES.md), and [governance](docs/governance/INSTITUTIONAL-GOVERNANCE.md).

The working emblem is [docs/brand/zakyron-working-emblem.png](docs/brand/zakyron-working-emblem.png). It is a visual reference, not a cleared trademark.

## Development status

Current milestone: **Design preview in `apps/web`.** The founder-specified palette and type are in use. The Supabase CLI is linked to the remote development project `knkxdzaglerpytxafmjv`. Authentication, datasets, and partnerships are not operational. A threat model is still required before any real personal data.

No production user records, health data, identity documents, biometrics, or secrets belong in this repository. The design preview may be published on Vercel. Do not store personal data there.

## Local development

The design preview is a Next.js app in `apps/web`. It does not create accounts or store personal records.

The Supabase CLI in this checkout is linked to the remote project `knkxdzaglerpytxafmjv` (Postgres 17, us-east-2). Link state is local and gitignored. On a fresh checkout, run `npm run db:link`.

Vercel does not get Supabase environment variables. The app calls the Supabase function `public-config`, which reads credentials from the function secret store. The response is limited to the project URL and the anon client key. The service role key and database URL stay inside Supabase.

```bash
npm install --prefix apps/web
npm run db:link
npm run dev
```

Then open the local site. `npm test` runs the preview content and consent checks. `npm run build` checks that the site compiles.

Never commit real credentials, personal records, or health data. The archive screens use an illustrative sample person only.

## Working agreement

- Keep `main` as the stable integration branch.
- Use scoped working branches and reviewable pull requests.
- Define acceptance criteria and test evidence for each milestone.
- Document material architectural decisions and unresolved questions.
- Protect user data and preserve an audit trail of meaningful changes.
