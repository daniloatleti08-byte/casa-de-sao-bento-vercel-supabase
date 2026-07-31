-- Correções aditivas para bancos que já aplicaram versões anteriores das
-- migrations 20260729225000, 20260730100000 e 20260730110000.
--
-- Não depende de reescrever o histórico: todos os contratos abaixo são
-- reaplicados de forma idempotente no estado já vinculado.

-- ---------------------------------------------------------------------------
-- Storage privado e policies administrativas canônicas
-- ---------------------------------------------------------------------------

INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'premium-content',
  'premium-content',
  false,
  83886080,
  ARRAY[
    'application/pdf',
    'audio/mpeg',
    'audio/mp4',
    'audio/wav',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "admin_upload_premium_content" ON storage.objects;
DROP POLICY IF EXISTS "admin_update_premium_content" ON storage.objects;
DROP POLICY IF EXISTS "admin_delete_premium_content" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload to premium-content" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete from premium-content" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read premium-content via signed URL"
  ON storage.objects;
DROP POLICY IF EXISTS "Admin read premium-content metadata"
  ON storage.objects;

CREATE POLICY "Admin upload to premium-content"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'premium-content'
  AND public.is_admin(auth.uid())
  AND (
    name LIKE 'premium-content/pdfs/%'
    OR name LIKE 'premium-content/audios/%'
    OR name LIKE 'premium-content/images/%'
    OR name LIKE 'premium-content/thumbnails/%'
  )
);

CREATE POLICY "Admin delete from premium-content"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'premium-content'
  AND public.is_admin(auth.uid())
);

CREATE POLICY "Admin read premium-content metadata"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'premium-content'
  AND public.is_admin(auth.uid())
);

-- ---------------------------------------------------------------------------
-- Trigger de signup e backfill sem conceder um trial novo a contas antigas
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name)
  VALUES (
    new.id,
    COALESCE(
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'full_name',
      ''
    )
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.subscriptions (
    user_id,
    customer_email,
    status,
    plan_code,
    price,
    trial_started_at,
    trial_ends_at
  )
  VALUES (
    new.id,
    COALESCE(new.email, ''),
    'trialing',
    'premium_monthly',
    29.90,
    now(),
    now() + interval '48 hours'
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN new;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user()
  FROM PUBLIC, anon, authenticated, service_role;

INSERT INTO public.profiles (
  id,
  first_name,
  created_at,
  updated_at
)
SELECT
  auth_user.id,
  COALESCE(
    auth_user.raw_user_meta_data->>'name',
    auth_user.raw_user_meta_data->>'full_name',
    ''
  ),
  COALESCE(auth_user.created_at, now()),
  COALESCE(auth_user.created_at, now())
FROM auth.users AS auth_user
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.subscriptions (
  user_id,
  customer_email,
  status,
  trial_started_at,
  trial_ends_at,
  created_at,
  updated_at
)
SELECT
  auth_user.id,
  COALESCE(auth_user.email, ''),
  CASE
    WHEN COALESCE(auth_user.created_at, now()) + interval '48 hours' > now()
      THEN 'trialing'
    ELSE 'expired'
  END,
  COALESCE(auth_user.created_at, now()),
  COALESCE(auth_user.created_at, now()) + interval '48 hours',
  COALESCE(auth_user.created_at, now()),
  COALESCE(auth_user.created_at, now())
FROM auth.users AS auth_user
ON CONFLICT (user_id) DO NOTHING;

UPDATE public.subscriptions AS subscription
SET customer_email = lower(btrim(auth_user.email))
FROM auth.users AS auth_user
WHERE subscription.user_id = auth_user.id
  AND NULLIF(btrim(subscription.customer_email), '') IS NULL
  AND NULLIF(btrim(auth_user.email), '') IS NOT NULL;

-- ---------------------------------------------------------------------------
-- Identidade externa única e processador de billing corrigido
-- ---------------------------------------------------------------------------

ALTER TABLE public.payment_events
  ADD COLUMN IF NOT EXISTS event_created_at timestamptz,
  ADD COLUMN IF NOT EXISTS attempt_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS processing_result text NOT NULL DEFAULT 'pending';

UPDATE public.payment_events
SET event_created_at = created_at
WHERE event_created_at IS NULL;

ALTER TABLE public.payment_events
  ALTER COLUMN event_created_at SET DEFAULT now(),
  ALTER COLUMN event_created_at SET NOT NULL;

ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS last_provider_event_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_provider_event_rank smallint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_provider_event_id text;

UPDATE public.subscriptions
SET cakto_order_id = NULLIF(btrim(cakto_order_id), ''),
    cakto_subscription_id = NULLIF(btrim(cakto_subscription_id), '')
WHERE cakto_order_id
        IS DISTINCT FROM NULLIF(btrim(cakto_order_id), '')
   OR cakto_subscription_id
        IS DISTINCT FROM NULLIF(btrim(cakto_subscription_id), '');

UPDATE public.payment_events
SET order_id = btrim(order_id),
    subscription_id = btrim(subscription_id)
WHERE order_id IS DISTINCT FROM btrim(order_id)
   OR subscription_id IS DISTINCT FROM btrim(subscription_id);

CREATE INDEX IF NOT EXISTS payment_events_retryable_idx
  ON public.payment_events (processed, last_attempt_at)
  WHERE processed = false;

CREATE INDEX IF NOT EXISTS subscriptions_customer_email_idx
  ON public.subscriptions (lower(customer_email));

-- Duplicidades reais após trim fazem a migration falhar deliberadamente:
-- exigem reconciliação humana antes de um ID externo controlar uma só conta.
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_cakto_subscription_id_uidx
  ON public.subscriptions ((btrim(cakto_subscription_id)))
  WHERE NULLIF(btrim(cakto_subscription_id), '') IS NOT NULL;

CREATE OR REPLACE FUNCTION public.process_subscription_event(
  p_external_event_id text,
  p_event_type text,
  p_user_id uuid,
  p_customer_email text,
  p_order_id text,
  p_subscription_id text,
  p_current_period_start timestamptz,
  p_current_period_end timestamptz,
  p_event_created_at timestamptz,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event public.payment_events%ROWTYPE;
  v_subscription public.subscriptions%ROWTYPE;
  v_event_user_id uuid;
  v_new_status text;
  v_event_rank smallint;
  v_out_of_order boolean := false;
  v_identity_matches integer := 0;
BEGIN
  IF NULLIF(btrim(p_external_event_id), '') IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'INVALID_EVENT_ID'
    );
  END IF;

  v_new_status := CASE p_event_type
    WHEN 'purchase_approved' THEN 'active'
    WHEN 'subscription_created' THEN 'active'
    WHEN 'subscription_renewed' THEN 'active'
    WHEN 'subscription_canceled' THEN 'canceled'
    WHEN 'subscription_renewal_refused' THEN 'past_due'
    WHEN 'refund' THEN 'refunded'
    WHEN 'chargeback' THEN 'chargeback'
    ELSE NULL
  END;

  v_event_rank := CASE p_event_type
    WHEN 'purchase_approved' THEN 30
    WHEN 'subscription_created' THEN 30
    WHEN 'subscription_renewed' THEN 40
    WHEN 'subscription_renewal_refused' THEN 50
    WHEN 'subscription_canceled' THEN 60
    WHEN 'refund' THEN 70
    WHEN 'chargeback' THEN 80
    ELSE NULL
  END;

  IF v_new_status IS NULL OR v_event_rank IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'UNKNOWN_EVENT_TYPE'
    );
  END IF;

  IF p_event_created_at IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'INVALID_EVENT_TIMESTAMP'
    );
  END IF;

  SELECT subscription.user_id
    INTO v_event_user_id
  FROM public.subscriptions AS subscription
  WHERE subscription.user_id = p_user_id;

  INSERT INTO public.payment_events (
    external_event_id,
    provider,
    event_type,
    user_id,
    customer_email,
    order_id,
    subscription_id,
    payload,
    event_created_at
  )
  VALUES (
    btrim(p_external_event_id),
    'cakto',
    p_event_type,
    v_event_user_id,
    lower(btrim(COALESCE(p_customer_email, ''))),
    btrim(COALESCE(p_order_id, '')),
    btrim(COALESCE(p_subscription_id, '')),
    COALESCE(p_payload, '{}'::jsonb),
    p_event_created_at
  )
  ON CONFLICT (external_event_id) DO NOTHING;

  SELECT event.*
    INTO v_event
  FROM public.payment_events AS event
  WHERE event.external_event_id = btrim(p_external_event_id)
  FOR UPDATE;

  IF v_event.processed THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_processed', true,
      'event_id', v_event.id
    );
  END IF;

  UPDATE public.payment_events
  SET event_type = p_event_type,
      user_id = COALESCE(v_event_user_id, user_id),
      customer_email = COALESCE(
        NULLIF(lower(btrim(p_customer_email)), ''),
        customer_email
      ),
      order_id = COALESCE(NULLIF(btrim(p_order_id), ''), order_id),
      subscription_id = COALESCE(
        NULLIF(btrim(p_subscription_id), ''),
        subscription_id
      ),
      payload = COALESCE(p_payload, payload),
      event_created_at = p_event_created_at,
      attempt_count = attempt_count + 1,
      last_attempt_at = now(),
      processing_result = 'pending',
      error_message = ''
  WHERE id = v_event.id
  RETURNING * INTO v_event;

  IF v_new_status = 'active'
     AND (
       p_current_period_end IS NULL
       OR p_current_period_end <= p_event_created_at
     )
  THEN
    UPDATE public.payment_events
    SET processing_result = 'retryable_failure',
        error_message = 'Active event requires a future current_period_end'
    WHERE id = v_event.id;

    RETURN jsonb_build_object(
      'success', false,
      'retryable', true,
      'code', 'INVALID_ACTIVE_PERIOD',
      'event_id', v_event.id
    );
  END IF;

  -- Resolve primeiro pelo ID externo, depois pelo usuário e só então por um
  -- e-mail que identifique exatamente uma assinatura.
  IF NULLIF(btrim(COALESCE(p_subscription_id, '')), '') IS NOT NULL THEN
    SELECT count(*)
      INTO v_identity_matches
    FROM public.subscriptions
    WHERE btrim(cakto_subscription_id) = btrim(p_subscription_id);

    IF v_identity_matches > 1 THEN
      UPDATE public.payment_events
      SET processing_result = 'retryable_failure',
          error_message = 'Ambiguous external subscription identity'
      WHERE id = v_event.id;

      RETURN jsonb_build_object(
        'success', false,
        'retryable', true,
        'code', 'SUBSCRIPTION_IDENTITY_AMBIGUOUS',
        'event_id', v_event.id
      );
    END IF;

    IF v_identity_matches = 1 THEN
      SELECT subscription.*
        INTO v_subscription
      FROM public.subscriptions AS subscription
      WHERE btrim(subscription.cakto_subscription_id)
        = btrim(p_subscription_id)
      FOR UPDATE;
    END IF;
  END IF;

  IF v_subscription.id IS NULL AND p_user_id IS NOT NULL THEN
    SELECT subscription.*
      INTO v_subscription
    FROM public.subscriptions AS subscription
    WHERE subscription.user_id = p_user_id
    FOR UPDATE;
  END IF;

  IF v_subscription.id IS NULL
     AND NULLIF(btrim(COALESCE(p_customer_email, '')), '') IS NOT NULL
  THEN
    SELECT count(*)
      INTO v_identity_matches
    FROM public.subscriptions
    WHERE lower(customer_email) = lower(btrim(p_customer_email));

    IF v_identity_matches > 1 THEN
      UPDATE public.payment_events
      SET processing_result = 'retryable_failure',
          error_message = 'Ambiguous subscription email identity'
      WHERE id = v_event.id;

      RETURN jsonb_build_object(
        'success', false,
        'retryable', true,
        'code', 'SUBSCRIPTION_IDENTITY_AMBIGUOUS',
        'event_id', v_event.id
      );
    END IF;

    SELECT subscription.*
      INTO v_subscription
    FROM public.subscriptions AS subscription
    WHERE lower(subscription.customer_email)
      = lower(btrim(p_customer_email))
    FOR UPDATE;
  END IF;

  IF v_subscription.id IS NULL THEN
    UPDATE public.payment_events
    SET processing_result = 'retryable_failure',
        error_message = 'Subscription not found'
    WHERE id = v_event.id;

    RETURN jsonb_build_object(
      'success', false,
      'retryable', true,
      'code', 'SUBSCRIPTION_NOT_FOUND',
      'event_id', v_event.id
    );
  END IF;

  UPDATE public.payment_events
  SET user_id = v_subscription.user_id
  WHERE id = v_event.id;

  IF v_new_status <> 'active'
     AND NULLIF(btrim(COALESCE(p_subscription_id, '')), '') IS NOT NULL
     AND NULLIF(btrim(v_subscription.cakto_subscription_id), '') IS NOT NULL
     AND btrim(p_subscription_id)
       <> btrim(v_subscription.cakto_subscription_id)
  THEN
    UPDATE public.payment_events
    SET processed = true,
        processed_at = now(),
        processing_result = 'ignored_different_subscription',
        error_message = ''
    WHERE id = v_event.id;

    RETURN jsonb_build_object(
      'success', true,
      'ignored_different_subscription', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  END IF;

  v_out_of_order :=
    v_subscription.last_provider_event_at IS NOT NULL
    AND (
      v_subscription.last_provider_event_at > p_event_created_at
      OR (
        v_subscription.last_provider_event_at = p_event_created_at
        AND v_subscription.last_provider_event_rank >= v_event_rank
      )
    );

  IF v_out_of_order THEN
    UPDATE public.payment_events
    SET processed = true,
        processed_at = now(),
        processing_result = 'ignored_out_of_order',
        error_message = ''
    WHERE id = v_event.id;

    RETURN jsonb_build_object(
      'success', true,
      'ignored_out_of_order', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  END IF;

  IF v_subscription.status IN ('canceled', 'refunded', 'chargeback')
     AND v_new_status = 'active'
     AND (
       NULLIF(btrim(COALESCE(p_subscription_id, '')), '') IS NULL
       OR btrim(p_subscription_id)
         = btrim(v_subscription.cakto_subscription_id)
     )
  THEN
    UPDATE public.payment_events
    SET processed = true,
        processed_at = now(),
        processing_result = 'ignored_invalid_transition',
        error_message = ''
    WHERE id = v_event.id;

    RETURN jsonb_build_object(
      'success', true,
      'ignored_invalid_transition', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  END IF;

  UPDATE public.subscriptions
  SET status = v_new_status,
      cakto_order_id = COALESCE(NULLIF(p_order_id, ''), cakto_order_id),
      cakto_subscription_id = COALESCE(
        NULLIF(btrim(COALESCE(p_subscription_id, '')), ''),
        cakto_subscription_id
      ),
      current_period_start = COALESCE(
        p_current_period_start,
        current_period_start
      ),
      current_period_end = COALESCE(
        p_current_period_end,
        current_period_end
      ),
      last_payment_at = CASE
        WHEN v_new_status = 'active' THEN p_event_created_at
        ELSE last_payment_at
      END,
      canceled_at = CASE
        WHEN v_new_status = 'canceled' THEN p_event_created_at
        WHEN v_new_status = 'active' THEN NULL
        ELSE canceled_at
      END,
      last_provider_event_at = p_event_created_at,
      last_provider_event_rank = v_event_rank,
      last_provider_event_id = btrim(p_external_event_id)
  WHERE id = v_subscription.id
  RETURNING * INTO v_subscription;

  UPDATE public.payment_events
  SET processed = true,
      processed_at = now(),
      processing_result = 'applied',
      error_message = ''
  WHERE id = v_event.id;

  RETURN jsonb_build_object(
    'success', true,
    'event_id', v_event.id,
    'subscription_id', v_subscription.id,
    'status', v_subscription.status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_subscription_event(
  text,
  text,
  uuid,
  text,
  text,
  text,
  timestamptz,
  timestamptz,
  timestamptz,
  jsonb
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.process_subscription_event(
  text,
  text,
  uuid,
  text,
  text,
  text,
  timestamptz,
  timestamptz,
  timestamptz,
  jsonb
) TO service_role;

-- ---------------------------------------------------------------------------
-- Perfil, favoritos legados e congelamento do domínio antigo
-- ---------------------------------------------------------------------------

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS prayer_tags text[] DEFAULT '{}'::text[];

UPDATE public.profiles
SET prayer_tags = '{}'::text[]
WHERE prayer_tags IS NULL;

ALTER TABLE public.profiles
  ALTER COLUMN prayer_tags SET DEFAULT '{}'::text[],
  ALTER COLUMN prayer_tags SET NOT NULL;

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
FROM public.favorites AS favorite
ON CONFLICT (user_id, target_type, target_id) DO NOTHING;

REVOKE INSERT, UPDATE, DELETE
  ON public.routine_completions, public.favorites, public.user_daily_routines
  FROM authenticated;

REVOKE ALL ON FUNCTION public.complete_daily_routine(text)
  FROM PUBLIC, anon, authenticated, service_role;
