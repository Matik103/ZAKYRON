# ZAKYRON Product Requirements

**Document:** Blueprint v0.1  
**Status:** Founder working specification. Not a formally adopted policy, privacy notice, medical standard, scientific method, or legal instrument.  
**Name status:** ZAKYRON is the selected working name. Trademark clearance, domain confirmation, and native-speaker review are outstanding. Do not treat the name as publicly adopted.  
**Implementation status:** Partial public website, authentication, private provisional-record, and timeline foundations are implemented. The interactive Atlas renderer and protected event-aggregation schema are in repository; production migrations, reviewer onboarding, source datasets, and sensitive reporting workflows remain gated. This status does not authorise collection of health data or unrestricted legacy submissions.

The short principle documents under `docs/vision`, `docs/privacy`, `docs/security`, and `docs/governance` remain in force as proposed principles. This PRD is the product specification those principles apply to. The execution sequence is [BUILD-PLAN.md](BUILD-PLAN.md).

## How to read this document

- **Requirement** means a product rule for design and later implementation.
- **Proposed** means founder direction that still needs expert review or a recorded decision before it becomes an operating rule.
- **Not adopted** means the words may guide the product, but they are not a charter, statute, contract, or certification.
- Where this PRD and an older note disagree, this PRD is the product specification. Institutional principles in the charter, privacy, security, and governance documents still constrain it.

---

## 1. Product summary

ZAKYRON is a proposed global human archive and human-development intelligence institution.

It has one public mission:

**Preserve human existence. Understand human life. Help protect future generations.**

It is not a surveillance system, a civil registry, a hospital, a social network, or a product whose purpose is to recreate deceased people.

A person can be represented without becoming publicly identifiable. A death does not delete a person's historical existence. Missing data is not proof that a person never existed.

### Three experiences

| Experience | Who it is for | What it does |
| --- | --- | --- |
| Public ZAKYRON | Anyone | Institutional website and public Human Atlas |
| ZAKYRON Archive | Individuals, families, and authorised custodians | Private records, timeline, media, consent, and optional legacy |
| ZAKYRON Intelligence | Approved researchers and institutions | Aggregated or de-identified mortality, longevity, and population analysis |

### Four data layers

The experiences share infrastructure. They do not share unrestricted access.

| Layer | Purpose | Public by default |
| --- | --- | --- |
| Global Human Atlas | Anonymous or appropriately protected population visualisation | Aggregate patterns only |
| Individual Human Archive | Identity, history, health, and life records | No |
| Scientific Intelligence | Aggregated mortality, health, demographic, and longevity research | Published findings only |
| Digital Legacy | Optional preservation of voice, images, stories, and memories | No |

**Requirement EX-01.** Connected infrastructure, separated permissions. A researcher studying maternal mortality does not receive private voice recordings. A family reading a memorial does not receive a medical research record. A public map does not identify an individual.

## 2. Problem and purpose

Humanity records nations, wars, companies, and prominent people more thoroughly than ordinary lives. Births and deaths are also recorded unevenly. Some countries have strong civil registration. Others have incomplete registration, delayed reporting, or limited cause-of-death certification.

No organisation currently has a complete, real-time, individually verified register of every living person and every death. ZAKYRON must not pretend that it does.

The product exists to do three things:

1. **Remember.** Help preserve histories, stories, knowledge, and contributions, including lives that formal archives miss.
2. **Understand.** Study how people live and die, using sources and methods that show their limits.
3. **Protect.** Make reliable evidence usable by people and institutions trying to reduce preventable suffering.

The long-term test is not whether the software survives. It is whether later generations have a reason to carry the work forward.

**Proposed stewardship statement, not an adopted charter:**

> No generation owns the memory of humanity. Each generation is a temporary custodian, responsible for preserving it and making it more useful for the generations that follow.

## 3. The living archive

The central image is the Earth, with light representing human life across three states: beginning, living, and remembrance.

- An approved birth event produces a warm light and a restrained emergence pulse in the appropriate privacy-protected aggregate.
- A light remains represented in the living population while the person is living.
- An authoritatively verified death transitions the representation into a persistent remembrance state; it is not deleted.
- The globe distinguishes living population, births, and verified deaths. It does not publish who a person is or where they are.
- Creating an archive account or recording an already-living person is not a birth event. A death report is not a verified death.

**Requirement ATL-01.** In the public product, lights are anonymous representations of population estimates or privacy-protected aggregates. They are not clickable public identities and must not render one public light per identifiable person.

**Requirement ATL-02.** The public globe must not show a precise location for an identifiable person.

**Requirement ATL-03.** The first Atlas population baseline uses established, licensed aggregate datasets. Separately, newly approved ZAKYRON birth and verified-death events may update a protected aggregate projection in near real time only after evidence, authorisation, and re-identification safeguards pass. The interface must distinguish these event updates from worldwide real-time coverage, which ZAKYRON does not claim.

Individual identity, event evidence, and exact locations remain in the private archive. An optional individually identifiable memorial may be considered only under explicit instructions, separate consent, and applicable law. A living person is not publicly identified by default.

### What the map may show

These are view layers, not a claim that every layer has data at launch.

| Layer | Reveals | Launch rule |
| --- | --- | --- |
| Living population | Estimated people alive | Only with a named source, period, and method |
| Births | Lives entering the population estimate | Same |
| Deaths | Recorded or estimated deaths | Same |
| Causes of death | Documented cause groupings | Do not invent a cause classification |
| Life expectancy | Expectation under a stated method | Show the method |
| Preventable mortality | Deaths a cited method treats as preventable or avoidable | Do not let the product invent the class |
| Health inequality | Documented differences between populations | Do not rank human worth |
| Historical change | How a sourced series changes over time | Missing years stay missing |

A timeline may move across years when the underlying source supports it. Wars, epidemics, disasters, and medical change may be annotated only when a source supports the annotation. The interface must say what it does not know.

## 4. Users

| User | Need | Must not receive |
| --- | --- | --- |
| Individual | A private record they control | A compulsory public profile |
| Parent or guardian | A way to start a child's record | Permanent control after the child can decide |
| Family member | Shared memories and, later, permitted legacy access | Automatic right to recreate the person |
| Community or humanitarian organisation | A path for people without formal documents | Power to declare legal identity |
| Institution | A controlled way to submit evidence | Exclusive power over who may be represented |
| Researcher | Scoped aggregate or de-identified analysis | The personal vault |
| Public visitor | An honest picture of population and mortality | Individual surveillance |
| Administrator | Operations with an audit trail | Unlogged access to sensitive records |

Design for people without government identification, refugees, displaced people, and communities with limited internet. Government ID, wealth, internet access, and a formally registered birth are not conditions for representation.

**Requirement ID-01.** A person can create a provisional record without a government identity document.

**Requirement ID-05.** Absence of a record is not evidence that a person does not exist. The interface must never say that.

## 5. Identity model

ZAKYRON distinguishes concepts that must not be collapsed into one field:

| Concept | Meaning |
| --- | --- |
| Human existence | A person is believed or known to have existed |
| Personal identity | Information describing who the person is |
| Verified identity | Information supported by recorded evidence |
| Legal identity | Identity recognised by a government |
| ZAKYRON record | The persistent archive record |

**Requirement ID-06.** ZAKYRON does not replace civil registration and does not decide legal identity.

### Who may initiate a record

Proposed pathways, pending legal review in each operating jurisdiction:

| ID | Pathway | Rule |
| --- | --- | --- |
| ID-02a | The individual | Primary path. The person claims and manages their record. |
| ID-02b | Parent or legal guardian | May initiate a child's record. Control shifts as the child gains capacity. Age thresholds require legal review before build. |
| ID-02c | Authorised institution | Civil registration, hospital, or other approved public body. Submission must name its source and evidence level. |
| ID-02d | Community or humanitarian organisation | May support people without documents. This is evidence of a reported existence, not automatic legal verification. |
| ID-02e | Family, historian, or archive | May submit records for people who died before ZAKYRON. These records stay marked as historical. |

**Requirement ID-07.** No single institution, including a government or ZAKYRON itself, has exclusive authority to create or refuse a record of existence.

### Evidence classes

These are evidence labels, not ranks of human importance.

| Class | Meaning |
| --- | --- |
| Provisional | Reported or registered, with incomplete identity evidence |
| Self-confirmed | The individual has claimed and confirmed the record |
| Institutionally verified | An authorised institution supplied supporting evidence |
| Historically documented | Evidence comes from historical, family, or archival sources |

**Requirement ID-04.** Every record has a unique internal identifier that does not encode nationality, date of birth, sex, or any other personal attribute.

**Requirement ID-08.** Biometrics are not a prerequisite. Fingerprints, facial recognition, DNA, and voiceprints are not required to exist in the archive. Voice, when present, is an optional contribution, not a login credential.

### Record metadata

Every persisted record that later stores personal data must be able to hold:

- Internal identifier
- Creation and modification history
- Source and evidence provenance
- Verification status
- Consent and permission history
- Access log references
- Correction and dispute history
- Retention and deletion rules

Conflicting evidence and duplicate records are resolved by review. The system must not silently delete a record because another record disagrees.

### Birth

Proposed journey:

1. A parent, guardian, or authorised institution initiates a record.
2. The system assigns an internal identifier.
3. Birth information is stored with its source and evidence class.
4. Any public population view changes only at the aggregate layer, and only when the data pipeline supports it.
5. The child later gains age-appropriate control. The transfer rules require legal review before this journey is built.

A newborn record is not publicly searchable and does not publish a photograph.

### Identity questions already decided for the product

| Question | Product decision | Still required before build |
| --- | --- | --- |
| Record without government ID? | Yes, provisional | Abuse and duplicate controls |
| Record without a public identity? | Yes | — |
| Parents may register children? | Yes, with safeguards | Legal age and authority model |
| Families may register deceased relatives? | Yes, as historical evidence | Evidence and dispute rules |
| Institutions may submit records? | Yes, through controlled integrations | Agreement and authority checks |
| People may delete personal information? | They may request it | Legal retention exceptions must be written, not implied |
| Sell or license personal memories? | No | — |
| Researchers access individual records? | Not by default | A separate ethics review if any exception is ever proposed |

The hybrid creation rule is:

- A reliably reported birth may initiate a record.
- Any person may establish their own record.
- Historical records may be added later.
- Unregistered populations may be represented by provisional records.
- No data must not be read as non-existence.

The full proposed registration statement is Appendix A. It is not adopted.

## 6. Life status

A submitted death report is not a verified death.

| State | Meaning |
| --- | --- |
| Living | Active record |
| Death reported | Under review |
| Death verified | Confirmation recorded, with its evidence |
| Historical archive | Preserved after verified death, or created as a historical record |

**Requirement LS-01.** Status changes are explicit and sourced.

**Requirement LS-02.** An unverified or disputed report must not automatically change a person from living to deceased.

**Requirement LS-03.** Verified death changes the living light and preserves the archive. It does not delete the person from history.

Acceptable evidence for verification is a product decision that needs legal review. Candidates named by the founder, not yet approved as a standard: official death registration, medical certification, authorised institutional notice, other legally recognised documents, and carefully reviewed historical or community evidence where formal records do not exist.

## 7. Personal archive

A personal record can grow over a lifetime. No category is mandatory for participation in the public atlas.

| Category | Examples | Consent |
| --- | --- | --- |
| Identity | Name, date of birth, birthplace, nationality | Separate from public display |
| Life events | Education, work, milestones | Audience chosen per event |
| Health | Voluntarily contributed health information | Separate, higher bar |
| Voice | Recordings and spoken memories | Optional, not a credential |
| Visual memories | Photographs, video, collections | Optional |
| Personal history | Stories, achievements, contributions | Optional |
| Knowledge | Skills, interests, expertise | Optional |
| Expression | Writing, ideas, creative work | Optional |
| Family | Relationships and family history | Consent of the people affected, where required |
| Life status | Living, death reported, verified, historical | System-managed with evidence |

### Life event journey

1. Open My Human Record.
2. Add a life event.
3. Choose a category.
4. Enter a date or an approximate date.
5. Add a description and optional media.
6. Choose the audience. Private is the default.
7. Review and save.

The person must be able to correct or request removal later. Approximate dates and uncertainty must be storable. The interface must not force a false exact date.

## 8. Consent and digital legacy

Consent is granular. At minimum, separate choices are required for:

- Keeping a personal archive
- Family access
- Health information
- Research use
- Media
- Digital legacy, split into the four permissions below

**Requirement CN-01.** One acceptance checkbox must not authorise all of the above.

**Requirement CN-02.** Personal records are private by default.

**Requirement CN-03.** Review, correction, export, permission change, and deletion request are visible product actions, not hidden support procedures.

Withdrawal of consent, deletion of a profile, and retention of a historical fact are different operations. The product must explain the difference. It must not promise instant erasure from every backup, log, and derived dataset until that behaviour is actually built and tested.

### Digital legacy

Digital legacy is optional. It is not the public marketing centre. People who contribute must still be told exactly what they are authorising.

| Permission | Allows |
| --- | --- |
| Preserve | Retain selected memories and recordings |
| Remember | Designated people may access selected memories after death |
| Interact | Explicitly allows an AI representation built only from selected material |
| Control | Who may access it, what it may discuss, how long it remains, and whether it can be deleted |

These four are independently selectable. They are revocable during life. Posthumous effect requires a legal review before the feature is built.

**Requirement LG-01.** Legacy is off until the person turns a specific permission on.

**Requirement LG-02.** Interact cannot be inferred from Preserve or Remember.

**Requirement LG-03.** The product must distinguish what the person said, what the archive documents, and what a model generated. It must not invent a memory and present it as authentic.

**Requirement LG-04.** An AI representation is a computational artefact. The interface must not call it the person's consciousness or proof that the person survives death.

**Requirement LG-05.** Do not build Interact in the first releases. See the build plan.

Countries and communities may need features switched off to meet local law or cultural requirements. That configuration does not replace informed consent.

## 9. Public website

The public site explains the institution before it asks anyone to register.

| Page | Purpose | Primary action |
| --- | --- | --- |
| Home | Mission, atlas, archive, observatory, trust | Explore the atlas |
| Human Atlas | Globe, population views, timeline, methodology | Explore a region |
| Mortality Observatory | Causes, trends, preventable mortality where a method exists | Explore findings |
| Research | Publications, datasets, methods | Read the work |
| Our Mission | Why ZAKYRON exists | — |
| How It Works | Registration, evidence, consent, archive | Create a record |
| Governance | Oversight, ethics, accountability | Read the principles |
| Privacy and Trust | Handling, security, rights | Review privacy |
| About | Background and who is accountable | Contact |
| Contact | Institutional and partnership inquiries | Send an inquiry |

Public navigation: Home, The Human Atlas, Research and Insights, Our Mission, Methodology, Governance and Trust, About, Sign in, Create your record.

### Homepage narrative

Proposed copy direction, not final legal text:

- Eyebrow: The Global Archive of Humanity
- Headline: Every life is part of humanity's story.
- Subheadline: Preserve human existence. Understand life. Protect our shared future.
- Actions: Explore the Human Atlas; Create your human record.

Sections, in order: hero; why the institution exists; Human Atlas; Human Archive; Mortality Observatory; Digital Legacy as an optional explanation, not the lead offer; trust and accountability; closing invitation.

### Language that must not ship

| Do not say | Say instead |
| --- | --- |
| We will never lose a record | We aim to preserve human history |
| See every human being | Explore available population information |
| The person lives on through AI | AI-generated representation |
| Guaranteed forever, or absolutely secure | Describe the actual control and its limits |
| This death was preventable | A named method classifies it as preventable, with the method's limits |

Initial public language is English. The architecture must allow French, Spanish, Swahili, Arabic, and Portuguese. Consent, rights, health, and identity text require human review before translation is published. Arabic and other non-Latin scripts require layout work before they are offered.

## 10. Archive application

Authenticated desktop navigation:

1. Overview
2. My Human Record
3. Life Timeline
4. My Archive
5. Family and Connections
6. Consent and Privacy
7. Digital Legacy
8. Settings

The individual home shows evidence class, life events, archive items, a timeline, and the privacy controls. Sample numbers in designs are illustrations, never seeded as real people.

Account creation may use email or phone verification, with an accessible alternative where connectivity is poor. Before a basic record is saved, the product explains what ZAKYRON does, what it does not do, and how information is protected.

Government identification is not collected by default.

## 11. Mobile application

iOS and Android ship from one Expo codebase. The mobile app is not a shrunk website.

Bottom navigation: Home, Record, Timeline, Archive, Settings.

Requirements:

- Large touch targets
- Camera and voice capture only after a specific permission
- Offline drafts, synced when connected
- Short steps instead of one long sensitive form
- A clear explanation before any sensitive field
- Local storage treated as sensitive; encryption of on-device data is an open security decision before offline personal data is allowed

## 12. Scientific intelligence

The research application is a separate experience.

Navigation: Research Overview, Human Population, Mortality Observatory, Health and Longevity, Geographic Insights, Data Sources, Reports and Publications, Research Access.

Researcher journey:

1. Apply, naming institution and purpose.
2. A person reviews scope. Approval is not automatic.
3. The researcher sees only the approved aggregate or de-identified set.
4. Access and export are logged.
5. Publication rules are stated before export. The exact rules need research-ethics review.

**Requirement SCI-01.** Every chart shows source, period, geography, methodology, coverage, and limitations.

**Requirement SCI-02.** Mortality is not a scoreboard. No leaderboards, streaks, or decorative use of death counts. Red is for warnings and failures, not for styling death statistics.

**Requirement SCI-03.** Preventable, potentially avoidable, and not avoidable are scientific categories. The product displays a classification only when it cites a published definition. It does not invent one.

### Candidate public sources

These are sources to evaluate, not partnerships and not permission to copy their data:

- World Health Organization mortality statistics and cause-of-death classifications
- United Nations Population Division estimates and projections
- UNICEF birth registration and child health statistics
- World Bank development and health indicators

Each source needs a licence, methodology, update cadence, and geographic-coverage review before it appears in the atlas.

### Human Survival Index

A later research idea: a multidimensional view that can include life expectancy, healthy life expectancy, infant and maternal mortality, preventable mortality, access to essential care, environmental health, inequality, and quality of later life.

**Requirement SCI-04.** Do not ship a composite Human Survival Index until a documented method, weighting, limitation statement, and expert review exist. Two places with the same life expectancy must not be collapsed into a single unexplained score.

### Relationship to the Human Civilization Project

The founder describes the Human Civilization Project as a related question about how institutions might be organised around human wellbeing. ZAKYRON is not that project. No partnership, shared governance, or data access is established. If a relationship is ever proposed, governance stays independent, and the archive is not a political surveillance tool.

## 13. Interaction system

One primary action per screen. Secondary actions support it. Tertiary actions are text. Destructive actions confirm.

| Action | Does |
| --- | --- |
| Create your human record | Starts registration |
| Explore the Human Atlas | Opens the public globe |
| Add a life event | Creates a timeline entry |
| Upload a memory | Adds personal media |
| Add a story | Adds a written contribution |
| Manage permissions | Opens consent |
| Invite family | Starts controlled sharing |
| Submit for verification | Sends evidence for review |
| Request correction | Opens a challenge |
| Export my data | Downloads what the person is allowed to export |
| Request deletion | Starts deletion, including an explanation of what may remain |
| Learn about digital legacy | Explains the option. It does not enable it |
| Explore mortality data | Opens the research environment the visitor is allowed to see |
| Download report | Exports an approved research output |

Every action needs loading, success, failure, disabled, and accessible names. Do not use "Continue" when the next effect is unclear.

Empty, loading, and error states are required for every primary screen. Empty states explain the next honest action. Error states do not blame the person for a system failure and do not leak another person's data.

## 14. Brand

### Working name

**ZAKYRON.** Pronounced, as a proposal still to be tested, zah-KEE-ron.

It is a coined name. It is not a Hebrew, Greek, or Latin word. Founder research associates it with the Hebrew root behind "remember" and the Greek idea of time. That is an intended association, not an etymology and not a translation. Do not claim that speakers of those languages would read the word as "remembrance across time."

The same Hebrew root has a historical association with a word meaning male. A Hebrew linguist must review the name before public adoption. Native speakers of French, Spanish, Arabic, and Swahili should review sound and unintended meaning as well.

Reserved names from the founder's comparison, not active brands: XUSUUS, ZAKENOR. TIFKIRA was rejected by the founder. LUMEN was an earlier working title and is not the product name.

Possible later division names, not existing organisations: Zakyron Foundation, Zakyron Archive, Zakyron Observatory, Zakyron Legacy, Zakyron Research Institute.

### Clearance hold

Founder research found no established institution using the exact name, and found a similar software mark, ZYRON, in database and data-management goods. This repository does not treat that research as a legal opinion.

Before public launch or brand registration:

1. A trademark professional assesses ZAKYRON against ZYRON and other similar marks in the relevant classes, including 9, 41, 42, and 44 if those match the final services.
2. Registers to check include WIPO, USPTO, EUIPO, UK IPO, and the national registers for countries where the institution will operate. A global database does not replace national registers.
3. Domains `zakyron.com`, `zakyron.org`, and `zakyron.foundation` are confirmed with a registrar. They are unconfirmed here.
4. Company registers and app stores are checked.

**Requirement BR-01.** Internal documents may use the working name. Public adoption waits for the clearance gate.

### Visual reference

The founder supplied this emblem. It is a working reference: a gold circular seal, the Earth, a point of light, human figures, and a gold base. It is not a registered trademark, not a final app icon, and not the selected design system.

![ZAKYRON working emblem: gold circular seal with the Earth, a point of light, and human figures](../brand/zakyron-working-emblem.png)

### Proposed visual direction

This direction is a recommendation. It is not selected. Three distinct directions must be shown and one chosen before interface implementation. See the build plan.

The institution should feel like a research archive and a public-interest body. It should not look like a typical AI startup, social network, hospital portal, or cryptocurrency project.

Proposed palette:

| Token | Hex | Use |
| --- | --- | --- |
| Midnight Navy | `#101F32` | Primary backgrounds |
| Archive Ivory | `#F5F1E8` | Light surfaces |
| Heritage Gold | `#D5B77A` | Remembrance and milestones |
| Living Teal | `#4B9B91` | Research and positive indicators |
| Slate Blue | `#71869A` | Secondary information |
| Soft Charcoal | `#273442` | Text and dark surfaces |

Gold means remembrance. Teal means scientific information. Red means warning or failure only.

Proposed type:

| Use | Face |
| --- | --- |
| Headings | Manrope |
| Body | Inter |
| Statistics | IBM Plex Sans |
| Identifiers | IBM Plex Mono |

Latin coverage is the initial requirement. Other scripts are a later decision.

Logo constraints: a point of light, continuity across generations, and a circular institutional form. Do not use a DNA helix, a medical cross, an AI brain, a national flag, or a religious symbol as the mark.

The mark must work as a seal, app icon, favicon, publication mark, and splash screen.

## 15. Technical requirements

Build for one primary engineer working with coding agents. Start as a modular monolith. Do not introduce microservices, Kafka, or Kubernetes unless a later measured need is recorded in `docs/architecture/DECISIONS.md`.

| Layer | Proposed technology |
| --- | --- |
| Web | Next.js, React, TypeScript |
| UI | Tailwind CSS, shadcn/ui |
| Mobile | Expo, React Native |
| Backend | Supabase, subject to vendor and residency review |
| Database | PostgreSQL |
| Geospatial | PostGIS |
| Authentication | Supabase Auth, with MFA available before sensitive data |
| Authorisation | PostgreSQL Row Level Security plus server-side checks |
| Ordinary files | Supabase Storage |
| Sensitive media | Private storage with a key-management design |
| Maps | MapLibre GL |
| Charts | Apache ECharts |
| Validation | Zod |
| Server state | TanStack Query |
| Forms | React Hook Form |
| Offline drafts | SQLite, only after a local-encryption decision |
| Web hosting | Vercel, only when deployment is explicitly approved |
| Privileged server work | Supabase Edge Functions |
| Monitoring | Sentry and structured logs, when a hosted app exists |
| Tests | Vitest, Playwright, Maestro |

Proposed repository shape, to be created at scaffolding time rather than in this documentation change:

```text
apps/web            Public site and archive web app
apps/mobile         Expo iOS and Android
apps/research       Research portal
packages/ui         Design system
packages/types      Shared contracts
packages/validation Zod schemas
packages/api-client Typed client
packages/i18n       Translations
packages/config     Shared configuration
supabase/migrations
supabase/functions
supabase/policies
supabase/seed       Structure only. No real personal records.
```

### Data domains

Separate these in schema, storage, and access policy:

| Domain | Holds |
| --- | --- |
| Identity Core | Internal identifier, life status, claims, verification history |
| Personal Vault | Biography, media, stories |
| Health Data | Voluntarily contributed health information |
| Research Data | Aggregated or de-identified datasets |
| Consent Registry | Grants, revocations, legacy instructions |
| Audit Ledger | Access and administrative events, without copying sensitive payloads into logs |

**Requirement SEC-01.** Encryption at rest is necessary and not sufficient. Key management, backups, access logs, incident response, and an independent review are required before real sensitive data.

**Requirement SEC-02.** The service-role key never ships to a web or mobile client.

**Requirement SEC-03.** No real personal, health, identity, biometric, or legacy data in git, fixtures, screenshots, seeds, or issue reports.

## 16. Security, privacy, and governance requirements

Threats to design against: account takeover, compromised devices, abusive family or institutional access, insiders, bad integrations, exposed backups, misconfigured storage, re-identification, coercive access demands, and later political or commercial pressure.

Also required before sensitive production data:

- Threat model and data-flow map
- Strong authentication and recovery that an attacker cannot socially reset without a second factor
- Authorisation tests, including cross-user denial
- Rate limits, upload controls, and dependency scanning
- Tested backup restore
- An incident process that can contain, assess, and record an event without pasting personal data into git
- A decision, made with counsel, about when people and authorities are notified. This PRD does not create a notice deadline.

Privacy principles in `docs/privacy/PRIVACY-PRINCIPLES.md` apply. In particular: purpose limitation, minimisation, private by default, no sale of personal memories or identity records, and research access that is approved, scoped, and reviewed for re-identification.

Governance in `docs/governance/INSTITUTIONAL-GOVERNANCE.md` applies. No board, trust, or legal entity is claimed. Long-term independence is a design goal, not a completed structure.

Accessibility target is WCAG 2.2 AA. That target is not a completed audit.

Other obligations to specify before the phase that needs them:

- Data residency and cross-border transfer
- Child and guardian rules
- Duplicate resolution and appeals
- Abuse prevention and account recovery
- API versioning
- Research ethics review
- Transparency reporting
- Export and interoperability formats
- Vendor exit and format migration, so records are not trapped in one company

## 17. Release scope

| Phase | Deliverable | Do not include yet |
| --- | --- | --- |
| 0 | Design selection, design system, threat model, domain map | Personal data, accounts with real people |
| 1 | Public website, authentication, basic private record | Atlas datasets, health, legacy |
| 2 | Timeline, archive media, consent management | Institutional ingestion, legacy interaction |
| 3 | Human Atlas from reviewed public aggregates | Individual lights |
| 4 | Research dashboards and mortality views | Undocumented cause or preventability claims |
| 5 | Mobile app and offline drafts | Offline storage of sensitive data before the encryption decision |
| 6 | Institutional submission and verification | Any path that bypasses evidence class |
| 7 | Digital legacy, Preserve and Remember first | Interact, until a separate review |
| 8 | Partnerships, governance formalisation, wider languages | Treating a conversation as a legal partnership |

**Requirement REL-01.** Do not start with universal identity registration or AI legacy recreation.

**Requirement REL-02.** A phase is done only when its acceptance checks in the build plan pass, not when the screens exist.

## 18. Expert-review gates

Do not invent a stand-in and ship it.

| Gate | Needed before | Reviewer |
| --- | --- | --- |
| Trademark and domains | Public brand launch | Trademark counsel and a registrar |
| Name linguistics | Public brand launch | Hebrew linguist; French, Spanish, Arabic, and Swahili speakers |
| Lawful basis, residency, retention | Any real personal data | Counsel in each launch jurisdiction |
| Child registration | Journey for minors | Counsel and a child-safeguarding reviewer |
| Death verification | Any status change to deceased | Counsel and a civil-registration or public-health adviser |
| Cause of death and preventable mortality | Showing those layers | A qualified epidemiologist or equivalent; use a published method |
| Human Survival Index | Any composite score | Scientific review of method and weights |
| Research access | Researcher export | A research ethics process |
| Digital legacy, especially Interact | That feature | Legal, ethics, privacy, and security review |
| Security | Production sensitive data | Independent security review |
| Accessibility | Public launch | WCAG 2.2 AA evaluation |
| Dataset licences | Atlas or charts | Rights review of each source |

## 19. Open decisions

These are unresolved. They are not silent defaults.

- Legal entity, jurisdiction, and who the data controller would be
- Launch countries
- Final trademark opinion and domain ownership
- Package manager and monorepo tool at scaffolding time
- Whether `apps/research` is a separate app or a route group in `apps/web` at the first release
- Field-level encryption and key custody
- On-device encryption for offline drafts
- Exact retention exceptions
- Age thresholds for a child assuming control
- Which public datasets survive licence and methodology review
- Whether a Human Survival Index should exist at all
- Any future relationship with the Human Civilization Project
- Visual direction, after the three alternatives are reviewed

## 20. Success

Early success is not signup count. It is:

- A person can keep a record private and understand the choice
- Evidence class and uncertainty are visible
- Correction and deletion requests have a real path
- Public statistics name their source and their gaps
- Sensitive data is not reachable across permission boundaries
- The institution can explain what it will not do

A century-scale outcome, if the work earns it, is that a later researcher, family, or community can still tell a recorded fact from an estimate, a consent from a guess, and a person's story from a generated imitation.

## Appendix A. Proposed registration principle

**Status:** Founder language for later counsel review. Not adopted. Not a grant of legal rights.

> Every human being has the right to be represented in the archive, regardless of nationality, citizenship, legal documentation, economic status, location, social circumstances, or institutional recognition.
>
> Existence must not depend exclusively on recognition by a government or another authority.
>
> A record may be initiated by the individual; a parent or legally authorised guardian; an authorised civil-registration or healthcare institution; an approved community or humanitarian organisation; or, for historical records, an authorised family member, historian, or archival institution.
>
> All records identify their source, supporting evidence, and verification status.
>
> The person retains rights over personal identity information, memories, voice, likeness, and contributions. ZAKYRON is a custodian, not the owner of a human identity.
>
> Lack of government-issued documentation must not prevent a provisional record.
>
> Public representation must not automatically expose individual identity.
>
> Birth and death information must be supported by appropriate evidence. An unverified report stays distinguishable from a confirmed event. Death verification is not deletion.
>
> Records may preserve people who lived before ZAKYRON, subject to evidence, provenance, privacy, and applicable rights.
>
> No human being should become invisible to collective memory because they were poor, undocumented, displaced, isolated, or overlooked.

## Appendix B. Naming record

| Candidate | Founder assessment | Decision |
| --- | --- | --- |
| ZAKYRON | Distinctive and institutional. Similar marks, especially ZYRON, need a professional opinion. | Working name, clearance pending |
| XUSUUS | Existing word; pronunciation and distinctiveness concerns | Reserve |
| ZAKENOR | Distinctive; meaning less immediate | Reserve |
| TIFKIRA | Existing cultural and digital uses; linguistic validation needed | Reject |
| LUMEN | Earlier title for the living-archive concept | Not the institution name |
