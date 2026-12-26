-- Consent history must record the actual decision time. now() is the
-- transaction start, so two decisions in one transaction would otherwise share
-- a timestamp and make "latest consent" depend on random UUID order.
alter table public.consent_grants
  alter column decided_at set default clock_timestamp();
