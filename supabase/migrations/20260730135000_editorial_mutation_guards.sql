-- Barreiras transacionais para publicação e conteúdo já utilizado.
--
-- As checagens do serviço melhoram mensagens, mas estes gatilhos são a última
-- linha de defesa contra concorrência e escritas service-role fora de ordem.

CREATE OR REPLACE FUNCTION public.guard_prayer_track_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_open boolean;
  v_completed boolean;
  v_substantive_changed boolean;
  v_withdrawn boolean;
  v_publication_requested boolean;
  v_day_count integer;
  v_ready_day_count integer;
  v_invalid_media_count integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(OLD.id::text, 7301));

  SELECT EXISTS (
    SELECT 1
    FROM public.user_track_progress
    WHERE track_id = OLD.id
      AND status IN ('in_progress', 'paused')
  ) INTO v_open;

  SELECT EXISTS (
    SELECT 1
    FROM public.user_track_progress
    WHERE track_id = OLD.id
      AND status = 'completed'
  ) OR EXISTS (
    SELECT 1
    FROM public.user_track_history
    WHERE track_id = OLD.id
  ) INTO v_completed;

  v_substantive_changed :=
    OLD.title IS DISTINCT FROM NEW.title
    OR OLD.description IS DISTINCT FROM NEW.description
    OR OLD.theme IS DISTINCT FROM NEW.theme
    OR OLD.tags IS DISTINCT FROM NEW.tags
    OR OLD.cover_url IS DISTINCT FROM NEW.cover_url
    OR OLD.is_premium IS DISTINCT FROM NEW.is_premium
    OR OLD.display_order IS DISTINCT FROM NEW.display_order
    OR OLD.author_name IS DISTINCT FROM NEW.author_name
    OR OLD.source_reference IS DISTINCT FROM NEW.source_reference
    OR OLD.rights_status IS DISTINCT FROM NEW.rights_status
    OR OLD.rights_holder IS DISTINCT FROM NEW.rights_holder
    OR OLD.license_name IS DISTINCT FROM NEW.license_name
    OR OLD.reviewer_name IS DISTINCT FROM NEW.reviewer_name
    OR OLD.reviewed_at IS DISTINCT FROM NEW.reviewed_at
    OR OLD.review_notes IS DISTINCT FROM NEW.review_notes;

  v_withdrawn :=
    OLD.active = true
    AND NEW.active IS DISTINCT FROM true
    OR (
      OLD.published_at IS NOT NULL
      AND NEW.published_at IS NULL
    )
    OR (
      OLD.editorial_status IN ('scheduled', 'published')
      AND NEW.editorial_status NOT IN ('scheduled', 'published')
    );

  IF v_open AND v_withdrawn THEN
    RAISE EXCEPTION 'TRACK_IN_USE';
  END IF;

  IF (v_open OR v_completed) AND v_substantive_changed THEN
    RAISE EXCEPTION 'TRACK_VERSION_CONFLICT';
  END IF;

  IF OLD.editorial_status IN ('scheduled', 'published')
    AND v_substantive_changed
    AND NOT (
      NEW.version > OLD.version
      AND NEW.active = false
      AND NEW.published_at IS NULL
      AND NEW.editorial_status = 'draft'
      AND btrim(COALESCE(NEW.reviewer_name, '')) = ''
      AND NEW.reviewed_at IS NULL
    )
  THEN
    RAISE EXCEPTION 'EDITORIAL_VERSION_REQUIRED';
  END IF;

  v_publication_requested :=
    NEW.active = true
    AND NEW.editorial_status IN ('scheduled', 'published')
    AND NEW.published_at IS NOT NULL
    AND (
      OLD.active IS DISTINCT FROM true
      OR OLD.editorial_status NOT IN ('scheduled', 'published')
      OR OLD.published_at IS DISTINCT FROM NEW.published_at
    );

  IF v_publication_requested THEN
    -- Serializa publicação com edição/remoção das mídias referenciadas.
    PERFORM pg_advisory_xact_lock(
      hashtextextended(media.content_id::text, 7302)
    )
    FROM (
      SELECT DISTINCT content_id
      FROM (
        SELECT audio_content_id AS content_id
        FROM public.prayer_track_days
        WHERE track_id = OLD.id AND archived_at IS NULL
        UNION ALL
        SELECT video_content_id
        FROM public.prayer_track_days
        WHERE track_id = OLD.id AND archived_at IS NULL
        UNION ALL
        SELECT pdf_content_id
        FROM public.prayer_track_days
        WHERE track_id = OLD.id AND archived_at IS NULL
      ) referenced_content
      WHERE content_id IS NOT NULL
      ORDER BY content_id
    ) media;

    SELECT
      count(*),
      count(*) FILTER (
        WHERE btrim(COALESCE(day.title, '')) <> ''
          AND btrim(COALESCE(day.introduction, '')) <> ''
          AND btrim(COALESCE(day.reflection, '')) <> ''
          AND btrim(COALESCE(day.main_prayer, '')) <> ''
          AND btrim(COALESCE(day.spiritual_practice, '')) <> ''
          AND btrim(COALESCE(day.closing_message, '')) <> ''
      )
    INTO v_day_count, v_ready_day_count
    FROM public.prayer_track_days day
    WHERE day.track_id = OLD.id
      AND day.archived_at IS NULL;

    IF v_day_count <> 7 THEN
      RAISE EXCEPTION 'TRACK_INCOMPLETE';
    END IF;
    IF v_ready_day_count <> 7 THEN
      RAISE EXCEPTION 'TRACK_DAYS_NOT_READY';
    END IF;

    SELECT count(*)
    INTO v_invalid_media_count
    FROM (
      SELECT day.audio_content_id AS content_id, 'audio'::text AS expected_type
      FROM public.prayer_track_days day
      WHERE day.track_id = OLD.id
        AND day.archived_at IS NULL
        AND day.audio_content_id IS NOT NULL
      UNION ALL
      SELECT day.video_content_id, 'video'
      FROM public.prayer_track_days day
      WHERE day.track_id = OLD.id
        AND day.archived_at IS NULL
        AND day.video_content_id IS NOT NULL
      UNION ALL
      SELECT day.pdf_content_id, 'pdf'
      FROM public.prayer_track_days day
      WHERE day.track_id = OLD.id
        AND day.archived_at IS NULL
        AND day.pdf_content_id IS NOT NULL
    ) media_reference
    LEFT JOIN public.content_items content
      ON content.id = media_reference.content_id
    WHERE content.id IS NULL
      OR content.content_type <> media_reference.expected_type
      OR content.active IS DISTINCT FROM true
      OR content.editorial_status NOT IN ('scheduled', 'published')
      OR content.published_at IS NULL
      OR content.published_at > NEW.published_at
      OR content.archived_at IS NOT NULL
      OR (
        NEW.is_premium = false
        AND COALESCE(content.is_premium, true)
      );

    IF v_invalid_media_count > 0 THEN
      RAISE EXCEPTION 'TRACK_MEDIA_NOT_READY';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prayer_tracks_mutation_guard
  ON public.prayer_tracks;
CREATE TRIGGER prayer_tracks_mutation_guard
  BEFORE UPDATE ON public.prayer_tracks
  FOR EACH ROW
  EXECUTE PROCEDURE public.guard_prayer_track_update();

CREATE OR REPLACE FUNCTION public.guard_prayer_track_day_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_track_id uuid;
  v_track record;
BEGIN
  v_track_id := CASE
    WHEN TG_OP = 'DELETE' THEN OLD.track_id
    ELSE NEW.track_id
  END;

  IF TG_OP = 'UPDATE' AND NEW.track_id IS DISTINCT FROM OLD.track_id THEN
    RAISE EXCEPTION 'DAY_TRACK_IMMUTABLE';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_track_id::text, 7301));

  PERFORM pg_advisory_xact_lock(
    hashtextextended(content_id::text, 7302)
  )
  FROM (
    SELECT DISTINCT content_id
    FROM unnest(ARRAY[
      CASE WHEN TG_OP = 'DELETE' THEN OLD.audio_content_id ELSE NEW.audio_content_id END,
      CASE WHEN TG_OP = 'DELETE' THEN OLD.video_content_id ELSE NEW.video_content_id END,
      CASE WHEN TG_OP = 'DELETE' THEN OLD.pdf_content_id ELSE NEW.pdf_content_id END
    ]::uuid[]) AS item(content_id)
    WHERE item.content_id IS NOT NULL
    ORDER BY item.content_id
  ) locked_content;

  SELECT
    track.id,
    track.active,
    track.editorial_status,
    track.published_at
  INTO v_track
  FROM public.prayer_tracks track
  WHERE track.id = v_track_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TRACK_NOT_FOUND';
  END IF;

  IF v_track.active = true
    AND v_track.editorial_status IN ('scheduled', 'published')
    AND v_track.published_at IS NOT NULL
  THEN
    RAISE EXCEPTION 'TRACK_PUBLISHED_IMMUTABLE';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_track_progress
    WHERE track_id = v_track_id
  ) OR EXISTS (
    SELECT 1
    FROM public.user_track_history
    WHERE track_id = v_track_id
  ) THEN
    RAISE EXCEPTION 'TRACK_VERSION_CONFLICT';
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_track_draft_after_day_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_track_id uuid;
BEGIN
  v_track_id := CASE
    WHEN TG_OP = 'DELETE' THEN OLD.track_id
    ELSE NEW.track_id
  END;

  UPDATE public.prayer_tracks
  SET
    version = version + 1,
    active = false,
    published_at = NULL,
    editorial_status = 'draft',
    reviewer_name = '',
    reviewed_at = NULL,
    review_notes = '',
    updated_at = now()
  WHERE id = v_track_id
    AND (
      editorial_status <> 'draft'
      OR active = true
      OR published_at IS NOT NULL
    );

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prayer_track_days_mutation_guard
  ON public.prayer_track_days;
CREATE TRIGGER prayer_track_days_mutation_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.prayer_track_days
  FOR EACH ROW
  EXECUTE PROCEDURE public.guard_prayer_track_day_mutation();

DROP TRIGGER IF EXISTS prayer_track_days_revision_marker
  ON public.prayer_track_days;
CREATE TRIGGER prayer_track_days_revision_marker
  AFTER INSERT OR UPDATE OR DELETE ON public.prayer_track_days
  FOR EACH ROW
  EXECUTE PROCEDURE public.mark_track_draft_after_day_mutation();

CREATE OR REPLACE FUNCTION public.guard_content_item_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_in_use boolean;
  v_substantive_changed boolean := false;
  v_withdrawn boolean := false;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(OLD.id::text, 7302));

  SELECT
    EXISTS (
      SELECT 1
      FROM public.content_progress
      WHERE content_id = OLD.id
    )
    OR EXISTS (
      SELECT 1
      FROM public.prayer_track_days day
      JOIN public.prayer_tracks track ON track.id = day.track_id
      WHERE (
          day.audio_content_id = OLD.id
          OR day.video_content_id = OLD.id
          OR day.pdf_content_id = OLD.id
        )
        AND day.archived_at IS NULL
        AND (
          (
            track.active = true
            AND track.editorial_status IN ('scheduled', 'published')
            AND track.published_at IS NOT NULL
            AND track.archived_at IS NULL
          )
          OR EXISTS (
            SELECT 1
            FROM public.user_track_progress progress
            WHERE progress.track_id = track.id
          )
          OR EXISTS (
            SELECT 1
            FROM public.user_track_history history
            WHERE history.track_id = track.id
          )
        )
    )
  INTO v_in_use;

  IF TG_OP = 'DELETE' THEN
    IF v_in_use THEN
      RAISE EXCEPTION 'CONTENT_VERSION_CONFLICT';
    END IF;
    RETURN OLD;
  END IF;

  v_substantive_changed :=
    OLD.title IS DISTINCT FROM NEW.title
    OR OLD.description IS DISTINCT FROM NEW.description
    OR OLD.content_type IS DISTINCT FROM NEW.content_type
    OR OLD.category IS DISTINCT FROM NEW.category
    OR OLD.tags IS DISTINCT FROM NEW.tags
    OR OLD.text_content IS DISTINCT FROM NEW.text_content
    OR OLD.media_provider IS DISTINCT FROM NEW.media_provider
    OR OLD.storage_path IS DISTINCT FROM NEW.storage_path
    OR OLD.external_video_id IS DISTINCT FROM NEW.external_video_id
    OR OLD.external_url IS DISTINCT FROM NEW.external_url
    OR OLD.thumbnail_path IS DISTINCT FROM NEW.thumbnail_path
    OR OLD.duration_seconds IS DISTINCT FROM NEW.duration_seconds
    OR OLD.is_premium IS DISTINCT FROM NEW.is_premium
    OR OLD.author_name IS DISTINCT FROM NEW.author_name
    OR OLD.source_reference IS DISTINCT FROM NEW.source_reference
    OR OLD.rights_status IS DISTINCT FROM NEW.rights_status
    OR OLD.rights_holder IS DISTINCT FROM NEW.rights_holder
    OR OLD.license_name IS DISTINCT FROM NEW.license_name
    OR OLD.reviewer_name IS DISTINCT FROM NEW.reviewer_name
    OR OLD.reviewed_at IS DISTINCT FROM NEW.reviewed_at
    OR OLD.review_notes IS DISTINCT FROM NEW.review_notes;

  v_withdrawn :=
    OLD.active = true
    AND NEW.active IS DISTINCT FROM true
    OR (
      OLD.published_at IS NOT NULL
      AND NEW.published_at IS NULL
    )
    OR OLD.archived_at IS DISTINCT FROM NEW.archived_at
    OR (
      OLD.editorial_status IN ('scheduled', 'published')
      AND NEW.editorial_status NOT IN ('scheduled', 'published')
    );

  IF v_in_use AND (v_substantive_changed OR v_withdrawn) THEN
    RAISE EXCEPTION 'CONTENT_VERSION_CONFLICT';
  END IF;

  IF OLD.editorial_status IN ('scheduled', 'published')
    AND v_substantive_changed
    AND NOT (
      NEW.version > OLD.version
      AND NEW.active = false
      AND NEW.published_at IS NULL
      AND NEW.editorial_status = 'draft'
      AND btrim(COALESCE(NEW.reviewer_name, '')) = ''
      AND NEW.reviewed_at IS NULL
    )
  THEN
    RAISE EXCEPTION 'EDITORIAL_VERSION_REQUIRED';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS content_items_mutation_guard
  ON public.content_items;
CREATE TRIGGER content_items_mutation_guard
  BEFORE UPDATE OR DELETE ON public.content_items
  FOR EACH ROW
  EXECUTE PROCEDURE public.guard_content_item_mutation();

-- Início de Caminho participa do mesmo lock usado por despublicação.
CREATE OR REPLACE FUNCTION public.start_new_track(p_new_track_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_track public.prayer_tracks%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  PERFORM 1
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_new_track_id::text, 7301));

  SELECT *
  INTO v_track
  FROM public.prayer_tracks
  WHERE id = p_new_track_id
    AND active = true
    AND editorial_status IN ('scheduled', 'published')
    AND archived_at IS NULL
    AND published_at IS NOT NULL
    AND published_at <= now();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TRACK_NOT_AVAILABLE';
  END IF;

  IF COALESCE(v_track.is_premium, true)
    AND NOT public.has_premium_access(v_user_id)
  THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_track_progress
    WHERE user_id = v_user_id
      AND status IN ('in_progress', 'paused')
  ) THEN
    RAISE EXCEPTION 'OPEN_TRACK_EXISTS';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_track_history
    WHERE user_id = v_user_id
      AND track_id = p_new_track_id
  ) THEN
    RAISE EXCEPTION 'TRACK_ALREADY_COMPLETED';
  END IF;

  INSERT INTO public.user_track_progress (
    user_id,
    track_id,
    current_day,
    last_step_index,
    last_accessed_at,
    status,
    track_version
  )
  VALUES (
    v_user_id,
    v_track.id,
    1,
    0,
    now(),
    'in_progress',
    v_track.version
  );
END;
$$;

-- Progresso de mídia participa do lock usado por edição/remoção.
CREATE OR REPLACE FUNCTION public.save_content_progress(
  p_user_id uuid,
  p_content_id uuid,
  p_progress_seconds integer,
  p_progress_percentage numeric,
  p_completed boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_content public.content_items%ROWTYPE;
  v_progress public.content_progress%ROWTYPE;
  v_completed boolean;
  v_percentage numeric(5, 2);
BEGIN
  IF
    p_user_id IS NULL
    OR p_content_id IS NULL
    OR p_progress_seconds IS NULL
    OR p_progress_seconds < 0
    OR p_progress_seconds > 2592000
    OR p_progress_percentage IS NULL
    OR p_progress_percentage < 0
    OR p_progress_percentage > 100
    OR p_completed IS NULL
  THEN
    RETURN jsonb_build_object('success', false, 'code', 'INVALID_PROGRESS');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_content_id::text, 7302));
  v_now := clock_timestamp();

  SELECT content.*
  INTO v_content
  FROM public.content_items content
  WHERE content.id = p_content_id
    AND content.active = true
    AND content.editorial_status IN ('scheduled', 'published')
    AND content.archived_at IS NULL
    AND content.published_at IS NOT NULL
    AND content.published_at <= v_now
  FOR SHARE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'code', 'CONTENT_NOT_FOUND');
  END IF;

  IF COALESCE(v_content.is_premium, true)
    AND NOT public.has_premium_access(p_user_id)
  THEN
    RETURN jsonb_build_object('success', false, 'code', 'PREMIUM_REQUIRED');
  END IF;

  v_percentage := ROUND(p_progress_percentage, 2);
  v_completed := p_completed OR v_percentage >= 100;
  IF v_completed THEN
    v_percentage := 100;
  END IF;

  INSERT INTO public.content_progress (
    user_id,
    content_id,
    progress_seconds,
    progress_percentage,
    completed,
    completed_at,
    last_accessed_at
  )
  VALUES (
    p_user_id,
    p_content_id,
    p_progress_seconds,
    v_percentage,
    v_completed,
    CASE WHEN v_completed THEN v_now ELSE NULL END,
    v_now
  )
  ON CONFLICT (user_id, content_id)
  DO UPDATE SET
    progress_seconds = GREATEST(
      public.content_progress.progress_seconds,
      EXCLUDED.progress_seconds
    ),
    progress_percentage = GREATEST(
      public.content_progress.progress_percentage,
      EXCLUDED.progress_percentage
    ),
    completed = public.content_progress.completed OR EXCLUDED.completed,
    completed_at = CASE
      WHEN public.content_progress.completed
        THEN public.content_progress.completed_at
      WHEN EXCLUDED.completed
        THEN v_now
      ELSE NULL
    END,
    last_accessed_at = v_now
  RETURNING * INTO v_progress;

  RETURN jsonb_build_object(
    'success', true,
    'data', jsonb_build_object(
      'content_id', v_progress.content_id,
      'progress_seconds', v_progress.progress_seconds,
      'progress_percentage', v_progress.progress_percentage,
      'completed', v_progress.completed,
      'completed_at', v_progress.completed_at,
      'last_accessed_at', v_progress.last_accessed_at
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.guard_prayer_track_update()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.guard_prayer_track_day_mutation()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.mark_track_draft_after_day_mutation()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.guard_content_item_mutation()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.start_new_track(uuid)
  FROM PUBLIC, anon, service_role;
REVOKE ALL ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.start_new_track(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) TO service_role;
