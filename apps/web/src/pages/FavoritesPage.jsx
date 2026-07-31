import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Heart,
  Loader2,
  Route,
  Target,
  Trash2,
} from 'lucide-react';
import { useAdminApi } from '@/hooks/useAdminApi';

const TARGET_CONFIG = {
  content: {
    label: 'Biblioteca',
    icon: BookOpen,
    href: (id) => `/app/biblioteca?abrir=${encodeURIComponent(id)}`,
  },
  track: {
    label: 'Caminho',
    icon: Route,
    href: (id) => `/app/caminhos/${encodeURIComponent(id)}`,
  },
  prayer: {
    label: 'Oração',
    icon: Heart,
    href: () => '/app/rotina',
  },
  intention: {
    label: 'Intenção',
    icon: Target,
    href: () => '/app/intencoes',
  },
};

export default function FavoritesPage() {
  const { get, del } = useAdminApi();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState('');

  useEffect(() => {
    let active = true;
    get('/api/user/favorites')
      .then((result) => {
        if (active) setItems(Array.isArray(result) ? result : []);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || 'Não foi possível abrir seus favoritos.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [get]);

  const remove = async (item) => {
    if (removing) return;
    setRemoving(item.id);
    setError('');
    try {
      await del(
        `/api/user/favorites?target_type=${encodeURIComponent(item.target_type)}&target_id=${encodeURIComponent(item.target_id)}`,
      );
      setItems((current) => current.filter((candidate) => candidate.id !== item.id));
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível remover este favorito.');
    } finally {
      setRemoving('');
    }
  };

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Favoritos — Casa de São Bento</title>
        <meta
          name="description"
          content="Seus conteúdos, Caminhos e orações guardados na Casa de São Bento."
        />
      </Helmet>

      <div className="mx-auto max-w-4xl">
        <header className="max-w-2xl">
          <p className="sacred-kicker">
            <Heart className="h-4 w-4" /> Guardados no coração
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            Seus favoritos
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Um lugar sereno para reencontrar aquilo que ajudou você a rezar.
          </p>
        </header>

        {error && (
          <p
            className="mt-6 rounded-2xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive"
            role="alert"
          >
            {error}
          </p>
        )}

        {loading ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-gold" />
            Reunindo seus favoritos…
          </p>
        ) : items.length === 0 ? (
          <div className="sacred-surface mt-8 border-dashed p-8 text-center">
            <Heart className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-4 font-serif-display text-2xl font-semibold text-primary">
              Este espaço ainda está em silêncio
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Toque no coração de um conteúdo da biblioteca para guardá-lo aqui.
            </p>
            <Link
              to="/app/biblioteca"
              className="mt-6 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
            >
              Visitar a biblioteca
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <FavoriteCard
                key={item.id}
                item={item}
                removing={removing === item.id}
                onRemove={() => remove(item)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FavoriteCard({ item, removing, onRemove }) {
  const config = TARGET_CONFIG[item.target_type] || TARGET_CONFIG.prayer;
  const Icon = config.icon;
  const metadata =
    item.metadata && typeof item.metadata === 'object' ? item.metadata : {};

  return (
    <article className="sacred-surface flex min-h-52 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
          <Icon className="h-4 w-4" /> {config.label}
        </span>
        <button
          type="button"
          onClick={onRemove}
          disabled={removing}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-destructive/40 hover:text-destructive disabled:opacity-50"
          aria-label={`Remover ${item.title_snapshot || 'favorito'}`}
        >
          {removing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      </div>

      <h2 className="mt-4 font-serif-display text-2xl font-semibold leading-tight text-primary">
        {item.title_snapshot || 'Favorito'}
      </h2>
      {metadata.description && (
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
          {metadata.description}
        </p>
      )}

      <Link
        to={config.href(item.target_id)}
        className="mt-auto pt-5 text-sm font-semibold text-primary underline decoration-gold/50 underline-offset-4"
      >
        Abrir novamente
      </Link>
    </article>
  );
}
