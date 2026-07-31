-- Casa de São Bento — núcleo unificado de oração, Regra de Vida e favoritos.
-- Esta migration é aditiva e sucede o hardening de segurança/cobrança.

-- =========================================================
-- PERFIL E PREFERÊNCIAS
-- =========================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS prayer_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS onboarding_step integer NOT NULL DEFAULT 0;

UPDATE public.profiles
SET prayer_tags = '{}'::text[]
WHERE prayer_tags IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN prayer_tags SET DEFAULT '{}'::text[],
  ALTER COLUMN prayer_tags SET NOT NULL;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_onboarding_step_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_onboarding_step_check
  CHECK (onboarding_step BETWEEN 0 AND 7);

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_theme_mode_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_theme_mode_check
  CHECK (theme_mode IN ('light', 'dark', 'system'));

GRANT UPDATE (
  first_name, goals, feeling, duration, moments, practices, prayer_tags,
  onboarding_step, onboarding_done, theme_mode, font_scale, wa_country, wa_ddd, wa_number,
  wa_consent, wa_consent_at
) ON public.profiles TO authenticated;

-- =========================================================
-- CICLO DE VIDA DOS CAMINHOS
-- =========================================================

ALTER TABLE public.user_track_progress
  ADD COLUMN IF NOT EXISTS last_step_index integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_accessed_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS paused_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS track_version integer,
  ADD COLUMN IF NOT EXISTS current_intention_id uuid
    REFERENCES public.prayer_intentions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS recommendation_reason text NOT NULL DEFAULT '';

ALTER TABLE public.user_track_day_completions
  ADD COLUMN IF NOT EXISTS intention_id uuid
    REFERENCES public.prayer_intentions(id) ON DELETE SET NULL;

-- Valores nulos legados são tratados de forma conservadora como Premium e
-- recebem uma versão editorial explícita.
UPDATE public.prayer_tracks
SET
  is_premium = COALESCE(is_premium, true),
  version = COALESCE(version, 1)
WHERE is_premium IS NULL OR version IS NULL;

ALTER TABLE public.prayer_tracks
  ALTER COLUMN is_premium SET DEFAULT true,
  ALTER COLUMN is_premium SET NOT NULL,
  ALTER COLUMN version SET DEFAULT 1,
  ALTER COLUMN version SET NOT NULL;

UPDATE public.user_track_progress progress
SET track_version = track.version
FROM public.prayer_tracks track
WHERE progress.track_id = track.id
  AND progress.track_version IS NULL;

ALTER TABLE public.user_track_progress
  ALTER COLUMN track_version SET DEFAULT 1;

ALTER TABLE public.user_track_progress
  DROP CONSTRAINT IF EXISTS user_track_progress_status_check;

ALTER TABLE public.user_track_progress
  ADD CONSTRAINT user_track_progress_status_check
  CHECK (status IN ('in_progress', 'paused', 'completed'));

ALTER TABLE public.user_track_progress
  DROP CONSTRAINT IF EXISTS user_track_progress_last_step_index_check;

ALTER TABLE public.user_track_progress
  ADD CONSTRAINT user_track_progress_last_step_index_check
  CHECK (last_step_index BETWEEN 0 AND 20);

DROP INDEX IF EXISTS public.one_active_track_per_user;

CREATE UNIQUE INDEX IF NOT EXISTS one_open_track_per_user
  ON public.user_track_progress(user_id)
  WHERE status IN ('in_progress', 'paused');

CREATE INDEX IF NOT EXISTS user_track_progress_recent_idx
  ON public.user_track_progress(user_id, last_accessed_at DESC);

DROP TRIGGER IF EXISTS user_track_progress_updated_at ON public.user_track_progress;
CREATE TRIGGER user_track_progress_updated_at
  BEFORE UPDATE ON public.user_track_progress
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

GRANT SELECT ON public.prayer_tracks, public.prayer_track_days,
  public.user_track_progress, public.user_track_day_completions,
  public.user_track_history TO authenticated;

-- =========================================================
-- REGRA DE VIDA
-- =========================================================

CREATE TABLE IF NOT EXISTS public.life_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Regra Essencial',
  status text NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'paused', 'archived')),
  preferred_time time,
  preferred_period text NOT NULL DEFAULT 'morning'
    CHECK (preferred_period IN ('morning', 'midday', 'evening', 'anytime')),
  estimated_minutes integer NOT NULL DEFAULT 5
    CHECK (estimated_minutes BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS one_active_life_rule_per_user
  ON public.life_rules(user_id)
  WHERE status = 'active';

CREATE TABLE IF NOT EXISTS public.life_rule_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  life_rule_id uuid NOT NULL REFERENCES public.life_rules(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  practice_type text NOT NULL DEFAULT 'prayer'
    CHECK (practice_type IN (
      'prayer', 'silence', 'scripture', 'intention', 'examen', 'track', 'custom'
    )),
  content_id uuid REFERENCES public.content_items(id) ON DELETE SET NULL,
  period text NOT NULL DEFAULT 'morning'
    CHECK (period IN ('morning', 'midday', 'evening', 'anytime')),
  scheduled_time time,
  weekdays smallint[] NOT NULL DEFAULT ARRAY[1,2,3,4,5,6,7]::smallint[],
  estimated_minutes integer NOT NULL DEFAULT 5
    CHECK (estimated_minutes BETWEEN 1 AND 120),
  position integer NOT NULL DEFAULT 0,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS life_rule_items_rule_position_idx
  ON public.life_rule_items(life_rule_id, period, position);

DROP TRIGGER IF EXISTS life_rules_updated_at ON public.life_rules;
CREATE TRIGGER life_rules_updated_at
  BEFORE UPDATE ON public.life_rules
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

DROP TRIGGER IF EXISTS life_rule_items_updated_at ON public.life_rule_items;
CREATE TRIGGER life_rule_items_updated_at
  BEFORE UPDATE ON public.life_rule_items
  FOR EACH ROW EXECUTE PROCEDURE public.set_updated_at();

ALTER TABLE public.life_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.life_rule_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS life_rules_own ON public.life_rules;
CREATE POLICY life_rules_own ON public.life_rules
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS life_rule_items_own ON public.life_rule_items;
CREATE POLICY life_rule_items_own ON public.life_rule_items
  FOR ALL TO authenticated
  USING (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.life_rules rule
      WHERE rule.id = life_rule_id
        AND rule.user_id = auth.uid()
    )
  )
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1
      FROM public.life_rules rule
      WHERE rule.id = life_rule_id
        AND rule.user_id = auth.uid()
    )
  );

REVOKE INSERT, UPDATE, DELETE
  ON public.life_rules, public.life_rule_items FROM authenticated;
GRANT SELECT ON public.life_rules, public.life_rule_items TO authenticated;

-- =========================================================
-- FAVORITOS GENÉRICOS
-- =========================================================

CREATE TABLE IF NOT EXISTS public.user_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type text NOT NULL
    CHECK (target_type IN ('content', 'track', 'prayer', 'intention')),
  target_id text NOT NULL,
  title_snapshot text NOT NULL DEFAULT '',
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS user_favorites_recent_idx
  ON public.user_favorites(user_id, created_at DESC);

-- Preserva favoritos criados no modelo anterior antes de congelar suas
-- escritas. O snapshot mantém o texto apenas como metadata privada do dono;
-- nada é publicado ou transformado em conteúdo editorial.
INSERT INTO public.user_favorites (
  user_id,
  target_type,
  target_id,
  title_snapshot,
  metadata,
  created_at
)
SELECT
  favorite.user_id,
  'prayer',
  favorite.prayer_id,
  favorite.title,
  jsonb_build_object(
    'description', favorite.body,
    'category', favorite.category,
    'migrated_from', 'favorites'
  ),
  favorite.created_at
FROM public.favorites favorite
ON CONFLICT (user_id, target_type, target_id) DO NOTHING;

ALTER TABLE public.user_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS user_favorites_own ON public.user_favorites;
CREATE POLICY user_favorites_own ON public.user_favorites
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_favorites TO authenticated;

-- O novo domínio já está disponível; tabelas e RPC antigas permanecem
-- legíveis para homologação/exportação, mas não aceitam novas escritas.
REVOKE INSERT, UPDATE, DELETE
  ON public.routine_completions, public.favorites, public.user_daily_routines
  FROM authenticated;
REVOKE ALL ON FUNCTION public.complete_daily_routine(text)
  FROM PUBLIC, anon, authenticated;

-- =========================================================
-- RPCs DO NÚCLEO
-- =========================================================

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

  -- Serializa inícios concorrentes do mesmo usuário antes da checagem do
  -- índice parcial one_open_track_per_user.
  PERFORM 1
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  SELECT *
    INTO v_track
  FROM public.prayer_tracks
  WHERE id = p_new_track_id
    AND active = true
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

CREATE OR REPLACE FUNCTION public.save_current_track_step(p_step_index integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_step_index IS NULL OR p_step_index < 0 OR p_step_index > 20 THEN
    RAISE EXCEPTION 'INVALID_STEP';
  END IF;

  UPDATE public.user_track_progress
  SET last_step_index = p_step_index,
      last_accessed_at = now()
  WHERE user_id = v_user_id
    AND status = 'in_progress';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.pause_current_track()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  UPDATE public.user_track_progress
  SET status = 'paused',
      paused_at = now(),
      last_accessed_at = now()
  WHERE user_id = v_user_id
    AND status = 'in_progress';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_current_track_intention(p_intention_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_intention_id IS NOT NULL AND NOT EXISTS (
    SELECT 1
    FROM public.prayer_intentions
    WHERE id = p_intention_id
      AND user_id = v_user_id
      AND status = 'ativa'
  ) THEN
    RAISE EXCEPTION 'INTENTION_NOT_AVAILABLE';
  END IF;

  UPDATE public.user_track_progress
  SET current_intention_id = p_intention_id,
      last_accessed_at = now()
  WHERE user_id = v_user_id
    AND status = 'in_progress';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_current_track_progress(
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_step_index IS NULL OR p_step_index < 0 OR p_step_index > 20 THEN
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
    track.is_premium
  INTO v_progress
  FROM public.user_track_progress progress
  JOIN public.prayer_tracks track ON track.id = progress.track_id
  WHERE progress.user_id = v_user_id
    AND progress.status = 'in_progress'
  FOR UPDATE OF progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
  END IF;

  IF COALESCE(v_progress.is_premium, true)
    AND NOT public.has_premium_access(v_user_id)
  THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  UPDATE public.user_track_progress
  SET
    last_step_index = p_step_index,
    current_intention_id = CASE
      WHEN p_update_intention THEN p_intention_id
      ELSE current_intention_id
    END,
    last_accessed_at = v_saved_at
  WHERE id = v_progress.id;

  RETURN jsonb_build_object(
    'progress_id', v_progress.id,
    'step_index', p_step_index,
    'intention_updated', p_update_intention,
    'intention_id', CASE
      WHEN p_update_intention THEN p_intention_id
      ELSE NULL
    END,
    'saved_at', v_saved_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.resume_track(p_track_id uuid DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_progress record;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT
    progress.id,
    track.is_premium
  INTO v_progress
  FROM public.user_track_progress progress
  JOIN public.prayer_tracks track ON track.id = progress.track_id
  WHERE progress.user_id = v_user_id
    AND (p_track_id IS NULL OR progress.track_id = p_track_id)
    AND progress.status = 'paused'
  FOR UPDATE OF progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAUSED_TRACK_NOT_FOUND';
  END IF;

  IF COALESCE(v_progress.is_premium, true)
    AND NOT public.has_premium_access(v_user_id)
  THEN
    RAISE EXCEPTION 'PREMIUM_REQUIRED';
  END IF;

  UPDATE public.user_track_progress
  SET status = 'in_progress',
      paused_at = NULL,
      last_accessed_at = now()
  WHERE id = v_progress.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_current_track_day()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_progress record;
  v_date_brt date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  SELECT
    progress.*,
    track.is_premium AS track_is_premium
  INTO v_progress
  FROM public.user_track_progress progress
  JOIN public.prayer_tracks track ON track.id = progress.track_id
  WHERE progress.user_id = v_user_id
    AND progress.status = 'in_progress'
  FOR UPDATE OF progress;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_ACTIVE_TRACK';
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
    intention_id
  )
  VALUES (
    v_user_id,
    v_progress.track_id,
    v_progress.current_day,
    v_progress.current_intention_id
  );

  IF v_progress.current_day >= 7 THEN
    UPDATE public.user_track_progress
    SET status = 'completed',
        completed_at = now(),
        last_step_index = 0,
        current_intention_id = NULL,
        last_accessed_at = now()
    WHERE id = v_progress.id;

    INSERT INTO public.user_track_history (user_id, track_id, completed_at)
    VALUES (v_user_id, v_progress.track_id, now())
    ON CONFLICT (user_id, track_id)
    DO UPDATE SET completed_at = EXCLUDED.completed_at;
  ELSE
    UPDATE public.user_track_progress
    SET current_day = v_progress.current_day + 1,
        last_step_index = 0,
        current_intention_id = NULL,
        last_accessed_at = now()
    WHERE id = v_progress.id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.save_life_rule(
  p_name text,
  p_preferred_period text,
  p_preferred_time time,
  p_estimated_minutes integer,
  p_items jsonb DEFAULT '[]'::jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_rule_id uuid;
  v_item jsonb;
  v_items jsonb := COALESCE(p_items, '[]'::jsonb);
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

  IF p_preferred_period IS NULL
    OR p_preferred_period NOT IN ('morning', 'midday', 'evening', 'anytime')
  THEN
    RAISE EXCEPTION 'INVALID_PERIOD';
  END IF;

  IF p_estimated_minutes IS NULL
    OR p_estimated_minutes < 1
    OR p_estimated_minutes > 120
  THEN
    RAISE EXCEPTION 'INVALID_DURATION';
  END IF;

  IF jsonb_typeof(v_items) <> 'array' THEN
    RAISE EXCEPTION 'INVALID_ITEMS';
  END IF;

  IF jsonb_array_length(v_items) > 12 THEN
    RAISE EXCEPTION 'TOO_MANY_ITEMS';
  END IF;

  SELECT id
    INTO v_rule_id
  FROM public.life_rules
  WHERE user_id = v_user_id
    AND status IN ('active', 'paused')
  ORDER BY (status = 'active') DESC, updated_at DESC
  LIMIT 1
  FOR UPDATE;

  IF v_rule_id IS NULL THEN
    INSERT INTO public.life_rules (
      user_id,
      name,
      status,
      preferred_period,
      preferred_time,
      estimated_minutes
    )
    VALUES (
      v_user_id,
      left(COALESCE(NULLIF(trim(p_name), ''), 'Regra Essencial'), 80),
      'active',
      p_preferred_period,
      p_preferred_time,
      p_estimated_minutes
    )
    RETURNING id INTO v_rule_id;
  ELSE
    UPDATE public.life_rules
    SET name = left(COALESCE(NULLIF(trim(p_name), ''), 'Regra Essencial'), 80),
        status = 'active',
        preferred_period = p_preferred_period,
        preferred_time = p_preferred_time,
        estimated_minutes = p_estimated_minutes,
        updated_at = now()
    WHERE id = v_rule_id;

    DELETE FROM public.life_rule_items
    WHERE life_rule_id = v_rule_id
      AND user_id = v_user_id;
  END IF;

  FOR v_item IN
    SELECT value
    FROM jsonb_array_elements(v_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'INVALID_ITEM';
    END IF;

    INSERT INTO public.life_rule_items (
      life_rule_id,
      user_id,
      label,
      practice_type,
      period,
      scheduled_time,
      estimated_minutes,
      position,
      enabled
    )
    VALUES (
      v_rule_id,
      v_user_id,
      left(
        COALESCE(NULLIF(trim(v_item->>'label'), ''), 'Momento de oração'),
        100
      ),
      CASE
        WHEN v_item->>'practice_type' IN (
          'prayer', 'silence', 'scripture', 'intention', 'examen', 'track', 'custom'
        ) THEN v_item->>'practice_type'
        ELSE 'prayer'
      END,
      CASE
        WHEN v_item->>'period' IN ('morning', 'midday', 'evening', 'anytime')
          THEN v_item->>'period'
        ELSE p_preferred_period
      END,
      CASE
        WHEN COALESCE(v_item->>'scheduled_time', '')
          ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
          THEN (v_item->>'scheduled_time')::time
        ELSE NULL
      END,
      CASE
        WHEN COALESCE(v_item->>'estimated_minutes', '') ~ '^[0-9]{1,3}$'
          THEN LEAST(120, GREATEST(1, (v_item->>'estimated_minutes')::integer))
        ELSE 5
      END,
      CASE
        WHEN COALESCE(v_item->>'position', '') ~ '^[0-9]{1,2}$'
          THEN LEAST(11, (v_item->>'position')::integer)
        ELSE 0
      END,
      CASE
        WHEN jsonb_typeof(v_item->'enabled') = 'boolean'
          THEN (v_item->>'enabled')::boolean
        ELSE true
      END
    );
  END LOOP;

  RETURN v_rule_id;
END;
$$;

REVOKE ALL ON FUNCTION public.start_new_track(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_current_track_step(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_current_track_progress(integer, boolean, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.pause_current_track() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_current_track_intention(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resume_track(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_current_track_day() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.save_life_rule(text, text, time, integer, jsonb) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.start_new_track(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_current_track_progress(integer, boolean, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pause_current_track() TO authenticated;
GRANT EXECUTE ON FUNCTION public.resume_track(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_current_track_day() TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_life_rule(text, text, time, integer, jsonb) TO authenticated;
