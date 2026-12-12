-- Correct audit trigger handling for the human_records table, whose primary key
-- is id and which intentionally has no record_id column.
create or replace function public.write_record_audit_event()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  v_record_id uuid;
  v_entity_id uuid;
  v_action text;
begin
  if TG_OP = 'DELETE' then
    if TG_TABLE_NAME = 'human_records' then v_record_id := old.id;
    else v_record_id := old.record_id; end if;
    v_entity_id := old.id;
    v_action := 'deleted';
  elsif TG_OP = 'INSERT' then
    if TG_TABLE_NAME = 'human_records' then v_record_id := new.id;
    else v_record_id := new.record_id; end if;
    v_entity_id := new.id;
    v_action := 'created';
  else
    if TG_TABLE_NAME = 'human_records' then v_record_id := new.id;
    else v_record_id := new.record_id; end if;
    v_entity_id := new.id;
    v_action := 'updated';
  end if;

  insert into public.record_audit_events(record_id, actor_user_id, entity_type, entity_id, action, request_id)
  values (
    v_record_id, auth.uid(),
    case TG_TABLE_NAME
      when 'human_records' then 'human_record'
      when 'life_events' then 'life_event'
      when 'archive_items' then 'archive_item'
      when 'consent_grants' then 'consent'
    end,
    v_entity_id, v_action,
    nullif(current_setting('request.headers', true)::jsonb ->> 'x-request-id', '')
  );
  if TG_OP = 'DELETE' then return old; end if;
  return new;
end;
$$;
