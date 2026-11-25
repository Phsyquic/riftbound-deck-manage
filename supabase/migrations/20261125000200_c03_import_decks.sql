-- C03: import a complete collection batch in one PostgreSQL transaction.

create function public.import_decks(p_decks jsonb)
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
     or jsonb_array_length(p_decks) > 10000 then
    raise exception using errcode = '22023', message = 'Decks must be an array of at most 10000 items';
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

comment on function public.import_decks(jsonb) is
  'Atomically imports a validated batch for auth.uid() by composing save_deck.';

revoke all on function public.import_decks(jsonb) from public, anon;
grant execute on function public.import_decks(jsonb) to authenticated;
