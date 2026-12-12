# ZAKYRON web

The public ZAKYRON website is the institutional front door for the Human Atlas, Human Archive, research mission, governance principles, and public correspondence.

The site is live as a public platform. Individual archive, researcher, verification, and data-analysis capabilities are introduced only when their supporting systems, permissions, and safeguards are ready. Public pages must never imply that an unavailable capability is already operational.

## Local development

From the repository root:

```bash
npm install --prefix apps/web
npm run dev --prefix apps/web
npm test --prefix apps/web
npm run lint --prefix apps/web
npm run build --prefix apps/web
```

## Contact service

The Contact page posts to `/api/contact`, which forwards to the Supabase Edge Function `contact-inquiry`. The function stores inquiries in the private `contact_inquiries` table. It does not send email or promise a response time.

See [database foundation and deployment](../../docs/architecture/DATABASE.md) before deploying migrations or Edge Functions.

## Content and data rules

- No fabricated people, population totals, mortality statistics, research findings, or random map markers.
- No buttons that imply an action succeeded when it was not performed.
- Clearly distinguish a live public website from archive, verification, or research capabilities that have not been enabled.
- Do not collect real health, identity, or archive data until the relevant legal, privacy, security, and governance gates are satisfied.
