-- C05: a collection transfer may only add new identifiers. Existing remote
-- decks are never overwritten, including when a stale preview races a write.

create or replace function public.import_decks(p_decks jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_owner_id uuid := auth.uid();
  v_deck jsonb;
begin
  if v_owner_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  if jsonb_typeof(p_decks) is distinct from 'array'
     or jsonb_array_length(p_decks) > 1000
     or octet_length(p_decks::text) > 26214400 then
    raise exception using errcode = '22023', message = 'Decks exceed the accepted limits';
  end if;

  if (select count(*) from jsonb_array_elements(p_decks)) is distinct from
     (select count(distinct item.value ->> 'id') from jsonb_array_elements(p_decks) item(value)) then
    raise exception using errcode = '23505', message = 'Duplicate deck identifiers in import';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_decks) item(value)
    join public.decks deck
      on deck.owner_id = v_owner_id
     and deck.id = item.value ->> 'id'
  ) then
    raise exception using errcode = '23505', message = 'A remote deck identifier already exists';
  end if;

  for v_deck in
    select item.value from jsonb_array_elements(p_decks) as item(value)
  loop
    perform public.save_deck(
      v_deck ->> 'id',
      v_deck ->> 'name',
      v_deck ->> 'legend',
      v_deck ->> 'notes',
      v_deck ->> 'sourceText',
      (v_deck ->> 'createdAt')::timestamptz,
      (v_deck ->> 'updatedAt')::timestamptz,
      v_deck -> 'entries'
    );
  end loop;
end;
$function$;

revoke all on function public.import_decks(jsonb) from public, anon;
grant execute on function public.import_decks(jsonb) to authenticated;

