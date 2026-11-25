-- C01: remote deck schema. IndexedDB remains the local source used by the app.

create table public.decks (
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (char_length(id) > 0),
  name text not null check (char_length(btrim(name)) > 0),
  legend text not null default '',
  notes text not null default '',
  source_text text not null default '',
  created_at timestamptz not null,
  updated_at timestamptz not null,
  primary key (owner_id, id)
);

comment on table public.decks is
  'User-owned Riftbound decks. Text identifiers preserve IDs from local backups.';
comment on column public.decks.legend is
  'Cached legend name from the current Deck model; retained for lossless import/export.';
comment on column public.decks.source_text is
  'Original complete decklist text, including lines not represented by resolved cards.';

create index decks_owner_updated_at_idx
  on public.decks (owner_id, updated_at desc);

create table public.deck_entries (
  owner_id uuid not null,
  deck_id text not null,
  id text not null check (char_length(id) > 0),
  position integer not null check (position >= 0),
  section text not null check (
    section in ('legend', 'champion', 'main', 'battlefields', 'runes', 'sideboard')
  ),
  quantity integer not null check (quantity between 1 and 999),
  name text not null check (char_length(btrim(name)) > 0),
  card_id text,
  original text not null default '',
  primary key (owner_id, deck_id, id),
  unique (owner_id, deck_id, position),
  foreign key (owner_id, deck_id)
    references public.decks (owner_id, id)
    on update cascade
    on delete cascade
);

comment on table public.deck_entries is
  'Ordered entries belonging to a deck; position preserves the Deck.entries array exactly.';
comment on column public.deck_entries.card_id is
  'Optional catalog card ID. Null maps to an absent DeckEntry.cardId.';
comment on column public.deck_entries.original is
  'Original imported line or lines retained for review and lossless backup.';

alter table public.decks enable row level security;
alter table public.deck_entries enable row level security;

-- Supabase projects can have permissive default grants. Start from an explicit baseline.
revoke all on table public.decks from public, anon, authenticated;
revoke all on table public.deck_entries from public, anon, authenticated;
grant select, insert, update, delete on table public.decks to authenticated;
grant select, insert, update, delete on table public.deck_entries to authenticated;

create policy "decks_select_own"
  on public.decks for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "decks_insert_own"
  on public.decks for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "decks_update_own"
  on public.decks for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "decks_delete_own"
  on public.decks for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "deck_entries_select_own"
  on public.deck_entries for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "deck_entries_insert_own"
  on public.deck_entries for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "deck_entries_update_own"
  on public.deck_entries for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "deck_entries_delete_own"
  on public.deck_entries for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- One RPC call replaces a complete Deck. PostgreSQL executes the function call as
-- one transaction, so a malformed entry cannot leave the parent or a partial list.
create function public.save_deck(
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
     or jsonb_array_length(p_entries) > 5000 then
    raise exception using errcode = '22023', message = 'Entries must be an array of at most 5000 items';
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

comment on function public.save_deck(text, text, text, text, text, timestamptz, timestamptz, jsonb) is
  'Atomically inserts or replaces one authenticated user owned Deck and its ordered entries.';

revoke all on function public.save_deck(text, text, text, text, text, timestamptz, timestamptz, jsonb)
  from public, anon;
grant execute on function public.save_deck(text, text, text, text, text, timestamptz, timestamptz, jsonb)
  to authenticated;
