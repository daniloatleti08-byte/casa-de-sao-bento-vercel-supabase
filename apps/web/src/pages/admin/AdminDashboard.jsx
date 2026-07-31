import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Crown, Film, ListOrdered, Loader2, Archive, CheckCircle2 } from 'lucide-react';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Button } from '@/components/ui/button';

export default function AdminDashboard() {
  const { get } = useAdminApi();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const response = await get('/api/admin/overview');
        setData(response);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [get]);

  if (loading) return <div className="p-8 flex items-center gap-2"><Loader2 className="h-5 w-5 animate-spin" /> Carregando painel...</div>;
  if (error) return <div className="p-8"><p className="rounded-xl bg-destructive/10 p-4 text-destructive">{error}</p></div>;

  const m = data?.metrics || {};

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-primary">Visão Geral</h1>
          <p className="mt-1 text-sm text-muted-foreground">Métricas e atalhos rápidos da Casa de São Bento.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button onClick={() => navigate('/admin/conteudos/novo')} variant="outline">
            Novo Conteúdo
          </Button>
          <Button onClick={() => navigate('/admin/trilhas/nova')}>
            Nova Trilha
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric icon={Film} label="Total de Conteúdos" value={m.active_contents ?? 0} />
        <Metric icon={Archive} label="Conteúdos Arquivados" value={m.archived_contents ?? 0} />
        <Metric icon={ListOrdered} label="Total de Trilhas" value={m.total_tracks ?? 0} />
        <Metric icon={CheckCircle2} label="Trilhas Publicadas" value={m.published_tracks ?? 0} />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-border">
        <Metric icon={Users} label="Usuários" value={m.users ?? 0} />
        <Metric icon={Crown} label="Premium (Ativos)" value={m.active ?? 0} />
      </div>
    </div>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <Icon className="h-6 w-6 text-gold mb-3" />
      <p className="text-3xl font-semibold text-primary">{value}</p>
      <p className="mt-1 text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  );
}
