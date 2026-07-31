import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Check,
  CheckCircle2,
  Flame,
  Leaf,
  Loader2,
  Route,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import supabase from '@/lib/supabaseClient';

function brtDate(value) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value));
}

function dateMinus(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return brtDate(date);
}

function computeStreak(items) {
  const dates = new Set(items.map((item) => brtDate(item.completed_at)));
  let offset = dates.has(dateMinus(0)) ? 0 : 1;
  let streak = 0;
  while (dates.has(dateMinus(offset))) {
    streak += 1;
    offset += 1;
  }
  return streak;
}

export default function ProgressPage() {
  const { user, hasPremium } = useAuth();
  const [items, setItems] = useState([]);
  const [tracks, setTracks] = useState({});
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return undefined;
    let active = true;

    const load = async () => {
      setLoading(true);
      const [{ data: completions, error }, { data: completedTracks }] = await Promise.all([
        supabase
          .from('user_track_day_completions')
          .select('id, track_id, day_number, completed_at')
          .eq('user_id', user.id)
          .order('completed_at', { ascending: false }),
        supabase
          .from('user_track_history')
          .select('track_id, completed_at')
          .eq('user_id', user.id)
          .order('completed_at', { ascending: false }),
      ]);

      if (!active) return;
      if (error) {
        setItems([]);
        setLoading(false);
        return;
      }

      const trackIds = [
        ...new Set([
          ...(completions || []).map((item) => item.track_id),
          ...(completedTracks || []).map((item) => item.track_id),
        ]),
      ];
      let trackMap = {};

      if (trackIds.length > 0) {
        const { data: trackRows } = await supabase
          .from('prayer_tracks')
          .select('id, title, theme')
          .in('id', trackIds);
        trackMap = Object.fromEntries((trackRows || []).map((track) => [track.id, track]));
      }

      if (!active) return;
      setItems(completions || []);
      setHistory(completedTracks || []);
      setTracks(trackMap);
      setLoading(false);
    };

    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const last7 = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const daysAgo = 6 - index;
        const date = new Date();
        date.setDate(date.getDate() - daysAgo);
        const iso = brtDate(date);
        return {
          iso,
          label: new Intl.DateTimeFormat('pt-BR', {
            weekday: 'short',
            timeZone: 'America/Sao_Paulo',
          })
            .format(date)
            .replace('.', '')
            .slice(0, 3),
          done: items.some((item) => brtDate(item.completed_at) === iso),
        };
      }),
    [items],
  );

  const streak = useMemo(() => computeStreak(items), [items]);
  const visible = hasPremium ? items : items.slice(0, 7);

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Progresso — Casa de São Bento</title>
        <meta name="description" content="Acompanhe sua constância na oração." />
      </Helmet>

      <div className="mx-auto max-w-5xl">
        <header className="max-w-2xl">
          <p className="sacred-kicker">
            <Leaf className="h-4 w-4" /> Constância sem culpa
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
            Sua presença, um dia de cada vez
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            O progresso é uma memória do caminho percorrido, nunca uma cobrança.
          </p>
        </header>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-gold" aria-label="Carregando" />
          </div>
        ) : (
          <>
            <section className="mt-8 grid gap-4 sm:grid-cols-3">
              <Stat
                icon={Flame}
                value={streak}
                label="dias de presença"
                detail="sequência atual"
              />
              <Stat
                icon={CheckCircle2}
                value={items.length}
                label="orações concluídas"
                detail="no novo sistema de Caminhos"
              />
              <Stat
                icon={Route}
                value={history.length}
                label="Caminhos completos"
                detail="sete dias guardados"
              />
            </section>

            <section className="sacred-surface mt-5 p-5 sm:p-6">
              <h2 className="font-serif-display text-2xl font-semibold text-primary">
                Últimos sete dias
              </h2>
              <div className="mt-5 grid grid-cols-7 gap-2">
                {last7.map((day) => (
                  <div key={day.iso} className="flex min-w-0 flex-col items-center gap-2">
                    <div
                      className={`flex h-10 w-10 max-w-full items-center justify-center rounded-full border text-xs ${
                        day.done
                          ? 'border-success bg-success text-white'
                          : 'border-border bg-background text-muted-foreground'
                      }`}
                      aria-label={`${day.label}: ${day.done ? 'oração concluída' : 'sem registro'}`}
                    >
                      {day.done ? <Check className="h-4 w-4" /> : day.label.slice(0, 1)}
                    </div>
                    <span className="truncate text-[11px] capitalize text-muted-foreground">
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="font-serif-display text-2xl font-semibold text-primary">
                Histórico
              </h2>
              {visible.length === 0 ? (
                <div className="sacred-surface mt-4 border-dashed p-8 text-center">
                  <Leaf className="mx-auto h-6 w-6 text-gold" />
                  <p className="mt-3 text-sm text-muted-foreground">
                    Sua primeira oração concluída aparecerá aqui.
                  </p>
                </div>
              ) : (
                <div className="mt-4 space-y-2">
                  {visible.map((completion) => {
                    const track = tracks[completion.track_id];
                    return (
                      <article
                        key={completion.id}
                        className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-4"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success/10 text-success">
                          <CheckCircle2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {track?.title || 'Caminho de oração'}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            Dia {completion.day_number} ·{' '}
                            {new Intl.DateTimeFormat('pt-BR', {
                              dateStyle: 'long',
                              timeZone: 'America/Sao_Paulo',
                            }).format(new Date(completion.completed_at))}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              {!hasPremium && items.length > 7 && (
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  O plano gratuito mantém a visão recente. O histórico completo faz parte da
                  profundidade Premium.
                </p>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ icon: Icon, value, label, detail }) {
  return (
    <article className="sacred-surface p-5">
      <Icon className="h-5 w-5 text-gold" />
      <p className="mt-4 font-serif-display text-4xl font-semibold text-primary">{value}</p>
      <p className="mt-1 text-sm font-medium text-foreground">{label}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}
