# Human Perspectives — Product, Experience, Governance & Engineering Blueprint

**Status:** Product specification for implementation  
**Product:** ZAKYRON  
**Primary surfaces:** Authenticated account, public Human Perspectives feed, public discussion pages, moderation workspace  
**Implementation principle:** Build on the existing ZAKYRON account, Human Experience contribution, Supabase, Next.js and existing design system. Do not create a disconnected social network.

---

## 1. Product purpose

Human Perspectives is the public, participatory discussion layer of ZAKYRON. It gives people a place to share what they have experienced, what they believe could improve human existence, what should change in societies, questions they want others to consider, and proposals they want to develop collectively.

It complements three institutional functions:

1. **Remember humanity** — preserve human stories, memories and contributions.
2. **Understand humanity** — study human experience and the conditions of human life with evidence and care.
3. **Improve human existence** — create space for people to exchange perspectives, challenge assumptions, develop proposals and learn from one another.

This is not a conventional engagement-maximizing social network. Do not optimize for outrage, endless scrolling, follower counts, virality or popularity contests. Optimize for thoughtful contribution, context, respectful disagreement, discoverability, safety and durable knowledge.

## 2. Core product decision: one contribution system, multiple destinations

A person creates content inside their own authenticated ZAKYRON account. Every contribution has an owner and a private account view. The contributor explicitly chooses its visibility and destination.

The account is the source of truth. Public publication is a visibility state of the same owned contribution, not a second copy that loses the contributor's control.

### Visibility choices

- **Only me (default):** visible only to the owner. Stored in the user's account; never shown in public feeds, search, public profile, Atlas or research.
- **Public — Human Perspectives:** visible on its public detail page and eligible public feed surfaces after required validation/moderation. Author attribution follows the user's selected display identity.
- **Unlisted link (future, not MVP):** accessible to people with a private link but excluded from public feeds/search. Do not implement unless product owner approves a threat model and clear warning.

Never preselect Public. Never silently change private content to public. A draft stays private. A private-to-public transition requires a fresh, explicit confirmation describing what will become visible. Public-to-private should immediately remove it from public discovery and feeds, subject to clearly disclosed legal/safety preservation requirements and moderation audit retention.

### Publication and permission are separate

For every contribution, keep independent records of:
1. **Preservation/storage:** the content exists in the contributor's account.
2. **Public visibility:** permission to show it to other people.
3. **Research use:** separate, optional, purpose-specific permission. Off by default. Publication does not imply research consent; research consent does not imply publication.
4. **AI processing:** explain what AI assistance does. Do not use private contributions to train models or repurpose them for unrelated AI purposes. If AI is used for transcription, translation, classification or safety triage, disclose it and restrict processing to that stated purpose. Do not make consequential moderation decisions solely by an opaque model.
5. **Reuse/export:** do not license user content to third parties or make it reusable outside the stated ZAKYRON purpose without a separate informed permission and legal review.

A public contribution can be publicly visible without being eligible for research. Research permission can be withdrawn prospectively; document what happens to derived outputs already lawfully created and communicate this honestly.

## 3. Information architecture

### Public navigation
- **Human Perspectives** — public feed landing page.
- **Explore** — themes and topics.
- **Discussions** — questions and open conversations.
- **Proposals** — structured ideas for possible improvement.
- **About this space** — purpose, participation principles, community guidelines and moderation transparency.

Keep navigation consistent with the current ZAKYRON site. Do not add a new top-level item until the current navigation and mobile menu have been inspected.

### Authenticated account
Add a **My Contributions** area to the account:
- All
- Drafts
- Private
- Public
- Pending review
- Returned for edits / action required
- Archived / deleted (where recoverable under retention policy)

Each contribution detail shows its visibility, publication/review state, research permission state, last updated time, and available actions.

### Public feed
A calm editorial feed, not a copy of a commercial social network:
- Featured questions or curated discussions
- Recent public perspectives
- Proposals under discussion
- Topic browsing
- Search
- Clear empty/loading/error states

No follower counts, popularity score, public view counts, streaks, infinite-scroll pressure, or engagement bait in MVP. Use pagination or an explicit “Load more” pattern.

## 4. Contribution types

Use one underlying contribution model with a type field and type-specific structured fields.

### A. Reflection / experience
Personal observations, lived experiences, memories, lessons, or a perspective shaped by life.

### B. Question
A sincere question inviting people to think or share considered responses. The author may mark it as open for discussion.

### C. Idea
A proposed change, concept, or possible improvement. Encourage authors to describe the problem, proposed change, who may be affected, and assumptions.

### D. Proposal
A more structured idea that can evolve through discussion:
- Problem or opportunity
- Proposed approach
- Intended beneficiaries
- Potential trade-offs or risks
- Evidence / references (optional)
- What feedback is requested
- Status: exploring, discussing, researching, testing, concluded, archived

Do not imply proposals are endorsed by ZAKYRON. Label them as contributor-submitted.

### E. Resource / reference (later phase)
A book, article, study or resource with a note explaining its relevance. Defer until rights, link safety and moderation are established.

## 5. Creation experience

Entry point: authenticated account button **Share a perspective** / **Create contribution**.

MVP composer fields:
- Contribution type
- Title (required for question, idea and proposal; optional for reflection if a useful title can be generated only with explicit author acceptance)
- Body (plain text / safe rich text)
- Optional audio recording or audio upload
- Optional video/image attachment only if existing storage, scanning, size limits and moderation can support it safely
- Topic tags, selected from controlled taxonomy
- Optional content note (e.g. grief, violence, displacement); do not infer sensitive labels and publish them automatically
- Visibility selector: **Only me** (default) / **Public on Human Perspectives**
- Separate optional research permission, unchecked and off by default
- Preview before publishing

For audio:
- Provide recording controls, playback, delete/replace and a visible upload/transcription state.
- Transcription is optional and must be disclosed. If generated, label it as an automated transcript and allow the author to review/edit it before publication.
- Do not publish raw audio unless the user explicitly chooses audio publication. Audio privacy setting is distinct from text transcript visibility.
- If the user chooses “public text only”, the audio source stays private to the account and the reviewed transcript is the public content.
- Do not store microphone recordings longer than necessary without an explicit preservation purpose and clear retention information.

For images/video:
- MVP may defer public media attachments if content scanning, malware checks, metadata stripping, accessibility captions, storage policy and moderation are not ready. Do not ship unsafe direct public upload as a shortcut.
- Remove EXIF/GPS metadata from public image derivatives. Warn users not to include personal information about other people without permission.

### Publish confirmation
Before first public publication, show a concise summary:
- Public content and attachments
- Display name/pseudonym that will be shown
- That anyone may view, quote or share a public page (subject to applicable terms)
- That publication does not grant research permission
- How to change visibility, edit or delete later
- Community guidelines link

Require an affirmative action. Record the version of the publication notice accepted and timestamp. Avoid bundling unrelated consents.

## 6. Author identity and account controls

- Public attribution defaults to the account's chosen public display name, not legal name or email.
- Offer display name and pseudonymous display options, subject to anti-impersonation and abuse controls.
- Never expose email, internal user ID, precise location, private account metadata or contribution ownership keys.
- Do not offer anonymous posting in MVP; pseudonymous attribution is sufficient and easier to moderate responsibly.
- A public profile is optional and minimal. A person can publish a contribution without exposing their full account profile.
- Users can edit, unpublish, delete, export and manage their own contributions.
- Public URLs must use opaque, non-sequential identifiers or safe slugs; never expose database IDs.

## 7. Feed, discovery and interaction

### Feed card
Display:
- Title or opening excerpt
- Contribution type
- Topic
- Public display name / pseudonym
- Publication date (coarse enough to avoid unnecessary privacy leakage)
- Optional media indicator
- Discussion status
- Content warning if author-selected or moderator-applied
- A clear “Open discussion” action

Do not show private location, precise timestamps, personal event data, sensitive attributes or private research consent state.

### Comments / responses
MVP supports threaded responses with a maximum depth of 2 (top-level comment + one reply level). Avoid deeply nested arguments.

- Users must be authenticated to comment.
- Comments are public and have their own edit/delete/report lifecycle.
- Clearly distinguish author, moderator and contributor roles.
- No direct messages in MVP.
- No public likes/reaction counters in MVP. A private “save/bookmark” may be added later.
- No attachments in comments in MVP.
- Rate limit comments and new accounts.
- Allow author to close discussion, lock comments, or request a pause; moderators can lock when safety requires it.
- Authors cannot delete another person's comment. They can report it and request moderation.

### Sorting and recommendations
MVP sort options: Recent, Active discussion, Curated. “Active” must use a transparent, non-manipulable measure such as recent substantive replies, not outrage or raw reaction count. Curated is editorially selected and labeled.
No opaque personalized recommender in MVP. Topic and keyword filters are sufficient.

### Topics taxonomy (initial controlled list)
- Human dignity and rights
- Society and governance
- Education and learning
- Health and wellbeing
- Work and economic life
- Family and relationships
- Culture and identity
- Science and technology
- Environment and future generations
- Philosophy and meaning
- Peace and conflict
- Community and belonging

Moderators/admins can manage taxonomy through a controlled workflow. Users can suggest new topics but cannot create arbitrary tags in MVP.

## 8. Search and indexing

- Search only public, approved/published content and public comments that meet policy.
- Never index private, draft, pending-review, unlisted or deleted contributions.
- Public page metadata must not expose private fields.
- Search results must respect moderation state, block/mute preferences where relevant, and publication visibility.
- Provide removal/de-indexing flow for unpublished or deleted content.
- No external search engine indexing until the public pages, moderation and privacy review are complete; use `noindex` during private beta.

## 9. Moderation and community safety

Safety must be part of the initial architecture, not an afterthought. The platform is responsible for clear rules, accessible reporting, proportionate enforcement, appeal and transparent notices. This follows safety-by-design guidance from the eSafety Commissioner and GOV.UK (see references below).

### Community principles
- Treat people with dignity.
- Critique ideas, not a person's humanity.
- Disagree without harassment, threats or dehumanization.
- No hate, targeted harassment, doxxing, threats, incitement, exploitation, spam, impersonation or non-consensual intimate imagery.
- No publishing another person's private story, image, voice or identifying details without a lawful basis and appropriate permission.
- No medical/legal/financial claims presented as authoritative institutional advice.
- No manipulation of discussion, coordinated harassment or automated spam.
- No claims that ZAKYRON endorses an individual proposal unless formally reviewed and explicitly stated.

### Reporting
Every public contribution and comment has a Report action. Report categories:
- Harassment or hateful conduct
- Threats or encouragement of violence
- Personal/private information
- Non-consensual image/audio
- Spam or manipulation
- Misinformation / potentially dangerous claims
- Impersonation
- Other

Collect only the minimum information needed. A report is private to the reporter and authorized moderation staff. Do not expose reporter identity to the reported user.

### Moderation states
- draft
- pending_review
- published
- limited (visibility restricted pending review)
- hidden
- removed
- appealed

For MVP, new public contributions should enter `pending_review` until an authorized moderator approves them. Public comments may be held for review based on risk signals or account trust; choose a conservative, explainable approach and do not rely solely on automated decisions.

### Enforcement actions
- No action / close report
- Request author edit
- Add content warning
- Limit reach / remove from feed pending review
- Hide/remove content
- Lock discussion
- Temporary posting restriction
- Account suspension (authorized senior moderator only)
- Escalate urgent threat / legal process according to documented procedure

Provide a reason and internal audit record for every action. Notify the author with a plain-language reason and appeal route unless doing so would create a safety/legal risk. Appeals must be reviewed by a different authorized person where staffing allows.

### Admin/moderator access
- Use Supabase Auth and server-side authorization.
- Moderator status must be assigned out of band in trusted `app_metadata` or a server-managed role table with strict access controls; never allow a user to self-assign roles.
- Distinguish moderator, senior moderator and administrator capabilities.
- Require MFA for privileged accounts where supported.
- Log moderation decisions and privileged actions without copying unnecessary sensitive content into logs.
- No public moderator notes or reporter identities.

### AI assistance
AI may help identify likely spam, surface potential policy issues, suggest topic tags or provide translation. It must:
- Be assistive, not the final authority for high-impact moderation.
- Never silently rewrite user content or alter the meaning of a testimony.
- Preserve original language and original submitted text.
- Mark generated translations/transcripts as machine-assisted and allow correction.
- Avoid inferring sensitive attributes, mental health diagnoses, political/religious identity or credibility from writing/voice.
- Provide human review and an appeal path for content restriction.
- Log model/version and moderation rationale category, not hidden chain-of-thought.
- Fail safely: if AI moderation is unavailable, route content to human review rather than auto-publishing.

## 10. Privacy, consent and lifecycle

### Privacy by default
- Private by default.
- Purpose limitation: personal archive content is not automatically feed content or research material.
- Separate permissions at contribution level.
- No public access to private account tables or storage buckets.
- Use signed URLs for private media with short expiry.
- Public media uses sanitized derivatives and a public bucket only after publication approval.
- Enforce authorization server-side and in Supabase RLS; hiding UI controls is not security.
- Never rely on client-provided `user_id`, `is_public`, `moderator` or status fields without server authorization.
- Minimize metadata and retention. Document deletion/backup retention honestly.
- Do not place private content in analytics, error logs, search indexes, AI prompts or third-party services unless explicitly necessary, disclosed and authorized.
- No ad targeting or sale of contribution data.

### Visibility transitions
- Private -> Public: fresh confirmation, permission record, moderation queue.
- Public -> Private: immediately remove from public queries, feeds, cache and search index; retain only what policy/legal obligations require.
- Public -> Deleted: tombstone/soft delete then purge according to documented retention schedule; revoke media access and remove from public caches/search.
- Edit public content: maintain version history privately for moderation/audit; edited version may re-enter review depending on edit sensitivity.
- Research consent withdrawal: stop future use; record withdrawal; do not claim it can erase already-published aggregate outputs unless technically and legally true.

### Data retention
Define a retention matrix before launch for drafts, published content, deleted content, reports, moderation audit, media originals, derivatives, transcripts and backups. Do not invent retention periods; obtain product/legal approval and document them before enabling public launch.

## 11. Suggested data model (adapt to existing schema; do not blindly duplicate)

Inspect current migrations, profiles, contribution/life-event tables and storage before designing. Reuse account identity and existing voice/story contribution infrastructure if safe. Keep this domain separate from Human Atlas life events; a perspective is not a birth/death event.

Possible tables:
- `perspectives`: id (UUID), owner_id, type, title, body, language, topic_ids, visibility, moderation_status, discussion_status, published_at, created_at, updated_at, deleted_at, content_warning, display_identity_mode, public_display_name_snapshot, version.
- `perspective_media`: id, perspective_id, owner_id, media_type, storage_path_private, storage_path_public_derivative, publication_state, transcript_text, transcript_state, metadata_stripped_at, created_at.
- `perspective_permissions`: id, perspective_id, owner_id, permission_type (preservation/publication/research/ai_processing), granted, notice_version, granted_at, withdrawn_at, purpose, scope.
- `perspective_comments`: id, perspective_id, author_id, parent_id, body, moderation_status, created_at, updated_at, deleted_at.
- `perspective_reports`: id, reporter_id, target_type, target_id, reason, details, status, created_at, resolved_at. Reporter identity restricted to moderation staff.
- `perspective_moderation_actions`: id, target_type, target_id, moderator_id, action, reason_code, private_notes, policy_version, created_at.
- `perspective_appeals`: id, target_type, target_id, appellant_id, reason, status, reviewer_id, created_at, resolved_at.
- `perspective_topics`: id, slug, label, description, active, sort_order.
- `perspective_topic_links`: perspective_id, topic_id.
- Optional later: `perspective_bookmarks` private to user; `perspective_versions` with carefully limited access.

All names are proposals, not instructions to create duplicates. Normalize/denormalize only after inspecting existing schema and querying patterns. Use FK constraints, indexes, check constraints, timestamps and audit strategy.

### RLS/security model
- Owner can select/insert/update/delete their own private contributions, subject to immutable owner_id and lifecycle rules.
- Public/anon can select only published, public, approved content through a safe view or server route. No private fields.
- Authenticated users can read public content; comments visible only if their parent contribution is public and published.
- Only authorized moderators can read reports and private moderation notes.
- Only trusted server code can set moderation status, publication timestamps, reviewer IDs or privileged roles.
- Users cannot grant themselves publication approval or research permissions through arbitrary API writes.
- Storage policies must enforce owner-only access to private originals. Public derivatives are accessible only after moderation approval and explicit media-publication consent.
- Do not expose raw table rows if they include owner IDs or permission records. Use a public projection/view with only safe columns.
- Service-role key must never reach browser code.

## 12. API and application architecture

Use the existing Next.js app, Supabase client conventions, Edge Functions and validation library. Inspect before choosing route boundaries.

Suggested application operations:
- create contribution draft
- update own draft/private contribution
- request publication
- change visibility to private / unpublish
- delete contribution
- list my contributions with filters
- fetch public feed (approved public only)
- fetch public detail
- create/edit/delete comment
- report contribution/comment
- list moderator queue
- approve/request edits/restrict/remove/lock
- submit appeal
- manage topic taxonomy (admin)

Every mutation must:
- Validate schema server-side.
- Derive owner identity from authenticated session, not request body.
- Apply authorization and rate limits.
- Use transactions/RPC where multiple permission/state writes must be atomic.
- Return safe errors without leaking existence of private content.
- Be idempotent where retry is possible.
- Record audit events for publication, unpublication, consent changes and moderation.

## 13. Feed and ranking principles

- Default ordering: newest approved public contributions.
- Curated content is manually selected and visibly labeled.
- “Active discussion” is an explicit sort with documented criteria and anti-gaming limits.
- Do not build a black-box engagement ranking.
- Do not reward controversial content, emotional intensity or high posting frequency.
- Add topic/language filters and accessible pagination.
- If feed personalization is ever proposed, require a separate product and privacy review with user controls and a chronological option.

## 14. Internationalization and accessibility

- Preserve original language. Do not require English.
- Store language code when known; allow author to correct it.
- Translation is optional and clearly labeled. Original text remains one click away.
- Design mobile-first and low-bandwidth friendly.
- Support keyboard navigation, screen readers, visible focus, contrast, reduced motion and captions/transcripts for audio/video.
- Avoid autoplay.
- Allow drafts to save reliably and communicate upload/transcription progress.
- Respect time zones and avoid unnecessary exact timestamps.

## 15. Account and public user journeys

### Journey A: private reflection
1. User signs in.
2. Opens My Contributions -> Create.
3. Chooses Reflection, records voice or writes.
4. Visibility is preselected as Only me.
5. Saves draft or private contribution.
6. It appears only in their account.
7. They can edit, export, delete or later choose to publish.

### Journey B: public perspective
1. User creates contribution in their account.
2. Selects Public on Human Perspectives.
3. Reviews display name and publication summary.
4. Explicitly confirms publication.
5. Contribution enters pending review.
6. Moderator approves or requests edits.
7. Once approved, it appears in public feed and public detail page.
8. Author can unpublish, edit, close discussion or delete it.

### Journey C: public question and discussion
1. User creates a Question.
2. Selects public and confirms.
3. Moderator approves.
4. Authenticated members respond.
5. Author can mark discussion concluded or close it.
6. Public record remains readable until unpublished/deleted or moderated.

### Journey D: proposal development
1. User submits structured Proposal.
2. It is labeled contributor-submitted, not ZAKYRON-endorsed.
3. Discussion surfaces assumptions, evidence, risks and alternative approaches.
4. Author may update status from exploring to discussing/researching/testing/concluded.
5. Any claim of real-world testing requires evidence/description; do not infer outcomes.
6. ZAKYRON may later curate research or follow-up but must clearly distinguish editorial review from endorsement.

### Journey E: reporting and appeal
1. Member reports a post/comment with a reason.
2. Report is private.
3. Authorized moderator triages and records action.
4. Author and reporter receive appropriate status notices without exposing reporter identity.
5. Author can appeal a restriction/removal.
6. Different moderator reviews appeal where staffing permits.

## 16. Admin operations and launch readiness

Before public launch:
- Community guidelines and terms reviewed and published.
- Privacy notice updated to explain public contributions, audio/transcription, research permissions and moderation processing.
- Retention schedule approved.
- Moderator role and secure access provisioned.
- Moderator playbook and escalation process written.
- Reporting and appeals tested.
- Abuse/rate-limit controls tested.
- Content upload scanning and metadata stripping verified if media enabled.
- RLS and storage policies tested with owner, other user, anon, moderator and admin personas.
- Public search/indexing behavior verified.
- Data export, unpublish and deletion tested.
- Backup/restore and audit retention considered.
- Security review of public projections, storage, signed URLs and route handlers completed.
- Accessibility checks completed.
- Initial launch should be a limited/private beta with a small set of trusted participants. Do not open an unmoderated public feed.

If moderation staffing is not available, keep public submissions in a closed queue or launch a restricted read-only curated feed. Do not auto-publish user-generated content as a workaround.

## 17. Delivery phases

### Phase 0 — Discovery and schema mapping
- Inspect existing account, Human Experience, voice contribution, storage and moderation structures.
- Produce schema mapping and identify reusable components.
- Identify migration dependencies and privacy/security gaps.
- No destructive schema changes.

### Phase 1 — Private contribution foundation
- My Contributions account section.
- Composer for text and voice using existing recording infrastructure if safe.
- Draft/private persistence.
- Owner-only RLS and storage policies.
- Visibility and permission records.
- Export/delete/edit.
- No public feed until tests prove private isolation.

### Phase 2 — Public publication workflow
- Explicit public choice and confirmation.
- Pending-review workflow.
- Moderator queue and role protection.
- Safe public projection and detail pages.
- Publish/unpublish transitions and cache invalidation.
- Community guidelines and notice versions.

### Phase 3 — Human Perspectives feed and discussion
- Public feed, topic filters, search, pagination.
- Public detail and comments/replies.
- Report, block/mute if existing account safety infrastructure supports it.
- Rate limits and moderation states.
- No likes, DMs or algorithmic ranking in MVP.

### Phase 4 — Proposals and collective understanding
- Structured proposal lifecycle.
- Curated thematic collections.
- Related-perspective discovery using transparent tags and human curation.
- Optional AI-assisted topic classification/translation only with disclosures and human correction.
- No automated claims of consensus, truth or societal impact.

### Phase 5 — Research integration (separate governance approval)
- Research permission ledger and withdrawal workflow.
- Researcher access controls, approved protocols, de-identification and review.
- No automatic transfer of private or public feed content into research datasets.
- Any aggregate publication requires a separate privacy threshold and disclosure review.
- Keep this separate from Human Atlas birth/death aggregates.

## 18. Non-goals for MVP

- Direct messages.
- Follower graph.
- Likes/reaction counts.
- Trending / virality algorithm.
- Anonymous posting.
- Open user-created tags.
- Live audio rooms or livestreaming.
- Publicly searchable private archive.
- AI-generated replies posted as people.
- Public polls with demographic profiling.
- Automatic research extraction from feed posts.
- Claims that ZAKYRON has validated or endorsed user proposals.
- Any public Atlas markers derived from Human Perspectives posts.

## 19. Acceptance criteria

The MVP is not complete until:
1. Every contribution is owned by an authenticated account.
2. Visibility defaults to Only me.
3. Private content is inaccessible to other users and anonymous visitors through both UI and direct API/storage access.
4. Public publication requires a separate, explicit confirmation and is held for review.
5. Only approved public contributions appear in feed, detail, search and public API.
6. Public display identity does not expose email, legal name by default, user ID or private metadata.
7. Comments are authenticated, rate-limited, reportable and moderatable.
8. Unpublish immediately removes content from public surfaces and caches.
9. Research permission is separate, optional and off by default.
10. Audio originals, transcripts and public derivatives have distinct visibility controls.
11. Moderation decisions are role-protected, auditable and appealable.
12. Tests prove tenant isolation, RLS, storage privacy, publication transitions, feed filtering, moderation authorization and deletion.
13. No private content leaks into logs, search, analytics or AI services.
14. The UI is accessible, mobile-first and works with the current ZAKYRON design system.
15. The feature is not described as live until deployed and verified. A beta is not opened until operational moderation and privacy readiness are confirmed.

## 20. Open product decisions to resolve during discovery

Cursor should not invent answers. Document recommendations and request maintainer decision if needed:
- Whether existing voice contributions can safely become the shared contribution model or need a separate domain table.
- Whether public author identity supports pseudonyms from day one.
- Exact media formats, size limits and retention.
- Moderator staffing and escalation coverage.
- Applicable legal jurisdictions and age eligibility. Do not assume all users are adults or that children are eligible; obtain product/legal decision before launch.
- Exact retention periods and privacy notice wording.
- Whether public feed pages are indexable at launch or remain noindex during beta.
- Which existing notification/email infrastructure can send publication, moderation and appeal notices.

## 21. Design references and principles

Use safety-by-design, privacy-by-default and data minimization as engineering constraints, not just policy copy:
- UK Government, Principles of safer online platform design: https://www.gov.uk/guidance/principles-of-safer-online-platform-design
- Australian eSafety Commissioner, Safety by Design: https://www.esafety.gov.au/industry/safety-by-design
- UK ICO, Content moderation and data protection guidance: https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/online-safety-and-data-protection/content-moderation-and-data-protection/
- Chrome for Developers, Web Privacy Guidelines: https://developer.chrome.com/docs/modern-web-guidance/guides/privacy/privacy

These are design references, not a substitute for jurisdiction-specific legal advice or a formal compliance assessment.

---

## Product north star

A person should be able to preserve a thought or experience privately in their own ZAKYRON account, deliberately choose to share it with others, and participate in a respectful public exchange—without losing control over the original contribution or having it silently repurposed.

**ZAKYRON should preserve what people have lived, make room for what people think, and help humanity examine what could be better.**
