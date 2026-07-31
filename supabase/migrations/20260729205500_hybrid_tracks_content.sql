-- 1. Alteração na Tabela de Conteúdos (Mídias)
ALTER TABLE public.content_items 
  ADD COLUMN IF NOT EXISTS description text DEFAULT '',
  ADD COLUMN IF NOT EXISTS media_provider text,
  ADD COLUMN IF NOT EXISTS external_video_id text,
  ADD COLUMN IF NOT EXISTS external_url text DEFAULT '',
  ADD COLUMN IF NOT EXISTS thumbnail_path text DEFAULT '',
  ADD COLUMN IF NOT EXISTS duration_seconds integer,
  ADD COLUMN IF NOT EXISTS active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS is_premium boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS version integer DEFAULT 1,
  ADD COLUMN IF NOT EXISTS published_at timestamptz,
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Preencher media_provider nos registros antigos (se houver)
UPDATE public.content_items 
SET media_provider = CASE 
  WHEN storage_path IS NOT NULL AND storage_path <> '' THEN 'supabase'
  WHEN external_video_id IS NOT NULL AND external_video_id <> '' THEN 'vimeo'
  WHEN external_url IS NOT NULL AND external_url <> '' THEN 'vimeo'
  ELSE 'supabase'
END
WHERE media_provider IS NULL;

-- Adicionar CHECK constraint em media_provider
ALTER TABLE public.content_items ADD CONSTRAINT content_items_media_provider_check CHECK (media_provider IN ('supabase', 'vimeo'));

-- Garantir NOT NULL para media_provider após update
ALTER TABLE public.content_items ALTER COLUMN media_provider SET NOT NULL;

-- 2. Tabela de Trilhas (Tracks)
CREATE TABLE IF NOT EXISTS public.prayer_tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  theme text NOT NULL,
  tags text[] DEFAULT '{}',
  cover_url text,
  active boolean DEFAULT true,
  is_premium boolean DEFAULT true,
  display_order int DEFAULT 0,
  version integer DEFAULT 1,
  published_at timestamptz,
  archived_at timestamptz,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- 3. Tabela de Dias da Trilha (Track Days)
CREATE TABLE IF NOT EXISTS public.prayer_track_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  track_id uuid REFERENCES public.prayer_tracks(id) ON DELETE RESTRICT,
  day_number int NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  title text NOT NULL,
  introduction text,
  scripture_reference text,
  reflection text,
  main_prayer text,
  intention_prompt text,
  spiritual_practice text,
  closing_message text,
  estimated_minutes int DEFAULT 10,
  audio_content_id uuid REFERENCES public.content_items(id) ON DELETE SET NULL,
  video_content_id uuid REFERENCES public.content_items(id) ON DELETE SET NULL,
  pdf_content_id uuid REFERENCES public.content_items(id) ON DELETE SET NULL,
  archived_at timestamptz,
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(track_id, day_number)
);

-- 4. Progresso do Usuário
CREATE TABLE IF NOT EXISTS public.user_track_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid REFERENCES public.prayer_tracks(id) ON DELETE RESTRICT,
  current_day int NOT NULL DEFAULT 1 CHECK (current_day BETWEEN 1 AND 7),
  started_at timestamptz DEFAULT now(),
  completed_at timestamptz,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed'))
);

CREATE UNIQUE INDEX IF NOT EXISTS one_active_track_per_user 
ON public.user_track_progress(user_id) 
WHERE status = 'in_progress';

CREATE TABLE IF NOT EXISTS public.user_track_day_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid REFERENCES public.prayer_tracks(id) ON DELETE RESTRICT,
  day_number int NOT NULL CHECK (day_number BETWEEN 1 AND 7),
  completed_at timestamptz DEFAULT now(),
  UNIQUE (user_id, track_id, day_number)
);

CREATE TABLE IF NOT EXISTS public.user_track_history (
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  track_id uuid REFERENCES public.prayer_tracks(id) ON DELETE RESTRICT,
  completed_at timestamptz DEFAULT now(),
  PRIMARY KEY (user_id, track_id)
);

-- Adicionando tags ao perfil (Assumindo que a tabela profiles já existe)
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS prayer_tags text[] DEFAULT '{}';

-- =========================================================
-- RLS - ROW LEVEL SECURITY
-- =========================================================
ALTER TABLE public.prayer_tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prayer_track_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_track_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_track_day_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_track_history ENABLE ROW LEVEL SECURITY;

-- Evitando erro de policy existente no content_items:
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'content_items' AND policyname = 'Public read active content items'
    ) THEN
        CREATE POLICY "Public read active content items" ON public.content_items FOR SELECT USING (active = true AND archived_at IS NULL);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'prayer_tracks' AND policyname = 'Public read active tracks'
    ) THEN
        CREATE POLICY "Public read active tracks" ON public.prayer_tracks FOR SELECT USING (active = true AND archived_at IS NULL);
    END IF;
END $$;

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'prayer_track_days' AND policyname = 'Public read active track days'
    ) THEN
        CREATE POLICY "Public read active track days" ON public.prayer_track_days FOR SELECT USING (
          EXISTS (SELECT 1 FROM public.prayer_tracks WHERE id = prayer_track_days.track_id AND active = true AND archived_at IS NULL)
        );
    END IF;
END $$;

-- Progresso
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_track_progress' AND policyname = 'Users can view own progress') THEN
        CREATE POLICY "Users can view own progress" ON public.user_track_progress FOR SELECT USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_track_day_completions' AND policyname = 'Users can view own day completions') THEN
        CREATE POLICY "Users can view own day completions" ON public.user_track_day_completions FOR SELECT USING (auth.uid() = user_id);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_track_history' AND policyname = 'Users can view own track history') THEN
        CREATE POLICY "Users can view own track history" ON public.user_track_history FOR SELECT USING (auth.uid() = user_id);
    END IF;
END $$;
-- INSERTS e UPDATES só via funções (ou Service Role no backend admin).

-- =========================================================
-- FUNÇÕES PROTEGIDAS (SECURITY DEFINER)
-- =========================================================

-- FUNÇÃO 1: Iniciar nova trilha
CREATE OR REPLACE FUNCTION public.start_new_track(p_new_track_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_has_active boolean;
  v_already_completed boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.user_track_progress 
    WHERE user_id = v_user_id AND status = 'in_progress'
  ) INTO v_has_active;
  
  IF v_has_active THEN
    RAISE EXCEPTION 'User already has an active track';
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.user_track_history 
    WHERE user_id = v_user_id AND track_id = p_new_track_id
  ) INTO v_already_completed;
  
  IF v_already_completed THEN
    RAISE EXCEPTION 'User already completed this track';
  END IF;

  INSERT INTO public.user_track_progress (user_id, track_id, current_day, status)
  VALUES (v_user_id, p_new_track_id, 1, 'in_progress');
END;
$$;

GRANT EXECUTE ON FUNCTION public.start_new_track(uuid) TO authenticated;


-- FUNÇÃO 2: Concluir o dia atual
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
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Busca a trilha ativa
  SELECT * INTO v_progress 
  FROM public.user_track_progress 
  WHERE user_id = v_user_id AND status = 'in_progress';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active track found';
  END IF;

  -- Impede avanço duplicado do mesmo dia
  SELECT EXISTS(
    SELECT 1 FROM public.user_track_day_completions 
    WHERE user_id = v_user_id 
      AND track_id = v_progress.track_id 
      AND day_number = v_progress.current_day
  ) INTO v_day_already_completed;

  IF NOT v_day_already_completed THEN
    INSERT INTO public.user_track_day_completions (user_id, track_id, day_number)
    VALUES (v_user_id, v_progress.track_id, v_progress.current_day);
  END IF;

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

GRANT EXECUTE ON FUNCTION public.complete_current_track_day() TO authenticated;
