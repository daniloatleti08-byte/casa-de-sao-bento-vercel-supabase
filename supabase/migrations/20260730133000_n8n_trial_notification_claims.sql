-- Entrega concorrente e recuperável das notificações de fim de trial.
--
-- A fila é interna e separada de subscriptions para que tokens de claim nunca
-- sejam incluídos nas leituras da assinatura feitas pelo cliente autenticado.

CREATE TABLE IF NOT EXISTS public.trial_notification_deliveries (
  subscription_id uuid PRIMARY KEY
    REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  claim_token uuid UNIQUE,
  claimed_at timestamptz,
  lease_until timestamptz,
  attempt_count integer NOT NULL DEFAULT 0
    CHECK (attempt_count >= 0),
  last_error_code text CHECK (
    last_error_code IS NULL
    OR (
      LENGTH(last_error_code) BETWEEN 1 AND 80
      AND last_error_code ~ '^[A-Za-z0-9_.:-]+$'
    )
  ),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trial_notification_claim_state_check CHECK (
    (
      claim_token IS NULL
      AND claimed_at IS NULL
      AND lease_until IS NULL
    )
    OR
    (
      claim_token IS NOT NULL
      AND claimed_at IS NOT NULL
      AND lease_until IS NOT NULL
      AND lease_until > claimed_at
      AND completed_at IS NULL
    )
  )
);

ALTER TABLE public.trial_notification_deliveries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.trial_notification_deliveries
  FROM PUBLIC, anon, authenticated, service_role;

CREATE INDEX IF NOT EXISTS subscriptions_expired_trial_notification_idx
  ON public.subscriptions (trial_ends_at, id)
  WHERE status = 'trialing'
    AND trial_end_notified_at IS NULL;

CREATE OR REPLACE FUNCTION public.claim_expired_trial_notifications(
  p_limit integer DEFAULT 200,
  p_lease_seconds integer DEFAULT 600
)
RETURNS TABLE (
  subscription_id uuid,
  user_id uuid,
  customer_email text,
  trial_ends_at timestamptz,
  claim_token uuid,
  claimed_at timestamptz,
  lease_until timestamptz,
  attempt_count integer,
  first_name text,
  wa_country text,
  wa_ddd text,
  wa_number text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 200), 1), 200);
  v_lease_seconds integer :=
    LEAST(GREATEST(COALESCE(p_lease_seconds, 600), 60), 3600);
BEGIN
  RETURN QUERY
  WITH candidates AS MATERIALIZED (
    SELECT s.id
    FROM public.subscriptions AS s
    JOIN public.profiles AS p
      ON p.id = s.user_id
    LEFT JOIN public.trial_notification_deliveries AS existing_delivery
      ON existing_delivery.subscription_id = s.id
    WHERE s.status = 'trialing'
      AND s.trial_ends_at <= v_now
      AND s.trial_end_notified_at IS NULL
      AND p.wa_consent IS TRUE
      AND NULLIF(BTRIM(p.wa_number), '') IS NOT NULL
      AND LENGTH(
        REGEXP_REPLACE(
          COALESCE(p.wa_country, '55')
            || COALESCE(p.wa_ddd, '')
            || COALESCE(p.wa_number, ''),
          '\D',
          '',
          'g'
        )
      ) BETWEEN 10 AND 15
      AND (
        existing_delivery.subscription_id IS NULL
        OR (
          existing_delivery.completed_at IS NULL
          AND (
            existing_delivery.claim_token IS NULL
            OR existing_delivery.lease_until <= v_now
          )
        )
    )
    ORDER BY s.trial_ends_at, s.id
    LIMIT v_limit
    FOR UPDATE OF s SKIP LOCKED
  ),
  claimed AS (
    INSERT INTO public.trial_notification_deliveries AS delivery (
      subscription_id,
      claim_token,
      claimed_at,
      lease_until,
      attempt_count,
      last_error_code,
      completed_at,
      updated_at
    )
    SELECT
      candidate.id,
      gen_random_uuid(),
      v_now,
      v_now + make_interval(secs => v_lease_seconds),
      1,
      NULL,
      NULL,
      v_now
    FROM candidates AS candidate
    ON CONFLICT ON CONSTRAINT trial_notification_deliveries_pkey DO UPDATE
    SET claim_token = gen_random_uuid(),
        claimed_at = v_now,
        lease_until = v_now + make_interval(secs => v_lease_seconds),
        attempt_count = delivery.attempt_count + 1,
        last_error_code = NULL,
        completed_at = NULL,
        updated_at = v_now
    WHERE delivery.completed_at IS NULL
      AND (
        delivery.claim_token IS NULL
        OR delivery.lease_until <= v_now
      )
    RETURNING
      delivery.subscription_id,
      delivery.claim_token,
      delivery.claimed_at,
      delivery.lease_until,
      delivery.attempt_count
  )
  SELECT
    s.id,
    s.user_id,
    s.customer_email,
    s.trial_ends_at,
    claimed.claim_token,
    claimed.claimed_at,
    claimed.lease_until,
    claimed.attempt_count,
    p.first_name,
    p.wa_country,
    p.wa_ddd,
    p.wa_number
  FROM claimed
  JOIN public.subscriptions AS s
    ON s.id = claimed.subscription_id
  JOIN public.profiles AS p
    ON p.id = s.user_id
  ORDER BY s.trial_ends_at, s.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_expired_trial_notification(
  p_subscription_id uuid,
  p_claim_token uuid,
  p_outcome text,
  p_sent_at timestamptz DEFAULT NULL,
  p_message_id text DEFAULT NULL,
  p_error_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_subscription public.subscriptions%ROWTYPE;
  v_delivery public.trial_notification_deliveries%ROWTYPE;
BEGIN
  IF p_subscription_id IS NULL OR p_claim_token IS NULL THEN
    RAISE EXCEPTION 'TRIAL_NOTIFICATION_CLAIM_REQUIRED';
  END IF;

  IF p_outcome IS NULL OR p_outcome NOT IN ('sent', 'retry') THEN
    RAISE EXCEPTION 'INVALID_TRIAL_NOTIFICATION_OUTCOME';
  END IF;

  SELECT s.*
    INTO v_subscription
  FROM public.subscriptions AS s
  WHERE s.id = p_subscription_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'result', 'not_found',
      'subscription_id', p_subscription_id,
      'applied', false
    );
  END IF;

  SELECT delivery.*
    INTO v_delivery
  FROM public.trial_notification_deliveries AS delivery
  WHERE delivery.subscription_id = p_subscription_id
  FOR UPDATE;

  IF v_subscription.trial_end_notified_at IS NOT NULL THEN
    UPDATE public.trial_notification_deliveries AS delivery
    SET claim_token = NULL,
        claimed_at = NULL,
        lease_until = NULL,
        completed_at = COALESCE(delivery.completed_at, v_now),
        updated_at = v_now
    WHERE delivery.subscription_id = p_subscription_id;

    RETURN jsonb_build_object(
      'result', 'already_acknowledged',
      'subscription_id', p_subscription_id,
      'applied', false,
      'current_status', v_subscription.status
    );
  END IF;

  -- Um evento de cobrança pode ter ativado/cancelado a assinatura depois do
  -- claim. O callback nunca regride esse estado para expired.
  IF v_subscription.status <> 'trialing' THEN
    UPDATE public.trial_notification_deliveries AS delivery
    SET claim_token = NULL,
        claimed_at = NULL,
        lease_until = NULL,
        last_error_code =
          'subscription_no_longer_trialing:' || v_subscription.status,
        completed_at = COALESCE(delivery.completed_at, v_now),
        updated_at = v_now
    WHERE delivery.subscription_id = p_subscription_id
      AND delivery.claim_token = p_claim_token;

    RETURN jsonb_build_object(
      'result', 'no_longer_trialing',
      'subscription_id', p_subscription_id,
      'applied', false,
      'current_status', v_subscription.status
    );
  END IF;

  IF v_delivery.subscription_id IS NULL
     OR v_delivery.claim_token IS NULL THEN
    RETURN jsonb_build_object(
      'result',
      CASE
        WHEN p_outcome = 'retry' AND v_delivery.attempt_count > 0
          THEN 'already_released'
        ELSE 'stale_claim'
      END,
      'subscription_id', p_subscription_id,
      'applied', false,
      'current_status', v_subscription.status
    );
  END IF;

  IF v_delivery.claim_token IS DISTINCT FROM p_claim_token THEN
    RETURN jsonb_build_object(
      'result', 'stale_claim',
      'subscription_id', p_subscription_id,
      'applied', false,
      'current_status', v_subscription.status
    );
  END IF;

  IF p_outcome = 'retry' THEN
    UPDATE public.trial_notification_deliveries AS delivery
    SET claim_token = NULL,
        claimed_at = NULL,
        lease_until = NULL,
        last_error_code = LEFT(
          COALESCE(NULLIF(BTRIM(p_error_code), ''), 'delivery_failed'),
          80
        ),
        updated_at = v_now
    WHERE delivery.subscription_id = p_subscription_id
      AND delivery.claim_token = p_claim_token;

    RETURN jsonb_build_object(
      'result', 'retry_released',
      'subscription_id', p_subscription_id,
      'applied', true,
      'current_status', v_subscription.status
    );
  END IF;

  UPDATE public.subscriptions AS subscription
  SET status = 'expired',
      trial_end_notified_at = COALESCE(p_sent_at, v_now),
      trial_notification_message_id =
        NULLIF(LEFT(COALESCE(p_message_id, ''), 512), '')
  WHERE subscription.id = p_subscription_id
    AND subscription.status = 'trialing'
    AND subscription.trial_end_notified_at IS NULL;

  UPDATE public.trial_notification_deliveries AS delivery
  SET claim_token = NULL,
      claimed_at = NULL,
      lease_until = NULL,
      last_error_code = NULL,
      completed_at = v_now,
      updated_at = v_now
  WHERE delivery.subscription_id = p_subscription_id
    AND delivery.claim_token = p_claim_token;

  RETURN jsonb_build_object(
    'result', 'acknowledged',
    'subscription_id', p_subscription_id,
    'applied', true,
    'current_status', 'expired'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_expired_trial_notifications(integer, integer)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_expired_trial_notification(
  uuid,
  uuid,
  text,
  timestamptz,
  text,
  text
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.claim_expired_trial_notifications(
  integer,
  integer
) TO service_role;
GRANT EXECUTE ON FUNCTION public.complete_expired_trial_notification(
  uuid,
  uuid,
  text,
  timestamptz,
  text,
  text
) TO service_role;
