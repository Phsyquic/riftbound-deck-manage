begin;

create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email)
values ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'c05-transfer@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', true);

select lives_ok(
  $$select public.save_deck('existing', 'Original', '', 'untouched', '', now(), now(), '[]'::jsonb)$$,
  'fixture deck is saved'
);

select throws_ok(
  $$select public.import_decks('[
    {"id":"new-before-collision","name":"New","legend":"","notes":"","sourceText":"","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z","entries":[]},
    {"id":"existing","name":"Overwrite attempt","legend":"","notes":"changed","sourceText":"","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z","entries":[]}
  ]'::jsonb)$$,
  '23505',
  'A remote deck identifier already exists',
  'a stale collision rejects the complete transfer'
);
select is((select name from public.decks where id = 'existing'), 'Original'::text,
  'the existing remote deck is never overwritten');
select is((select count(*) from public.decks where id = 'new-before-collision'), 0::bigint,
  'the collision rolls back all selected decks');

select throws_ok(
  $$select public.import_decks('[
    {"id":"repeated","name":"One","legend":"","notes":"","sourceText":"","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z","entries":[]},
    {"id":"repeated","name":"Two","legend":"","notes":"","sourceText":"","createdAt":"2026-01-01T00:00:00Z","updatedAt":"2026-01-01T00:00:00Z","entries":[]}
  ]'::jsonb)$$,
  '23505',
  'Duplicate deck identifiers in import',
  'duplicate identifiers inside one transfer are rejected atomically'
);

select * from finish();
rollback;

