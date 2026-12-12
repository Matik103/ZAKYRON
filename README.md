# ZAKYRON

**Every life is part of humanity's story.**

ZAKYRON is a global human archive and human-development intelligence initiative. Its mission is to preserve human histories and contributions, understand how people live and die, and help make that knowledge useful in protecting future generations.

## The institution

ZAKYRON connects three responsibilities:

- **Remember humanity:** preserve individual histories, stories, knowledge, and contributions with dignity.
- **Understand humanity:** study population change, mortality, longevity, health inequalities, and the quality of the records behind those insights.
- **Help protect humanity:** make reliable evidence more accessible to researchers, communities, and institutions working to reduce preventable suffering.

The public website is live. The wider platform is being prepared in stages, with separate safeguards for the Human Archive, Human Atlas data, and research access. A live website must not be confused with a claim that every archive or research capability is already operational.

## Product ecosystem

- **Public ZAKYRON:** institutional website, Human Atlas, research mission, methodology, governance, and contact.
- **ZAKYRON Archive:** private individual and family records, timelines, stories, media, and granular permissions.
- **ZAKYRON Intelligence:** mortality, longevity, population, and other approved aggregate analysis.

Digital legacy is an optional later layer, not the public purpose. Personal memories are not commodities. An AI-generated representation is never a person's consciousness or proof of survival after death.

## Foundational principles

Human dignity; informed and granular consent; privacy by design; data minimisation; truthful provenance; scientific integrity; inclusion; accountability; correction and contestability; secure preservation; and intergenerational stewardship.

No public identification or exact personal location is the default. Missing data is not evidence that a person did not exist. Estimates are labelled as estimates. A death report is not a verified death.

## Proposed technology direction

- Web: Next.js, React, TypeScript
- Mobile: Expo and React Native
- Data: PostgreSQL and Supabase, with Row Level Security and PostGIS where appropriate
- UI: Tailwind CSS
- Hosting: Vercel, subject to deployment review
- Tests: Vitest and Playwright

## Repository map

Start with the [product requirements](docs/product/PRD.md) and [build plan](docs/product/BUILD-PLAN.md). The [database foundation](docs/architecture/DATABASE.md) describes the current schema, access boundaries, and deployment gates.

Supporting documents: [founding charter](docs/vision/FOUNDING-CHARTER.md), [product overview](docs/product/PRODUCT-OVERVIEW.md), [system architecture](docs/architecture/SYSTEM-ARCHITECTURE.md), [decision register](docs/architecture/DECISIONS.md), [engineering roadmap](docs/architecture/ENGINEERING-ROADMAP.md), [security foundations](docs/security/SECURITY-FOUNDATIONS.md), [privacy principles](docs/privacy/PRIVACY-PRINCIPLES.md), and [governance](docs/governance/INSTITUTIONAL-GOVERNANCE.md).

The working emblem is [docs/brand/zakyron-working-emblem.png](docs/brand/zakyron-working-emblem.png). It is a visual asset; trademark clearance remains a separate legal task.

## Development status

The public website is live. The repository contains a protected database foundation and public correspondence intake code. The latest database migrations are committed but must not be assumed applied to the production Supabase project.

Personal archive uploads, family access, identity and death verification, health-data collection, and researcher data access remain gated capabilities. They require separate permission models, legal review, security testing, and operating procedures before they can accept real personal data.

No production user records, health data, identity documents, biometrics, or secrets belong in this repository.

## Local development

From the repository root:

```bash
npm install --prefix apps/web
npm run dev --prefix apps/web
npm test --prefix apps/web
npm run lint --prefix apps/web
npm run build --prefix apps/web
```

The Supabase CLI configuration is local and gitignored. Apply migrations only after reviewing the target project and taking a verified backup. See [the database deployment guide](docs/architecture/DATABASE.md).

## Contact service

The Contact page posts to `/api/contact`, which forwards to the Supabase Edge Function `contact-inquiry`. The function stores inquiries in the private `contact_inquiries` table. It does not send email or promise a response time.

## Working agreement

- Keep `main` as the stable integration branch.
- Use scoped working branches and reviewable pull requests where practical.
- Define acceptance criteria and test evidence for each milestone.
- Document material architectural decisions and unresolved questions.
- Protect user data and preserve an audit trail of meaningful changes.
