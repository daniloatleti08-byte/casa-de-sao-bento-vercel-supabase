import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock3,
  Compass,
  Leaf,
  Loader2,
  Lock,
  Route,
  Sparkles,
} from 'lucide-react';
import { useCurrentTrack } from '@/hooks/useCurrentTrack';
import { useAdminApi } from '@/hooks/useAdminApi';

export default function PathsPage() {
  const { data: current, loading: currentLoading } = useCurrentTrack(true);
  const { get } = useAdminApi();
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    get('/api/user/tracks/catalog')
      .then((result) => {
        if (active) setTracks(result?.tracks || []);
      })
      .catch((requestError) => {
        if (active) setError(requestError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [get]);

  const currentId = current?.track?.id;
  const availableTracks = tracks.filter((track) => track.id !== currentId);

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Caminhos — Casa de São Bento</title>
        <meta
          name="description"
          content="Caminhos de sete dias para construir uma vida de oração com constância."
        />
      </Helmet>

      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <p className="sacred-kicker">
            <Compass className="h-4 w-4" /> Sete dias de presença
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            Caminhos para uma fé constante
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Palavra, silêncio e prática espiritual em uma jornada curta, possível e
            profundamente sua.
          </p>
        </header>

        <section className="mt-8" aria-labelledby="current-path-title">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="current-path-title"
              className="font-serif-display text-2xl font-semibold text-primary"
            >
              Seu Caminho atual
            </h2>
            {current?.progress && (
              <span className="text-xs font-medium text-muted-foreground">
                Dia {current.progress.current_day} de 7
              </span>
            )}
          </div>

          {currentLoading ? (
            <div className="sacred-surface flex min-h-56 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-gold" aria-label="Carregando" />
            </div>
          ) : current?.track ? (
            <CurrentPathCard data={current} />
          ) : (
            <div className="sacred-surface border-dashed p-8 text-center">
              <Leaf className="mx-auto h-7 w-7 text-gold" />
              <h3 className="mt-4 font-serif-display text-2xl font-semibold text-primary">
                Você percorreu todos os Caminhos disponíveis
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-muted-foreground">
                Sua história está guardada. Novos Caminhos aparecerão aqui quando forem
                publicados.
              </p>
            </div>
          )}
        </section>

        <section className="mt-10" aria-labelledby="paths-library-title">
          <div className="mb-5">
            <p className="sacred-kicker">Biblioteca de Caminhos</p>
            <h2
              id="paths-library-title"
              className="mt-2 font-serif-display text-2xl font-semibold text-primary"
            >
              Conheça o próximo passo
            </h2>
          </div>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-72 animate-pulse rounded-2xl bg-secondary" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-5 text-sm text-destructive">
              Não foi possível carregar os Caminhos agora. Tente novamente mais tarde.
            </div>
          ) : availableTracks.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {availableTracks.map((track, index) => (
                <PathCard key={track.id} track={track} index={index} hasOpenPath={!!currentId} />
              ))}
            </div>
          ) : (
            <div className="sacred-surface p-6 text-sm text-muted-foreground">
              Novos Caminhos serão publicados em breve.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CurrentPathCard({ data }) {
  const { track, day, progress, state, recommendation_reason: reason } = data;
  const locked = state === 'locked' || !day;
  return (
    <div className="sacred-dark-card relative overflow-hidden p-7 sm:p-9">
      <div className="sacred-halo -right-16 -top-20 h-64 w-64" aria-hidden="true" />
      <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="sacred-kicker text-gold-light">
            <Sparkles className="h-4 w-4" />{' '}
            {progress?.status === 'paused' ? 'Pausado' : 'Em andamento'}
          </p>
          <h3 className="mt-4 font-serif-display text-3xl font-semibold text-primary-foreground sm:text-4xl">
            {track.title}
          </h3>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/65">
            {reason || track.description || track.theme}
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-xs text-primary-foreground/55">
            <span className="flex items-center gap-1.5">
              <Route className="h-4 w-4 text-gold-light" /> 7 dias
            </span>
            {!locked && (
              <span className="flex items-center gap-1.5">
                <Clock3 className="h-4 w-4 text-gold-light" />{' '}
                {day?.estimated_minutes || 7} min hoje
              </span>
            )}
          </div>
        </div>
        <div className="min-w-56">
          <div
            className="mb-4 flex gap-1.5"
            role="progressbar"
            aria-label="Progresso do Caminho"
            aria-valuemin={1}
            aria-valuemax={7}
            aria-valuenow={progress.current_day}
          >
            {Array.from({ length: 7 }, (_, index) => (
              <span
                key={index}
                className={`h-1.5 flex-1 rounded-full ${
                  index < progress.current_day ? 'bg-gold' : 'bg-primary-foreground/15'
                }`}
              />
            ))}
          </div>
          <Link
            to={locked ? `/app/caminhos/${track.id}` : '/app/rotina'}
            className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-gold-foreground"
          >
            {locked ? <Lock className="h-4 w-4" /> : null}
            {locked ? 'Ver acesso' : 'Continuar Caminho'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function PathCard({ track, index, hasOpenPath }) {
  const treatments = [
    'bg-primary text-primary-foreground',
    'bg-[hsl(var(--surface-dark-elevated))] text-primary-foreground',
    'bg-secondary text-foreground',
  ];
  const status = track.completed_at
    ? 'Concluído'
    : track.locked
      ? 'Premium'
      : hasOpenPath
        ? 'Disponível depois'
        : 'Conhecer';

  return (
    <Link
      to={`/app/caminhos/${track.id}`}
      className="group overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
    >
      <div className={`relative h-32 p-5 ${treatments[index % treatments.length]}`}>
        <div className="sacred-halo -right-8 -top-12 h-36 w-36" aria-hidden="true" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.16em] opacity-65">
          {track.theme || 'Vida espiritual'}
        </p>
        <Route className="absolute bottom-5 right-5 h-6 w-6 text-gold-light" strokeWidth={1.5} />
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-serif-display text-2xl font-semibold leading-tight text-primary">
            {track.title}
          </h3>
          {track.completed_at ? (
            <Check className="h-5 w-5 shrink-0 text-success" />
          ) : track.locked ? (
            <Lock className="h-4 w-4 shrink-0 text-gold" />
          ) : (
            <Leaf className="h-4 w-4 shrink-0 text-gold" />
          )}
        </div>
        <p className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed text-muted-foreground">
          {track.description || 'Sete dias para rezar e cultivar uma prática possível.'}
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
          <span className="text-xs text-muted-foreground">7 dias</span>
          <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
            {status} <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}
