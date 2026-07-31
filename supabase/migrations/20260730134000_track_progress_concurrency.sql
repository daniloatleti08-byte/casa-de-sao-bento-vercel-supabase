-- Proteção contra autosaves atrasados e concorrência entre aparelhos.
--
-- O cliente precisa declarar exatamente qual progresso, Caminho, dia e versão
-- está vendo. Uma requisição antiga nunca pode escrever no dia seguinte.

REVOKE ALL ON FUNCTION public.save_current_track_progress(
  integer,
  boolean,
  uuid
) FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.complete_current_track_day()
  FROM PUBLIC, anon, authenticated, service_role;

DROP FUNCTION public.save_current_track_progress(integer, boolean, uuid);
DROP FUNCTION public.complete_current_track_day();

CREATE FUNCTION public.save_current_track_progress(
  p_expected_progress_id uuid,
  p_expected_track_id uuid,
  p_expected_day integer,
  p_expected_track_version integer,
  p_step_index integer,
  p_update_intention boolean DEFAULT false,
  p_intention_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_saved_at timestamptz := now();
  v_progress record;
  v_saved_step integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_expected_progress_id IS NULL
    OR p_expected_track_id IS NULL
    OR p_expected_day IS NULL
    OR p_expected_day NOT BETWEEN 1 AND 7
    OR p_expected_track_version IS NULL
    OR p_expected_track_version < 1
  THEN
    RAISE EXCEPTION 'INVALID_PROGRESS_IDENTITY';
  END IF;

  IF p_step_index IS NULL OR p_step_index NOT BETWEEN 0 AND 20 THEN
    RAISE EXCEPTION 'INVALID_STEP';
  END IF;

  IF p_update_intention
    AND p_intention_id IS NOT NULL
    AND NOT EXISTS (
      SELECT 1
      FROM public.prayer_intentions
      WHERE id = p_intention_id
        AND user_id = v_user_id
        AND status = 'ativa'
    )
  THEN
    RAISE EXCEPTION 'INTENTION_NOT_AVAILABLE';
  END IF;

  SELECT
    progress.id,
    progress.track_id,
    progress.current_day,
    progress.track_version,
    progress.last_step_index,
    track.is_premium,
    track.active,
    track.editorial_status,
    track.published_at,
    track.archived_at
  INTO v_progress
  FROM public.user_track_progress progress
  JOIN public.prayer_tracks track ON track.id = progress.track_id
  WHERE progress.user_id = v_user_id
    AND progress.status = 'in_progress'
  FOR UPDATE OF progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;

  IF v_progress.id IS DISTINCT FROM p_expected_progress_id
    OR v_progress.track_id IS DISTINCT FROM p_expected_track_id
    OR v_progress.current_day IS DISTINCT FROM p_expected_day
    OR v_progress.track_version IS DISTINCT FROM p_expected_track_version
  THEN
    RAISE EXCEPTION 'STALE_TRACK_PROGRESS';
  END IF;

  IF v_progress.active IS DISTINCT FROM true
    OR v_progress.editorial_status NOT IN ('scheduled', 'published')
    OR v_progress.published_at IS NULL
    OR v_progress.published_at > now()
    OR v_progress.archived_at IS NOT NULL
  THEN
    RAISE EXCEPTION 'TRACK_NOT_AVAILABLE';
  END IF;

  IF COALESCE(v_progress.is_premium, true)
    AND NOT public.has_premium_access(v_user_id)
  THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  v_saved_step := GREATEST(v_progress.last_step_index, p_step_index);

  UPDATE public.user_track_progress
  SET
    last_step_index = v_saved_step,
    current_intention_id = CASE
      WHEN p_update_intention THEN p_intention_id
      ELSE current_intention_id
    END,
    last_accessed_at = v_saved_at
  WHERE id = v_progress.id;

  RETURN jsonb_build_object(
    'progress_id', v_progress.id,
    'track_id', v_progress.track_id,
    'day', v_progress.current_day,
    'track_version', v_progress.track_version,
    'step_index', v_saved_step,
    'intention_updated', p_update_intention,
    'intention_id', CASE
      WHEN p_update_intention THEN p_intention_id
      ELSE NULL
    END,
    'saved_at', v_saved_at
  );
END;
$$;

CREATE FUNCTION public.complete_current_track_day(
  p_expected_progress_id uuid,
  p_expected_track_id uuid,
  p_expected_day integer,
  p_expected_track_version integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_progress record;
  v_now timestamptz := now();
  v_date_brt date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_track_completed boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_expected_progress_id IS NULL
    OR p_expected_track_id IS NULL
    OR p_expected_day IS NULL
    OR p_expected_day NOT BETWEEN 1 AND 7
    OR p_expected_track_version IS NULL
    OR p_expected_track_version < 1
  THEN
    RAISE EXCEPTION 'INVALID_PROGRESS_IDENTITY';
  END IF;

  SELECT
    progress.*,
    track.is_premium AS track_is_premium,
    track.active AS track_active,
    track.editorial_status AS track_editorial_status,
    track.published_at AS track_published_at,
    track.archived_at AS track_archived_at
  INTO v_progress
  FROM public.user_track_progress progress
  JOIN public.prayer_tracks track ON track.id = progress.track_id
  WHERE progress.user_id = v_user_id
    AND progress.status = 'in_progress'
  FOR UPDATE OF progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;

  IF v_progress.id IS DISTINCT FROM p_expected_progress_id
    OR v_progress.track_id IS DISTINCT FROM p_expected_track_id
    OR v_progress.current_day IS DISTINCT FROM p_expected_day
    OR v_progress.track_version IS DISTINCT FROM p_expected_track_version
  THEN
    RAISE EXCEPTION 'STALE_TRACK_PROGRESS';
  END IF;

  IF v_progress.track_active IS DISTINCT FROM true
    OR v_progress.track_editorial_status NOT IN ('scheduled', 'published')
    OR v_progress.track_published_at IS NULL
    OR v_progress.track_published_at > v_now
    OR v_progress.track_archived_at IS NOT NULL
  THEN
    RAISE EXCEPTION 'TRACK_NOT_AVAILABLE';
  END IF;

  IF COALESCE(v_progress.track_is_premium, true)
    AND NOT public.has_premium_access(v_user_id)
  THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.user_track_day_completions
    WHERE user_id = v_user_id
      AND (completed_at AT TIME ZONE 'America/Sao_Paulo')::date = v_date_brt
  ) THEN
    RAISE EXCEPTION 'ALREADY_COMPLETED_TODAY';
  END IF;

  INSERT INTO public.user_track_day_completions (
    user_id,
    track_id,
    day_number,
    intention_id,
    completed_at
  )
  VALUES (
    v_user_id,
    v_progress.track_id,
    v_progress.current_day,
    v_progress.current_intention_id,
    v_now
  );

  v_track_completed := v_progress.current_day >= 7;

  IF v_track_completed THEN
    UPDATE public.user_track_progress
    SET status = 'completed',
        completed_at = v_now,
        last_step_index = 0,
        current_intention_id = NULL,
        last_accessed_at = v_now
    WHERE id = v_progress.id;

    INSERT INTO public.user_track_history (user_id, track_id, completed_at)
    VALUES (v_user_id, v_progress.track_id, v_now)
    ON CONFLICT (user_id, track_id)
    DO UPDATE SET completed_at = EXCLUDED.completed_at;
  ELSE
    UPDATE public.user_track_progress
    SET current_day = v_progress.current_day + 1,
        last_step_index = 0,
        current_intention_id = NULL,
        last_accessed_at = v_now
    WHERE id = v_progress.id;
  END IF;

  RETURN jsonb_build_object(
    'progress_id', v_progress.id,
    'track_id', v_progress.track_id,
    'completed_day', v_progress.current_day,
    'track_completed', v_track_completed,
    'completed_at', v_now
  );
END;
$$;

REVOKE ALL ON FUNCTION public.save_current_track_progress(
  uuid,
  uuid,
  integer,
  integer,
  integer,
  boolean,
  uuid
) FROM PUBLIC, anon, service_role;

REVOKE ALL ON FUNCTION public.complete_current_track_day(
  uuid,
  uuid,
  integer,
  integer
) FROM PUBLIC, anon, service_role;

GRANT EXECUTE ON FUNCTION public.save_current_track_progress(
  uuid,
  uuid,
  integer,
  integer,
  integer,
  boolean,
  uuid
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.complete_current_track_day(
  uuid,
  uuid,
  integer,
  integer
) TO authenticated;
