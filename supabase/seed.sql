-- Seed executado somente por `supabase db reset`.
--
-- Este registro serve para testar o fluxo editorial no ambiente local. Ele não
-- contém texto devocional, não declara autoria/licença/revisão e nunca é
-- publicado automaticamente.
INSERT INTO public.prayer_tracks (
  id,
  title,
  description,
  theme,
  tags,
  active,
  is_premium,
  display_order,
  version,
  author_name,
  source_reference,
  rights_status,
  reviewer_name,
  reviewed_at,
  editorial_status,
  published_at,
  archived_at
)
VALUES (
  '00000000-0000-4000-8000-000000000001',
  '[LOCAL] Rascunho editorial',
  'Fixture local sem conteúdo devocional.',
  'fixture_local',
  ARRAY['fixture']::text[],
  false,
  false,
  9999,
  1,
  '',
  '',
  'unverified',
  '',
  NULL,
  'draft',
  NULL,
  NULL
)
ON CONFLICT (id) DO UPDATE
SET
  active = false,
  published_at = NULL,
  archived_at = NULL,
  editorial_status = 'draft',
  rights_status = 'unverified',
  rights_holder = '',
  license_name = '',
  author_name = '',
  source_reference = '',
  reviewer_name = '',
  reviewed_at = NULL,
  review_notes = '',
  version = 1,
  updated_at = now();
