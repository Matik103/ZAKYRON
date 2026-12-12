# ZAKYRON

**Every life is part of humanity's story.**

ZAKYRON is a proposed global human archive and human-development intelligence institution. Its intended mission is to help preserve human histories and contributions, understand how people live and die, and support better decisions that protect future generations.

## Status

This repository is the initial engineering foundation. Product, institutional, legal, scientific, and governance decisions remain subject to research, review, and formal approval. ZAKYRON is a working identity; name clearance has not been established.

## Product ecosystem (proposed)

- **Public ZAKYRON:** institutional website, methodology, governance information, and public-facing work.
- **Human Archive:** private individual and family records, life timelines, stories, media, and user-controlled permissions.
- **Human Atlas:** carefully sourced and aggregated views of human population and development.
- **Mortality Observatory:** evidence-based research into mortality, preventable loss, health inequalities, and longevity.
- **Research environment:** governed access to appropriately aggregated or de-identified information for approved research.

These capabilities are proposals, not claims that the services currently exist.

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

See [the founding charter](docs/vision/FOUNDING-CHARTER.md), [product overview](docs/product/PRODUCT-OVERVIEW.md), [system architecture](docs/architecture/SYSTEM-ARCHITECTURE.md), [security foundations](docs/security/SECURITY-FOUNDATIONS.md), [privacy principles](docs/privacy/PRIVACY-PRINCIPLES.md), [governance](docs/governance/INSTITUTIONAL-GOVERNANCE.md), and [engineering roadmap](docs/architecture/ENGINEERING-ROADMAP.md).

## Development status

Current milestone: **Foundation and institutional principles**.

No production user records, health data, identity documents, biometrics, or secrets belong in this repository. Do not provision paid services or deploy production infrastructure without explicit approval.

## Local development

The application workspaces have not yet been scaffolded. Tooling and workspace commands will be added with the first implementation milestone. Never commit real credentials; use ignored local environment files and documented placeholders.

## Working agreement

- Keep `main` as the stable integration branch once formally established.
- Use scoped working branches and reviewable pull requests.
- Define acceptance criteria and test evidence for each milestone.
- Document material architectural decisions and unresolved questions.
- Protect user data and preserve an audit trail of meaningful changes.
