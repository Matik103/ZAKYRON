# ZAKYRON Outreach Engine — implementation brief

**Status:** Build specification and copy library for implementation  
**Branch:** `feature/zakyron-outreach-engine`  
**Product:** ZAKYRON — https://zakyron.org

## 1. Objective

Build a first-party, internal outreach and relationship-management system that helps the ZAKYRON team discover relevant public organisations and professional contacts, qualify them, prepare highly personalised introductions, manage permission-aware drip sequences, and measure meaningful participation.

The goal is not bulk messaging. The goal is to build trusted relationships with people and institutions whose work is aligned with preserving human stories, historical memory, responsible research, and human dignity.

The system must support a human-reviewed first-contact workflow and automated follow-up only through channels and contact bases where that follow-up is lawful and permitted. Never automate unsolicited cold DMs to arbitrary Instagram, Facebook, X, LinkedIn, or other social accounts. Social discovery may create a research lead; it does not create permission to message. Use official platform APIs only for supported, eligible conversations and respect platform messaging windows and consent requirements.

## 2. Product surfaces

Create a protected internal area, suggested route `/admin/outreach`, with:

1. Overview dashboard — leads, qualified prospects, drafts awaiting review, active sequences, replies, opt-outs, registrations, first contributions.
2. Discovery — saved search queries, source URLs, import/review queue, duplicate detection.
3. Leads — person/organisation profile, category, rationale, source provenance, public professional contact, country, language, website/social links, status, owner, notes, activity history.
4. Segments — audience/category and campaign filters.
5. Sequence library — editable sequence definitions, step timing, channel eligibility, copy templates, pause/retire controls.
6. Campaigns — create campaign from segment, preview recipients and rendered copy, approval, schedule, pause, cancel.
7. Inbox/activity — replies and manual notes, disposition, next action, suppression.
8. Analytics — funnel and cohort reporting with meaningful conversion events.
9. Settings — provider configuration status, sending limits, sender identity, global pause, compliance and retention settings.

All routes and server actions must be admin-authorized. Do not rely on hidden navigation or client-side role checks. Reuse the existing ZAKYRON auth and admin authorization conventions after inspecting the repository.

## 3. Lead categories and qualification

Use a controlled taxonomy; allow a lead to have one primary category and multiple tags.

### A. Individual categories

- `historian_researcher`: historians, academic researchers, social scientists, human-development researchers.
- `oral_history_archivist`: oral-history practitioners, archivists, librarians, records professionals.
- `genealogy_family_history`: genealogists, family-history educators, genealogy communities.
- `writer_storyteller`: biographers, documentary makers, writers, podcasters, journalists.
- `educator_student_network`: educators, university programmes, student history/research groups.
- `community_leader`: community organisers, diaspora organisers, local-history advocates.
- `creator_advocate`: creators whose work materially relates to history, memory, culture or human dignity.

### B. Organisation categories

- `museum_heritage`: museums, heritage centres, cultural institutions.
- `university_research_centre`: universities, departments, research institutes and centres.
- `archive_library`: public/private archives, libraries, documentation centres.
- `diaspora_community_org`: diaspora associations and community organisations.
- `history_genealogy_org`: historical societies, genealogy associations and family-history groups.
- `ngo_foundation`: relevant NGOs and foundations working in memory, culture, education or human dignity.
- `media_documentary_org`: documentary studios, history media, public-interest publishers.
- `professional_network`: relevant professional associations and networks.

### Qualification score

Score each dimension 0–5 and store the rationale, not just a number:

- Mission alignment (0–5)
- Evidence of relevant work (0–5)
- Community/research reach (0–5)
- Credibility and source quality (0–5)
- Plausible participation pathway (0–5)

Suggested bands: 20–25 priority; 14–19 qualified; 8–13 research further; 0–7 archive/reject. A high follower count alone must not increase the score. AI scores are suggestions and must be explainable and human-reviewable. Never infer sensitive traits or scrape private/personal data.

## 4. Discovery and provenance

Support approved search APIs, licensed directories, public organisation websites, public professional directories and manual entry/import. Do not scrape Google Search result pages or bypass robots, logins, rate limits, CAPTCHAs or platform controls. Do not harvest personal emails from social profiles. Store source URL, source type, observed date, researcher, and a short evidence excerpt. Keep source provenance attached to every field where practical.

Suggested search-query templates:
- `oral history archive [country/region]`
- `historical society [country/region]`
- `genealogy association [country/region]`
- `museum cultural heritage [country/region]`
- `diaspora cultural association [community/region]`
- `university history department oral history [country]`
- `human memory documentation centre [region]`
- `documentary history podcast [region]`

Start with a pilot focused on Caribbean/Haitian diaspora and African cultural/history communities, but allow global campaigns. Do not hard-code geography into the data model.

## 5. Contact and permission rules

Store contact channel, source, lawful-basis/permission status, permission evidence, timestamp, jurisdiction, and suppression status separately.

Allowed workflow:
- Public professional email clearly published for relevant professional/organisational enquiries: may be queued for a carefully personalised, human-approved one-to-one introduction where applicable law permits. Include accurate sender identity, relevant purpose, and a simple opt-out. Do not add the person to ongoing marketing nurture without the required permission.
- Existing relationship or explicit opt-in: eligible for the relevant permission-based email sequence.
- Social profile only: research and manually engage in a relevant public discussion; do not automate cold DM. If the person initiates a supported conversation, respond under the platform's rules.
- No reliable contact channel: save as research-only; do not send.

Before every send, re-check global suppression, recipient-level suppression, channel eligibility, sequence eligibility, permission, and provider/platform constraints. One opt-out suppresses all future promotional outreach on the relevant identity/channel and should be propagated across campaigns. Replies indicating no interest, complaints, hard bounces and abuse reports pause/suppress appropriately. Never retry a hard bounce. Add rate limits, per-domain caps, quiet hours, timezone-aware scheduling, campaign kill switch and audit log.

No deceptive subject lines, fake familiarity, false claims of endorsement, fabricated personalisation, or claims that ZAKYRON has capabilities not yet operational. Do not imply a recipient's family or community has a record in ZAKYRON.

## 6. Sequence architecture

Sequences are separate, versioned templates selected by category, entity type, relationship state and permission. Each sequence has entry criteria, exit criteria, channel, timing, template version, stop rules, and goal event.

### Sequence 0 — Cold professional introduction (one-to-one only)

**Eligibility:** relevant published professional email; lawful basis confirmed for jurisdiction; human approval required for every first message. No automated social DM. No ongoing marketing drip unless recipient opts in.

**Step 1 — Day 0 — Initial introduction**

Subject: A brief introduction to ZAKYRON and [relevant field]

Hi {{first_name}},

I came across {{specific_work_or_organisation}} while learning about work in {{topic_or_region}}. Your work on {{verified_specific_detail}} stood out because it connects with an important question: how do we preserve human stories and historical memory with care, context and dignity?

I’m reaching out from ZAKYRON, a global human archive and human-development initiative focused on preserving human histories and contributions, understanding humanity through responsible evidence, and helping make reliable knowledge useful to future generations.

You can learn about our mission at https://zakyron.org. If this is relevant to your work, I’d welcome the opportunity to introduce the project and hear your perspective. There is no expectation to participate.

Best,
{{sender_name}}
ZAKYRON
{{sender_contact}}
{{unsubscribe_line}}

**Step 2 — Day 6 — One respectful follow-up**

Subject: Re: A brief introduction to ZAKYRON

Hi {{first_name}},

I wanted to briefly follow up on my note about ZAKYRON. I thought the connection with {{verified_specific_detail}} might make the project relevant to your work.

If useful, I can send a concise overview of the areas we are developing and the ways researchers and community organisations may be able to engage. If it is not a fit, no reply is needed and I won’t follow up again.

Best,
{{sender_name}}

**Stop after this step.** Do not put a non-responding cold prospect into further automated follow-ups.

### Sequence 1 — Researcher / historian / archivist (permission-based)

**Entry:** person has replied positively or explicitly opted in to receive project updates.  
**Goal:** informed exploration and, where appropriate, a conversation or contribution.

**Step 1 — Immediately — Welcome**

Subject: Thank you for your interest in ZAKYRON

Hi {{first_name}},

Thank you for being open to learning more about ZAKYRON.

Our work brings together three responsibilities: preserving human histories and contributions, understanding humanity through responsible and carefully qualified evidence, and helping make reliable knowledge useful in protecting future generations.

Given your work in {{research_area}}, we believe your perspective could help us think more carefully about {{relevant_question}}. You can explore the project at https://zakyron.org.

If you would like, reply with the research or preservation questions you think deserve more attention. We would value your perspective.

Best,
{{sender_name}}

**Step 2 — Day 4 — Research relevance**

Subject: A question about preserving reliable human history

Hi {{first_name}},

One challenge in preserving human history is keeping context and provenance attached to a record: who contributed it, what supports it, what remains uncertain, and how corrections can be made.

We are approaching this work with privacy, dignity, consent and evidentiary integrity as foundational principles. We would be interested in your view: what is most often missing from the systems used to preserve the histories of people and communities?

You can simply reply to this email. Thank you for considering the question.

Best,
{{sender_name}}

**Step 3 — Day 10 — Invitation**

Subject: Would you be open to a short ZAKYRON conversation?

Hi {{first_name}},

If the mission continues to resonate, would you be open to a short introductory conversation about the role of researchers and archivists in responsible human-memory preservation?

We are especially interested in learning from practitioners before proposing any formal collaboration. This is an exploratory invitation, not a request for endorsement.

Best,
{{sender_name}}

### Sequence 2 — Museum / archive / library / heritage organisation (permission-based)

**Step 1 — Immediately — Institutional introduction**

Subject: Exploring shared interests in cultural and human memory

Hello {{contact_name}},

I’m writing from ZAKYRON, a global human archive and human-development initiative focused on preserving human histories and contributions with dignity and responsible provenance.

I noticed {{organisation_name}}’s work in {{verified_programme_or_collection}}. That work appears closely connected to the challenge of ensuring that community histories remain discoverable, contextualised and responsibly preserved.

We would welcome the opportunity to introduce ZAKYRON and learn about your organisation’s priorities. Our website is https://zakyron.org.

Would the appropriate person on your team be open to an introductory exchange?

Kind regards,
{{sender_name}}
ZAKYRON

**Step 2 — Day 7 — Relevant question**

Subject: Re: Exploring shared interests in cultural and human memory

Hello {{contact_name}},

I wanted to follow up with one question: what are the biggest gaps your organisation sees in preserving and connecting individual stories with broader community history?

We are exploring how ZAKYRON can support responsible preservation while respecting ownership, consent, privacy and the context in which records were created. We would value learning from your experience.

Kind regards,
{{sender_name}}

**Step 3 — Day 14 — Close the loop**

Subject: Closing the loop — ZAKYRON

Hello {{contact_name}},

I’ll close the loop here so I do not add unnecessary messages to your inbox. If an introductory conversation about human-memory preservation becomes relevant, we would be glad to reconnect.

Thank you for the work your team does.

Kind regards,
{{sender_name}}

### Sequence 3 — Diaspora / community organisation / community leader (permission-based)

**Step 1 — Immediately — Community-centred introduction**

Subject: Preserving community stories with dignity

Hello {{contact_name}},

I’m reaching out from ZAKYRON. Our mission is to help preserve human stories, histories and contributions so that the experiences of people and communities are not lost across generations.

I came across {{community_or_organisation}} and its work supporting {{verified_community_or_programme}}. We believe community history should be represented with context, care and the participation of the people whose stories are being preserved.

We would value the chance to introduce the project and hear what responsible preservation should look like from your community’s perspective.

Learn more: https://zakyron.org

Warm regards,
{{sender_name}}

**Step 2 — Day 5 — Listen first**

Subject: What should future generations be able to remember?

Hello {{contact_name}},

A question behind ZAKYRON is simple: what stories, experiences and contributions should future generations be able to learn from, and who should have a say in how they are preserved?

We do not want to assume what a community needs. We would rather listen to people already doing the work. If you are open to it, we would appreciate hearing what matters most to {{community_or_organisation}}.

Warm regards,
{{sender_name}}

**Step 3 — Day 12 — Invitation to explore**

Subject: An invitation to explore ZAKYRON

Hello {{contact_name}},

If you feel the mission is relevant, you are welcome to explore ZAKYRON and share your thoughts. We would be interested in discussing possible ways to make the project useful to community historians, families and cultural organisers without compromising consent or control over personal stories.

Website: https://zakyron.org

Thank you for considering it.

Warm regards,
{{sender_name}}

### Sequence 4 — Writer / storyteller / documentary creator / journalist (permission-based)

**Step 1 — Immediately — Creator introduction**

Subject: Your storytelling work and the mission behind ZAKYRON

Hi {{first_name}},

I came across {{specific_work}} and appreciated its focus on {{verified_topic}}.

I’m part of ZAKYRON, an initiative focused on preserving human histories and contributions and making responsible knowledge more useful to future generations. We are interested in the role storytelling plays in helping people understand lives and experiences beyond their own.

If the mission connects with your work, I would love to introduce the project and hear your perspective.

https://zakyron.org

Best,
{{sender_name}}

**Step 2 — Day 5 — Editorial connection**

Subject: The stories that should not disappear

Hi {{first_name}},

A question we keep returning to is how to preserve stories without stripping away the context, voice and dignity of the people behind them.

Your work on {{verified_topic}} made me think this might be a conversation worth having. What do you think institutions and communities most often overlook when documenting ordinary lives?

I’d be glad to hear your thoughts.

Best,
{{sender_name}}

**Step 3 — Day 11 — Invitation**

Subject: Would you like to explore ZAKYRON?

Hi {{first_name}},

If you are interested, you are welcome to explore the project and consider whether there is a meaningful way to engage—as a reader, storyteller, researcher or community connector. There is no expectation of endorsement.

Thank you for the work you do.

Best,
{{sender_name}}

### Sequence 5 — Educator / university programme / student network (permission-based)

**Step 1 — Immediately — Education introduction**

Subject: Introducing ZAKYRON — human history, memory and learning

Hello {{contact_name}},

ZAKYRON is a global human archive and human-development initiative concerned with preserving human histories and contributions, and making responsible evidence more useful to future generations.

I noticed {{institution_or_programme}}’s work in {{verified_subject_or_programme}}. We would welcome the opportunity to introduce the mission and learn whether it could be relevant to teaching, historical inquiry or community-based learning.

More about the initiative: https://zakyron.org

Would you be the right person for an introductory exchange, or could you point us to the appropriate colleague?

Kind regards,
{{sender_name}}

**Step 2 — Day 7 — Learning connection**

Subject: Re: Introducing ZAKYRON

Hello {{contact_name}},

I wanted to add that we are particularly interested in how students and communities learn to distinguish a personal account, a documented historical source, an estimate and a verified fact.

We believe provenance, uncertainty and ethical representation should be part of the learning process. If this intersects with your programme, we would be glad to exchange ideas.

Kind regards,
{{sender_name}}

**Step 3 — Day 14 — Close**

Subject: Closing the loop — ZAKYRON

Hello {{contact_name}},

I’ll leave the introduction here for now. If a discussion about human history, memory and responsible documentation becomes relevant to your programme, we would be happy to reconnect.

Thank you for your time.

Kind regards,
{{sender_name}}

### Sequence 6 — Registered user activation (product email; transactional/onboarding)

**Entry:** user created an account and the applicable product-email permission/notice is satisfied.  
**Goal:** first meaningful, safe action; do not push sensitive personal uploads or public disclosure.

**Step 1 — Immediately — Welcome**

Subject: Welcome to ZAKYRON

Hello {{first_name}},

Welcome to ZAKYRON.

ZAKYRON exists to help preserve human histories and contributions with dignity and to make responsible knowledge more useful to future generations.

You can begin by exploring the mission and available areas of the platform. Take your time, and share only information you have the right and permission to share.

Explore ZAKYRON: https://zakyron.org

The ZAKYRON Team

**Step 2 — Day 2 — Safe first step**

Subject: Start with what matters to you

Hello {{first_name}},

There is no single way to engage with ZAKYRON. You might explore the Human Atlas, read about the archive's principles, or learn how contributions and evidence are handled.

Before sharing information about another person, make sure you have the authority and consent required. Privacy and dignity come first.

Continue exploring: {{app_url}}

The ZAKYRON Team

**Step 3 — Day 6 — Help and feedback**

Subject: How is your ZAKYRON experience so far?

Hello {{first_name}},

We would value your feedback as you explore ZAKYRON. If something is unclear, difficult to use or missing, please tell us.

Your feedback helps us build a more thoughtful and responsible platform.

{{feedback_url}}

The ZAKYRON Team

### Sequence 7 — First contribution support (event-triggered)

**Entry:** user voluntarily starts a contribution but has not completed it; only send if the user has consented to reminders and the workflow supports safe resumption. Do not include sensitive content in email.

**Step 1 — After 24 hours**

Subject: Your ZAKYRON contribution

Hello {{first_name}},

It looks like you started a contribution but did not finish. If you would like to continue, you can return securely here:

{{secure_resume_url}}

Please do not send private records or sensitive personal details by replying to this email. You can also leave the contribution unfinished.

The ZAKYRON Team

**Step 2 — After 5 days**

Subject: A gentle reminder about your contribution

Hello {{first_name}},

Just a gentle reminder that your unfinished contribution may still be available in your account. Continue only if you wish:

{{secure_resume_url}}

If you no longer want to continue, you can ignore this message. We will not keep reminding you.

The ZAKYRON Team

**Stop after step 2.** Stop immediately if completed, deleted, withdrawn, opted out, or access revoked.

### Sequence 8 — Community partner onboarding (after explicit interest)

**Step 1 — Immediately**

Subject: Next steps for exploring a ZAKYRON partnership

Hello {{contact_name}},

Thank you for your interest in exploring ZAKYRON.

A sensible first step is to understand your organisation’s priorities, the communities you serve, and what responsible participation would mean in practice. We do not assume a partnership or endorsement simply because we have made contact.

If you are open to it, please share the best contact for an introductory conversation and any questions you would like us to address.

Kind regards,
{{sender_name}}

**Step 2 — Day 4**

Subject: A few principles for a responsible collaboration

Hello {{contact_name}},

As we explore whether there is a fit, our starting principles are informed consent, privacy by design, truthful provenance, dignity, correction and contestability, and community context.

We would want any proposed activity to be clear about what information is collected, who controls it, who can access it and how withdrawal or correction works.

Please let us know which questions should be addressed first.

Kind regards,
{{sender_name}}

**Step 3 — Day 10**

Subject: Shall we arrange an introductory discussion?

Hello {{contact_name}},

If the timing is right, we would be glad to arrange an introductory discussion. If not, we can leave it here and reconnect only if you ask us to.

Thank you again for considering the conversation.

Kind regards,
{{sender_name}}

## 7. Personalisation and rendering rules

Templates may use only verified lead fields. Supported variables:

- `{{first_name}}`, `{{last_name}}`, `{{contact_name}}`
- `{{organisation_name}}`, `{{role}}`, `{{country}}`, `{{language}}`
- `{{specific_work}}`, `{{verified_specific_detail}}`, `{{research_area}}`
- `{{community_or_organisation}}`, `{{verified_community_or_programme}}`
- `{{sender_name}}`, `{{sender_contact}}`, `{{app_url}}`, `{{feedback_url}}`
- `{{secure_resume_url}}` (short-lived, recipient-bound token only; never expose private content)

The AI must not invent a specific project, publication, collection, community programme, personal connection, recipient biography or endorsement. If a field cannot be verified, omit the sentence or use a neutral generic opening. Show the evidence/source next to AI-generated personalisation and require human approval for first contact.

## 8. Data model

Use migrations and RLS; do not create an unprotected admin-only-by-UI feature. Adapt names to existing schema conventions.

Suggested tables:

- `outreach_leads`: id, entity_type (person/org), name, category, role, country, language, website, public_profile_urls jsonb, public_professional_contact, contact_channel, contact_source, source_url, source_observed_at, evidence_notes, qualification_scores jsonb, qualification_total, qualification_rationale, status, owner_user_id, created_by, timestamps.
- `outreach_permissions`: id, lead_id, channel, status (unknown/eligible/opted_in/withdrawn/suppressed), basis, jurisdiction, evidence_url, evidence_text, captured_at, expires_at, withdrawn_at.
- `outreach_sequences`: id, key, name, audience_category, entity_type, relationship_state, channel, permission_requirement, status, version, description.
- `outreach_sequence_steps`: id, sequence_id, step_order, delay, subject_template, body_template, stop_after, channel, active.
- `outreach_campaigns`: id, name, segment_definition, sequence_id, status, scheduled_at, approved_by, approved_at, created_by.
- `outreach_enrollments`: id, lead_id, campaign_id, sequence_id, status, current_step, next_send_at, enrolled_at, exited_at, exit_reason, lock_version.
- `outreach_messages`: id, lead_id, enrollment_id, channel, direction, provider_message_id, subject, rendered_body, template_version, status, sent_at, delivered_at, opened_at (optional), clicked_at (optional), reply_at, failure_code.
- `outreach_events`: append-only audit events for qualification, approvals, sends, replies, opt-outs, suppressions, conversions and manual changes.
- `outreach_suppressions`: normalized email/identity hash, channel, reason, source, created_at, scope.

Avoid storing unnecessary personal data. Do not store scraped sensitive data. Restrict access to trusted administrators. Apply RLS to every table. Never expose lead data publicly or to ordinary archive users.

## 9. Scheduling and sending architecture

- Use a provider abstraction; do not hard-code a provider before checking existing integrations and credentials. Prefer a low-cost provider already configured. Never invent credentials or assume a sender domain is verified.
- Use a durable queue/outbox pattern and idempotency keys. A scheduled worker selects due steps, rechecks all permissions and suppressions, reserves a send atomically, and sends through the configured provider.
- Implement exponential retry only for transient provider failures; no retry for hard bounce, complaint, opt-out, invalid recipient or policy failure.
- Enforce per-recipient, per-domain and campaign limits; timezone-aware send windows; global and campaign pause; provider rate limits.
- Track opens/clicks only if privacy-respecting and legally permitted; analytics must work without invasive tracking.
- Reply ingestion must pause the sequence and set a human review task. Do not use AI to autonomously continue a conversation with a person.
- First-contact emails require an approval record. Cold introduction follow-up has a maximum of one follow-up and then exits.
- A campaign must support dry-run preview and export before send.
- Do not send any messages in test or development environments to real recipients.

## 10. Events and conversion

Track:
- `lead_discovered`, `lead_qualified`, `lead_approved`
- `first_contact_approved`, `message_sent`, `message_delivered`, `message_bounced`
- `reply_received`, `positive_reply`, `negative_reply`, `opt_out`, `complaint`
- `account_registered`, `first_session`, `first_contribution_started`, `first_contribution_completed`
- `partner_meeting_booked`, `partner_onboarding_started`

Report by category, sequence, source, country/region, channel and campaign. Primary KPI: qualified active contributors and meaningful institutional/community relationships. Secondary KPIs: positive reply rate, signup-to-first-contribution rate, partner meetings and referral participation. Do not optimize for message volume.

## 11. Security, privacy and governance

- Admin-only access, server-side authorization and audit logging.
- Data minimisation, purpose limitation, source provenance and retention/deletion workflow.
- Global pause and suppression checks must be server-side and race-safe.
- One-click unsubscribe for promotional email; honour requests promptly and preserve only minimal suppression data needed to prevent re-contact.
- Do not send marketing sequences to users who only registered unless they separately opted in where required. Transactional messages must remain strictly transactional.
- No automated cold social DMs. No scraping behind login or collection of private profile data. No purchased bulk lists without documented provenance and lawful basis.
- No deceptive personalisation or false statements about ZAKYRON's operational capabilities.
- Provide a data export/delete pathway for outreach records, subject to minimal suppression retention and applicable law.
- Record jurisdiction and make sending eligibility configurable; require legal review where rules are uncertain.

## 12. Implementation phases and acceptance

### Phase A — Foundation
- Inspect current app architecture, auth/admin conventions, migrations, email providers, cron/queue capabilities and existing contact flow.
- Implement schema, RLS, admin UI shell, lead CRUD, categories, source provenance, qualification and suppression.
- Seed the sequence library and templates above as versioned data.

### Phase B — Campaign and AI assistance
- Search query workspace and manual/CSV lead intake.
- Approved search API adapter only when configured; no scraping.
- AI qualification and draft generation with evidence-backed personalisation.
- Campaign preview, human approval and dry-run.

### Phase C — Permission-aware drip
- Provider abstraction, durable queue/outbox, scheduler, send logs, reply pause, opt-out, retry, rate limits and kill switch.
- Enable first-contact email only after provider, sender identity, jurisdiction and permission checks are configured.
- Enable nurture only after opt-in/eligible permission is recorded.

### Phase D — Activation and analytics
- Registration/contribution event integration.
- Onboarding and incomplete-contribution sequences.
- Funnel dashboards and export.

### Acceptance gates
1. A fresh environment can apply migrations and seed templates without production writes.
2. RLS prevents non-admin access to all outreach data.
3. No message can send without server-side eligibility, permission and suppression checks.
4. Cold sequence sends only an approved first email and at most one follow-up; social cold DMs are impossible in code.
5. Opt-out, reply, complaint, hard bounce and campaign pause stop scheduled sends.
6. Duplicate jobs and retries cannot send duplicate messages.
7. Template rendering cannot emit unresolved placeholders or invented factual details.
8. Tests cover permission state, jurisdiction, RLS, idempotency, queue races, opt-outs, reply pauses, provider failures, timezone scheduling and conversion events.
9. Full lint, typecheck, tests and production build pass on the final commit.
10. No production campaign or real message sends until explicitly approved by the founder.

## 13. Cursor execution instruction

Implement this as a real product feature in the repository, not just a design document. Inspect existing code first and follow repository conventions. Build migrations, secure admin UI, server actions, provider abstraction, durable scheduler/queue, template seed data, tests and documentation. If provider credentials or a search API key are missing, complete the provider interfaces and configuration UX, test with a mock provider, and report the exact configuration needed; do not ask for credentials before completing independent work. Do not apply production migrations, send real messages, or incur paid charges. Push the finished work to this feature branch and open a draft PR with exact SHA and test evidence.
