import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Crown,
  Goal,
  Leaf,
  LifeBuoy,
  Loader2,
  Mail,
  Save,
  ScrollText,
  Settings,
  ShieldAlert,
  Tag,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || '';

const SUBSCRIPTION_LABELS = {
  active: 'Assinatura ativa',
  trialing: 'Período inicial',
  expired: 'Período encerrado',
  canceled: 'Assinatura cancelada',
  past_due: 'Pagamento pendente',
  refunded: 'Reembolso registrado',
  chargeback: 'Contestação registrada',
};

const HELP_ITEMS = [
  {
    question: 'Como meu Caminho é escolhido?',
    answer:
      'A Casa considera as preferências guardadas no onboarding, os Caminhos já concluídos e o conteúdo atualmente publicado. Quando não houver outra opção gratuita disponível, o aplicativo informa isso sem iniciar uma assinatura.',
  },
  {
    question: 'Posso mudar minha Regra de Vida?',
    answer:
      'Sim. Na página Regra, você pode ajustar o nome, o horário e as práticas. As mudanças salvas aparecem novamente no Início.',
  },
  {
    question: 'O que acontece quando um recurso é Premium?',
    answer:
      'O aplicativo identifica o bloqueio antes de abrir o recurso. Conteúdos marcados como gratuitos permanecem separados dos recursos Premium.',
  },
  {
    question: 'Como altero aparência e preferências de contato?',
    answer:
      'Abra Configurações para escolher o tema, o tamanho da fonte e revisar o consentimento de contato disponível na sua conta.',
  },
];

function normalizeItems(items) {
  if (!Array.isArray(items)) return [];
  return items
    .map((item) => {
      const value = typeof item === 'string' ? item : item?.label || item?.name || '';
      return String(value).trim().replaceAll('_', ' ').replaceAll('-', ' ');
    })
    .filter(Boolean);
}

function subscriptionLabel(status) {
  if (!status) return 'Sem assinatura ativa';
  return SUBSCRIPTION_LABELS[status] || 'Situação disponível em Configurações';
}

function initials(name) {
  const parts = String(name || 'Peregrino')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('pt-BR');
  return `${parts[0][0]}${parts.at(-1)[0]}`.toLocaleUpperCase('pt-BR');
}

function FormMessage({ id, children, tone = 'error', messageRef }) {
  if (!children) return null;
  const isError = tone === 'error';

  return (
    <div
      id={id}
      ref={messageRef}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      tabIndex={isError ? -1 : undefined}
      className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
        isError
          ? 'border-destructive/30 bg-destructive/5 text-destructive'
          : 'border-[hsl(var(--success)/0.25)] bg-[hsl(var(--success)/0.10)] text-foreground'
      }`}
    >
      {children}
    </div>
  );
}

export function ProfilePage() {
  const { user, profile, subscription, hasPremium, trialCountdown, updateProfile } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const errorRef = useRef(null);

  useEffect(() => {
    setFirstName(profile?.first_name || user?.name?.split(' ')[0] || '');
  }, [profile?.first_name, user?.name]);

  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  const saveName = async (event) => {
    event.preventDefault();
    const value = firstName.trim();
    setError('');
    setNotice('');

    if (!value) {
      setError('Informe o nome que deseja usar dentro da Casa.');
      return;
    }

    try {
      setSaving(true);
      await updateProfile({ first_name: value });
      setFirstName(value);
      setNotice('Seu nome foi atualizado.');
    } catch {
      setError('Não foi possível salvar seu nome agora. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const displayName = profile?.first_name || user?.name || 'Peregrino';
  const goals = normalizeItems(profile?.goals);
  const practices = normalizeItems(profile?.practices);
  const prayerTags = normalizeItems(profile?.prayer_tags);

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Perfil — Casa de São Bento</title>
        <meta
          name="description"
          content="Revise seu nome, preferências espirituais e situação de acesso."
        />
      </Helmet>

      <div className="mx-auto max-w-6xl">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
              <UserRound className="h-4 w-4" aria-hidden="true" /> Sua presença na Casa
            </p>
            <h1 className="mt-3 font-serif-display text-4xl font-semibold leading-none text-primary sm:text-5xl">
              Perfil
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Revise como deseja ser chamado e veja as preferências que ajudam a organizar
              sua experiência.
            </p>
          </div>
          <div
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-[hsl(var(--gold-light-hsl)/0.3)] bg-[hsl(var(--obsidian-hsl))] font-serif-display text-2xl font-semibold text-[hsl(var(--gold-light-hsl))]"
            aria-label={`Iniciais de ${displayName}`}
          >
            {initials(displayName)}
          </div>
        </header>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)]">
          <div className="space-y-5">
            <section className="rounded-[1.75rem] border border-border bg-card p-5 shadow-sm sm:p-7">
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold">
                  Dados da conta
                </p>
                <h2 className="mt-2 font-serif-display text-2xl font-semibold text-primary">
                  Como a Casa chama você
                </h2>
              </div>

              <form onSubmit={saveName} className="mt-6 space-y-4" aria-busy={saving}>
                <div>
                  <label htmlFor="profile-first-name" className="text-sm font-semibold text-foreground">
                    Nome de preferência
                  </label>
                  <input
                    id="profile-first-name"
                    name="given-name"
                    type="text"
                    value={firstName}
                    onChange={(event) => {
                      setFirstName(event.target.value);
                      setNotice('');
                    }}
                    required
                    maxLength={80}
                    autoComplete="given-name"
                    disabled={saving}
                    aria-invalid={!!error}
                    aria-describedby={error ? 'profile-error' : notice ? 'profile-notice' : undefined}
                    className="mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 text-base text-foreground outline-none transition focus:border-gold focus:ring-2 focus:ring-[hsl(var(--gold-readable-hsl)/0.14)] disabled:opacity-60 sm:text-sm"
                  />
                </div>

                <div>
                  <p className="text-sm font-semibold text-foreground">E-mail da conta</p>
                  <p className="mt-2 min-h-12 break-all rounded-xl border border-border bg-secondary/45 px-4 py-3 text-sm text-muted-foreground">
                    {user?.email || 'E-mail indisponível'}
                  </p>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    A alteração de e-mail não está disponível nesta tela.
                  </p>
                </div>

                <FormMessage id="profile-error" messageRef={errorRef}>
                  {error}
                </FormMessage>
                <FormMessage id="profile-notice" tone="success">
                  {notice}
                </FormMessage>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  {saving ? 'Salvando…' : 'Salvar nome'}
                </button>
              </form>
            </section>

            <section aria-labelledby="profile-preferences-title">
              <div className="mb-4">
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold">
                  Onboarding
                </p>
                <h2
                  id="profile-preferences-title"
                  className="mt-1 font-serif-display text-2xl font-semibold text-primary"
                >
                  Suas preferências
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <PreferenceCard
                  icon={Goal}
                  title="O que deseja fortalecer"
                  items={goals}
                  empty="Nenhum objetivo foi guardado."
                />
                <PreferenceCard
                  icon={Leaf}
                  title="Práticas preferidas"
                  items={practices}
                  empty="Nenhuma prática foi guardada."
                />
                <PreferenceCard
                  icon={Tag}
                  title="Tags de oração"
                  items={prayerTags}
                  empty="As tags aparecerão após o onboarding."
                  className="md:col-span-2"
                />
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="relative overflow-hidden rounded-[1.75rem] border border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] p-6 text-[hsl(var(--claustro-hsl))] shadow-xl shadow-black/10">
              <div
                className="pointer-events-none absolute -right-14 -top-16 h-44 w-44 rounded-full border border-[hsl(var(--gold-light-hsl)/0.14)]"
                aria-hidden="true"
              />
              <div className="relative">
                <Crown className="h-6 w-6 text-[hsl(var(--gold-light-hsl))]" aria-hidden="true" />
                <p className="mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-light-hsl))]">
                  Seu acesso
                </p>
                <h2 className="mt-2 font-serif-display text-3xl font-semibold">
                  {hasPremium ? 'Premium disponível' : 'Núcleo gratuito'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
                  {subscriptionLabel(subscription?.status)}
                  {trialCountdown
                    ? ` · ${trialCountdown.hours}h ${trialCountdown.minutes}min restantes no período inicial.`
                    : '.'}
                </p>
                <Link
                  to="/app/configuracoes"
                  className="mt-6 inline-flex min-h-11 w-full items-center justify-between rounded-full bg-[hsl(var(--gold-action-hsl))] px-5 text-sm font-semibold text-[hsl(var(--obsidian-hsl))]"
                >
                  Ver configurações
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section className="rounded-[1.75rem] border border-border bg-card p-6">
              <p className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-gold">
                Atalhos
              </p>
              <div className="mt-4 space-y-2">
                <ProfileLink
                  to="/app/regra"
                  icon={ScrollText}
                  title="Minha Regra de Vida"
                  description="Horário, duração e práticas"
                />
                <ProfileLink
                  to="/app/configuracoes"
                  icon={Settings}
                  title="Configurações"
                  description="Aparência, dados e acesso"
                />
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function PreferenceCard({ icon: Icon, title, items, empty, className = '' }) {
  return (
    <article className={`rounded-2xl border border-border bg-card p-5 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-gold">
          <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h3 className="font-serif-display text-xl font-semibold text-primary">{title}</h3>
      </div>
      {items.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={title}>
          {items.map((item) => (
            <li
              key={item}
              className="rounded-full border border-border bg-secondary/55 px-3 py-1.5 text-xs capitalize text-foreground"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
          {empty}
        </p>
      )}
    </article>
  );
}

function ProfileLink({ to, icon: Icon, title, description }) {
  return (
    <Link
      to={to}
      className="group flex min-h-16 items-center gap-3 rounded-xl border border-transparent px-3 py-2 transition hover:border-border hover:bg-secondary/50"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-gold">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
      </span>
      <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

export function HelpPage() {
  const supportHref = SUPPORT_EMAIL
    ? `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Ajuda — Casa de São Bento')}`
    : '';

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Ajuda — Casa de São Bento</title>
        <meta
          name="description"
          content="Encontre orientações de uso e os canais de suporte disponíveis."
        />
      </Helmet>

      <div className="mx-auto max-w-5xl">
        <header className="max-w-2xl">
          <p className="flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-gold">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" /> Estamos por perto
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold leading-none text-primary sm:text-5xl">
            Ajuda
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Consulte respostas sobre o uso da Casa ou entre em contato pelo canal
            configurado.
          </p>
        </header>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(280px,0.75fr)]">
          <section aria-labelledby="help-questions-title">
            <h2 id="help-questions-title" className="sr-only">
              Perguntas frequentes
            </h2>
            <div className="space-y-3">
              {HELP_ITEMS.map(({ question, answer }) => (
                <details key={question} className="group rounded-2xl border border-border bg-card">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown
                      className="h-4 w-4 shrink-0 text-gold transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">
                    {answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-[1.75rem] border border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] p-6 text-[hsl(var(--claustro-hsl))]">
              <Mail className="h-6 w-6 text-[hsl(var(--gold-light-hsl))]" aria-hidden="true" />
              <p className="mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-light-hsl))]">
                Suporte
              </p>
              <h2 className="mt-2 font-serif-display text-3xl font-semibold">
                Precisa falar conosco?
              </h2>
              {SUPPORT_EMAIL ? (
                <>
                  <p className="mt-3 break-all text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
                    Envie sua dúvida para {SUPPORT_EMAIL}. Não há prazo de resposta
                    prometido nesta versão.
                  </p>
                  <a
                    href={supportHref}
                    className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[hsl(var(--gold-action-hsl))] px-5 text-sm font-semibold text-[hsl(var(--obsidian-hsl))]"
                  >
                    Escrever para o suporte <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </>
              ) : (
                <p
                  className="mt-3 rounded-xl border border-[hsl(var(--border-dark-hsl))] p-4 text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]"
                  role="status"
                >
                  O e-mail de suporte ainda não foi configurado. Para assuntos de
                  contratação, consulte os canais exibidos no checkout utilizado.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-card p-5">
              <ShieldAlert className="h-5 w-5 text-gold" aria-hidden="true" />
              <h2 className="mt-4 font-serif-display text-xl font-semibold text-primary">
                Apoio urgente
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                A Casa não substitui acompanhamento religioso, psicológico ou médico. Em
                uma situação grave ou imediata, procure uma pessoa de confiança e os
                serviços profissionais ou emergenciais da sua região.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function CrossMark() {
  return (
    <svg className="h-7 w-7" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M11.5 39V22.5C11.5 13.8 17.1 8 24 8s12.5 5.8 12.5 14.5V39"
        stroke="currentColor"
        strokeWidth="1.3"
        opacity="0.5"
      />
      <path d="M24 14v22M17.5 22.5h13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M15 39h18" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
    </svg>
  );
}

function LegalPage({ title, description, children }) {
  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--claustro-hsl))] text-[hsl(var(--ink-hsl))]">
      <Helmet>
        <title>{title} — Casa de São Bento</title>
        <meta name="description" content={description} />
      </Helmet>

      <header className="border-b border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--claustro-hsl))]">
        <div className="mx-auto flex min-h-[4.5rem] max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-3 rounded-xl"
            aria-label="Casa de São Bento — página inicial"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full border border-[hsl(var(--gold-light-hsl)/0.42)] bg-[hsl(var(--vigil-hsl))] text-[hsl(var(--gold-light-hsl))]">
              <CrossMark />
            </span>
            <span className="hidden font-serif-display text-xl font-semibold min-[390px]:inline">
              Casa de São Bento
            </span>
          </Link>
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm text-[hsl(var(--copy-muted-dark-hsl))] hover:text-[hsl(var(--gold-light-hsl))]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Voltar
          </Link>
        </div>
      </header>

      <main className="px-4 py-10 sm:px-6 sm:py-14">
        <article className="mx-auto max-w-3xl">
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-readable-hsl))]">
            Documento institucional
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold leading-tight sm:text-5xl">
            {title}
          </h1>

          <div
            className="mt-7 rounded-2xl border border-[hsl(var(--gold-readable-hsl)/0.34)] bg-[hsl(var(--gold-action-hsl)/0.12)] p-5"
            role="note"
            aria-label="Aviso sobre a situação jurídica deste documento"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[hsl(var(--gold-readable-hsl))]" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[hsl(var(--ink-hsl))]">
                  Minuta em elaboração
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[hsl(var(--copy-muted-hsl))]">
                  Este é um texto provisório, sem revisão jurídica final. Ele deve ser
                  avaliado e aprovado por profissional habilitado antes do lançamento
                  comercial ou de ser tratado como versão definitiva.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-8 rounded-[1.75rem] border border-[hsl(var(--border-light-hsl))] bg-[hsl(var(--parchment-hsl))] p-5 shadow-sm sm:p-8">
            {children}
          </div>

          <nav
            className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-[hsl(var(--gold-readable-hsl))]"
            aria-label="Outros documentos"
          >
            <Link className="underline-offset-4 hover:underline" to="/termos">
              Termos de uso
            </Link>
            <Link className="underline-offset-4 hover:underline" to="/privacidade">
              Privacidade
            </Link>
            <Link className="underline-offset-4 hover:underline" to="/cancelamento">
              Assinatura e cancelamento
            </Link>
          </nav>
        </article>
      </main>
    </div>
  );
}

function LegalSection({ title, children }) {
  return (
    <section>
      <h2 className="font-serif-display text-2xl font-semibold text-[hsl(var(--ink-hsl))]">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-[hsl(var(--copy-muted-hsl))]">
        {children}
      </div>
    </section>
  );
}

export function TermsPage() {
  return (
    <LegalPage
      title="Termos de uso"
      description="Minuta dos Termos de uso da Casa de São Bento."
    >
      <LegalSection title="Natureza do serviço">
        <p>
          A Casa de São Bento é uma ferramenta de apoio à rotina pessoal de oração. Ela
          não promete resultados espirituais específicos e não substitui acompanhamento
          religioso, médico ou psicológico.
        </p>
      </LegalSection>

      <LegalSection title="Conta e uso responsável">
        <p>
          O usuário deve fornecer dados corretos, proteger suas credenciais e utilizar o
          serviço de forma lícita e respeitosa. Esta minuta ainda precisa definir idade
          mínima, responsabilidades, suspensão e encerramento de conta.
        </p>
      </LegalSection>

      <LegalSection title="Conteúdos e acesso">
        <p>
          O aplicativo pode identificar recursos como gratuitos ou Premium. Preço, ciclo,
          renovação, formas de pagamento e demais condições comerciais devem ser
          apresentados antes de uma eventual contratação; esta minuta não fixa esses
          elementos.
        </p>
      </LegalSection>

      <LegalSection title="Pontos ainda sujeitos à revisão">
        <p>
          Propriedade intelectual, limitações de responsabilidade, legislação aplicável,
          solução de conflitos e regras de alteração do serviço ainda exigem redação e
          validação jurídica humana.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

export function PrivacyPage() {
  return (
    <LegalPage
      title="Política de privacidade"
      description="Minuta da Política de privacidade da Casa de São Bento."
    >
      <LegalSection title="Dados tratados pelo produto">
        <p>
          A operação atual pode envolver dados da conta, preferências informadas no
          onboarding, progresso, Regra de Vida, intenções pessoais, situação de acesso e,
          quando autorizado, dados de contato.
        </p>
        <p>
          Preferências espirituais podem revelar convicção religiosa e precisam de
          avaliação jurídica específica como dados potencialmente sensíveis.
        </p>
      </LegalSection>

      <LegalSection title="Finalidades observadas">
        <p>
          Os dados são usados tecnicamente para autenticar a conta, apresentar a jornada,
          guardar progresso e preferências e operar recursos solicitados pelo usuário.
          Bases legais e finalidades definitivas ainda devem ser documentadas.
        </p>
      </LegalSection>

      <LegalSection title="Direitos e segurança">
        <p>
          O produto oferece mecanismos de exportação e exclusão de conta em
          Configurações. Prazos de retenção, compartilhamentos, operador, controlador,
          encarregado, canal formal de direitos e procedimentos de incidente ainda
          precisam ser definidos e revisados à luz da LGPD.
        </p>
      </LegalSection>
    </LegalPage>
  );
}

export function CancellationPage() {
  return (
    <LegalPage
      title="Assinatura e cancelamento"
      description="Minuta sobre assinatura e cancelamento da Casa de São Bento."
    >
      <LegalSection title="Condições da contratação">
        <p>
          Quando houver oferta de assinatura, o preço, o ciclo, a forma de pagamento e os
          recursos incluídos devem ser exibidos antes da confirmação. Este documento não
          estabelece um valor ou condição comercial definitiva.
        </p>
      </LegalSection>

      <LegalSection title="Processamento e cancelamento">
        <p>
          O pagamento pode ser processado pelo provedor indicado no momento da
          contratação. O procedimento, o prazo de efetivação, o acesso após cancelamento
          e eventuais regras de reembolso devem corresponder ao que for informado nesse
          fluxo e ainda precisam de validação jurídica.
        </p>
      </LegalSection>

      <LegalSection title="Canal de apoio">
        <p>
          {SUPPORT_EMAIL
            ? `Dúvidas podem ser encaminhadas para ${SUPPORT_EMAIL}. Esse canal não substitui as condições apresentadas pelo provedor de pagamento.`
            : 'O e-mail de suporte ainda não está configurado. Os canais apresentados no fluxo de contratação devem ser consultados até a definição do atendimento oficial.'}
        </p>
      </LegalSection>
    </LegalPage>
  );
}
