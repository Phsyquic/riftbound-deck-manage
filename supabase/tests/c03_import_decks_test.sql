begin;

create extension if not exists pgtap with schema extensions;
select plan(9);

select is(
  has_function_privilege('anon', 'public.import_decks(jsonb)', 'execute'),
  false,
  'anon cannot execute import_decks'
);
select ok(
  has_function_privilege('authenticated', 'public.import_decks(jsonb)', 'execute'),
  'authenticated can execute import_decks'
);

insert into auth.users (id, email)
values ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'c03-batch@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', true);

select lives_ok(
  $$select public.import_decks('[
    {
      "id":"batch-one","name":"Batch one","legend":"Legend","notes":"one\ntwo",
      "sourceText":"Legend\n1 Legend","createdAt":"2026-01-01T10:00:00Z",
      "updatedAt":"2026-01-02T10:00:00Z",
      "entries":[{"id":"one-entry","section":"legend","quantity":1,"name":"Legend","original":"1 Legend"}]
    },
    {
      "id":"batch-two","name":"Batch two","legend":"","notes":"","sourceText":"Main Deck\n2 Card",
      "createdAt":"2026-01-03T10:00:00Z","updatedAt":"2026-01-04T10:00:00Z",
      "entries":[{"id":"two-entry","section":"main","quantity":2,"name":"Card","cardId":"card-2","original":"2 Card"}]
    }
  ]'::jsonb)$$,
  'authenticated owner imports a complete batch'
);
select is((select count(*) from public.decks), 2::bigint, 'both batch decks are committed');
select results_eq(
  $$select deck_id, id, position, card_id from public.deck_entries order by deck_id$$,
  $$values
    ('batch-one'::text, 'one-entry'::text, 0, null::text),
    ('batch-two'::text, 'two-entry'::text, 0, 'card-2'::text)$$,
  'batch entries and optional card references are preserved'
);

select throws_ok(
  $$select public.import_decks('[
    {
      "id":"batch-before-invalid","name":"Must roll back","legend":"","notes":"","sourceText":"",
      "createdAt":"2026-01-01T10:00:00Z","updatedAt":"2026-01-05T10:00:00Z","entries":[]
    },
    {
      "id":"batch-invalid","name":"Invalid","legend":"","notes":"","sourceText":"",
      "createdAt":"2026-01-01T10:00:00Z","updatedAt":"2026-01-05T10:00:00Z",
      "entries":[{"id":"bad","section":"main","quantity":0,"name":"Bad","original":"0 Bad"}]
    }
  ]'::jsonb)$$,
  '23514',
  null,
  'an invalid intermediate deck rejects the complete batch'
);
select is(
  (select name from public.decks where id = 'batch-one'),
  'Batch one'::text,
  'failed batch leaves an existing deck unchanged'
);
select is(
  (select count(*) from public.decks where id in ('batch-before-invalid', 'batch-invalid')),
  0::bigint,
  'failed batch leaves no partial deck'
);

select set_config('request.jwt.claim.sub', '', true);
select throws_ok(
  $$select public.import_decks('[]'::jsonb)$$,
  '42501',
  'Authentication required',
  'import_decks rejects an authenticated role without an identity'
);

select * from finish();
rollback;
