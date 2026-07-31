import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Loader2, Plus, ListOrdered, Archive, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  editorialStatusLabel,
  isEditoriallyPublished,
} from './editorialGovernance';

export default function TrackListPage() {
  const { get } = useAdminApi();
  const navigate = useNavigate();
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadTracks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadTracks() {
    try {
      setLoading(true);
      const data = await get('/api/admin/tracks');
      setTracks(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl font-semibold text-primary">Trilhas</h1>
          <p className="text-sm text-muted-foreground">Gerencie as trilhas de 7 dias de oração.</p>
        </div>
        <Button onClick={() => navigate('/admin/trilhas/nova')} className="gap-2">
          <Plus className="h-4 w-4" />
          Nova Trilha
        </Button>
      </div>

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-lg">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tracks.length === 0 ? (
            <div className="col-span-full p-8 text-center text-muted-foreground bg-card rounded-xl border border-border">
              Nenhuma trilha encontrada.
            </div>
          ) : (
            tracks.map((track) => {
              const daysCount = track.days_count || 0;
              const isPublished = isEditoriallyPublished(track);
              const isArchived = !!track.archived_at;
              const isIncomplete = daysCount < 7;

              return (
                <div 
                  key={track.id} 
                  className={`flex flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-md cursor-pointer ${isArchived ? 'border-muted opacity-70' : 'border-border'}`}
                  onClick={() => navigate(`/admin/trilhas/${track.id}`)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2 text-primary">
                      <ListOrdered className="h-4 w-4" />
                      <span className="font-medium text-sm">Trilha</span>
                    </div>
                    <div className="flex gap-2 flex-wrap justify-end">
                      {isArchived ? (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground flex items-center gap-1"><Archive className="h-3 w-3"/> Arquivada</span>
                      ) : isPublished ? (
                        <span className="rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3"/> {editorialStatusLabel(track.editorial_status)}</span>
                      ) : track.editorial_status === 'approved' && !isIncomplete ? (
                        <span className="rounded-full bg-yellow-500/10 px-2.5 py-0.5 text-xs font-medium text-yellow-700">Aprovada</span>
                      ) : (
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground flex items-center gap-1">
                          {isIncomplete && <AlertCircle className="h-3 w-3" />}
                          {editorialStatusLabel(track.editorial_status)}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <h3 className="font-serif-display font-medium text-lg leading-tight text-primary mb-1 line-clamp-2">
                    {track.title}
                  </h3>
                  
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs text-muted-foreground">
                    <span>{daysCount} de 7 dias</span>
                    {track.is_premium ? (
                      <span className="text-gold font-medium">Premium</span>
                    ) : (
                      <span className="text-muted-foreground">Gratuita</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
