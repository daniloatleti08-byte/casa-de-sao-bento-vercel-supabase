-- Casa de São Bento — Supabase schema
-- Execute no SQL Editor de um projeto Supabase novo.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text not null default '',
  goals text[] not null default '{}',
  feeling text not null default '',
  duration integer not null default 5 check (duration between 1 and 120),
  moments text[] not null default '{}',
  practices text[] not null default '{}',
  onboarding_done boolean not null default false,
  theme_mode text not null default 'light' check (theme_mode in ('light','dark')),
  font_scale numeric(3,2) not null default 1,
  streak integer not null default 0,
  last_prayed date,
  wa_country text not null default '55',
  wa_ddd text not null default '',
  wa_number text not null default '',
  wa_consent boolean not null default false,
  wa_consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  customer_email text not null default '',
  status text not null default 'trialing' check (status in ('trialing','active','expired','canceled','past_due','refunded','chargeback')),
  plan_code text not null default 'premium_monthly',
  price numeric(10,2) not null default 29.90,
  currency text not null default 'BRL',
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '48 hours'),
  trial_end_notified_at timestamptz,
  trial_notification_message_id text,
  cakto_order_id text,
  cakto_subscription_id text,
  current_period_start timestamptz,
  current_period_end timestamptz,
  last_payment_at timestamptz,
  canceled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.routine_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  theme text not null default '',
  feeling_after text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.prayer_intentions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  category text not null default '',
  status text not null default 'ativa' check (status in ('ativa','respondida','arquivada')),
  is_private boolean not null default true,
  in_routine boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prayer_id text not null,
  title text not null,
  body text not null default '',
  category text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, prayer_id)
);

create table if not exists public.payment_events (
  id uuid primary key default gen_random_uuid(),
  external_event_id text not null unique,
  provider text not null default 'cakto',
  event_type text not null,
  user_id uuid references auth.users(id) on delete set null,
  customer_email text not null default '',
  order_id text not null default '',
  subscription_id text not null default '',
  payload jsonb not null default '{}'::jsonb,
  processed boolean not null default false,
  processed_at timestamptz,
  error_message text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.prayer_routines (
  id uuid primary key default gen_random_uuid(),
  day_number integer,
  title text not null,
  theme text not null default '',
  introduction text not null default '',
  scripture_reference text not null default '',
  scripture_paraphrase text not null default '',
  main_prayer text not null default '',
  intention_prompt text not null default '',
  spiritual_practice text not null default '',
  closing_message text not null default '',
  estimated_minutes integer not null default 7,
  moments text[] not null default '{}',
  feelings text[] not null default '{}',
  goals text[] not null default '{}',
  categories text[] not null default '{}',
  is_premium boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.prayer_routine_steps (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.prayer_routines(id) on delete cascade,
  position integer not null,
  step_type text not null,
  title text not null,
  guidance text not null default '',
  content text not null default '',
  estimated_minutes integer not null default 1,
  created_at timestamptz not null default now(),
  unique (routine_id, position)
);

create table if not exists public.user_daily_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  routine_id uuid references public.prayer_routines(id) on delete set null,
  generated_steps jsonb not null default '[]'::jsonb,
  included_intention_id uuid references public.prayer_intentions(id) on delete set null,
  feeling_before text not null default '',
  feeling_after text not null default '',
  started_at timestamptz,
  completed_at timestamptz,
  status text not null default 'ready' check (status in ('ready','started','completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  content_type text not null check (content_type in ('text','pdf','audio','video')),
  category text not null default '',
  text_content text not null default '',
  storage_path text not null default '',
  external_url text not null default '',
  thumbnail_path text not null default '',
  duration_seconds integer,
  page_count integer,
  is_premium boolean not null default true,
  active boolean not null default false,
  display_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id uuid not null references public.content_items(id) on delete cascade,
  progress_seconds integer not null default 0,
  progress_percentage numeric(5,2) not null default 0,
  completed boolean not null default false,
  completed_at timestamptz,
  last_accessed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, content_id)
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(select 1 from public.admin_users where user_id = check_user);
$$;

create or replace function public.has_premium_access(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists(
    select 1
    from public.subscriptions s
    where s.user_id = check_user
      and (
        s.status = 'active'
        or (s.status = 'trialing' and s.trial_ends_at > now())
      )
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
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
    user_id, customer_email, status, plan_code, price,
    trial_started_at, trial_ends_at
  ) values (
    new.id, coalesce(new.email, ''), 'trialing', 'premium_monthly', 29.90,
    now(), now() + interval '48 hours'
  ) on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.complete_daily_routine(p_theme text)
returns public.routine_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_yesterday date := v_today - 1;
  v_last date;
  v_streak integer;
  v_already_done boolean;
  v_completion public.routine_completions;
begin
  if v_user is null then raise exception 'not authenticated'; end if;
  if not public.has_premium_access(v_user) then raise exception 'premium required'; end if;

  select exists(
    select 1 from public.routine_completions where user_id = v_user and date = v_today
  ) into v_already_done;

  insert into public.routine_completions(user_id, date, theme)
  values (v_user, v_today, coalesce(p_theme, ''))
  on conflict (user_id, date) do update set theme = excluded.theme, updated_at = now()
  returning * into v_completion;

  if not v_already_done then
    select max(date) into v_last
    from public.routine_completions
    where user_id = v_user and date < v_today;

    select streak into v_streak from public.profiles where id = v_user for update;
    if v_last = v_yesterday then
      v_streak := greatest(coalesce(v_streak, 0), 1) + 1;
    else
      v_streak := 1;
    end if;

    update public.profiles set streak = v_streak, last_prayed = v_today where id = v_user;
  end if;
  return v_completion;
end;
$$;

-- Updated-at triggers
create trigger profiles_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
create trigger subscriptions_updated_at before update on public.subscriptions for each row execute procedure public.set_updated_at();
create trigger routine_completions_updated_at before update on public.routine_completions for each row execute procedure public.set_updated_at();
create trigger prayer_intentions_updated_at before update on public.prayer_intentions for each row execute procedure public.set_updated_at();
create trigger prayer_routines_updated_at before update on public.prayer_routines for each row execute procedure public.set_updated_at();
create trigger user_daily_routines_updated_at before update on public.user_daily_routines for each row execute procedure public.set_updated_at();
create trigger content_items_updated_at before update on public.content_items for each row execute procedure public.set_updated_at();
create trigger content_progress_updated_at before update on public.content_progress for each row execute procedure public.set_updated_at();

-- RLS
alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.subscriptions enable row level security;
alter table public.routine_completions enable row level security;
alter table public.prayer_intentions enable row level security;
alter table public.favorites enable row level security;
alter table public.payment_events enable row level security;
alter table public.prayer_routines enable row level security;
alter table public.prayer_routine_steps enable row level security;
alter table public.user_daily_routines enable row level security;
alter table public.content_items enable row level security;
alter table public.content_progress enable row level security;

create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "subscriptions_select_own" on public.subscriptions for select using (user_id = auth.uid());
create policy "completions_own" on public.routine_completions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "intentions_own" on public.prayer_intentions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "favorites_own" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "daily_routines_own" on public.user_daily_routines for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "content_progress_own" on public.content_progress for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "routines_read_allowed" on public.prayer_routines for select using (
  active and (not is_premium or public.has_premium_access(auth.uid()))
);
create policy "routine_steps_read_allowed" on public.prayer_routine_steps for select using (
  exists (
    select 1 from public.prayer_routines r
    where r.id = routine_id
      and r.active
      and (not r.is_premium or public.has_premium_access(auth.uid()))
  )
);
create policy "content_read_allowed" on public.content_items for select using (
  active and published_at is not null and published_at <= now()
  and (not is_premium or public.has_premium_access(auth.uid()))
);

create policy "admin_manage_routines" on public.prayer_routines for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_manage_steps" on public.prayer_routine_steps for all using (public.is_admin()) with check (public.is_admin());
create policy "admin_manage_content" on public.content_items for all using (public.is_admin()) with check (public.is_admin());

-- Least privilege grants
revoke all on public.admin_users from anon, authenticated;
revoke all on public.payment_events from anon, authenticated;
revoke insert, update, delete on public.subscriptions from anon, authenticated;

grant select on public.profiles, public.subscriptions, public.routine_completions,
  public.prayer_intentions, public.favorites, public.prayer_routines,
  public.prayer_routine_steps, public.user_daily_routines,
  public.content_items, public.content_progress to authenticated;

grant insert, update, delete on public.routine_completions, public.prayer_intentions,
  public.favorites, public.user_daily_routines, public.content_progress to authenticated;

grant update (first_name, goals, feeling, duration, moments, practices, onboarding_done,
  theme_mode, font_scale, wa_country, wa_ddd, wa_number, wa_consent, wa_consent_at)
  on public.profiles to authenticated;

grant execute on function public.is_admin(uuid) to authenticated;
grant execute on function public.has_premium_access(uuid) to authenticated;
grant execute on function public.complete_daily_routine(text) to authenticated;

-- Storage bucket for paid files. Private by default.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'premium-content', 'premium-content', false, 524288000,
  array['application/pdf','audio/mpeg','audio/mp4','audio/ogg','video/mp4','video/webm','image/jpeg','image/png','image/webp']
)
on conflict (id) do nothing;

create policy "admin_upload_premium_content"
on storage.objects for insert to authenticated
with check (bucket_id = 'premium-content' and public.is_admin());

create policy "admin_update_premium_content"
on storage.objects for update to authenticated
using (bucket_id = 'premium-content' and public.is_admin())
with check (bucket_id = 'premium-content' and public.is_admin());

create policy "admin_delete_premium_content"
on storage.objects for delete to authenticated
using (bucket_id = 'premium-content' and public.is_admin());
