import React from 'react';
import { Helmet } from 'react-helmet';
import { ArrowLeft, Home } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function NotFoundPage({
  contained = false,
  homePath = '/',
  homeLabel = 'Voltar ao início',
  eyebrow = 'Caminho não encontrado',
}) {
  const navigate = useNavigate();
  const Container = contained ? 'section' : 'main';

  return (
    <Container
      className={`relative grid place-items-center overflow-hidden px-5 py-14 text-center ${
        contained ? 'min-h-[65dvh]' : 'min-h-[100dvh] bg-background'
      }`}
      aria-labelledby="not-found-title"
    >
      <Helmet>
        <title>Página não encontrada — Casa de São Bento</title>
        <meta name="description" content="A página solicitada não foi encontrada." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--gold-action-hsl)/0.12),transparent_32rem)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-lg">
        <span
          className="mx-auto grid h-20 w-20 place-items-center rounded-[1.4rem] border border-gold/30 bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--gold-light-hsl))] shadow-xl"
          aria-hidden="true"
        >
          <svg viewBox="0 0 48 48" className="h-14 w-14" fill="none">
            <path
              d="M11.5 39V22.5C11.5 13.8 17.1 8 24 8s12.5 5.8 12.5 14.5V39"
              stroke="currentColor"
              strokeWidth="1.3"
              opacity="0.46"
            />
            <path d="M24 14v22M17.5 22.5h13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M15 39h18" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
          </svg>
        </span>

        <p className="golden-kicker mt-8">{eyebrow}</p>
        <p className="mt-3 font-serif-display text-7xl font-semibold leading-none text-gold" aria-hidden="true">
          404
        </p>
        <h1 id="not-found-title" className="mt-4 font-serif-display text-4xl font-semibold leading-tight text-foreground sm:text-5xl">
          Esta porta não leva a uma página.
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
          O endereço pode ter mudado ou não existir. Você pode voltar ao caminho anterior ou retornar a um lugar seguro.
        </p>

        <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row">
          <Link to={homePath} className="sacred-button sacred-button--gold">
            <Home className="h-4 w-4" aria-hidden="true" />
            {homeLabel}
          </Link>
          <button type="button" onClick={() => navigate(-1)} className="sacred-button sacred-button--outline">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Voltar à página anterior
          </button>
        </div>
      </div>
    </Container>
  );
}
