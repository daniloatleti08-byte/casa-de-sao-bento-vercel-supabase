import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Film, ListOrdered, LogOut, ArrowLeft } from 'lucide-react';
import { Helmet } from 'react-helmet';

export default function AdminLayout() {
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Conteúdos', to: '/admin/conteudos', icon: Film },
    { name: 'Trilhas', to: '/admin/trilhas', icon: ListOrdered },
  ];

  return (
    <div className="flex h-screen w-full flex-col md:flex-row bg-background">
      <Helmet>
        <title>Painel Administrativo — Casa de São Bento</title>
      </Helmet>
      
      {/* Sidebar Desktop / Navbar Mobile */}
      <aside className="flex flex-row md:flex-col w-full md:w-64 border-b md:border-b-0 md:border-r border-border bg-card p-4">
        <div className="flex items-center gap-3 mb-0 md:mb-8 flex-1 md:flex-none">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary">
            <span className="font-serif-display text-xl text-gold">B</span>
          </div>
          <div>
            <h2 className="font-serif-display font-semibold text-primary leading-tight">Admin</h2>
            <p className="text-xs text-muted-foreground">Casa de São Bento</p>
          </div>
        </div>

        <nav className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible flex-1 justify-end md:justify-start">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              <span className="hidden md:inline">{item.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:block mt-auto pt-4 border-t border-border">
          <button
            onClick={() => navigate('/app')}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao App
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        <div className="h-full w-full max-w-7xl mx-auto p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
