# ZAKYRON

**Every life is part of humanity's story.**

ZAKYRON is a proposed global human archive and human-development intelligence institution. Its intended mission is to help preserve human histories and contributions, understand how people live and die, and support better decisions that protect future generations.

## Status

`main` is the integration branch. The product specification is [Blueprint v0.1](docs/product/PRD.md). The implementation order is the [build plan](docs/product/BUILD-PLAN.md).

The public website is implemented as an editorial and design preview in `apps/web`. The archive, Human Atlas data, and research environment remain proposed capabilities: there are no live personal records, connected population or mortality datasets, researcher accounts, or institutional services. Legal, scientific, medical, and governance statements in this repository are proposals until reviewed and formally adopted. ZAKYRON is a working name; trademark clearance remains outstanding.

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
- Hosting: Vercel (subject to deployment review)
- Tests: Vitest and Playwright

The stack is provisional. Security, legal, research, residency, and operating requirements must inform final decisions.

## Repository map

Start with the [product requirements](docs/product/PRD.md) and the [build plan](docs/product/BUILD-PLAN.md).

Supporting documents: [founding charter](docs/vision/FOUNDING-CHARTER.md), [product overview](docs/product/PRODUCT-OVERVIEW.md), [system architecture](docs/architecture/SYSTEM-ARCHITECTURE.md), [decision register](docs/architecture/DECISIONS.md), [engineering roadmap](docs/architecture/ENGINEERING-ROADMAP.md), [security foundations](docs/security/SECURITY-FOUNDATIONS.md), [privacy principles](docs/privacy/PRIVACY-PRINCIPLES.md), and [governance](docs/governance/INSTITUTIONAL-GOVERNANCE.md).

The working emblem is [docs/brand/zakyron-working-emblem.png](docs/brand/zakyron-working-emblem.png). It is a visual reference, not a cleared trademark.

## Development status

The current web application is an editorial preview. It communicates the proposed institution and its safeguards; it does not create accounts, store personal records, verify births or deaths, or provide live research results. The Human Atlas and Mortality Observatory do not yet have connected datasets.

The Supabase CLI configuration is local and gitignored. Any future authentication, archive storage, or research processing requires a completed threat model, security review, privacy/legal review, and tested access controls before real personal data is accepted.

No production user records, health data, identity documents, biometrics, or secrets belong in this repository. Do not store personal data in the website preview.

## Local development

The Next.js preview is in `apps/web`.

```bash
npm install --prefix apps/web
npm run dev --prefix apps/web
npm test --prefix apps/web
npm run build --prefix apps/web
```

The current preview does not create accounts or store personal records. Tests cover the public preview content, consent model, and public Supabase configuration validation.

Never commit real credentials, personal records, or health data.

## Working agreement

- Keep `main` as the stable integration branch.
- Use scoped working branches and reviewable pull requests where practical.
- Define acceptance criteria and test evidence for each milestone.
- Document material architectural decisions and unresolved questions.
- Protect user data and preserve an audit trail of meaningful changes.
