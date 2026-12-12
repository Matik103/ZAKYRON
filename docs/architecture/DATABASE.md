# ZAKYRON database and application foundation

## Migration order

1. `20261212000100_zakyron_foundation.sql` — core identity, life history, evidence, archive metadata, consent, correction, research requests, contact inquiries, and private Storage bucket.
2. `20261212000200_foundation_hardening.sql` — profile provisioning and separation of user submissions from verification/review.
3. `20261212000300_audit_and_owner_write_controls.sql` — metadata-only audit events, insert-time verification protection, private owner writes, and bounded consent context.
4. `20261212000400_audit_delete_fix.sql` — corrects the audit trigger's handling of DELETE operations on human records.
5. `20261212000500_owner_record_boundaries.sql` — one record per owner, immutable record identity, honest date precision, and no self-granted generated likeness.
6. `20261212000600_authenticated_table_grants.sql` — signed-in table privileges for the private archive. Anonymous access and uploads stay revoked.
7. `20261212000700_contact_service_insert.sql` — lets the contact function store an inquiry. Anonymous and signed-in clients still have no access.
8. `20261212000800_account_profile_and_legal_acceptance.sql` — profile status and avatar fields, plus append-only account acceptance. Registration records terms and privacy only.

## Data domains

| Domain | Tables | Boundary |
|---|---|---|
| Identity and ownership | profiles, human_records | Owner-scoped; provisional records only at user creation |
| Life history | record_relationships, life_events | Owner-scoped; self-authored events remain self-confirmed and private |
| Evidence | evidence_items | Owner may submit evidence; review fields reserved for authorised workflow |
| Personal archive | archive_items, human-archive-private bucket | Metadata is private; object upload/download remains closed |
| Rights and accountability | consent_grants, correction_requests, record_audit_events | Consent is append-only; audit stores metadata only |
| Research governance | research_access_requests | Request intake only; no dataset access is granted |
| Public correspondence | contact_inquiries, contact_rate_limits | Service-role function only |

## Authentication and client architecture

- Supabase Auth is the identity provider. The web app uses `@supabase/ssr` with server-managed cookies for sign-up, confirmation, sign-in, sign-out, and password recovery. Session tokens are not stored in localStorage or sessionStorage.
- The browser receives only a publishable/anon key. Never expose the service-role key, database URL, signing secrets, or privileged Edge Function environment.
- Every write must be validated on the server and constrained again by PostgreSQL RLS. UI hiding is not authorisation.
- A newly created human record is provisional and living by default. Never accept browser input for owner_user_id, record_code, life_status, evidence_class, archived_at, reviewed_at, or review_outcome.
- Owner-authored life events are private and self-confirmed. The owner cannot self-assign institutional verification or historical-documentation classes.
- Consent decisions are separate, versioned, append-only events. No consent is implied by account creation or archive participation.
- Use `packages/types/src/database.ts` as the application contract.

## Explicitly unavailable

- Family invitations and family access
- Shared or public archive items
- Direct browser object-storage uploads/downloads
- Evidence review and verification administration
- Health data collection
- Researcher data exports or individual-record access
- Death verification
- Digital legacy and generated representations

These require separate reviewed workflows and are not activated by the existence of tables.

## Deployment

The GitHub connection can write repository files but does not apply migrations or deploy Supabase functions. Deployment must be performed from a trusted environment linked to the intended Supabase project.

1. Confirm the Supabase project ref matches the intended ZAKYRON production project.
2. Take and verify a backup; inspect the remote schema and migration history.
3. Run `supabase db push --dry-run` where supported, review the SQL, then `supabase db push`.
4. Deploy `contact-inquiry` and configure its exact-origin and HMAC secrets.
5. Verify Auth email confirmation and redirect allow-list configuration.
6. Run owner-vs-other-user RLS tests and attempt prohibited self-verification writes.
7. Do not invite real archive contributions until security and governance release gates are met.

## Contact function

Set Edge Function secrets:
- `CONTACT_ALLOWED_ORIGINS`: comma-separated exact HTTPS website origins; never wildcard.
- `CONTACT_RATE_LIMIT_SECRET`: long random HMAC secret, never committed.
- Supabase-managed `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

The contact function stores inquiries. It does not send email or promise a response SLA. A secured operator workflow is still required.

## Test expectations

- Anonymous users cannot read personal or research tables.
- User A cannot read, update, or delete User B's records, events, evidence, archive metadata, consent, or corrections.
- Authenticated users cannot insert a verified, deceased, or archived record.
- Owners cannot promote their events or evidence to institutionally verified.
- Owners cannot create shared archive metadata before the sharing workflow exists.
- Consent history cannot be edited or deleted by the owner.
- Audit events contain identifiers and action metadata only, never changed payloads.
- Storage remains private and inaccessible through client policies until a reviewed signed-upload flow exists.
