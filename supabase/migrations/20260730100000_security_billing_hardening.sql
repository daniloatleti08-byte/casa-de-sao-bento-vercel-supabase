-- Casa de São Bento — hardening de acesso Premium e eventos de assinatura.
--
-- Esta migration é aditiva e corrige policies permissivas introduzidas pelas
-- migrations anteriores. URLs assinadas são emitidas exclusivamente pelo
-- backend com service_role; usuários autenticados não precisam de SELECT
-- direto no bucket privado.

-- ---------------------------------------------------------------------------
-- 1. Uma única regra de direito Premium
-- ---------------------------------------------------------------------------

create or replace function public.has_premium_access(
  check_user uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    check_user is not null
    and exists (
      select 1
      from public.subscriptions s
      where s.user_id = check_user
        and (
          (
            s.status = 'trialing'
            and s.trial_ends_at is not null
            and s.trial_ends_at > now()
          )
          or (
            s.status = 'active'
            and s.current_period_end is not null
            and s.current_period_end > now()
          )
        )
    );
$$;

revoke all on function public.has_premium_access(uuid) from public;
grant execute on function public.has_premium_access(uuid) to authenticated;
grant execute on function public.has_premium_access(uuid) to service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, first_name)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'full_name',
      ''
    )
  )
  on conflict (id) do nothing;

  insert into public.subscriptions (
    user_id,
    customer_email,
    status,
    plan_code,
    price,
    trial_started_at,
    trial_ends_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    'trialing',
    'premium_monthly',
    29.90,
    now(),
    now() + interval '48 hours'
  )
  on conflict (user_id) do nothing;

  return new;
end;
$$;

-- O trigger inicial cobre apenas signups futuros. Em bancos alpha já
-- existentes, cria os agregados ausentes sem reiniciar artificialmente o trial.
insert into public.profiles (
  id,
  first_name,
  created_at,
  updated_at
)
select
  auth_user.id,
  coalesce(
    auth_user.raw_user_meta_data->>'name',
    auth_user.raw_user_meta_data->>'full_name',
    ''
  ),
  coalesce(auth_user.created_at, now()),
  coalesce(auth_user.created_at, now())
from auth.users auth_user
on conflict (id) do nothing;

insert into public.subscriptions (
  user_id,
  customer_email,
  status,
  trial_started_at,
  trial_ends_at,
  created_at,
  updated_at
)
select
  auth_user.id,
  coalesce(auth_user.email, ''),
  case
    when coalesce(auth_user.created_at, now()) + interval '48 hours' > now()
      then 'trialing'
    else 'expired'
  end,
  coalesce(auth_user.created_at, now()),
  coalesce(auth_user.created_at, now()) + interval '48 hours',
  coalesce(auth_user.created_at, now()),
  coalesce(auth_user.created_at, now())
from auth.users auth_user
on conflict (user_id) do nothing;

update public.subscriptions subscription
set customer_email = lower(btrim(auth_user.email))
from auth.users auth_user
where subscription.user_id = auth_user.id
  and nullif(btrim(subscription.customer_email), '') is null
  and nullif(btrim(auth_user.email), '') is not null;

-- ---------------------------------------------------------------------------
-- 2. RLS de conteúdo e Caminhos
-- ---------------------------------------------------------------------------

drop policy if exists "Public read active content items" on public.content_items;
drop policy if exists "content_read_allowed" on public.content_items;

create policy "content_read_allowed"
on public.content_items
for select
to authenticated
using (
  active = true
  and published_at is not null
  and published_at <= now()
  and archived_at is null
  and (
    is_premium = false
    or public.has_premium_access(auth.uid())
  )
);

revoke select on public.content_items from anon;
grant select on public.content_items to authenticated;

drop policy if exists "Public read active tracks" on public.prayer_tracks;
drop policy if exists "tracks_read_allowed" on public.prayer_tracks;

create policy "tracks_read_allowed"
on public.prayer_tracks
for select
to authenticated
using (
  active = true
  and published_at is not null
  and published_at <= now()
  and archived_at is null
  and (
    is_premium = false
    or public.has_premium_access(auth.uid())
  )
);

drop policy if exists "Public read active track days" on public.prayer_track_days;
drop policy if exists "track_days_read_allowed" on public.prayer_track_days;

create policy "track_days_read_allowed"
on public.prayer_track_days
for select
to authenticated
using (
  archived_at is null
  and exists (
    select 1
    from public.prayer_tracks track
    where track.id = prayer_track_days.track_id
      and track.active = true
      and track.published_at is not null
      and track.published_at <= now()
      and track.archived_at is null
      and (
        track.is_premium = false
        or public.has_premium_access(auth.uid())
      )
  )
);

revoke select on public.prayer_tracks, public.prayer_track_days from anon;
grant select on public.prayer_tracks, public.prayer_track_days to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Bucket privado: sem leitura direta para usuários comuns
-- ---------------------------------------------------------------------------

update storage.buckets
set public = false
where id = 'premium-content';

drop policy if exists "Authenticated read premium-content via signed URL"
  on storage.objects;
drop policy if exists "Admin read premium-content metadata"
  on storage.objects;

create policy "Admin read premium-content metadata"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'premium-content'
  and public.is_admin(auth.uid())
);

-- ---------------------------------------------------------------------------
-- 4. Metadados necessários para retries e ordenação de webhooks
-- ---------------------------------------------------------------------------

alter table public.payment_events
  add column if not exists event_created_at timestamptz,
  add column if not exists attempt_count integer not null default 0,
  add column if not exists last_attempt_at timestamptz,
  add column if not exists processing_result text not null default 'pending';

update public.payment_events
set event_created_at = created_at
where event_created_at is null;

-- As versões anteriores marcavam falhas como processadas. Reabre somente
-- registros com erro explícito, preservando eventos concluídos com sucesso.
update public.payment_events
set
  processed = false,
  processed_at = null
where processed = true
  and nullif(error_message, '') is not null
  and error_message <> 'Ignored out-of-order event';

update public.payment_events
set processing_result = case
  when processed = true then 'applied'
  else 'pending'
end
where processing_result = 'pending';

alter table public.payment_events
  alter column event_created_at set default now(),
  alter column event_created_at set not null;

alter table public.subscriptions
  add column if not exists last_provider_event_at timestamptz,
  add column if not exists last_provider_event_rank smallint not null default 0,
  add column if not exists last_provider_event_id text;

-- Canonicaliza identificadores legados antes de reconciliar eventos e criar
-- unicidade. Duplicidades reais após trim fazem o índice abaixo falhar.
update public.subscriptions
set
  cakto_order_id = nullif(btrim(cakto_order_id), ''),
  cakto_subscription_id = nullif(btrim(cakto_subscription_id), '')
where
  cakto_order_id is distinct from nullif(btrim(cakto_order_id), '')
  or cakto_subscription_id
    is distinct from nullif(btrim(cakto_subscription_id), '');

update public.payment_events
set
  order_id = btrim(order_id),
  subscription_id = btrim(subscription_id)
where
  order_id is distinct from btrim(order_id)
  or subscription_id is distinct from btrim(subscription_id);

-- Faz o baseline usando somente eventos comprovadamente processados sem erro.
-- Eventos falhos reabertos acima não entram no baseline e continuam aptos a
-- retry, mesmo que tenham ocorrido antes da aplicação desta migration.
with matched_events as (
  select
    s.id as local_subscription_id,
    pe.external_event_id,
    pe.event_created_at,
    case pe.event_type
      when 'purchase_approved' then 30
      when 'subscription_created' then 30
      when 'subscription_renewed' then 40
      when 'subscription_renewal_refused' then 50
      when 'subscription_canceled' then 60
      when 'refund' then 70
      when 'chargeback' then 80
      else 0
    end as event_rank
  from public.subscriptions s
  join public.payment_events pe
    on pe.processed = true
    and pe.error_message = ''
    and (
      pe.user_id = s.user_id
      or (
        nullif(pe.subscription_id, '') is not null
        and pe.subscription_id = s.cakto_subscription_id
      )
      or (
        pe.user_id is null
        and nullif(pe.subscription_id, '') is null
        and nullif(pe.customer_email, '') is not null
        and lower(pe.customer_email) = lower(s.customer_email)
      )
    )
),
ranked_events as (
  select
    matched_events.*,
    row_number() over (
      partition by local_subscription_id
      order by event_created_at desc, event_rank desc
    ) as position
  from matched_events
),
latest_events as (
  select *
  from ranked_events
  where position = 1
)
update public.subscriptions s
set
  last_provider_event_at = latest_events.event_created_at,
  last_provider_event_rank = latest_events.event_rank,
  last_provider_event_id = latest_events.external_event_id
from latest_events
where s.id = latest_events.local_subscription_id
  and s.last_provider_event_at is null;

-- Fallback somente quando há um timestamp de cobrança/cancelamento persistido.
update public.subscriptions
set
  last_provider_event_at = greatest(
    coalesce(last_payment_at, '-infinity'::timestamptz),
    coalesce(canceled_at, '-infinity'::timestamptz)
  ),
  last_provider_event_rank = case status
    when 'active' then 40
    when 'expired' then 50
    when 'past_due' then 50
    when 'canceled' then 60
    when 'refunded' then 70
    when 'chargeback' then 80
    else 0
  end,
  last_provider_event_id = 'migration-baseline:' || id::text
where last_provider_event_at is null
  and (last_payment_at is not null or canceled_at is not null);

create index if not exists payment_events_retryable_idx
  on public.payment_events (processed, last_attempt_at)
  where processed = false;

create index if not exists subscriptions_customer_email_idx
  on public.subscriptions (lower(customer_email));

-- Um identificador externo nunca pode controlar duas contas locais. Se houver
-- duplicidade legada, a migration falha deliberadamente para exigir reconciliação
-- humana em vez de escolher silenciosamente qual assinatura faturar.
create unique index if not exists subscriptions_cakto_subscription_id_uidx
  on public.subscriptions ((btrim(cakto_subscription_id)))
  where nullif(btrim(cakto_subscription_id), '') is not null;

-- ---------------------------------------------------------------------------
-- 5. Processador transacional, idempotente, ordenado e reprocessável
-- ---------------------------------------------------------------------------

create or replace function public.process_subscription_event(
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
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event public.payment_events%rowtype;
  v_subscription public.subscriptions%rowtype;
  v_event_user_id uuid;
  v_new_status text;
  v_event_rank smallint;
  v_out_of_order boolean := false;
  v_identity_matches integer := 0;
begin
  if nullif(btrim(p_external_event_id), '') is null then
    return jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'INVALID_EVENT_ID'
    );
  end if;

  v_new_status := case p_event_type
    when 'purchase_approved' then 'active'
    when 'subscription_created' then 'active'
    when 'subscription_renewed' then 'active'
    when 'subscription_canceled' then 'canceled'
    when 'subscription_renewal_refused' then 'past_due'
    when 'refund' then 'refunded'
    when 'chargeback' then 'chargeback'
    else null
  end;

  -- Em timestamps iguais, o estado mais restritivo vence de forma
  -- determinística. Eventos com timestamp posterior sempre têm precedência.
  v_event_rank := case p_event_type
    when 'purchase_approved' then 30
    when 'subscription_created' then 30
    when 'subscription_renewed' then 40
    when 'subscription_renewal_refused' then 50
    when 'subscription_canceled' then 60
    when 'refund' then 70
    when 'chargeback' then 80
    else null
  end;

  if v_new_status is null or v_event_rank is null then
    return jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'UNKNOWN_EVENT_TYPE'
    );
  end if;

  if p_event_created_at is null then
    return jsonb_build_object(
      'success', false,
      'retryable', false,
      'code', 'INVALID_EVENT_TIMESTAMP'
    );
  end if;

  select s.user_id
  into v_event_user_id
  from public.subscriptions s
  where s.user_id = p_user_id;

  insert into public.payment_events (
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
  values (
    btrim(p_external_event_id),
    'cakto',
    p_event_type,
    v_event_user_id,
    lower(btrim(coalesce(p_customer_email, ''))),
    btrim(coalesce(p_order_id, '')),
    btrim(coalesce(p_subscription_id, '')),
    coalesce(p_payload, '{}'::jsonb),
    p_event_created_at
  )
  on conflict (external_event_id) do nothing;

  select *
  into v_event
  from public.payment_events
  where external_event_id = btrim(p_external_event_id)
  for update;

  if v_event.processed then
    return jsonb_build_object(
      'success', true,
      'already_processed', true,
      'event_id', v_event.id
    );
  end if;

  -- Um evento que falhou antes pode receber payload corrigido e ser tentado
  -- novamente com o mesmo external_event_id.
  update public.payment_events
  set
    event_type = p_event_type,
    user_id = coalesce(v_event_user_id, user_id),
    customer_email = coalesce(
      nullif(lower(btrim(p_customer_email)), ''),
      customer_email
    ),
    order_id = coalesce(nullif(btrim(p_order_id), ''), order_id),
    subscription_id = coalesce(
      nullif(btrim(p_subscription_id), ''),
      subscription_id
    ),
    payload = coalesce(p_payload, payload),
    event_created_at = p_event_created_at,
    attempt_count = attempt_count + 1,
    last_attempt_at = now(),
    processing_result = 'pending',
    error_message = ''
  where id = v_event.id
  returning * into v_event;

  if v_new_status = 'active'
    and (
      p_current_period_end is null
      or p_current_period_end <= p_event_created_at
    )
  then
    update public.payment_events
    set
      processing_result = 'retryable_failure',
      error_message = 'Active event requires a future current_period_end'
    where id = v_event.id;

    return jsonb_build_object(
      'success', false,
      'retryable', true,
      'code', 'INVALID_ACTIVE_PERIOD',
      'event_id', v_event.id
    );
  end if;

  -- O identificador externo emitido pelo provedor é a identidade mais forte.
  -- `user_id` pode vir de metadata antiga e e-mail pode ser reutilizado; ambos
  -- são apenas fallbacks quando o ID externo ainda não foi associado.
  if nullif(btrim(coalesce(p_subscription_id, '')), '') is not null then
    select count(*)
    into v_identity_matches
    from public.subscriptions
    where btrim(cakto_subscription_id) = btrim(p_subscription_id);

    if v_identity_matches > 1 then
      update public.payment_events
      set
        processing_result = 'retryable_failure',
        error_message = 'Ambiguous external subscription identity'
      where id = v_event.id;

      return jsonb_build_object(
        'success', false,
        'retryable', true,
        'code', 'SUBSCRIPTION_IDENTITY_AMBIGUOUS',
        'event_id', v_event.id
      );
    end if;

    if v_identity_matches = 1 then
      select *
      into v_subscription
      from public.subscriptions
      where btrim(cakto_subscription_id) = btrim(p_subscription_id)
      for update;
    end if;
  end if;

  if v_subscription.id is null and p_user_id is not null then
    select *
    into v_subscription
    from public.subscriptions
    where user_id = p_user_id
    for update;
  end if;

  if v_subscription.id is null
    and nullif(btrim(coalesce(p_customer_email, '')), '') is not null
  then
    select count(*)
    into v_identity_matches
    from public.subscriptions
    where lower(customer_email) = lower(btrim(p_customer_email));

    if v_identity_matches > 1 then
      update public.payment_events
      set
        processing_result = 'retryable_failure',
        error_message = 'Ambiguous subscription email identity'
      where id = v_event.id;

      return jsonb_build_object(
        'success', false,
        'retryable', true,
        'code', 'SUBSCRIPTION_IDENTITY_AMBIGUOUS',
        'event_id', v_event.id
      );
    end if;

    select *
    into v_subscription
    from public.subscriptions
    where lower(customer_email) = lower(btrim(p_customer_email))
    for update;
  end if;

  if v_subscription.id is null then
    update public.payment_events
    set
      processing_result = 'retryable_failure',
      error_message = 'Subscription not found'
    where id = v_event.id;

    return jsonb_build_object(
      'success', false,
      'retryable', true,
      'code', 'SUBSCRIPTION_NOT_FOUND',
      'event_id', v_event.id
    );
  end if;

  -- O evento auditado deve apontar para a mesma conta efetivamente mutada,
  -- mesmo quando metadata de usuário/e-mail recebida estava desatualizada.
  update public.payment_events
  set user_id = v_subscription.user_id
  where id = v_event.id;

  -- Um evento terminal de uma assinatura antiga não pode cancelar uma nova
  -- assinatura que reutiliza o mesmo usuário.
  if v_new_status <> 'active'
    and nullif(btrim(coalesce(p_subscription_id, '')), '') is not null
    and nullif(btrim(v_subscription.cakto_subscription_id), '') is not null
    and btrim(p_subscription_id)
      <> btrim(v_subscription.cakto_subscription_id)
  then
    update public.payment_events
    set
      processed = true,
      processed_at = now(),
      processing_result = 'ignored_different_subscription',
      error_message = ''
    where id = v_event.id;

    return jsonb_build_object(
      'success', true,
      'ignored_different_subscription', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  end if;

  v_out_of_order :=
    v_subscription.last_provider_event_at is not null
    and (
      v_subscription.last_provider_event_at > p_event_created_at
      or (
        v_subscription.last_provider_event_at = p_event_created_at
        and v_subscription.last_provider_event_rank >= v_event_rank
      )
    );

  if v_out_of_order then
    update public.payment_events
    set
      processed = true,
      processed_at = now(),
      processing_result = 'ignored_out_of_order',
      error_message = ''
    where id = v_event.id;

    return jsonb_build_object(
      'success', true,
      'ignored_out_of_order', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  end if;

  -- Estados terminais só podem voltar a ativo quando o provedor informa uma
  -- nova assinatura externa. Renovação tardia da mesma assinatura é ignorada.
  if v_subscription.status in ('canceled', 'refunded', 'chargeback')
    and v_new_status = 'active'
    and (
      nullif(btrim(coalesce(p_subscription_id, '')), '') is null
      or btrim(p_subscription_id)
        = btrim(v_subscription.cakto_subscription_id)
    )
  then
    update public.payment_events
    set
      processed = true,
      processed_at = now(),
      processing_result = 'ignored_invalid_transition',
      error_message = ''
    where id = v_event.id;

    return jsonb_build_object(
      'success', true,
      'ignored_invalid_transition', true,
      'event_id', v_event.id,
      'subscription_id', v_subscription.id,
      'status', v_subscription.status
    );
  end if;

  update public.subscriptions
  set
    status = v_new_status,
    cakto_order_id = coalesce(nullif(p_order_id, ''), cakto_order_id),
    cakto_subscription_id = coalesce(
      nullif(btrim(coalesce(p_subscription_id, '')), ''),
      cakto_subscription_id
    ),
    current_period_start = coalesce(
      p_current_period_start,
      current_period_start
    ),
    current_period_end = coalesce(p_current_period_end, current_period_end),
    last_payment_at = case
      when v_new_status = 'active' then p_event_created_at
      else last_payment_at
    end,
    canceled_at = case
      when v_new_status = 'canceled' then p_event_created_at
      when v_new_status = 'active' then null
      else canceled_at
    end,
    last_provider_event_at = p_event_created_at,
    last_provider_event_rank = v_event_rank,
    last_provider_event_id = btrim(p_external_event_id)
  where id = v_subscription.id
  returning * into v_subscription;

  update public.payment_events
  set
    processed = true,
    processed_at = now(),
    processing_result = 'applied',
    error_message = ''
  where id = v_event.id;

  return jsonb_build_object(
    'success', true,
    'event_id', v_event.id,
    'subscription_id', v_subscription.id,
    'status', v_subscription.status
  );
end;
$$;

revoke all on function public.process_subscription_event(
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
) from public, anon, authenticated;

grant execute on function public.process_subscription_event(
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
) to service_role;
