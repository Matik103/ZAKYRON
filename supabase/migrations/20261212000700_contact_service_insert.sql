-- The contact function saves inquiries with the service role. Table creation did not
-- grant that role insert, so a valid message could not be stored.

grant insert on public.contact_inquiries to service_role;
