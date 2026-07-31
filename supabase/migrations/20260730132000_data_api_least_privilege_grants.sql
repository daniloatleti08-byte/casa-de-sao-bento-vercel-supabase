-- Grants explícitos para o Data API.
--
-- Projetos Supabase novos não expõem mais tabelas/funções automaticamente.
-- BYPASSRLS do service_role não substitui privilégios SQL; sem estes grants,
-- chamadas server-side via supabase-js falham com 42501.

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

-- A matriz não depende dos default privileges do projeto. Em projetos antigos
-- eles podiam conceder DML amplo; em projetos novos não concedem nada.
REVOKE ALL ON TABLE
  public.profiles,
  public.admin_users,
  public.subscriptions,
  public.routine_completions,
  public.prayer_intentions,
  public.favorites,
  public.payment_events,
  public.prayer_routines,
  public.prayer_routine_steps,
  public.user_daily_routines,
  public.content_items,
  public.content_progress,
  public.prayer_tracks,
  public.prayer_track_days,
  public.user_track_progress,
  public.user_track_day_completions,
  public.user_track_history,
  public.life_rules,
  public.life_rule_items,
  public.user_favorites,
  public.api_rate_limits
FROM anon;

REVOKE ALL ON TABLE
  public.profiles,
  public.admin_users,
  public.subscriptions,
  public.routine_completions,
  public.prayer_intentions,
  public.favorites,
  public.payment_events,
  public.prayer_routines,
  public.prayer_routine_steps,
  public.user_daily_routines,
  public.content_items,
  public.content_progress,
  public.prayer_tracks,
  public.prayer_track_days,
  public.user_track_progress,
  public.user_track_day_completions,
  public.user_track_history,
  public.life_rules,
  public.life_rule_items,
  public.user_favorites,
  public.api_rate_limits
FROM service_role;

REVOKE INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.admin_users,
  public.subscriptions,
  public.routine_completions,
  public.favorites,
  public.payment_events,
  public.prayer_routines,
  public.prayer_routine_steps,
  public.user_daily_routines,
  public.content_items,
  public.content_progress,
  public.prayer_tracks,
  public.prayer_track_days,
  public.user_track_progress,
  public.user_track_day_completions,
  public.user_track_history,
  public.life_rules,
  public.life_rule_items,
  public.api_rate_limits
FROM authenticated;

REVOKE ALL ON TABLE
  public.admin_users,
  public.payment_events,
  public.api_rate_limits
FROM authenticated;

-- Leituras diretas do cliente permanecem protegidas pelas respectivas RLS.
GRANT SELECT ON TABLE
  public.profiles,
  public.subscriptions,
  public.routine_completions,
  public.prayer_intentions,
  public.favorites,
  public.prayer_routines,
  public.prayer_routine_steps,
  public.user_daily_routines,
  public.content_items,
  public.content_progress,
  public.prayer_tracks,
  public.prayer_track_days,
  public.user_track_progress,
  public.user_track_day_completions,
  public.user_track_history,
  public.life_rules,
  public.life_rule_items,
  public.user_favorites
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE
  public.prayer_intentions,
  public.user_favorites
TO authenticated;

GRANT UPDATE (
  first_name,
  goals,
  feeling,
  duration,
  moments,
  practices,
  prayer_tags,
  onboarding_step,
  onboarding_done,
  theme_mode,
  font_scale,
  wa_country,
  wa_ddd,
  wa_number,
  wa_consent,
  wa_consent_at
) ON public.profiles TO authenticated;

-- Leituras feitas por APIs autenticadas e rotinas server-side.
GRANT SELECT ON TABLE
  public.profiles,
  public.admin_users,
  public.subscriptions,
  public.routine_completions,
  public.prayer_intentions,
  public.favorites,
  public.prayer_routines,
  public.prayer_routine_steps,
  public.user_daily_routines,
  public.content_items,
  public.content_progress,
  public.prayer_tracks,
  public.prayer_track_days,
  public.user_track_progress,
  public.user_track_day_completions,
  public.user_track_history,
  public.life_rules,
  public.life_rule_items,
  public.user_favorites
TO service_role;

-- Administração editorial. Exclusão de Caminhos/dias é lógica; conteúdo pode
-- ter exclusão física explícita após as verificações do serviço.
GRANT INSERT, UPDATE ON TABLE
  public.prayer_tracks,
  public.prayer_track_days
TO service_role;

GRANT INSERT, UPDATE, DELETE ON TABLE
  public.content_items
TO service_role;

-- Mutação do usuário mediada pelos endpoints server-side.
GRANT INSERT, UPDATE, DELETE ON TABLE
  public.user_favorites
TO service_role;

-- Integrações de cobrança e recomendação persistem somente estes campos/rows;
-- demais mutações de progresso continuam exclusivas dos RPCs protegidos.
GRANT UPDATE ON TABLE
  public.subscriptions,
  public.user_track_progress
TO service_role;

-- Mantém tabelas internas fora do Data API, mesmo para service_role. O acesso
-- ocorre apenas pelas funções SECURITY DEFINER com EXECUTE já concedido.
REVOKE ALL ON TABLE
  public.payment_events,
  public.api_rate_limits
FROM PUBLIC, anon, authenticated, service_role;

-- Funções também recebiam EXECUTE automaticamente em projetos legados. Parte
-- de uma base negada e reabre apenas os contratos chamados por cada papel.
REVOKE ALL ON FUNCTION public.set_updated_at()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.handle_new_user()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.ensure_track_is_editorially_published()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_admin(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.has_premium_access(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_daily_routine(text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.start_new_track(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.save_current_track_step(integer)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.save_current_track_progress(
  integer,
  boolean,
  uuid
) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.pause_current_track()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.set_current_track_intention(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.resume_track(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.complete_current_track_day()
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.save_life_rule(
  text,
  text,
  time,
  integer,
  jsonb
) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.set_life_rule_status(text)
  FROM PUBLIC, anon, authenticated, service_role;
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
REVOKE ALL ON FUNCTION public.consume_api_rate_limit(
  text,
  text,
  integer,
  integer
) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_premium_access(uuid)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.start_new_track(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_current_track_progress(
  integer,
  boolean,
  uuid
) TO authenticated;
GRANT EXECUTE ON FUNCTION public.pause_current_track() TO authenticated;
GRANT EXECUTE ON FUNCTION public.resume_track(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.complete_current_track_day()
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_life_rule(
  text,
  text,
  time,
  integer,
  jsonb
) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_life_rule_status(text)
  TO authenticated;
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
GRANT EXECUTE ON FUNCTION public.consume_api_rate_limit(
  text,
  text,
  integer,
  integer
) TO service_role;
GRANT EXECUTE ON FUNCTION public.save_content_progress(
  uuid,
  uuid,
  integer,
  numeric,
  boolean
) TO service_role;
