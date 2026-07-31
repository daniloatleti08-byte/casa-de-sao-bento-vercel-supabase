import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Crown,
  FileText,
  Headphones,
  Heart,
  Loader2,
  Lock,
  Play,
  Search,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';
import { buildCheckoutUrl } from '@/lib/commerce';

const TYPES = [
  { id: 'all', label: 'Todos', icon: BookOpen },
  { id: 'text', label: 'Textos', icon: BookOpen },
  { id: 'pdf', label: 'PDFs', icon: FileText },
  { id: 'audio', label: 'Áudios', icon: Headphones },
  { id: 'video', label: 'Vídeos', icon: Video },
];

function normalizeSearch(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('pt-BR');
}

export default function LibraryPage() {
  const { user, profile } = useAuth();
  const { get, post, patch, del } = useAdminApi();
  const [searchParams] = useSearchParams();
  const requestedItemRef = useRef(false);
  const [items, setItems] = useState([]);
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [viewer, setViewer] = useState(null);
  const [openError, setOpenError] = useState('');
  const [favoriteBusy, setFavoriteBusy] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    get('/api/content/catalog')
      .then((result) => {
        if (active) setItems(result?.items || []);
      })
      .catch((error) => {
        if (active) setOpenError(error.message || 'Não foi possível carregar a biblioteca.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [get]);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchType = type === 'all' || item.content_type === type;
        const term = normalizeSearch(query.trim());
        const searchable = normalizeSearch(
          `${item.title} ${item.description || ''} ${item.category || ''}`,
        );
        return matchType && (!term || searchable.includes(term));
      }),
    [items, query, type],
  );

  const checkoutUrl = useMemo(
    () => buildCheckoutUrl({ user, profile, source: 'library' }),
    [profile, user],
  );

  const saveProgress = async (item, update) => {
    const progress = await patch('/api/user/content-progress', {
      content_id: item.id,
      progress_seconds: Math.max(0, Math.floor(update.progress_seconds || 0)),
      progress_percentage: Math.max(
        0,
        Math.min(100, Number(update.progress_percentage || 0)),
      ),
      completed: !!update.completed,
    });
    setItems((current) =>
      current.map((candidate) =>
        candidate.id === item.id ? { ...candidate, progress } : candidate,
      ),
    );
    setViewer((current) =>
      current?.id === item.id ? { ...current, progress } : current,
    );
    return progress;
  };

  const openItem = async (item) => {
    setOpenError('');
    if (item.locked) {
      setOpenError(
        `“${item.title}” faz parte do plano Premium. Conheça o plano para abrir este conteúdo.`,
      );
      return;
    }

    if (item.content_type === 'text') {
      setViewer({ ...item, access: { type: 'text' } });
      saveProgress(item, {
        progress_seconds: item.progress?.progress_seconds || 0,
        progress_percentage: item.progress?.progress_percentage || 0,
        completed: item.progress?.completed || false,
      }).catch(() => {});
      return;
    }

    try {
      const access = await get(`/api/content/${encodeURIComponent(item.id)}/access`);
      setViewer({ ...item, access });
      saveProgress(item, {
        progress_seconds: item.progress?.progress_seconds || 0,
        progress_percentage: item.progress?.progress_percentage || 0,
        completed: item.progress?.completed || false,
      }).catch(() => {});
    } catch (error) {
      setOpenError(error.message || 'Conteúdo indisponível neste momento.');
    }
  };

  useEffect(() => {
    const requestedId = searchParams.get('abrir');
    if (
      loading ||
      requestedItemRef.current ||
      !requestedId ||
      items.length === 0
    ) {
      return;
    }
    requestedItemRef.current = true;
    const requestedItem = items.find((item) => item.id === requestedId);
    if (requestedItem) openItem(requestedItem);
  }, [items, loading, searchParams]);

  const toggleFavorite = async (item) => {
    if (favoriteBusy) return;
    setFavoriteBusy(item.id);
    setOpenError('');
    try {
      if (item.favorited) {
        await del(
          `/api/user/favorites?target_type=content&target_id=${encodeURIComponent(item.id)}`,
        );
      } else {
        await post('/api/user/favorites', {
          target_type: 'content',
          target_id: item.id,
          title: item.title,
          metadata: {
            description: item.description || '',
            content_type: item.content_type,
            category: item.category || '',
          },
        });
      }
      setItems((current) =>
        current.map((candidate) =>
          candidate.id === item.id
            ? { ...candidate, favorited: !candidate.favorited }
            : candidate,
        ),
      );
    } catch (error) {
      setOpenError(error.message || 'Não foi possível atualizar seus favoritos.');
    } finally {
      setFavoriteBusy('');
    }
  };

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Biblioteca — Casa de São Bento</title>
        <meta
          name="description"
          content="Orações, e-books, áudios e vídeos para cultivar uma vida interior constante."
        />
      </Helmet>

      <div className="mx-auto max-w-6xl">
        <header className="max-w-2xl">
          <p className="sacred-kicker">
            <BookOpen className="h-4 w-4" /> Biblioteca da Casa
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            Palavras para acompanhar seu caminho
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Leia, escute e contemple no seu ritmo. Guarde no coração os conteúdos aos
            quais deseja voltar.
          </p>
        </header>

        <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <label className="relative block">
            <span className="sr-only">Buscar na biblioteca</span>
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar uma oração, tema ou formato"
              className="min-h-12 w-full rounded-full border border-input bg-card py-3 pl-11 pr-4 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </label>

          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Filtrar por formato"
          >
            {TYPES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setType(item.id)}
                aria-pressed={type === item.id}
                className={`flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm transition ${
                  type === item.id
                    ? 'border-gold bg-gold/15 text-primary'
                    : 'border-border bg-card text-muted-foreground hover:text-primary'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {openError && (
          <div
            className="mt-5 flex flex-col gap-3 rounded-2xl border border-gold/30 bg-gold/5 p-4 text-sm sm:flex-row sm:items-center"
            role="alert"
          >
            <p className="flex-1 text-foreground">{openError}</p>
            {openError.includes('Premium') && checkoutUrl && (
              <a
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground"
              >
                <Crown className="h-4 w-4 text-gold-light" /> Conhecer o plano
              </a>
            )}
          </div>
        )}

        {loading ? (
          <div className="mt-10 flex items-center gap-3 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-gold" />
            Preparando a biblioteca…
          </div>
        ) : filtered.length === 0 ? (
          <div className="sacred-surface mt-8 border-dashed p-8 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-4 font-serif-display text-2xl font-semibold text-primary">
              Nenhum conteúdo encontrado
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Experimente outro termo ou formato.
            </p>
          </div>
        ) : (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <ContentCard
                key={item.id}
                item={item}
                favoriteBusy={favoriteBusy === item.id}
                onOpen={() => openItem(item)}
                onFavorite={() => toggleFavorite(item)}
              />
            ))}
          </div>
        )}
      </div>

      {viewer && (
        <Viewer
          item={viewer}
          onClose={() => setViewer(null)}
          onProgress={(update) => saveProgress(viewer, update)}
        />
      )}
    </div>
  );
}

function ContentCard({ item, favoriteBusy, onOpen, onFavorite }) {
  const Icon =
    item.content_type === 'pdf'
      ? FileText
      : item.content_type === 'audio'
        ? Headphones
        : item.content_type === 'video'
          ? Video
          : BookOpen;

  return (
    <article className="group relative flex min-h-72 flex-col overflow-hidden rounded-2xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-gold/55 hover:shadow-lg">
      <div className="relative flex h-28 items-end overflow-hidden bg-primary p-5 text-primary-foreground">
        <div className="sacred-halo -right-7 -top-12 h-36 w-36" aria-hidden="true" />
        <Icon className="relative h-6 w-6 text-gold-light" strokeWidth={1.6} />
        {item.locked && (
          <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-2.5 py-1 text-[10px] uppercase tracking-wider">
            <Lock className="h-3 w-3 text-gold-light" /> Premium
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
          {item.category || item.content_type}
        </p>
        <h2 className="mt-2 font-serif-display text-2xl font-semibold leading-tight text-primary">
          {item.title}
        </h2>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {item.description || 'Um conteúdo para o seu momento de oração.'}
        </p>

        {!!item.progress?.progress_percentage && (
          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>{item.progress.completed ? 'Concluído' : 'Continuar'}</span>
              <span>{Math.round(Number(item.progress.progress_percentage))}%</span>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-label={`Progresso em ${item.title}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(Number(item.progress.progress_percentage))}
            >
              <span
                className="block h-full rounded-full bg-gold"
                style={{
                  width: `${Math.min(100, Number(item.progress.progress_percentage))}%`,
                }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <button
            type="button"
            onClick={onOpen}
            className="inline-flex min-h-11 flex-1 items-center gap-2 text-left text-sm font-semibold text-primary"
          >
            {item.locked ? <Lock className="h-4 w-4 text-gold" /> : <Play className="h-4 w-4 text-gold" />}
            {item.locked ? 'Ver acesso' : 'Abrir conteúdo'}
          </button>
          <button
            type="button"
            onClick={onFavorite}
            disabled={favoriteBusy}
            aria-label={item.favorited ? `Remover ${item.title} dos favoritos` : `Favoritar ${item.title}`}
            aria-pressed={item.favorited}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-gold hover:text-gold disabled:opacity-50"
          >
            {favoriteBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Heart
                className={`h-4 w-4 ${item.favorited ? 'fill-gold text-gold' : ''}`}
              />
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

function Viewer({ item, onClose, onProgress }) {
  const closeButtonRef = useRef(null);
  const lastSavedAtRef = useRef(0);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  const signedUrl = item.access?.signed_url;
  const vimeoId = item.access?.external_video_id;
  const persistMediaProgress = (event, force = false, complete = false) => {
    const media = event.currentTarget;
    const now = Date.now();
    if (!force && now - lastSavedAtRef.current < 15000) return;
    if (!Number.isFinite(media.duration) || media.duration <= 0) return;
    lastSavedAtRef.current = now;
    onProgress({
      progress_seconds: Math.floor(media.currentTime),
      progress_percentage: complete
        ? 100
        : Math.min(99, (media.currentTime / media.duration) * 100),
      completed: complete,
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="presentation"
    >
      <section
        className="max-h-[94vh] w-full max-w-4xl overflow-auto rounded-3xl border border-gold/20 bg-card p-5 shadow-2xl sm:p-7"
        role="dialog"
        aria-modal="true"
        aria-labelledby="content-viewer-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="sacred-kicker">{item.category || item.content_type}</p>
            <h2
              id="content-viewer-title"
              className="mt-2 font-serif-display text-3xl font-semibold text-primary"
            >
              {item.title}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-primary"
            aria-label="Fechar conteúdo"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6">
          {item.content_type === 'text' && (
            <div className="mx-auto max-w-2xl">
              <div className="whitespace-pre-wrap font-serif-reading text-lg leading-8 text-foreground">
                {item.text_content}
              </div>
              <button
                type="button"
                onClick={() =>
                  onProgress({
                    progress_seconds: 0,
                    progress_percentage: 100,
                    completed: true,
                  })
                }
                className="mt-8 inline-flex min-h-11 items-center rounded-full border border-gold/45 px-5 text-sm font-semibold text-primary"
              >
                Marcar como lido
              </button>
            </div>
          )}
          {item.content_type === 'pdf' && signedUrl && (
            <iframe
              title={item.title}
              src={signedUrl}
              className="h-[72vh] w-full rounded-xl border border-border bg-white"
            />
          )}
          {item.content_type === 'audio' && signedUrl && (
            <div className="rounded-2xl bg-secondary p-5">
              <audio
                src={signedUrl}
                controls
                className="w-full"
                onLoadedMetadata={(event) => {
                  const seconds = Number(item.progress?.progress_seconds || 0);
                  if (seconds > 0 && seconds < event.currentTarget.duration) {
                    event.currentTarget.currentTime = seconds;
                  }
                }}
                onTimeUpdate={(event) => persistMediaProgress(event)}
                onPause={(event) => persistMediaProgress(event, true)}
                onEnded={(event) => persistMediaProgress(event, true, true)}
              >
                Seu navegador não suporta reprodução de áudio.
              </audio>
            </div>
          )}
          {item.content_type === 'video' && signedUrl && (
            <video
              src={signedUrl}
              controls
              className="max-h-[72vh] w-full rounded-xl bg-black"
              onLoadedMetadata={(event) => {
                const seconds = Number(item.progress?.progress_seconds || 0);
                if (seconds > 0 && seconds < event.currentTarget.duration) {
                  event.currentTarget.currentTime = seconds;
                }
              }}
              onTimeUpdate={(event) => persistMediaProgress(event)}
              onPause={(event) => persistMediaProgress(event, true)}
              onEnded={(event) => persistMediaProgress(event, true, true)}
            >
              Seu navegador não suporta reprodução de vídeo.
            </video>
          )}
          {item.content_type === 'video' && vimeoId && (
            <div className="aspect-video overflow-hidden rounded-xl bg-black">
              <iframe
                title={item.title}
                src={`https://player.vimeo.com/video/${vimeoId}`}
                className="h-full w-full"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {(item.content_type === 'pdf' ||
            (item.content_type === 'video' && vimeoId)) && (
            <button
              type="button"
              onClick={() =>
                onProgress({
                  progress_seconds: 0,
                  progress_percentage: 100,
                  completed: true,
                })
              }
              className="mt-5 inline-flex min-h-11 items-center rounded-full border border-gold/45 px-5 text-sm font-semibold text-primary"
            >
              Marcar como concluído
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
