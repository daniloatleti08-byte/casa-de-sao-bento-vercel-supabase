import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Loader2, Search, Plus, Film, FileText, Music, FileImage, Archive, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  editorialStatusLabel,
  isEditoriallyPublished,
} from './editorialGovernance';

export default function ContentListPage() {
  const { get } = useAdminApi();
  const navigate = useNavigate();
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    loadContents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadContents() {
    try {
      setLoading(true);
      const data = await get('/api/admin/content');
      setContents(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const filteredContents = contents.filter((item) => {
    const matchesSearch = item.title.toLowerCase().includes(search.toLowerCase());
    const matchesType = filterType === 'all' || item.content_type === filterType;
    return matchesSearch && matchesType;
  });

  const getTypeIcon = (type) => {
    switch (type) {
      case 'video': return <Film className="h-4 w-4" />;
      case 'audio': return <Music className="h-4 w-4" />;
      case 'pdf': return <FileText className="h-4 w-4" />;
      case 'image': return <FileImage className="h-4 w-4" />;
      case 'text': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif-display text-2xl font-semibold text-primary">Conteúdos</h1>
          <p className="text-sm text-muted-foreground">Gerencie mídias Premium e PDFs.</p>
        </div>
        <Button onClick={() => navigate('/admin/conteudos/novo')} className="gap-2">
          <Plus className="h-4 w-4" />
          Novo Conteúdo
        </Button>
      </div>

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-lg">{error}</div>}

      <div className="flex flex-col sm:flex-row gap-4 bg-card p-4 rounded-xl border border-border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por título..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="w-full sm:w-[200px]">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger>
              <SelectValue placeholder="Tipo de Mídia" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="video">Vídeos (Vimeo)</SelectItem>
              <SelectItem value="audio">Áudios</SelectItem>
              <SelectItem value="pdf">PDFs</SelectItem>
              <SelectItem value="image">Imagens</SelectItem>
              <SelectItem value="text">Textos</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredContents.length === 0 ? (
            <div className="col-span-full p-8 text-center text-muted-foreground bg-card rounded-xl border border-border">
              Nenhum conteúdo encontrado.
            </div>
          ) : (
            filteredContents.map((item) => (
              <div 
                key={item.id} 
                className={`flex flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-md cursor-pointer ${item.archived_at ? 'border-muted opacity-70' : 'border-border'}`}
                onClick={() => navigate(`/admin/conteudos/${item.id}`)}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 text-primary">
                    {getTypeIcon(item.content_type)}
                    <span className="font-medium capitalize text-sm">{item.content_type}</span>
                  </div>
                  <div className="flex gap-2">
                    {item.is_premium && (
                      <span className="rounded-full bg-gold/10 px-2.5 py-0.5 text-xs font-medium text-gold">Premium</span>
                    )}
                    {item.archived_at ? (
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground flex items-center gap-1"><Archive className="h-3 w-3"/> Arquivado</span>
                    ) : isEditoriallyPublished(item) ? (
                      <span className="rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-600">
                        {editorialStatusLabel(item.editorial_status)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-yellow-500/10 px-2.5 py-0.5 text-xs font-medium text-yellow-700">
                        {editorialStatusLabel(item.editorial_status)}
                      </span>
                    )}
                  </div>
                </div>
                
                <h3 className="font-serif-display font-medium text-lg leading-tight text-primary mb-1 line-clamp-2">
                  {item.title}
                </h3>
                
                <p className="text-xs text-muted-foreground mt-auto pt-4 flex items-center gap-1">
                  {item.media_provider === 'vimeo' ? (
                    <>Vimeo ID: {item.external_video_id}</>
                  ) : (
                    <>Storage: {item.storage_path.split('/').pop()}</>
                  )}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
