-- Migration para atualizar RPC complete_current_track_day e garantir 1 conclusão por dia BRT

CREATE OR REPLACE FUNCTION public.complete_current_track_day()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_progress record;
  v_day_already_completed boolean;
  v_date_brt date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Impede execuções simultâneas pegando um lock na linha do progresso
  SELECT * INTO v_progress 
  FROM public.user_track_progress 
  WHERE user_id = v_user_id AND status = 'in_progress'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active track found';
  END IF;

  -- Impede 2 avanços na mesma data brasileira, não importa se é outro track_id
  -- A regra de negócio é "uma conclusão por dia calendário (BRT)"
  SELECT EXISTS(
    SELECT 1 FROM public.user_track_day_completions 
    WHERE user_id = v_user_id 
      AND (completed_at AT TIME ZONE 'America/Sao_Paulo')::date = v_date_brt
  ) INTO v_day_already_completed;

  IF v_day_already_completed THEN
    RAISE EXCEPTION 'ALREADY_COMPLETED_TODAY';
  END IF;

  -- Confirma conclusão do dia atual da trilha
  INSERT INTO public.user_track_day_completions (user_id, track_id, day_number)
  VALUES (v_user_id, v_progress.track_id, v_progress.current_day);

  -- Se era o dia 7, finaliza a trilha
  IF v_progress.current_day >= 7 THEN
    UPDATE public.user_track_progress 
    SET status = 'completed', completed_at = now()
    WHERE id = v_progress.id;
    
    INSERT INTO public.user_track_history (user_id, track_id)
    VALUES (v_user_id, v_progress.track_id)
    ON CONFLICT (user_id, track_id) DO UPDATE SET completed_at = EXCLUDED.completed_at;
  ELSE
    -- Se nao for o último dia, avança current_day
    UPDATE public.user_track_progress 
    SET current_day = v_progress.current_day + 1
    WHERE id = v_progress.id;
  END IF;
END;
$$;
