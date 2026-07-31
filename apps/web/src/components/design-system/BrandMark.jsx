import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

/**
 * Assinatura visual original da Casa de São Bento.
 * O arco representa acolhimento; a cruz central, presença e estabilidade.
 */
export default function BrandMark({ compact = false, className }) {
  return (
    <Link
      to="/app"
      className={cn(
        'group inline-flex min-h-11 items-center gap-3 rounded-xl text-left text-[hsl(var(--claustro-hsl))]',
        className,
      )}
      aria-label="Casa de São Bento — ir para o início"
    >
      <span
        className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full border border-[hsl(var(--gold-light-hsl)/0.42)] bg-[hsl(var(--vigil-hsl))] text-[hsl(var(--gold-light-hsl))] shadow-[inset_0_0_0_3px_hsl(var(--obsidian-hsl))]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none">
          <path
            d="M11.5 39V22.5C11.5 13.8 17.1 8 24 8s12.5 5.8 12.5 14.5V39"
            stroke="currentColor"
            strokeWidth="1.3"
            opacity="0.46"
          />
          <path d="M24 14v22M17.5 22.5h13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M15 39h18" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
        </svg>
        <span className="absolute inset-[0.3rem] rounded-full border border-white/5 transition-transform duration-300 ease-out group-hover:scale-105" />
      </span>

      {!compact && (
        <span className="min-w-0">
          <span className="block font-serif-display text-[1.3rem] font-semibold leading-none tracking-[-0.01em]">
            Casa de São Bento
          </span>
          <span className="mt-1.5 block text-[0.6rem] font-semibold uppercase tracking-[0.21em] text-[hsl(var(--gold-light-hsl))]">
            Oração e constância
          </span>
        </span>
      )}
    </Link>
  );
}
