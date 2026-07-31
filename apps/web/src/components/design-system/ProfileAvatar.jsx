import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

function getInitials(name) {
  const parts = String(name || 'Peregrino')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!parts.length) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase('pt-BR');
  return `${parts[0][0]}${parts.at(-1)[0]}`.toLocaleUpperCase('pt-BR');
}

export default function ProfileAvatar({ name, compact = false, className }) {
  const displayName = name || 'Peregrino';

  return (
    <Link
      to="/app/perfil"
      className={cn(
        'group flex min-h-11 items-center rounded-xl focus-visible:outline-none',
        compact ? 'justify-center' : 'gap-3 border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--vigil-hsl))] p-2.5',
        className,
      )}
      aria-label={`Abrir perfil de ${displayName}`}
      title="Abrir perfil"
    >
      <span className="profile-avatar-ring" aria-hidden="true">
        {getInitials(displayName)}
      </span>

      {!compact && (
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-[hsl(var(--claustro-hsl))]">
            {displayName}
          </span>
          <span className="mt-0.5 block text-[0.68rem] text-[hsl(var(--copy-muted-dark-hsl))] transition-colors group-hover:text-[hsl(var(--gold-light-hsl))]">
            Ver seu perfil
          </span>
        </span>
      )}
    </Link>
  );
}
