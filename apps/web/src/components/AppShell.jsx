import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CircleHelp,
  Heart,
  Home,
  ListChecks,
  LogOut,
  Route as RouteIcon,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AppNavLink, BrandMark, ProfileAvatar } from '@/components/design-system';

const primaryNav = [
  { to: '/app', label: 'Início', icon: Home, end: true },
  { to: '/app/caminhos', label: 'Caminhos', icon: RouteIcon },
  { to: '/app/rotina', label: 'Hoje', icon: Sparkles, emphasis: true },
  {
    // Fallback seguro enquanto a entidade/tela própria de Regra de Vida é criada.
    to: '/app/regra',
    label: 'Regra',
    icon: ScrollText,
  },
  { to: '/app/biblioteca', label: 'Biblioteca', icon: BookOpen },
];

const secondaryNav = [
  { to: '/app/intencoes', label: 'Minhas intenções', icon: Target },
  { to: '/app/favoritas', label: 'Favoritos', icon: Heart },
  { to: '/app/progresso', label: 'Progresso', icon: ListChecks },
  { to: '/app/configuracoes', label: 'Configurações', icon: Settings },
  { to: '/app/ajuda', label: 'Ajuda', icon: CircleHelp },
];

export default function AppShell({ children }) {
  const { logout, isAdmin, profile, user } = useAuth();
  const navigate = useNavigate();
  const displayName = profile?.first_name || user?.name || 'Peregrino';

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="app-shell-canvas min-h-[100dvh]">
      <a
        href="#conteudo-principal"
        className="fixed left-3 top-3 z-[70] -translate-y-24 rounded-full bg-[hsl(var(--gold-action-hsl))] px-4 py-2 text-sm font-semibold text-[hsl(var(--obsidian-hsl))] transition-transform focus:translate-y-0"
      >
        Ir para o conteúdo
      </a>

      <header className="mobile-sanctuary-bar sticky top-0 z-30 flex min-h-16 items-center justify-between border-b border-[hsl(var(--sidebar-border))] px-4 py-2 md:hidden">
        <BrandMark compact />
        <p className="pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-serif-display text-lg font-semibold">
          Casa de São Bento
        </p>
        <ProfileAvatar name={displayName} compact />
      </header>

      <div className="mx-auto flex min-h-[100dvh] max-w-[1600px]">
        <aside className="claustro-sidebar sticky top-0 hidden h-[100dvh] w-[288px] shrink-0 flex-col overflow-y-auto border-r border-[hsl(var(--sidebar-border))] px-5 py-6 md:flex">
          <BrandMark className="px-1" />

          <div className="mt-9">
            <p className="mb-2.5 px-3 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--copy-muted-dark-hsl))]">
              Sua casa
            </p>
            <nav className="space-y-1" aria-label="Navegação principal">
              {primaryNav.map((item) => (
                <AppNavLink key={item.to} {...item} />
              ))}
            </nav>
          </div>

          <div className="mt-7">
            <div className="mb-3 flex items-center gap-3 px-3">
              <span className="golden-rule w-7 opacity-70" />
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--copy-muted-dark-hsl))]">
                Vida espiritual
              </p>
            </div>
            <nav className="space-y-1" aria-label="Sua vida espiritual">
              {secondaryNav.map((item) => (
                <AppNavLink key={item.to} {...item} />
              ))}
              {isAdmin && (
                <AppNavLink to="/admin" label="Painel administrativo" icon={Shield} />
              )}
            </nav>
          </div>

          <div className="mt-auto pt-5">
            <div className="mb-3 rounded-2xl border border-[hsl(var(--gold-light-hsl)/0.18)] bg-[hsl(var(--gold-light-hsl)/0.04)] px-4 py-3.5">
              <p className="font-serif-display text-xl font-semibold text-[hsl(var(--gold-light-hsl))]">
                Ora et labora
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
                Um pequeno momento de presença pode ordenar todo o dia.
              </p>
            </div>

            <ProfileAvatar name={displayName} />

            <button
              type="button"
              onClick={onLogout}
              className="mt-2 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-[hsl(var(--copy-muted-dark-hsl))] transition-colors duration-200 hover:bg-[hsl(var(--sidebar-accent))] hover:text-[hsl(var(--claustro-hsl))]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sair
            </button>
          </div>
        </aside>

        <main id="conteudo-principal" className="min-w-0 flex-1 pb-28 md:pb-8">
          {children}
        </main>
      </div>

      <nav
        className="mobile-sanctuary-bar fixed inset-x-0 bottom-0 z-40 border-t border-[hsl(var(--sidebar-border))] pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Navegação principal"
      >
        <div className="mx-auto flex max-w-lg items-stretch px-1">
          {primaryNav.map((item) => (
            <AppNavLink key={item.to} {...item} variant="mobile" />
          ))}
        </div>
      </nav>
    </div>
  );
}
