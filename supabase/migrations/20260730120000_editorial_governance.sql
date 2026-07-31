-- Governança editorial para Caminhos e conteúdos.
--
-- Registros legados recebem deliberadamente estado "draft" e direitos
-- "unverified". A migration não presume autoria, licença, revisão humana ou
-- aprovação editorial. As flags legadas de publicação são preservadas para
-- auditoria, mas as policies abaixo só expõem itens aprovados pelo novo fluxo.

ALTER TABLE public.prayer_tracks
  ADD COLUMN IF NOT EXISTS author_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_reference text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS rights_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS rights_holder text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS license_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewer_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS editorial_status text NOT NULL DEFAULT 'draft';

ALTER TABLE public.content_items
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS author_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS source_reference text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS rights_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS rights_holder text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS license_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewer_name text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS editorial_status text NOT NULL DEFAULT 'draft';

UPDATE public.prayer_tracks
SET version = 1
WHERE version IS NULL OR version < 1;

UPDATE public.content_items
SET version = 1
WHERE version IS NULL OR version < 1;

ALTER TABLE public.prayer_tracks
  ALTER COLUMN version SET DEFAULT 1,
  ALTER COLUMN version SET NOT NULL;

ALTER TABLE public.content_items
  ALTER COLUMN version SET DEFAULT 1,
  ALTER COLUMN version SET NOT NULL;

ALTER TABLE public.prayer_tracks
  DROP CONSTRAINT IF EXISTS prayer_tracks_version_positive,
  DROP CONSTRAINT IF EXISTS prayer_tracks_editorial_status_check,
  DROP CONSTRAINT IF EXISTS prayer_tracks_rights_status_check,
  DROP CONSTRAINT IF EXISTS prayer_tracks_review_attribution_check,
  DROP CONSTRAINT IF EXISTS prayer_tracks_license_attribution_check;

ALTER TABLE public.prayer_tracks
  ADD CONSTRAINT prayer_tracks_version_positive
    CHECK (version >= 1),
  ADD CONSTRAINT prayer_tracks_editorial_status_check
    CHECK (editorial_status IN (
      'draft',
      'doctrinal_review',
      'text_review',
      'rights_review',
      'approved',
      'scheduled',
      'published',
      'archived'
    )),
  ADD CONSTRAINT prayer_tracks_rights_status_check
    CHECK (rights_status IN (
      'unverified',
      'original',
      'public_domain',
      'licensed',
      'permission_granted',
      'not_applicable'
    )),
  ADD CONSTRAINT prayer_tracks_review_attribution_check
    CHECK (reviewed_at IS NULL OR btrim(reviewer_name) <> ''),
  ADD CONSTRAINT prayer_tracks_license_attribution_check
    CHECK (rights_status <> 'licensed' OR btrim(license_name) <> '');

ALTER TABLE public.content_items
  DROP CONSTRAINT IF EXISTS content_items_version_positive,
  DROP CONSTRAINT IF EXISTS content_items_editorial_status_check,
  DROP CONSTRAINT IF EXISTS content_items_rights_status_check,
  DROP CONSTRAINT IF EXISTS content_items_review_attribution_check,
  DROP CONSTRAINT IF EXISTS content_items_license_attribution_check;

ALTER TABLE public.content_items
  ADD CONSTRAINT content_items_version_positive
    CHECK (version >= 1),
  ADD CONSTRAINT content_items_editorial_status_check
    CHECK (editorial_status IN (
      'draft',
      'doctrinal_review',
      'text_review',
      'rights_review',
      'approved',
      'scheduled',
      'published',
      'archived'
    )),
  ADD CONSTRAINT content_items_rights_status_check
    CHECK (rights_status IN (
      'unverified',
      'original',
      'public_domain',
      'licensed',
      'permission_granted',
      'not_applicable'
    )),
  ADD CONSTRAINT content_items_review_attribution_check
    CHECK (reviewed_at IS NULL OR btrim(reviewer_name) <> ''),
  ADD CONSTRAINT content_items_license_attribution_check
    CHECK (rights_status <> 'licensed' OR btrim(license_name) <> '');

CREATE INDEX IF NOT EXISTS prayer_tracks_editorial_status_idx
  ON public.prayer_tracks(editorial_status, published_at)
  WHERE archived_at IS NULL;

CREATE INDEX IF NOT EXISTS content_items_editorial_status_idx
  ON public.content_items(editorial_status, published_at)
  WHERE archived_at IS NULL;

-- Acesso de leitura: além das flags operacionais, exige aprovação editorial.
DROP POLICY IF EXISTS "content_read_allowed" ON public.content_items;
CREATE POLICY "content_read_allowed"
ON public.content_items
FOR SELECT
TO authenticated
USING (
  active = true
  AND editorial_status IN ('scheduled', 'published')
  AND published_at IS NOT NULL
  AND published_at <= now()
  AND archived_at IS NULL
  AND (
    is_premium = false
    OR public.has_premium_access(auth.uid())
  )
);

DROP POLICY IF EXISTS "tracks_read_allowed" ON public.prayer_tracks;
CREATE POLICY "tracks_read_allowed"
ON public.prayer_tracks
FOR SELECT
TO authenticated
USING (
  active = true
  AND editorial_status IN ('scheduled', 'published')
  AND published_at IS NOT NULL
  AND published_at <= now()
  AND archived_at IS NULL
  AND (
    is_premium = false
    OR public.has_premium_access(auth.uid())
  )
);

DROP POLICY IF EXISTS "track_days_read_allowed" ON public.prayer_track_days;
CREATE POLICY "track_days_read_allowed"
ON public.prayer_track_days
FOR SELECT
TO authenticated
USING (
  archived_at IS NULL
  AND EXISTS (
    SELECT 1
    FROM public.prayer_tracks track
    WHERE track.id = prayer_track_days.track_id
      AND track.active = true
      AND track.editorial_status IN ('scheduled', 'published')
      AND track.published_at IS NOT NULL
      AND track.published_at <= now()
      AND track.archived_at IS NULL
      AND (
        track.is_premium = false
        OR public.has_premium_access(auth.uid())
      )
  )
);

-- start_new_track usa SECURITY DEFINER. Este gatilho mantém a mesma barreira
-- editorial mesmo quando RLS é contornada pela função.
CREATE OR REPLACE FUNCTION public.ensure_track_is_editorially_published()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM public.prayer_tracks track
    WHERE track.id = NEW.track_id
      AND track.active = true
      AND track.editorial_status IN ('scheduled', 'published')
      AND track.published_at IS NOT NULL
      AND track.published_at <= now()
      AND track.archived_at IS NULL
  ) THEN
    RAISE EXCEPTION 'TRACK_NOT_AVAILABLE';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_track_progress_editorial_guard
  ON public.user_track_progress;
CREATE TRIGGER user_track_progress_editorial_guard
  BEFORE INSERT OR UPDATE OF track_id
  ON public.user_track_progress
  FOR EACH ROW
  EXECUTE PROCEDURE public.ensure_track_is_editorially_published();

REVOKE ALL ON FUNCTION public.ensure_track_is_editorially_published() FROM PUBLIC;

COMMENT ON COLUMN public.prayer_tracks.editorial_status IS
  'Estado explícito do fluxo editorial; draft é o padrão conservador.';
COMMENT ON COLUMN public.prayer_tracks.rights_status IS
  'Situação de direitos declarada por responsável humano; unverified por padrão.';
COMMENT ON COLUMN public.content_items.editorial_status IS
  'Estado explícito do fluxo editorial; draft é o padrão conservador.';
COMMENT ON COLUMN public.content_items.rights_status IS
  'Situação de direitos declarada por responsável humano; unverified por padrão.';
