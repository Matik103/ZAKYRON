# ZAKYRON — agent execution instructions

The founder confirms that the local development environment and remote Supabase database are already connected. Treat this as an active implementation environment.

- Read `docs/architecture/CURSOR-HANDOFF.md` before archive work.
- For the Human Atlas visual repair and connected Supabase completion, execute `docs/architecture/CURSOR-ATLAS-SUPABASE-HANDOFF.md` end-to-end.
- Execute the milestone in code. Do not return only plans, checklists, mockups, or another handoff.
- Inspect the linked Supabase project and remote migration history before database writes. Verify project identity and backup before applying reviewed migrations.
- Build and test real authenticated user journeys, server-side authorization, and database RLS. UI-only access control is insufficient.
- Preserve existing work; never reset or force-push.
- Run lint, tests, typecheck, and production build. Fix failures and rerun.
- Push completed, tested changes and provide exact commit/test/deployment evidence.
- Do not invent people, statistics, verification outcomes, or successful deployment claims.
- Do not enable public identity search, public personal records, unrestricted family access, or archive uploads without the complete security controls.
- If a tool or credential truly blocks a step, capture the exact error, continue all independent implementation, and report the narrow blocker. Do not ask the founder to reconnect an environment that is already configured.
