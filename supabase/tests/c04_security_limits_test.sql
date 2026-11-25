begin;

create extension if not exists pgtap with schema extensions;
select plan(9);

select ok(
  (select array_to_string(proconfig, ',') = 'search_path=""' from pg_proc where oid =
    'public.save_deck(text,text,text,text,text,timestamptz,timestamptz,jsonb)'::regprocedure),
  'save_deck fixes an empty search_path'
);
select ok(
  (select array_to_string(proconfig, ',') = 'search_path=""' from pg_proc where oid =
    'public.import_decks(jsonb)'::regprocedure),
  'import_decks fixes an empty search_path'
);
select is(
  has_function_privilege('anon', 'public.save_deck(text,text,text,text,text,timestamptz,timestamptz,jsonb)', 'execute'),
  false,
  'save_deck remains unavailable to anon'
);
select is(
  has_function_privilege('anon', 'public.import_decks(jsonb)', 'execute'),
  false,
  'import_decks remains unavailable to anon'
);

insert into auth.users (id, email)
values ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'c04-limits@example.invalid');
set local role authenticated;
select set_config('request.jwt.claim.sub', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', true);

select lives_ok(
  $$select public.save_deck('bounded', 'Bounded', '', '', '', now(), now(), '[]'::jsonb)$$,
  'a bounded deck remains valid'
);
select throws_ok(
  $$select public.save_deck('oversized-name', repeat('x', 501), '', '', '', now(), now(), '[]'::jsonb)$$,
  '23514', null,
  'save_deck rejects oversized metadata'
);
select throws_ok(
  $$select public.save_deck(
    'bounded', 'Must roll back', '', '', '', now(), now(),
    (select jsonb_agg(jsonb_build_object(
      'id', 'entry-' || value, 'section', 'main', 'quantity', 1,
      'name', 'Card', 'original', '1 Card'
    )) from generate_series(1, 501) value)
  )$$,
  '22023', 'Entries exceed the accepted limits',
  'save_deck rejects excessive entry counts before persistence'
);
select is(
  (select name from public.decks where id = 'bounded'),
  'Bounded'::text,
  'an oversized save rolls back the parent update'
);
select throws_ok(
  $$select public.import_decks(
    (select jsonb_agg(jsonb_build_object(
      'id', 'deck-' || value, 'name', 'Deck', 'legend', '', 'notes', '',
      'sourceText', '', 'createdAt', now(), 'updatedAt', now(), 'entries', '[]'::jsonb
    )) from generate_series(1, 1001) value)
  )$$,
  '22023', 'Decks exceed the accepted limits',
  'import_decks rejects excessive batch counts atomically'
);

select * from finish();
rollback;
