-- Progresso de conteúdo consistente sob autosave concorrente.
-- Escritas passam por uma única RPC server-side; o maior avanço e a conclusão
-- nunca são perdidos por respostas fora de ordem.

UPDATE public.content_progress
SET
  progress_seconds = LEAST(
    GREATEST(COALESCE(progress_seconds, 0), 0),
    2592000
  ),
  progress_percentage = LEAST(
    GREATEST(COALESCE(progress_percentage, 0), 0),
    100
  );

UPDATE public.content_progress
SET completed = true
WHERE completed = true OR progress_percentage >= 100;

UPDATE public.content_progress
SET
  progress_percentage = CASE WHEN completed THEN 100 ELSE progress_percentage END,
  completed_at = CASE
    WHEN completed THEN COALESCE(completed_at, last_accessed_at, updated_at, now())
    ELSE NULL
  END;

ALTER TABLE public.content_progress
  DROP CONSTRAINT IF EXISTS content_progress_seconds_bounds,
  DROP CONSTRAINT IF EXISTS content_progress_percentage_bounds,
  DROP CONSTRAINT IF EXISTS content_progress_completion_consistent;

ALTER TABLE public.content_progress
  ADD CONSTRAINT content_progress_seconds_bounds
    CHECK (progress_seconds BETWEEN 0 AND 2592000),
  ADD CONSTRAINT content_progress_percentage_bounds
    CHECK (progress_percentage BETWEEN 0 AND 100),
  ADD CONSTRAINT content_progress_completion_consistent
    CHECK (
      (
        completed = true
        AND progress_percentage = 100
        AND completed_at IS NOT NULL
      )
      OR
      (
        completed = false
        AND progress_percentage < 100
        AND completed_at IS NULL
      )
    );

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
  v_now timestamptz := statement_timestamp();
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
    RETURN jsonb_build_object(
      'success', false,
      'code', 'INVALID_PROGRESS'
    );
  END IF;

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
    RETURN jsonb_build_object(
      'success', false,
      'code', 'CONTENT_NOT_FOUND'
    );
  END IF;

  IF COALESCE(v_content.is_premium, true)
    AND NOT public.has_premium_access(p_user_id)
  THEN
    RETURN jsonb_build_object(
      'success', false,
      'code', 'PREMIUM_REQUIRED'
    );
  END IF;

  -- Normaliza antes de decidir conclusão. Ex.: 99.999 vira 100.00 e precisa
  -- ser persistido como concluído para respeitar a constraint de consistência.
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
    -- Autosaves em voo podem chegar fora de ordem. Progresso é monotônico;
    -- um endpoint futuro de "reiniciar" deverá ser uma ação explícita.
    progress_seconds = GREATEST(
      public.content_progress.progress_seconds,
      EXCLUDED.progress_seconds
    ),
    progress_percentage = GREATEST(
      public.content_progress.progress_percentage,
      EXCLUDED.progress_percentage
    ),
    completed = (
      public.content_progress.completed
      OR EXCLUDED.completed
    ),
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

-- Impede o cliente de contornar disponibilidade, entitlement e consistência.
REVOKE INSERT, UPDATE, DELETE
  ON public.content_progress
  FROM anon, authenticated;

REVOKE ALL ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) TO service_role;
