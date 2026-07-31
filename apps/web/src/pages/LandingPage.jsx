import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Compass,
  Leaf,
  LockKeyhole,
  Menu,
  Route as RouteIcon,
  ScrollText,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { describePlanPrice } from '@/lib/commerce';

const SUPPORT_EMAIL = import.meta.env.VITE_SUPPORT_EMAIL || '';

const PILLARS = [
  {
    icon: Sparkles,
    eyebrow: 'Casa',
    title: 'Um ponto de retorno para hoje',
    description:
      'Ao entrar, você encontra o dia do seu Caminho e o próximo momento de oração sem precisar procurar entre muitas opções.',
  },
  {
    icon: RouteIcon,
    eyebrow: 'Caminhos',
    title: 'Sete dias, um passo de cada vez',
    description:
      'Cada Caminho reúne oração, reflexão e uma prática possível. O progresso acompanha o percurso sem ranking ou competição.',
  },
  {
    icon: ScrollText,
    eyebrow: 'Regra de Vida',
    title: 'Constância que cabe na rotina',
    description:
      'Escolha um horário, uma duração e práticas simples para formar sua Regra de Vida e voltar a ela também nos dias imperfeitos.',
  },
  {
    icon: BookOpen,
    eyebrow: 'Biblioteca',
    title: 'Conteúdo para aprofundar',
    description:
      'Encontre as orações e leituras já publicadas. O acervo cresce com novos conteúdos e identifica claramente o acesso gratuito ou Premium.',
  },
];

const FAQS = [
  {
    question: 'A Casa de São Bento é um aplicativo católico?',
    answer:
      'Sim. A experiência é inspirada na espiritualidade católica e na tradição beneditina. Ela apoia a oração pessoal e não substitui a vida sacramental nem o acompanhamento de um sacerdote ou diretor espiritual.',
  },
  {
    question: 'Preciso informar cartão para criar uma conta?',
    answer:
      'Não. O cadastro não solicita cartão. A conta recebe um período inicial de acesso Premium e, depois dele, os conteúdos gratuitos continuam disponíveis.',
  },
  {
    question: 'O que são os Caminhos de sete dias?',
    answer:
      'São percursos guiados com um tema central. A cada dia, você encontra uma sequência de preparação, reflexão, oração e prática espiritual.',
  },
  {
    question: 'O que é a Regra de Vida?',
    answer:
      'É uma organização pessoal e simples da prática diária: horário preferido, duração e pequenos compromissos de oração. Ela pode ser ajustada quando sua rotina mudar.',
  },
  {
    question: 'Todo o conteúdo da Biblioteca já está disponível?',
    answer:
      'A Biblioteca é um acervo em crescimento. O aplicativo mostra apenas o que estiver publicado e informa quando um item exige acesso Premium.',
  },
  {
    question: 'Como funciona o Premium?',
    answer: `Recursos identificados como Premium ficam disponíveis durante o período inicial e para assinantes. ${describePlanPrice()}`,
  },
  {
    question: 'Posso cancelar a assinatura?',
    answer:
      'Sim. As orientações de cancelamento e os canais de suporte ficam disponíveis nas páginas legais e de ajuda. Não há promessa de resultado espiritual vinculada à assinatura.',
  },
];

function CrossMark({ className = 'h-6 w-6' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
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

function Brand({ compact = false }) {
  return (
    <Link
      to="/"
      className="inline-flex min-h-11 items-center gap-3 rounded-xl text-[hsl(var(--claustro-hsl))]"
      aria-label="Casa de São Bento — página inicial"
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[hsl(var(--gold-light-hsl)/0.42)] bg-[hsl(var(--vigil-hsl))] text-[hsl(var(--gold-light-hsl))] shadow-[inset_0_0_0_3px_hsl(var(--obsidian-hsl))]">
        <CrossMark className="h-7 w-7" />
      </span>
      {!compact && (
        <span>
          <span className="block font-serif-display text-xl font-semibold leading-none">
            Casa de São Bento
          </span>
          <span className="mt-1 block text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-light-hsl))]">
            Oração e constância
          </span>
        </span>
      )}
    </Link>
  );
}

function Kicker({ children, light = false }) {
  return (
    <p
      className={`flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.2em] ${
        light ? 'text-[hsl(var(--gold-light-hsl))]' : 'text-gold'
      }`}
    >
      <span className="h-px w-8 bg-current" aria-hidden="true" />
      {children}
    </p>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <Helmet>
        <title>Casa de São Bento — oração e constância para cada dia</title>
        <meta
          name="description"
          content="Caminhos de sete dias, Regra de Vida e uma Biblioteca em crescimento para apoiar sua rotina pessoal de oração."
        />
      </Helmet>

      <a
        href="#conteudo"
        className="fixed left-3 top-3 z-[70] -translate-y-24 rounded-full bg-[hsl(var(--gold-action-hsl))] px-4 py-2 text-sm font-semibold text-[hsl(var(--obsidian-hsl))] transition-transform focus:translate-y-0"
      >
        Ir para o conteúdo
      </a>

      <Header />
      <main id="conteudo">
        <Hero />
        <Pillars />
        <HowItWorks />
        <BenedictineSection />
        <AccessSection />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}

function Header() {
  const [open, setOpen] = useState(false);

  const closeMenu = () => setOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl)/0.96)] text-[hsl(var(--claustro-hsl))] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Brand />

        <nav className="hidden items-center gap-7 text-sm text-[hsl(var(--copy-muted-dark-hsl))] lg:flex" aria-label="Navegação pública">
          <a className="transition-colors hover:text-[hsl(var(--gold-light-hsl))]" href="#experiencia">
            Experiência
          </a>
          <a className="transition-colors hover:text-[hsl(var(--gold-light-hsl))]" href="#como-funciona">
            Como funciona
          </a>
          <a className="transition-colors hover:text-[hsl(var(--gold-light-hsl))]" href="#acesso">
            Acesso
          </a>
          <a className="transition-colors hover:text-[hsl(var(--gold-light-hsl))]" href="#faq">
            Dúvidas
          </a>
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          <Link
            to="/entrar"
            className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-[hsl(var(--claustro-hsl))] transition-colors hover:text-[hsl(var(--gold-light-hsl))]"
          >
            Entrar
          </Link>
          <Link
            to="/cadastro"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[hsl(var(--gold-action-hsl))] px-5 text-sm font-semibold text-[hsl(var(--obsidian-hsl))] transition-transform hover:-translate-y-0.5"
          >
            Criar conta <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <button
          type="button"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-[hsl(var(--border-dark-hsl))] text-[hsl(var(--gold-light-hsl))] sm:hidden"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={open}
          aria-controls="menu-publico"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <nav
          id="menu-publico"
          className="border-t border-[hsl(var(--border-dark-hsl))] px-4 py-4 sm:hidden"
          aria-label="Navegação pública móvel"
        >
          <div className="mx-auto flex max-w-lg flex-col">
            {[
              ['#experiencia', 'Experiência'],
              ['#como-funciona', 'Como funciona'],
              ['#acesso', 'Acesso'],
              ['#faq', 'Dúvidas'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={closeMenu}
                className="flex min-h-11 items-center border-b border-[hsl(var(--border-dark-hsl)/0.6)] text-sm text-[hsl(var(--claustro-hsl))]"
              >
                {label}
              </a>
            ))}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/entrar"
                onClick={closeMenu}
                className="flex min-h-11 items-center justify-center rounded-full border border-[hsl(var(--border-dark-hsl))] text-sm font-semibold"
              >
                Entrar
              </Link>
              <Link
                to="/cadastro"
                onClick={closeMenu}
                className="flex min-h-11 items-center justify-center rounded-full bg-[hsl(var(--gold-action-hsl))] px-4 text-center text-sm font-semibold text-[hsl(var(--obsidian-hsl))]"
              >
                Criar conta
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--claustro-hsl))]">
      <div
        className="pointer-events-none absolute -right-32 -top-40 h-[34rem] w-[34rem] rounded-full border border-[hsl(var(--gold-light-hsl)/0.12)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-16 -top-24 h-[26rem] w-[26rem] rounded-full border border-[hsl(var(--gold-light-hsl)/0.08)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_75%_15%,hsl(var(--gold-light-hsl)/0.10),transparent_26rem)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.72fr)] lg:items-center lg:py-28">
        <div className="max-w-3xl">
          <Kicker light>Espiritualidade beneditina no cotidiano</Kicker>
          <h1 className="mt-6 font-serif-display text-5xl font-semibold leading-[0.98] tracking-[-0.035em] sm:text-6xl lg:text-7xl">
            Uma casa para voltar à oração,
            <span className="block text-[hsl(var(--gold-light-hsl))]">um dia de cada vez.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-base leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))] sm:text-lg">
            Encontre seu momento de hoje, percorra Caminhos de sete dias, organize uma
            Regra de Vida possível e aprofunde-se na Biblioteca da Casa.
          </p>
          <div className="mt-9 flex flex-col gap-3 min-[390px]:flex-row">
            <Link
              to="/cadastro"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[hsl(var(--gold-action-hsl))] px-7 text-sm font-semibold text-[hsl(var(--obsidian-hsl))] transition-transform hover:-translate-y-0.5"
            >
              Criar minha conta <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/entrar"
              className="inline-flex min-h-12 items-center justify-center rounded-full border border-[hsl(var(--border-dark-hsl))] px-7 text-sm font-semibold text-[hsl(var(--claustro-hsl))] transition-colors hover:border-[hsl(var(--gold-light-hsl)/0.6)]"
            >
              Já tenho uma conta
            </Link>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-[hsl(var(--copy-muted-dark-hsl))]">
            <ShieldCheck className="h-4 w-4 text-[hsl(var(--gold-light-hsl))]" aria-hidden="true" />
            Cadastro sem cartão. Recursos Premium são identificados antes do acesso.
          </p>
        </div>

        <ProductPreview />
      </div>
    </section>
  );
}

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[25rem]" aria-label="Prévia ilustrativa da experiência">
      <div
        className="absolute inset-x-12 -top-5 h-20 rounded-full bg-[hsl(var(--gold-light-hsl)/0.16)] blur-3xl"
        aria-hidden="true"
      />
      <div className="relative rounded-[2rem] border border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--vigil-hsl))] p-3 shadow-2xl shadow-black/40">
        <div className="rounded-[1.45rem] bg-[hsl(var(--claustro-hsl))] p-4 text-[hsl(var(--ink-hsl))] sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[0.65rem] capitalize text-[hsl(var(--copy-muted-hsl))]">
                seu momento de hoje
              </p>
              <p className="mt-0.5 font-serif-display text-xl font-semibold">
                A Casa está aberta.
              </p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--gold-light-hsl))]">
              <CrossMark className="h-7 w-7" />
            </span>
          </div>

          <div className="mt-5 overflow-hidden rounded-[1.4rem] bg-[hsl(var(--obsidian-hsl))] p-5 text-[hsl(var(--claustro-hsl))]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--gold-light-hsl))]">
                Caminho atual
              </p>
              <span className="text-[0.65rem] text-[hsl(var(--copy-muted-dark-hsl))]">
                Dia 2 de 7
              </span>
            </div>
            <p className="mt-5 text-xs text-[hsl(var(--copy-muted-dark-hsl))]">
              Paz e perseverança
            </p>
            <h2 className="mt-1 font-serif-display text-3xl font-semibold leading-none">
              Recomeçar com fé
            </h2>
            <div className="mt-5 flex items-center gap-2 text-xs text-[hsl(var(--copy-muted-dark-hsl))]">
              <Clock3 className="h-4 w-4 text-[hsl(var(--gold-light-hsl))]" aria-hidden="true" />
              7 minutos
            </div>
            <span className="mt-5 flex min-h-11 items-center justify-center rounded-full bg-[hsl(var(--gold-action-hsl))] text-xs font-semibold text-[hsl(var(--obsidian-hsl))]">
              Continuar oração
            </span>
          </div>

          <div className="mt-3 rounded-2xl border border-[hsl(var(--border-light-hsl))] bg-[hsl(var(--parchment-hsl))] p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[0.6rem] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--gold-readable-hsl))]">
                  Regra de Vida
                </p>
                <p className="mt-1 font-serif-display text-lg font-semibold">Regra Essencial</p>
              </div>
              <Leaf className="h-5 w-5 text-[hsl(var(--gold-readable-hsl))]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-xs text-[hsl(var(--copy-muted-hsl))]">
              Manhã · 10 minutos · 2 práticas
            </p>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[0.68rem] text-[hsl(var(--copy-muted-dark-hsl))]">
        Prévia ilustrativa com conteúdo demonstrativo
      </p>
    </div>
  );
}

function Pillars() {
  return (
    <section id="experiencia" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <Kicker>A experiência</Kicker>
          <h2 className="mt-4 font-serif-display text-4xl font-semibold leading-tight text-primary sm:text-5xl">
            Menos distração. Mais clareza para começar.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Quatro espaços organizam a prática diária sem transformar a oração em uma
            lista de cobranças.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {PILLARS.map(({ icon: Icon, eyebrow, title, description }, index) => (
            <article
              key={title}
              className={`relative overflow-hidden rounded-[1.75rem] border p-6 sm:p-8 ${
                index === 0
                  ? 'border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--claustro-hsl))]'
                  : 'border-border bg-card text-foreground'
              }`}
            >
              <div className="flex items-start justify-between gap-5">
                <div>
                  <p
                    className={`text-[0.65rem] font-semibold uppercase tracking-[0.2em] ${
                      index === 0 ? 'text-[hsl(var(--gold-light-hsl))]' : 'text-gold'
                    }`}
                  >
                    {eyebrow}
                  </p>
                  <h3
                    className={`mt-3 max-w-md font-serif-display text-3xl font-semibold leading-tight ${
                      index === 0 ? '' : 'text-primary'
                    }`}
                  >
                    {title}
                  </h3>
                </div>
                <span
                  className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${
                    index === 0
                      ? 'bg-[hsl(var(--gold-action-hsl))] text-[hsl(var(--obsidian-hsl))]'
                      : 'bg-secondary text-gold'
                  }`}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.7} aria-hidden="true" />
                </span>
              </div>
              <p
                className={`mt-8 max-w-xl text-sm leading-relaxed ${
                  index === 0
                    ? 'text-[hsl(var(--copy-muted-dark-hsl))]'
                    : 'text-muted-foreground'
                }`}
              >
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      number: '01',
      title: 'Crie sua conta',
      description: 'Comece sem informar cartão e responda ao onboarding no seu ritmo.',
    },
    {
      number: '02',
      title: 'Organize sua prática',
      description:
        'Suas preferências ajudam a iniciar um Caminho disponível e a montar a primeira Regra de Vida.',
    },
    {
      number: '03',
      title: 'Volte a cada dia',
      description:
        'A Casa mostra o dia atual, guarda seu progresso e reúne o próximo passo em um só lugar.',
    },
  ];

  return (
    <section
      id="como-funciona"
      className="scroll-mt-24 border-y border-border bg-[hsl(var(--parchment-hsl))] px-4 py-20 sm:px-6 lg:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
          <div className="max-w-xl">
            <Kicker>Como funciona</Kicker>
            <h2 className="mt-4 font-serif-display text-4xl font-semibold leading-tight text-primary sm:text-5xl">
              Um começo simples e uma prática possível.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              A experiência foi desenhada para reduzir decisões no momento de rezar e
              respeitar o tempo real disponível.
            </p>
            <Link
              to="/cadastro"
              className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
            >
              Dar o primeiro passo <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ol className="grid gap-4">
            {steps.map((step) => (
              <li
                key={step.number}
                className="grid gap-4 rounded-2xl border border-border bg-card p-5 min-[390px]:grid-cols-[3rem_1fr] sm:p-6"
              >
                <span className="font-serif-display text-3xl font-semibold text-gold" aria-hidden="true">
                  {step.number}
                </span>
                <div>
                  <h3 className="font-serif-display text-2xl font-semibold text-primary">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function BenedictineSection() {
  const principles = [
    ['Silêncio', 'Uma interface serena, sem promoções durante o momento de oração.'],
    ['Estabilidade', 'O progresso existe para ajudar você a voltar, não para gerar culpa.'],
    ['Ora et labora', 'A prática espiritual encontra lugar na vida cotidiana e no trabalho.'],
  ];

  return (
    <section className="relative overflow-hidden bg-[hsl(var(--obsidian-hsl))] px-4 py-20 text-[hsl(var(--claustro-hsl))] sm:px-6 lg:py-28">
      <div
        className="absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-b-full border-x border-b border-[hsl(var(--gold-light-hsl)/0.12)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <Kicker light>Espírito da Casa</Kicker>
          <h2 className="mt-5 font-serif-display text-4xl font-semibold leading-tight sm:text-5xl">
            Constância acolhedora,
            <span className="block text-[hsl(var(--gold-light-hsl))]">sem pressa e sem competição.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))] sm:text-base">
            A inspiração beneditina aparece na forma de organizar o dia: escutar,
            permanecer e recomeçar.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {principles.map(([title, description]) => (
            <article
              key={title}
              className="rounded-2xl border border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--vigil-hsl))] p-6"
            >
              <Compass className="h-5 w-5 text-[hsl(var(--gold-light-hsl))]" strokeWidth={1.7} aria-hidden="true" />
              <h3 className="mt-5 font-serif-display text-2xl font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AccessSection() {
  const freeItems = [
    'Cadastro e onboarding',
    'Regra de Vida essencial',
    'Caminhos e conteúdos identificados como gratuitos',
    'Intenções pessoais e progresso básico',
  ];
  const premiumItems = [
    'Caminhos identificados como Premium',
    'Conteúdos Premium já publicados na Biblioteca',
    'Acesso durante o período inicial ou com assinatura ativa',
    'Condições apresentadas antes da contratação',
  ];

  return (
    <section id="acesso" className="scroll-mt-24 px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <Kicker>Acesso transparente</Kicker>
          <h2 className="mt-4 font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
            Comece sem cartão.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Ao criar a conta, você pode conhecer os recursos Premium por 48 horas. Depois,
            o núcleo gratuito continua disponível e cada bloqueio é informado antes de
            abrir o conteúdo.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <AccessCard
            icon={Leaf}
            eyebrow="Núcleo gratuito"
            title="Um lugar para continuar"
            description="Use os recursos gratuitos disponíveis sem precisar iniciar uma assinatura."
            items={freeItems}
          />
          <AccessCard
            icon={LockKeyhole}
            eyebrow="Premium"
            title="Profundidade quando fizer sentido"
            description={describePlanPrice()}
            items={premiumItems}
            dark
          />
        </div>

        <div className="mt-8 text-center">
          <Link
            to="/cadastro"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 text-sm font-semibold text-primary-foreground"
          >
            Criar minha conta <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-3 text-xs text-muted-foreground">
            Você poderá consultar termos, privacidade e cancelamento antes de assinar.
          </p>
        </div>
      </div>
    </section>
  );
}

function AccessCard({ icon: Icon, eyebrow, title, description, items, dark = false }) {
  return (
    <article
      className={`rounded-[1.75rem] border p-6 sm:p-8 ${
        dark
          ? 'border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--claustro-hsl))]'
          : 'border-border bg-card'
      }`}
    >
      <div
        className={`grid h-12 w-12 place-items-center rounded-2xl ${
          dark
            ? 'bg-[hsl(var(--gold-action-hsl))] text-[hsl(var(--obsidian-hsl))]'
            : 'bg-secondary text-gold'
        }`}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p
        className={`mt-6 text-[0.65rem] font-semibold uppercase tracking-[0.2em] ${
          dark ? 'text-[hsl(var(--gold-light-hsl))]' : 'text-gold'
        }`}
      >
        {eyebrow}
      </p>
      <h3 className={`mt-2 font-serif-display text-3xl font-semibold ${dark ? '' : 'text-primary'}`}>
        {title}
      </h3>
      <p
        className={`mt-3 text-sm leading-relaxed ${
          dark ? 'text-[hsl(var(--copy-muted-dark-hsl))]' : 'text-muted-foreground'
        }`}
      >
        {description}
      </p>
      <ul className="mt-6 space-y-3">
        {items.map((item) => (
          <li
            key={item}
            className={`flex gap-3 text-sm ${
              dark ? 'text-[hsl(var(--claustro-hsl))]' : 'text-foreground'
            }`}
          >
            <Check
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                dark ? 'text-[hsl(var(--gold-light-hsl))]' : 'text-success'
              }`}
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 border-t border-border bg-[hsl(var(--parchment-hsl))] px-4 py-20 sm:px-6 lg:py-28">
      <div className="mx-auto max-w-3xl">
        <div className="text-center">
          <Kicker>Dúvidas frequentes</Kicker>
          <h2 className="mt-4 font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
            Antes de entrar na Casa
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map(({ question, answer }) => (
            <details key={question} className="group rounded-2xl border border-border bg-card">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-gold transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-5 text-sm leading-relaxed text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--claustro-hsl))]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1fr_auto]">
          <div>
            <Brand />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
              Uma ferramenta de apoio à rotina pessoal de oração, inspirada na
              espiritualidade beneditina.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm text-[hsl(var(--copy-muted-dark-hsl))]" aria-label="Links institucionais">
            <Link className="hover:text-[hsl(var(--gold-light-hsl))]" to="/termos">
              Termos de uso
            </Link>
            <Link className="hover:text-[hsl(var(--gold-light-hsl))]" to="/privacidade">
              Privacidade
            </Link>
            <Link className="hover:text-[hsl(var(--gold-light-hsl))]" to="/cancelamento">
              Cancelamento
            </Link>
            {SUPPORT_EMAIL ? (
              <a className="hover:text-[hsl(var(--gold-light-hsl))]" href={`mailto:${SUPPORT_EMAIL}`}>
                Suporte
              </a>
            ) : (
              <Link className="hover:text-[hsl(var(--gold-light-hsl))]" to="/entrar">
                Entrar
              </Link>
            )}
            <Link className="hover:text-[hsl(var(--gold-light-hsl))]" to="/cadastro">
              Criar conta
            </Link>
          </nav>
        </div>

        <div className="mt-10 border-t border-[hsl(var(--border-dark-hsl))] pt-6">
          <p className="max-w-3xl text-xs leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
            A Casa de São Bento não promete milagres, cura ou resultados espirituais
            específicos e não substitui acompanhamento religioso, médico ou psicológico.
          </p>
          <p className="mt-4 text-xs text-[hsl(var(--copy-muted-dark-hsl))]">
            © {new Date().getFullYear()} Casa de São Bento.
          </p>
        </div>
      </div>
    </footer>
  );
}
