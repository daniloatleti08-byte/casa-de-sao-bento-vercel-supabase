import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';

export default function AppNavLink({
  to,
  label,
  icon: Icon,
  end = false,
  variant = 'desktop',
  emphasis = false,
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'app-nav',
          variant === 'mobile' ? 'app-nav--mobile' : 'app-nav--desktop',
          emphasis && 'is-emphasis',
          isActive && 'is-active',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className="app-nav__icon" aria-hidden="true">
            <Icon className={variant === 'mobile' ? 'h-5 w-5' : 'h-[1.05rem] w-[1.05rem]'} strokeWidth={isActive ? 2.15 : 1.7} />
          </span>
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}
