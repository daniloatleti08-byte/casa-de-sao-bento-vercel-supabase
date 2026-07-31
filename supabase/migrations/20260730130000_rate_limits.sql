-- Rate limiting distribuído e atômico para funções serverless.
-- A identidade é resumida no servidor antes de chegar ao banco; nenhum bearer
-- token, e-mail ou UUID de usuário é persistido nesta tabela.

CREATE TABLE IF NOT EXISTS public.api_rate_limits (
  limiter_key text NOT NULL,
  route text NOT NULL,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  request_count integer NOT NULL DEFAULT 1,
  limit_value integer NOT NULL,
  window_seconds integer NOT NULL,
  PRIMARY KEY (limiter_key, route)
);

-- Mantém a migration recuperável caso uma versão anterior tenha criado a
-- tabela antes de falhar. Mudança de política reinicia a janela na RPC abaixo.
ALTER TABLE public.api_rate_limits
  ADD COLUMN IF NOT EXISTS limit_value integer,
  ADD COLUMN IF NOT EXISTS window_seconds integer;

UPDATE public.api_rate_limits
SET
  request_count = LEAST(GREATEST(request_count, 1), 10001),
  limit_value = LEAST(GREATEST(COALESCE(limit_value, 1), 1), 10000),
  window_seconds = LEAST(
    GREATEST(COALESCE(window_seconds, 60), 1),
    86400
  )
WHERE
  request_count < 1
  OR request_count > 10001
  OR limit_value IS NULL
  OR limit_value < 1
  OR limit_value > 10000
  OR window_seconds IS NULL
  OR window_seconds < 1
  OR window_seconds > 86400;

ALTER TABLE public.api_rate_limits
  ALTER COLUMN limit_value SET NOT NULL,
  ALTER COLUMN window_seconds SET NOT NULL;

ALTER TABLE public.api_rate_limits
  DROP CONSTRAINT IF EXISTS api_rate_limits_request_count_bounds,
  DROP CONSTRAINT IF EXISTS api_rate_limits_limit_value_bounds,
  DROP CONSTRAINT IF EXISTS api_rate_limits_window_seconds_bounds;

ALTER TABLE public.api_rate_limits
  ADD CONSTRAINT api_rate_limits_request_count_bounds
    CHECK (request_count BETWEEN 1 AND 10001),
  ADD CONSTRAINT api_rate_limits_limit_value_bounds
    CHECK (limit_value BETWEEN 1 AND 10000),
  ADD CONSTRAINT api_rate_limits_window_seconds_bounds
    CHECK (window_seconds BETWEEN 1 AND 86400);

ALTER TABLE public.api_rate_limits ENABLE ROW LEVEL SECURITY;

-- Nem mesmo service_role precisa de DML direto: o único contrato de consumo é
-- a função SECURITY DEFINER, que valida e serializa a atualização.
REVOKE ALL ON public.api_rate_limits
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.consume_api_rate_limit(
  p_limiter_key text,
  p_route text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz;
  v_window interval;
  v_row public.api_rate_limits%ROWTYPE;
  v_reset_after_seconds integer;
BEGIN
  IF
    p_limiter_key IS NULL
    OR p_limiter_key !~ '^[a-f0-9]{64}$'
    OR p_route IS NULL
    OR p_route !~ '^[a-z0-9][a-z0-9:_-]{0,99}$'
    OR p_limit IS NULL
    OR p_limit < 1
    OR p_limit > 10000
    OR p_window_seconds IS NULL
    OR p_window_seconds < 1
    OR p_window_seconds > 86400
  THEN
    RAISE EXCEPTION 'INVALID_RATE_LIMIT_ARGUMENTS';
  END IF;

  -- Serializa antes de capturar o relógio. Sem isso, uma chamada iniciada
  -- antes poderia aguardar outra e observar window_started_at no seu "futuro".
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_route || ':' || p_limiter_key, 0)
  );
  v_now := clock_timestamp();
  v_window := make_interval(secs => p_window_seconds);

  INSERT INTO public.api_rate_limits (
    limiter_key,
    route,
    window_started_at,
    request_count,
    limit_value,
    window_seconds
  )
  VALUES (
    p_limiter_key,
    p_route,
    v_now,
    1,
    p_limit,
    p_window_seconds
  )
  ON CONFLICT (limiter_key, route)
  DO UPDATE SET
    window_started_at = CASE
      WHEN public.api_rate_limits.window_started_at <= v_now - v_window
        OR public.api_rate_limits.limit_value <> p_limit
        OR public.api_rate_limits.window_seconds <> p_window_seconds
      THEN v_now
      ELSE public.api_rate_limits.window_started_at
    END,
    request_count = CASE
      WHEN public.api_rate_limits.window_started_at <= v_now - v_window
        OR public.api_rate_limits.limit_value <> p_limit
        OR public.api_rate_limits.window_seconds <> p_window_seconds
      THEN 1
      -- Depois do bloqueio o contador satura em limite + 1. Isso evita
      -- overflow sob abuso sem permitir novas requisições na mesma janela.
      ELSE LEAST(public.api_rate_limits.request_count + 1, p_limit + 1)
    END,
    limit_value = p_limit,
    window_seconds = p_window_seconds
  RETURNING * INTO v_row;

  v_reset_after_seconds := LEAST(
    p_window_seconds,
    GREATEST(
      0,
      CEIL(
        EXTRACT(
          EPOCH FROM (
            v_row.window_started_at + v_window - clock_timestamp()
          )
        )
      )::integer
    )
  );

  RETURN jsonb_build_object(
    'allowed', v_row.request_count <= p_limit,
    'limit', p_limit,
    'remaining', GREATEST(p_limit - v_row.request_count, 0),
    'reset_after_seconds', v_reset_after_seconds,
    'window_seconds', p_window_seconds
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_api_rate_limit(
  text,
  text,
  integer,
  integer
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(
  text,
  text,
  integer,
  integer
) TO service_role;
