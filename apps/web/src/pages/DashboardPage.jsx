import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ArrowRight,
  Bell,
  BookHeart,
  BookOpen,
  Check,
  ChevronRight,
  Clock3,
  Heart,
  Leaf,
  Loader2,
  Lock,
  MessageCircleHeart,
  Play,
  Quote,
  Route,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';
import { useCurrentTrack } from '@/hooks/useCurrentTrack';
import {
  buildCheckoutUrl,
  describePlanPrice,
} from '@/lib/commerce';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

function countDaySteps(day) {
  if (!day) return 0;
  return [
    day.introduction,
    day.reflection,
    day.main_prayer,
    day.intention_prompt,
    day.spiritual_practice,
    day.closing_message,
  ].filter(Boolean).length;
}

const LIFE_RULE_PERIODS = {
  morning: 'Manhã',
  midday: 'Meio do dia',
  evening: 'Noite',
  anytime: 'Em qualquer momento',
};

function formatLifeRuleTime(rule) {
  const preferredTime = rule?.preferred_time?.slice(0, 5);
  if (preferredTime) return `Às ${preferredTime}`;
  return LIFE_RULE_PERIODS[rule?.preferred_period] || 'Em qualquer momento';
}

export default function DashboardPage() {
  const { profile, hasPremium, trialCountdown, subscription, user } = useAuth();
  const { get } = useAdminApi();
  const getRef = useRef(get);
  const { data: currentTrack, loading: trackLoading, error: trackError } = useCurrentTrack(true);
  const [weekCount, setWeekCount] = useState(0);
  const [lifeRule, setLifeRule] = useState(null);
  const [lifeRuleLoading, setLifeRuleLoading] = useState(true);
  const [lifeRuleError, setLifeRuleError] = useState(null);

  useEffect(() => {
    getRef.current = get;
  }, [get]);

  useEffect(() => {
    let active = true;

    if (!user?.id) {
      setLifeRule(null);
      setLifeRuleLoading(false);
      return () => {
        active = false;
      };
    }

    setLifeRuleLoading(true);
    setLifeRuleError(null);

    getRef
      .current('/api/user/home')
      .then((home) => {
        if (active) {
          setLifeRule(home?.life_rule || null);
          setWeekCount(home?.progress?.week_count || 0);
        }
      })
      .catch((error) => {
        if (!active) return;
        setLifeRule(null);
        setLifeRuleError(error);
      })
      .finally(() => {
        if (active) setLifeRuleLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const dateLabel = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const name = profile?.first_name || user?.name?.split(' ')[0] || 'amigo';
  const checkoutUrl = useMemo(
    () => buildCheckoutUrl({ user, profile, source: 'dashboard' }),
    [user, profile],
  );
  const currentDay = currentTrack?.progress?.current_day || 1;
  const dayData = currentTrack?.day;
  const trackData = currentTrack?.track;
  const totalSteps = countDaySteps(dayData);
  const nextTime = lifeRule
    ? formatLifeRuleTime(lifeRule)
    : profile?.moments?.[0] || 'No seu melhor momento';
  const nextDuration = lifeRule?.estimated_minutes || profile?.duration || 5;
  const showPremiumCard =
    !trackLoading &&
    !trackError &&
    ['locked', 'premium_available'].includes(currentTrack?.state);

  const isTrialExpired =
    subscription &&
    (['expired', 'canceled', 'past_due', 'refunded', 'chargeback'].includes(subscription.status) ||
      (subscription.status === 'trialing' &&
        subscription.trial_ends_at &&
        new Date(subscription.trial_ends_at) <= new Date()));

  return (
    <div className="relative overflow-hidden px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Início — Casa de São Bento</title>
        <meta
          name="description"
          content="Sua oração de hoje e sua Regra de Vida na Casa de São Bento."
        />
      </Helmet>

      <div
        className="pointer-events-none absolute -right-24 -top-32 h-80 w-80 rounded-full bg-gold/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm capitalize text-muted-foreground">{dateLabel}</p>
            <h1 className="mt-1 font-serif-display text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
              {getGreeting()}, {name}.
            </h1>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              A Casa está aberta. Reserve este momento para estar na presença de Deus.
            </p>
          </div>
          <Link
            to="/app/configuracoes"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-gold hover:text-primary"
            aria-label="Configurar lembretes"
          >
            <Bell className="h-5 w-5" />
          </Link>
        </header>

        {hasPremium && trialCountdown && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-gold/25 bg-card/80 px-4 py-3 shadow-sm">
            <Timer className="h-4 w-4 shrink-0 text-gold" />
            <p className="min-w-48 flex-1 text-sm text-foreground">
              Seu período de acolhida termina em{' '}
              <strong>{trialCountdown.hours}h {trialCountdown.minutes}min</strong>.
            </p>
            {checkoutUrl && (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-semibold text-primary underline decoration-gold/60 underline-offset-4"
              >
                Conhecer o plano
              </a>
            )}
          </div>
        )}

        <section className="mt-7 grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.8fr)]">
          {showPremiumCard ? (
            <PremiumCard checkoutUrl={checkoutUrl} expired={isTrialExpired} />
          ) : (
            <DailyPrayerCard
              loading={trackLoading}
              error={trackError}
              state={currentTrack?.state}
              track={trackData}
              day={dayData}
              currentDay={currentDay}
              totalSteps={totalSteps}
            />
          )}

          <RuleOfLifeCard
            rule={lifeRule}
            loading={lifeRuleLoading}
            error={lifeRuleError}
          />
        </section>

        <section className="mt-8">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
                Um passo de cada vez
              </p>
              <h2 className="mt-1 font-serif-display text-2xl font-semibold text-primary">
                Sua vida espiritual
              </h2>
            </div>
            <Link
              to="/app/progresso"
              className="hidden items-center gap-1 text-sm font-medium text-primary hover:text-gold sm:flex"
            >
              Ver progresso <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <SmallStat
              icon={Leaf}
              label="Constância"
              value={`${weekCount} dias`}
              detail="Sem pressa, sem culpa"
            />
            <SmallStat
              icon={Check}
              label="Nesta semana"
              value={`${weekCount} momentos`}
              detail="Tempo reservado"
            />
            <SmallStat
              icon={Route}
              label="Caminho atual"
              value={trackData?.title || 'Preparando'}
              detail={trackData ? `Dia ${currentDay} de 7` : 'Aguarde um instante'}
            />
            <SmallStat
              icon={Clock3}
              label="Próximo horário"
              value={nextTime}
              detail={`${nextDuration} minutos`}
            />
          </div>
        </section>

        <section className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif-display text-2xl font-semibold text-primary">
                Entre na Casa
              </h2>
              <Link to="/app/biblioteca" className="text-sm font-medium text-muted-foreground hover:text-primary">
                Ver biblioteca
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <QuickLink
                to="/app/biblioteca"
                icon={BookOpen}
                title="Biblioteca da Casa"
                text="Orações, áudios e leituras para o seu momento."
              />
              <QuickLink
                to="/app/intencoes"
                icon={Target}
                title="Minhas intenções"
                text="Guarde em silêncio aquilo que você entrega a Deus."
              />
              <QuickLink
                to="/app/favoritas"
                icon={Heart}
                title="Meus favoritos"
                text="Encontre novamente as orações que acompanham você."
              />
              <QuickLink
                to="/app/caminhos"
                icon={BookHeart}
                title="Caminhos de 7 dias"
                text="Percursos breves de oração, reflexão e prática."
              />
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[28px] border border-gold/20 bg-secondary/55 p-6 sm:p-7">
            <Quote className="absolute -right-2 -top-3 h-24 w-24 text-gold/10" strokeWidth={1} />
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
              Palavra para hoje
            </p>
            <blockquote className="mt-5 font-serif-display text-2xl font-medium leading-snug text-primary sm:text-3xl">
              “Comece fazendo o necessário; depois, faça o possível — sempre com o coração em Deus.”
            </blockquote>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              Reflexão autoral inspirada no espírito de constância cristã.
            </p>
            <div className="mt-6 h-px w-16 bg-gold/50" />
          </div>
        </section>
      </div>
    </div>
  );
}

function DailyPrayerCard({ loading, error, state, track, day, currentDay, totalSteps }) {
  if (loading) {
    return (
      <div className="flex min-h-[360px] items-center justify-center rounded-[32px] bg-primary text-primary-foreground shadow-xl shadow-primary/10">
        <div className="text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-gold" />
          <p className="mt-3 text-sm text-primary-foreground/65">Preparando seu momento de oração…</p>
        </div>
      </div>
    );
  }

  if (state === 'all_completed') {
    return (
      <div className="flex min-h-[360px] flex-col justify-center rounded-[32px] border border-gold/25 bg-card p-8">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
          <Check className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
          Caminhos percorridos
        </p>
        <h2 className="mt-2 font-serif-display text-3xl font-semibold text-primary">
          Você chegou até aqui com constância.
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
          Seus Caminhos disponíveis foram concluídos. Visite o catálogo para rever seu
          percurso e descobrir o que chegará à Casa.
        </p>
        <Link
          to="/app/caminhos"
          className="mt-6 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
        >
          Ver meus Caminhos <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  if (error || !track || !day) {
    return (
      <div className="flex min-h-[360px] flex-col justify-center rounded-[32px] border border-border bg-card p-8">
        <Sparkles className="h-7 w-7 text-gold" />
        <h2 className="mt-5 font-serif-display text-3xl font-semibold text-primary">
          Estamos preparando a Casa
        </h2>
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
          {error?.message || 'Seu próximo Caminho aparecerá aqui assim que estiver disponível.'}
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-[360px] overflow-hidden rounded-[32px] bg-primary p-7 text-primary-foreground shadow-xl shadow-primary/10 sm:p-9">
      <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-gold/15" />
      <div className="absolute -right-8 -top-16 h-56 w-56 rounded-full border border-gold/10" />
      <div className="absolute bottom-0 right-8 h-36 w-px bg-gradient-to-t from-gold/0 via-gold/25 to-gold/0" />

      <div className="relative flex h-full flex-col">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
            <Sparkles className="h-4 w-4" /> Oração de hoje
          </p>
          <span className="rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-3 py-1 text-xs text-primary-foreground/70">
            Dia {currentDay} de 7
          </span>
        </div>

        <div className="mt-8 max-w-xl">
          <p className="text-sm text-primary-foreground/55">{track.title}</p>
          <h2 className="mt-2 font-serif-display text-4xl font-semibold leading-[1.05] sm:text-5xl">
            {day.title}
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/68">
            {day.introduction || track.description || 'Um momento de silêncio, Palavra e oração preparado para você.'}
          </p>
        </div>

        <div className="mt-auto pt-8">
          <div className="mb-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-primary-foreground/60">
            <span className="flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-gold" />
              {day.estimated_minutes || 7} minutos
            </span>
            <span className="flex items-center gap-1.5">
              <MessageCircleHeart className="h-4 w-4 text-gold" />
              {totalSteps || 1} etapas
            </span>
          </div>
          <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
            <Link
              to="/app/rotina"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-primary transition-transform hover:-translate-y-0.5 sm:w-auto"
            >
              <Play className="h-4 w-4 fill-current" /> Começar oração
            </Link>
            <SevenDayProgress currentDay={currentDay} />
          </div>
        </div>
      </div>
    </div>
  );
}

function SevenDayProgress({ currentDay }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Dia ${currentDay} de 7`}>
      {Array.from({ length: 7 }, (_, index) => {
        const day = index + 1;
        const complete = day < currentDay;
        const active = day === currentDay;
        return (
          <span
            key={day}
            className={`flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-semibold ${
              complete
                ? 'border-gold bg-gold text-primary'
                : active
                  ? 'border-gold text-gold'
                  : 'border-primary-foreground/15 text-primary-foreground/35'
            }`}
          >
            {complete ? <Check className="h-3.5 w-3.5" /> : day}
          </span>
        );
      })}
    </div>
  );
}

function RuleOfLifeCard({ rule, loading, error }) {
  if (loading) {
    return (
      <div
        className="flex min-h-[360px] items-center justify-center rounded-[28px] border border-border bg-card p-6 shadow-sm"
        aria-busy="true"
      >
        <div className="text-center" role="status">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-gold" aria-hidden="true" />
          <p className="mt-3 text-sm text-muted-foreground">Carregando sua Regra de Vida…</p>
        </div>
      </div>
    );
  }

  if (error || !rule) {
    return (
      <div className="flex min-h-[360px] flex-col justify-center rounded-[28px] border border-border bg-card p-6 shadow-sm">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
          Sua Regra de Vida
        </p>
        <h2 className="mt-1 font-serif-display text-2xl font-semibold text-primary">
          {error ? 'Sua Regra não pôde ser carregada' : 'Crie sua Regra Essencial'}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {error
            ? 'Entre novamente na sua Regra para tentar carregar os dados.'
            : 'Escolha um horário e práticas possíveis para sustentar sua constância.'}
        </p>
        <Link
          to="/app/regra"
          className="mt-5 flex min-h-11 items-center justify-between text-sm font-semibold text-primary"
        >
          {error ? 'Abrir minha Regra' : 'Criar minha Regra'}
          <ChevronRight className="h-4 w-4 text-gold" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const enabledItems = (rule.life_rule_items || []).filter(
    (item) => item.enabled !== false,
  );
  const itemsDuration = enabledItems.reduce(
    (sum, item) => sum + (Number(item.estimated_minutes) || 0),
    0,
  );
  const duration = Number(rule.estimated_minutes) || itemsDuration || 5;

  return (
    <div
      className="rounded-[28px] border border-border bg-card p-6 shadow-sm"
      aria-label={`Regra de Vida: ${rule.name}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider ${
            rule.status === 'paused'
              ? 'bg-secondary text-muted-foreground'
              : 'bg-success/10 text-success'
          }`}
        >
          {rule.status === 'paused' ? 'Pausada' : 'Ativa'}
        </span>
      </div>
      <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
        Sua Regra de Vida
      </p>
      <h2 className="mt-1 font-serif-display text-2xl font-semibold text-primary">
        {rule.name}
      </h2>
      <div className="mt-5 space-y-3 border-t border-border/70 pt-4">
        <RuleRow label="Horário" value={formatLifeRuleTime(rule)} />
        <RuleRow label="Duração" value={`${duration} minutos`} />
      </div>
      <div className="mt-4 border-y border-border/70 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Práticas de hoje
        </p>
        {enabledItems.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {enabledItems.slice(0, 3).map((item) => (
              <li
                key={item.id || `${item.position}-${item.label}`}
                className="flex items-center gap-2 text-sm text-foreground"
              >
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                <span className="text-xs text-muted-foreground">
                  {item.estimated_minutes} min
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma prática ativa neste momento.
          </p>
        )}
      </div>
      <Link
        to="/app/regra"
        className="mt-5 flex min-h-11 items-center justify-between text-sm font-semibold text-primary"
      >
        Ver minha Regra de Vida
        <ChevronRight className="h-4 w-4 text-gold" aria-hidden="true" />
      </Link>
    </div>
  );
}

function RuleRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] text-right font-medium text-foreground">{value}</span>
    </div>
  );
}

function PremiumCard({ checkoutUrl, expired }) {
  return (
    <div className="flex min-h-[360px] flex-col justify-center rounded-[32px] bg-primary p-8 text-primary-foreground shadow-xl shadow-primary/10 sm:p-10">
      <Lock className="h-7 w-7 text-gold" />
      <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">
        {expired ? 'Seu período de acolhida terminou' : 'Conteúdo Premium'}
      </p>
      <h2 className="mt-2 max-w-xl font-serif-display text-4xl font-semibold leading-tight">
        Continue construindo sua Regra de Vida.
      </h2>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-primary-foreground/65">
        Retome seus Caminhos, orações e conteúdos. {describePlanPrice()}
      </p>
      {checkoutUrl ? (
        <a
          href={checkoutUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-7 inline-flex w-fit items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-primary"
        >
          Continuar na Casa <ArrowRight className="h-4 w-4" />
        </a>
      ) : (
        <Link
          to="/app/ajuda"
          className="mt-7 inline-flex w-fit items-center gap-2 rounded-full border border-gold/50 px-6 py-3.5 text-sm font-semibold text-primary-foreground"
        >
          Consultar o suporte <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

function SmallStat({ icon: Icon, label, value, detail }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5">
      <Icon className="h-5 w-5 text-gold" strokeWidth={1.8} />
      <p className="mt-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 line-clamp-2 font-serif-display text-xl font-semibold leading-tight text-primary">
        {value}
      </p>
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </div>
  );
}

function QuickLink({ to, icon: Icon, title, text }) {
  return (
    <Link
      to={to}
      className="group flex min-h-32 gap-4 rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
      </div>
      <div>
        <h3 className="font-serif-display text-lg font-semibold text-primary">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </Link>
  );
}
