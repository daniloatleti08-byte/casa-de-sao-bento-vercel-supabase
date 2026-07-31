import React from 'react';
import { cn } from '@/lib/utils';

export function SanctuaryCard({ tone = 'claustro', arch = false, className, children, ...props }) {
  return (
    <section
      className={cn(
        tone === 'vigilia' ? 'vigilia-surface' : 'sanctuary-surface',
        arch && 'sacred-arch',
        className,
      )}
      {...props}
    >
      {children}
    </section>
  );
}

export function GoldenKicker({ className, children, ...props }) {
  return (
    <p className={cn('golden-kicker', className)} {...props}>
      {children}
    </p>
  );
}

export function SacredButton({
  as: Component = 'button',
  variant = 'primary',
  className,
  children,
  ...props
}) {
  return (
    <Component
      className={cn(
        'sacred-button',
        variant === 'gold' && 'sacred-button--gold',
        variant === 'outline' && 'sacred-button--outline',
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
