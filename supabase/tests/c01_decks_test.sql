begin;

create extension if not exists pgtap with schema extensions;
select plan(26);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.decks'::regclass),
  'RLS is enabled on decks'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.deck_entries'::regclass),
  'RLS is enabled on deck_entries'
);
select is(
  has_table_privilege('anon', 'public.decks', 'select'), false,
  'anon has no deck table access'
);
select is(
  has_table_privilege('anon', 'public.deck_entries', 'select'), false,
  'anon has no entry table access'
);
select is(
  has_function_privilege(
    'anon',
    'public.save_deck(text,text,text,text,text,timestamptz,timestamptz,jsonb)',
    'execute'
  ),
  false,
  'anon cannot execute save_deck'
);
select ok(
  has_function_privilege(
    'authenticated',
    'public.save_deck(text,text,text,text,text,timestamptz,timestamptz,jsonb)',
    'execute'
  ),
  'authenticated can execute save_deck'
);

insert into auth.users (id, email)
values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'test-a@example.invalid'),
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'test-b@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', true);

select lives_ok(
  $$select public.save_deck(
    'legacy/text-id', 'Deck A', 'Legend A', E'notes\nkept', E'raw\ntext',
    '2025-01-01T10:00:00Z', '2025-01-02T11:00:00Z',
    '[
      {"id":"entry-shared","section":"main","quantity":3,"name":"Resolved","cardId":"card-1","original":"3 Resolved"},
      {"id":"entry-unresolved","section":"sideboard","quantity":2,"name":"Pending","original":"2x\nPending"},
      {"id":"entry-literal-escape","section":"sideboard","quantity":1,"name":"Literal escape","original":"Literal\\nsequence"}
    ]'::jsonb
  )$$,
  'owner A can atomically save a complete deck'
);
select is((select count(*) from public.decks), 1::bigint, 'owner A sees own deck');
select is((select count(*) from public.deck_entries), 3::bigint, 'all entries are saved');
select results_eq(
  $$select id, section, quantity, name, card_id, original
    from public.deck_entries order by position$$,
  $$values
    ('entry-shared'::text, 'main'::text, 3, 'Resolved'::text, 'card-1'::text, '3 Resolved'::text),
    ('entry-unresolved'::text, 'sideboard'::text, 2, 'Pending'::text, null::text, E'2x\nPending'::text),
    ('entry-literal-escape'::text, 'sideboard'::text, 1, 'Literal escape'::text, null::text, E'Literal\\nsequence'::text)$$,
  'entry fields and array order are preserved'
);
select results_eq(
  $$select id, name, legend, notes, source_text, created_at, updated_at from public.decks$$,
  $$values (
    'legacy/text-id'::text, 'Deck A'::text, 'Legend A'::text, E'notes\nkept'::text,
    E'raw\ntext'::text, '2025-01-01T10:00:00Z'::timestamptz,
    '2025-01-02T11:00:00Z'::timestamptz
  )$$,
  'all Deck metadata is preserved'
);
select is(
  (select card_id from public.deck_entries where id = 'entry-unresolved'),
  null::text,
  'absent cardId is preserved as null'
);
select is(
  (select original from public.deck_entries where id = 'entry-unresolved'),
  E'2x\nPending',
  'multiline original text is preserved'
);
select is(
  (select original from public.deck_entries where id = 'entry-literal-escape'),
  E'Literal\\nsequence',
  'literal backslash-n text is preserved distinctly'
);

select set_config('request.jwt.claim.sub', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', true);
select is((select count(*) from public.decks), 0::bigint, 'owner B cannot read owner A deck');
select is((select count(*) from public.deck_entries), 0::bigint, 'owner B cannot read owner A entries');
select throws_ok(
  $$insert into public.decks (
      owner_id, id, name, legend, notes, source_text, created_at, updated_at
    ) values (
      'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'forged', 'Forged', '', '', '', now(), now()
    )$$,
  '42501',
  null,
  'owner B cannot create a deck for owner A'
);
select lives_ok(
  $$select public.save_deck(
    'deck-b', 'Original B', '', '', '', now(), now(),
    '[{"id":"b-entry","section":"runes","quantity":1,"name":"Rune","original":"1 Rune"}]'::jsonb
  )$$,
  'owner B can save an own deck'
);
select throws_ok(
  $$update public.decks
    set owner_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    where id = 'deck-b'$$,
  '42501',
  null,
  'an owner cannot be changed fraudulently'
);
select throws_ok(
  $$select public.save_deck(
    'deck-b', 'Partial update', '', '', '', now(), now(),
    '[
      {"id":"valid-first","section":"main","quantity":1,"name":"Valid","original":"1 Valid"},
      {"id":"invalid-second","section":"main","quantity":0,"name":"Invalid","original":"0 Invalid"}
    ]'::jsonb
  )$$,
  '23514',
  null,
  'an invalid entry rejects the complete save'
);
select is(
  (select name from public.decks where id = 'deck-b'),
  'Original B',
  'failed complete save rolls back parent changes'
);
select results_eq(
  $$select id from public.deck_entries where deck_id = 'deck-b' order by position$$,
  $$values ('b-entry'::text)$$,
  'failed complete save rolls back entry replacement'
);
select throws_ok(
  $$insert into public.deck_entries (
      owner_id, deck_id, id, position, section, quantity, name, original
    ) values (
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'deck-b', 'bad-section', 1,
      'unknown', 1, 'Bad', 'Bad'
    )$$,
  '23514',
  null,
  'unknown sections are rejected'
);
select throws_ok(
  $$insert into public.deck_entries (
      owner_id, deck_id, id, position, section, quantity, name, original
    ) values (
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'deck-b', 'duplicate-position', 0,
      'main', 1, 'Duplicate', '1 Duplicate'
    )$$,
  '23505',
  null,
  'entry positions are unique inside a deck'
);
select lives_ok(
  $$delete from public.decks where id = 'deck-b'$$,
  'owner can delete own deck'
);

reset role;
select is(
  (
    select count(*)
    from public.deck_entries
    where owner_id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' and deck_id = 'deck-b'
  ),
  0::bigint,
  'deleting a deck cascades to its entries'
);

select * from finish();
rollback;
