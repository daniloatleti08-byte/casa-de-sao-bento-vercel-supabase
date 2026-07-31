-- Pausa e retomada seguras da Regra de Vida.

CREATE OR REPLACE FUNCTION public.set_life_rule_status(p_status text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_rule_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED';
  END IF;

  IF p_status NOT IN ('active', 'paused') THEN
    RAISE EXCEPTION 'INVALID_LIFE_RULE_STATUS';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text, 4));

  IF p_status = 'paused' THEN
    UPDATE public.life_rules
    SET status = 'paused',
        updated_at = now()
    WHERE user_id = v_user_id
      AND status = 'active'
    RETURNING id INTO v_rule_id;
  ELSE
    SELECT id
      INTO v_rule_id
    FROM public.life_rules
    WHERE user_id = v_user_id
      AND status = 'paused'
    ORDER BY updated_at DESC
    LIMIT 1
    FOR UPDATE;

    IF v_rule_id IS NULL THEN
      SELECT id
        INTO v_rule_id
      FROM public.life_rules
      WHERE user_id = v_user_id
        AND status = 'active'
      ORDER BY updated_at DESC
      LIMIT 1;
    ELSE
      UPDATE public.life_rules
      SET status = 'paused',
          updated_at = now()
      WHERE user_id = v_user_id
        AND status = 'active';

      UPDATE public.life_rules
      SET status = 'active',
          updated_at = now()
      WHERE id = v_rule_id
        AND user_id = v_user_id
        AND status = 'paused';
    END IF;
  END IF;

  IF v_rule_id IS NULL THEN
    RAISE EXCEPTION 'LIFE_RULE_NOT_FOUND';
  END IF;

  RETURN v_rule_id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_life_rule_status(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_life_rule_status(text) TO authenticated;
