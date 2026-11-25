-- C04: bounded persisted payloads and bounded transactional RPC input.

alter table public.decks
  add constraint decks_id_size check (octet_length(id) <= 200),
  add constraint decks_name_size check (octet_length(name) <= 500),
  add constraint decks_legend_size check (octet_length(legend) <= 500),
  add constraint decks_notes_size check (octet_length(notes) <= 102400),
  add constraint decks_source_text_size check (octet_length(source_text) <= 1048576);

alter table public.deck_entries
  add constraint deck_entries_deck_id_size check (octet_length(deck_id) <= 200),
  add constraint deck_entries_id_size check (octet_length(id) <= 200),
  add constraint deck_entries_name_size check (octet_length(name) <= 500),
  add constraint deck_entries_card_id_size check (card_id is null or octet_length(card_id) <= 200),
  add constraint deck_entries_original_size check (octet_length(original) <= 102400),
  add constraint deck_entries_position_limit check (position < 500);

create or replace function public.save_deck(
  p_id text,
  p_name text,
  p_legend text,
  p_notes text,
  p_source_text text,
  p_created_at timestamptz,
  p_updated_at timestamptz,
  p_entries jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_owner_id uuid := auth.uid();
begin
  if v_owner_id is null then
    raise exception using errcode = '42501', message = 'Authentication required';
  end if;

  if jsonb_typeof(p_entries) is distinct from 'array'
     or jsonb_array_length(p_entries) > 500
     or octet_length(p_entries::text) > 25165824 then
    raise exception using errcode = '22023', message = 'Entries exceed the accepted limits';
  end if;

  insert into public.decks (
    owner_id, id, name, legend, notes, source_text, created_at, updated_at
  ) values (
    v_owner_id, p_id, p_name, p_legend, p_notes, p_source_text, p_created_at, p_updated_at
  )
  on conflict (owner_id, id) do update set
    name = excluded.name,
    legend = excluded.legend,
    notes = excluded.notes,
    source_text = excluded.source_text,
    created_at = excluded.created_at,
    updated_at = excluded.updated_at;

  delete from public.deck_entries
  where owner_id = v_owner_id and deck_id = p_id;

  insert into public.deck_entries (
    owner_id, deck_id, id, position, section, quantity, name, card_id, original
  )
  select
    v_owner_id,
    p_id,
    entry.value ->> 'id',
    (entry.ordinality - 1)::integer,
    entry.value ->> 'section',
    (entry.value ->> 'quantity')::integer,
    entry.value ->> 'name',
    case when entry.value ? 'cardId' then entry.value ->> 'cardId' else null end,
    entry.value ->> 'original'
  from jsonb_array_elements(p_entries) with ordinality as entry(value, ordinality);
end;
$function$;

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

revoke all on function public.save_deck(text, text, text, text, text, timestamptz, timestamptz, jsonb)
  from public, anon;
grant execute on function public.save_deck(text, text, text, text, text, timestamptz, timestamptz, jsonb)
  to authenticated;
revoke all on function public.import_decks(jsonb) from public, anon;
grant execute on function public.import_decks(jsonb) to authenticated;
