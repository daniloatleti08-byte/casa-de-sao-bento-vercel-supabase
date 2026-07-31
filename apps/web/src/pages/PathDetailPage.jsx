import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  Compass,
  Crown,
  Leaf,
  Loader2,
  Lock,
  Play,
  Route,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';
import { useCurrentTrack } from '@/hooks/useCurrentTrack';
import { buildCheckoutUrl } from '@/lib/commerce';

export default function PathDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { get, post } = useAdminApi();
  const { data: current, loading: currentLoading, reload } = useCurrentTrack(true);
  const [track, setTrack] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    get('/api/user/tracks/catalog')
      .then((result) => {
        if (!active) return;
        const selected = (result?.tracks || []).find((item) => item.id === id);
        if (!selected) {
          setError('Este Caminho não está disponível.');
          return;
        }
        setTrack(selected);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Não foi possível carregar este Caminho.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [get, id]);

  const checkoutUrl = useMemo(
    () => buildCheckoutUrl({ user, profile, source: id }),
    [id, profile, user],
  );
  const activeTrack = current?.track?.id === id;
  const hasAnotherOpenTrack = !!current?.track?.id && !activeTrack;
  const paused = activeTrack && current?.progress?.status === 'paused';

  const begin = async () => {
    if (!track || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      if (activeTrack) {
        if (paused) await post('/api/user/tracks/resume', {});
      } else {
        await post('/api/user/tracks/start', { track_id: track.id });
      }
      await reload();
      navigate('/app/rotina');
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível iniciar este Caminho.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || currentLoading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center px-5">
        <div className="text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-gold" />
          <p className="mt-3 text-sm text-muted-foreground">Abrindo o Caminho…</p>
        </div>
      </div>
    );
  }

  if (!track) {
    return (
      <div className="px-5 py-8 sm:px-8">
        <div className="sacred-surface mx-auto max-w-xl p-8 text-center">
          <Compass className="mx-auto h-8 w-8 text-gold" />
          <h1 className="mt-4 font-serif-display text-3xl font-semibold text-primary">
            Caminho não encontrado
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">{error}</p>
          <Link
            to="/app/caminhos"
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar aos Caminhos
          </Link>
        </div>
      </div>
    );
  }

  const status = track.completed_at
    ? 'Caminho concluído'
    : track.locked
      ? 'Exclusivo do plano Premium'
      : activeTrack
        ? paused
          ? 'Caminho pausado'
          : 'Caminho em andamento'
        : hasAnotherOpenTrack
          ? 'Disponível após o Caminho atual'
          : 'Disponível para começar';

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>{track.title} — Casa de São Bento</title>
        <meta
          name="description"
          content={track.description || 'Um Caminho de sete dias de oração e constância.'}
        />
      </Helmet>

      <div className="mx-auto max-w-5xl">
        <Link
          to="/app/caminhos"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> Todos os Caminhos
        </Link>

        <article className="sacred-dark-card relative mt-4 overflow-hidden p-7 sm:p-10 lg:p-12">
          <div className="sacred-halo -right-16 -top-24 h-80 w-80" aria-hidden="true" />
          <div className="absolute bottom-0 right-16 h-52 w-px bg-gradient-to-t from-gold/0 via-gold/30 to-gold/0" />

          <div className="relative max-w-3xl">
            <p className="sacred-kicker text-gold-light">
              <Sparkles className="h-4 w-4" />
              {track.theme || 'Vida espiritual'}
            </p>
            <h1 className="mt-5 font-serif-display text-4xl font-semibold leading-tight text-primary-foreground sm:text-6xl">
              {track.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-primary-foreground/68 sm:text-lg">
              {track.description ||
                'Sete dias de Palavra, silêncio, oração e uma prática possível para cultivar a presença de Deus.'}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <DetailPill icon={Route}>7 dias</DetailPill>
              <DetailPill icon={Clock3}>5–10 minutos por dia</DetailPill>
              <DetailPill icon={Leaf}>Ritmo sereno</DetailPill>
            </div>
          </div>
        </article>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section className="sacred-surface p-6 sm:p-8" aria-labelledby="path-about-title">
            <p className="sacred-kicker">Como será a jornada</p>
            <h2
              id="path-about-title"
              className="mt-3 font-serif-display text-3xl font-semibold text-primary"
            >
              Um pequeno claustro no seu dia
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Cada encontro reúne uma abertura, uma reflexão, a oração principal, sua
              intenção, uma prática espiritual e uma despedida. Seu progresso fica salvo
              automaticamente para você continuar com tranquilidade.
            </p>

            <ol className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                'Acolher e silenciar',
                'Escutar a Palavra',
                'Apresentar sua intenção',
                'Levar a oração para a vida',
              ].map((label, index) => (
                <li
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-background/55 p-4 text-sm text-foreground"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold/45 font-serif-display text-base text-gold">
                    {index + 1}
                  </span>
                  {label}
                </li>
              ))}
            </ol>
          </section>

          <aside className="sacred-surface h-fit p-6" aria-labelledby="path-action-title">
            <div className="flex items-center justify-between gap-4">
              <p className="sacred-kicker" id="path-action-title">
                Seu acesso
              </p>
              {track.completed_at ? (
                <Check className="h-5 w-5 text-success" />
              ) : track.locked ? (
                <Lock className="h-5 w-5 text-gold" />
              ) : (
                <Leaf className="h-5 w-5 text-gold" />
              )}
            </div>
            <p className="mt-4 font-serif-display text-2xl font-semibold text-primary">
              {status}
            </p>

            {error && (
              <p
                className="mt-4 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-sm text-destructive"
                role="alert"
              >
                {error}
              </p>
            )}

            {track.locked && checkoutUrl ? (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-gold-foreground"
              >
                <Crown className="h-4 w-4" /> Conhecer o plano
              </a>
            ) : track.locked ? (
              <Link
                to="/app/ajuda"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full border border-gold/45 px-5 text-sm font-semibold text-primary"
              >
                Consultar o suporte <ArrowRight className="h-4 w-4" />
              </Link>
            ) : track.completed_at ? (
              <Link
                to="/app/progresso"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full border border-gold/45 px-5 text-sm font-semibold text-primary"
              >
                Ver meu progresso <ArrowRight className="h-4 w-4" />
              </Link>
            ) : hasAnotherOpenTrack ? (
              <Link
                to="/app/rotina"
                className="mt-6 flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
              >
                Continuar Caminho atual <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={begin}
                disabled={submitting}
                className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-gold-foreground disabled:cursor-wait disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
                {paused ? 'Retomar Caminho' : activeTrack ? 'Continuar Caminho' : 'Começar Caminho'}
              </button>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Sem competição e sem culpa. A constância é acolhida como graça, um dia de
              cada vez.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

function DetailPill({ icon: Icon, children }) {
  return (
    <span className="flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-2 text-xs text-primary-foreground/70">
      <Icon className="h-4 w-4 text-gold-light" />
      {children}
    </span>
  );
}
