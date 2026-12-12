# ZAKYRON database foundation

## Migration order

1. `20261212000100_zakyron_foundation.sql` creates the initial protected schema.
2. `20261212000200_foundation_hardening.sql` adds profile provisioning and protects evidence/review fields.

## Core domains

- **Identity and ownership:** `profiles`, `human_records`
- **Life history:** `record_relationships`, `life_events`, `evidence_items`
- **Personal archive:** `archive_items` and the private `human-archive-private` Storage bucket
- **Rights and accountability:** `consent_grants`, `correction_requests`
- **Research governance:** `research_access_requests`
- **Public correspondence:** `contact_inquiries`, `contact_rate_limits`

## Security boundaries

- RLS is enabled on every table.
- Anonymous users receive no direct access to private archive, identity, health, research, evidence, contact, or rate-limit tables.
- Authenticated users can access only records they own. There is no family-member access policy yet.
- Account owners cannot self-verify identity, evidence, or death status. Review fields are reserved for an authorised server-side workflow.
- Contact submissions are accepted only by the Edge Function, which uses the service-role key server-side. The key is never returned to the browser.
- The archive Storage bucket is private and has no client access policies yet. Upload/download access remains closed until signed access and malware/content validation are implemented.
- The schema is a foundation, not authorisation to collect sensitive personal or health data. Legal basis, jurisdiction, retention, threat model, incident response, and independent review remain launch gates for those data categories.

## Contact function configuration

Deploy `contact-inquiry` and configure these Supabase Edge Function secrets:

- `CONTACT_ALLOWED_ORIGINS`: comma-separated exact HTTPS origins for the live website, e.g. `https://example.org,https://www.example.org`. Replace with the actual canonical domains; do not use a wildcard.
- `CONTACT_RATE_LIMIT_SECRET`: a long random secret used to HMAC-hash network identifiers before rate limiting. Never commit it.
- Supabase-provided `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are used server-side.

The contact function stores name, email, optional organisation, inquiry category, and message. It does not send email or promise a response SLA. An authorised operator must review inquiries in a secured administrative workflow; no public inbox or admin UI is included in this milestone.

## Apply and verify

From a trusted development environment with the Supabase CLI linked to the intended project:

```bash
supabase db push
supabase functions deploy contact-inquiry --no-verify-jwt
```

Before applying to production, review the migration against the actual remote schema and take a verified backup. Then configure the exact origin and HMAC secrets, deploy the function, and submit a real test inquiry. Do not claim the backend is live until the migration and function deployment are confirmed and tested.

## Deliberately not opened yet

- Family access and invitations
- Public profiles or searchable identities
- User-facing archive uploads and signed object downloads
- Staff/admin dashboards and evidence verification
- Health data collection
- Research data exports or researcher access
- Death verification
- Digital legacy and generated representations

These require separate permission models, workflows, and reviews; the schema does not make them available by itself.
