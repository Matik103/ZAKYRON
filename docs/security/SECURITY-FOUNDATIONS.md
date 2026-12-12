# Security Foundations

**Status:** Baseline requirements, not a certification or guarantee.

## Threat priorities
Account takeover, compromised devices, abusive family or institutional access, malicious insiders, insecure integrations, exposed backups, misconfigured storage, re-identification, coercive access requests, and future changes in political or commercial power.

## Baseline requirements
- Threat model before collecting real personal or health information.
- Strong authentication and secure recovery.
- Server-side authorization for every privileged operation.
- PostgreSQL RLS with positive and negative tenant-boundary tests.
- Least privilege for users, staff, service roles, vendors, and agents.
- Secrets only in approved secret managers; never in source control.
- Encryption in transit and at rest; assess field-level/envelope encryption and key separation for high-risk data.
- Key access, rotation, recovery, and revocation procedures.
- Audit sensitive reads, writes, exports, permission changes, and administration without copying payloads into logs.
- Rate limits, abuse controls, safe upload processing, dependency scanning, and code review.
- Protected backups and tested restoration.
- Incident response, escalation, evidence preservation, and legally appropriate notification.
- Independent security review before sensitive-data production launch.

## Required test families
Cross-user and cross-tenant access; RLS; authentication and recovery; file access; export and deletion lifecycle; dependency and secret scanning; backup restore; abuse and rate limits.

## Data rule
No real personal, health, identity, or biometric data in development fixtures, test data, screenshots, analytics, or issue reports.

## Release gate
Do not collect real sensitive data until threat modelling, data-flow mapping, access-control verification, incident response, retention/deletion design, backup/restore testing, and risk-appropriate independent review are complete.
