-- Synthetic local-development data only. Do not use this file for personal data.
insert into auth.users (id, email)
values
  ('10000000-0000-4000-8000-000000000001', 'c01-owner-a@example.invalid'),
  ('20000000-0000-4000-8000-000000000002', 'c01-owner-b@example.invalid')
on conflict (id) do nothing;

insert into public.decks (
  owner_id, id, name, legend, notes, source_text, created_at, updated_at
)
values (
  '10000000-0000-4000-8000-000000000001',
  'synthetic-deck-legacy-id',
  'Mazo sintético C01',
  'Synthetic Legend',
  'Sin datos personales',
  E'Legend\n1 Synthetic Legend\n\nMain Deck\n3 Synthetic Card',
  '2026-01-01T10:00:00Z',
  '2026-01-02T11:30:00Z'
)
on conflict (owner_id, id) do nothing;

insert into public.deck_entries (
  owner_id, deck_id, id, position, section, quantity, name, card_id, original
)
values
  (
    '10000000-0000-4000-8000-000000000001', 'synthetic-deck-legacy-id',
    'synthetic-entry-legend', 0, 'legend', 1, 'Synthetic Legend',
    'catalog-legend-id', '1 Synthetic Legend'
  ),
  (
    '10000000-0000-4000-8000-000000000001', 'synthetic-deck-legacy-id',
    'synthetic-entry-unresolved', 1, 'main', 3, 'Synthetic Card',
    null, E'3x\nSynthetic Card'
  )
on conflict (owner_id, deck_id, id) do nothing;
