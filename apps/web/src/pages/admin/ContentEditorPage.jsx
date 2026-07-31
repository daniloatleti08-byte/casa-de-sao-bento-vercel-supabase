import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Loader2, ArrowLeft, UploadCloud, Video, CheckCircle2, Archive, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import supabase from '@/lib/supabaseClient';
import {
  EDITORIAL_STATUS_OPTIONS,
  RIGHTS_STATUS_OPTIONS,
  editorialReadinessIssues,
  editorialStatusLabel,
  isEditoriallyPublished,
  parseTags,
  toDateTimeLocal,
  toIsoDateTime,
} from './editorialGovernance';

const schema = z.object({
  title: z.string().min(3, 'Mínimo de 3 caracteres').max(100, 'Máximo 100 caracteres'),
  description: z.string().optional(),
  content_type: z.enum(['audio', 'video', 'pdf', 'image', 'text']),
  media_provider: z.enum(['supabase', 'vimeo']),
  category: z.string().max(100).optional(),
  tags_text: z.string().optional(),
  text_content: z.string().optional(),
  external_video_id: z.string().optional(),
  duration_seconds: z.number().int().nonnegative().optional().or(z.string().transform(v => v ? parseInt(v, 10) : undefined)),
  is_premium: z.boolean().default(true),
  active: z.boolean().default(false),
  author_name: z.string().max(255).optional(),
  source_reference: z.string().max(2000).optional(),
  rights_status: z.enum(['unverified', 'original', 'public_domain', 'licensed', 'permission_granted', 'not_applicable']),
  rights_holder: z.string().max(255).optional(),
  license_name: z.string().max(255).optional(),
  reviewer_name: z.string().max(255).optional(),
  reviewed_at: z.string().optional(),
  review_notes: z.string().max(5000).optional(),
  editorial_status: z.enum(['draft', 'doctrinal_review', 'text_review', 'rights_review', 'approved', 'scheduled', 'published', 'archived']),
});

export default function ContentEditorPage() {
  const { id } = useParams();
  const isNew = id === 'novo';
  const navigate = useNavigate();
  const { get, post, patch, del, uploadFile } = useAdminApi();
  
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  
  const [originalData, setOriginalData] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadStep, setUploadStep] = useState(0); 
  // 0: idle, 1: preparing, 2: sending, 3: confirming, 4: done

  const { register, handleSubmit, reset, setValue, watch, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      content_type: 'video',
      media_provider: 'vimeo',
      is_premium: true,
      active: false,
      category: '',
      tags_text: '',
      text_content: '',
      author_name: '',
      source_reference: '',
      rights_status: 'unverified',
      rights_holder: '',
      license_name: '',
      reviewer_name: '',
      reviewed_at: '',
      review_notes: '',
      editorial_status: 'draft',
    }
  });

  const contentType = watch('content_type');
  const mediaProvider = watch('media_provider');
  const formValues = watch();
  const readinessIssues = editorialReadinessIssues(formValues);
  const structurallyReady =
    (contentType === 'text' && !!formValues.text_content?.trim())
    || (mediaProvider === 'vimeo' && !!formValues.external_video_id?.trim())
    || (mediaProvider === 'supabase' && (selectedFile || !!originalData?.storage_path));
  const canPublish =
    readinessIssues.length === 0
    && structurallyReady
    && !isDirty
    && !selectedFile;
  const isPublished = isEditoriallyPublished(originalData);

  useEffect(() => {
    if (contentType === 'video') setValue('media_provider', 'vimeo');
    else setValue('media_provider', 'supabase');
  }, [contentType, setValue]);

  useEffect(() => {
    if (!isNew) {
      loadContent();
    }
  }, [isNew, id]);

  async function loadContent() {
    try {
      setLoading(true);
      const data = await get(`/api/admin/content/${id}`);
      setOriginalData(data);
      reset({
        ...data,
        description: data.description || '',
        category: data.category || '',
        tags_text: (data.tags || []).join(', '),
        text_content: data.text_content || '',
        reviewed_at: toDateTimeLocal(data.reviewed_at),
      });

      if (data.media_provider === 'supabase' && data.storage_path) {
        const { data: urlData } = await supabase.storage
          .from('premium-content')
          .createSignedUrl(data.storage_path, 3600);
        if (urlData) {
          setPreviewUrl(urlData.signedUrl);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(data) {
    setError('');
    setSaving(true);
    
    try {
      const contentPayload = {
        title: data.title,
        description: data.description || '',
        content_type: data.content_type,
        category: data.category || '',
        tags: parseTags(data.tags_text),
        text_content: data.text_content || '',
        media_provider: data.media_provider,
        external_video_id: data.external_video_id || '',
        duration_seconds: data.duration_seconds,
        is_premium: data.is_premium,
        active: isPublished,
        published_at: isPublished ? originalData.published_at : null,
        author_name: data.author_name || '',
        source_reference: data.source_reference || '',
        rights_status: data.rights_status,
        rights_holder: data.rights_holder || '',
        license_name: data.license_name || '',
        reviewer_name: data.reviewer_name || '',
        reviewed_at: toIsoDateTime(data.reviewed_at),
        review_notes: data.review_notes || '',
      };
      if (EDITORIAL_STATUS_OPTIONS.some(option => option.value === data.editorial_status)) {
        contentPayload.editorial_status = data.editorial_status;
      }

      if (mediaProvider === 'supabase' && contentType !== 'text') {
        if (isNew && !selectedFile) {
          throw new Error('Selecione um arquivo para fazer o upload.');
        }

        if (selectedFile) {
          // Flow com arquivo
          setUploadStep(1); // Preparando
          await new Promise(r => setTimeout(r, 500));
          
          setUploadStep(2); // Enviando (supomos que demora um pouco, uploadFile cuida do SignedURL e envio)
          const uploadResult = await uploadFile(selectedFile, data.title, data.description, false, isNew ? null : id);
          
          setUploadStep(3); // Confirmando

          const uploadedContentId = isNew ? uploadResult.id : id;
          await patch(`/api/admin/content/${uploadedContentId}`, contentPayload);
          
          setUploadStep(4); // Completo
          setTimeout(() => navigate('/admin/conteudos'), 1000);
          return;
        }
      }

      // Flow normal sem arquivo novo
      if (isNew) {
        await post('/api/admin/content', contentPayload);
      } else {
        await patch(`/api/admin/content/${id}`, contentPayload);
      }
      
      navigate('/admin/conteudos');
    } catch (err) {
      setError(err.message);
      setUploadStep(0);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchiveToggle() {
    try {
      if (originalData?.archived_at) {
        // Restaurar
        await patch(`/api/admin/content/${id}`, {
          active: false,
          published_at: null,
          archived_at: null,
        });
        await loadContent();
      } else {
        // Arquivar
        if (confirm('Tem certeza que deseja arquivar este conteúdo? Ele será ocultado.')) {
          // Usa endpoint DELETE para arquivar ou apagar definitivamente
          await del(`/api/admin/content/${id}`);
          navigate('/admin/conteudos');
        }
      }
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePublish() {
    try {
      setError('');
      await patch(`/api/admin/content/${id}`, {
        active: true,
        published_at: new Date().toISOString(),
      });
      await loadContent();
    } catch (err) {
      setError(`Erro ao publicar: ${err.message}`);
    }
  }

  if (loading) return <div className="p-8 flex"><Loader2 className="h-5 w-5 animate-spin" /></div>;

  return (
    <div className="max-w-3xl space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/conteudos')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 flex justify-between items-center">
          <h1 className="font-serif-display text-2xl font-semibold text-primary flex items-center gap-2">
            {isNew ? 'Novo Conteúdo' : 'Editar Conteúdo'}
            {!isNew && originalData?.archived_at && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground flex items-center gap-1">
                <Archive className="h-3 w-3" /> Arquivado
              </span>
            )}
          </h1>
          
          {!isNew && (
            <div className="flex gap-2">
              {!originalData?.archived_at && !isPublished && (
                <div title={!canPublish ? 'Salve o conteúdo e finalize a governança editorial.' : ''}>
                  <Button type="button" onClick={handlePublish} disabled={!canPublish} className="gap-2">
                    <CheckCircle2 className="h-4 w-4" /> Publicar
                  </Button>
                </div>
              )}
              <Button
                type="button"
                variant={originalData?.archived_at ? 'outline' : 'destructive'}
                onClick={handleArchiveToggle}
                className="gap-2"
              >
                {originalData?.archived_at ? (
                  <><RefreshCw className="h-4 w-4" /> Restaurar</>
                ) : (
                  <><Archive className="h-4 w-4" /> Arquivar</>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-lg">{error}</div>}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 bg-card p-6 rounded-xl border border-border">
        
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>Título *</Label>
            <Input {...register('title')} placeholder="Ex: Oração da Manhã" />
            {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label>Tipo de Mídia *</Label>
            <Select 
              value={watch('content_type')} 
              onValueChange={(v) => setValue('content_type', v)}
              disabled={!isNew}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="video">Vídeo</SelectItem>
                <SelectItem value="audio">Áudio</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="image">Imagem</SelectItem>
                <SelectItem value="text">Texto</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Descrição</Label>
          <Textarea {...register('description')} rows={3} />
        </div>

        <div className="grid sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Input {...register('category')} placeholder="Ex: lectio, salmos, formação" />
          </div>
          <div className="space-y-2">
            <Label>Tags</Label>
            <Input {...register('tags_text')} placeholder="oração, silêncio, confiança" />
            <p className="text-xs text-muted-foreground">Separe as tags por vírgulas.</p>
          </div>
        </div>

        {contentType === 'text' && (
          <div className="space-y-2">
            <Label>Texto *</Label>
            <Textarea {...register('text_content')} rows={10} />
          </div>
        )}

        {mediaProvider === 'vimeo' && (
          <div className="space-y-2 p-4 bg-accent/30 rounded-lg border border-border">
            <Label className="flex items-center gap-2"><Video className="h-4 w-4"/> ID do Vimeo *</Label>
            <Input {...register('external_video_id')} placeholder="Ex: 85938472" />
            <p className="text-xs text-muted-foreground mt-1">Apenas os números do ID do vídeo no Vimeo.</p>
            {errors.external_video_id && <p className="text-xs text-destructive">{errors.external_video_id.message}</p>}
            
            {!isNew && watch('external_video_id') && (
              <div className="mt-4 aspect-video bg-black rounded-lg overflow-hidden border border-border">
                <iframe 
                  src={`https://player.vimeo.com/video/${watch('external_video_id')}`} 
                  width="100%" height="100%" frameBorder="0" 
                  allow="autoplay; fullscreen; picture-in-picture" allowFullScreen>
                </iframe>
              </div>
            )}
          </div>
        )}

        {mediaProvider === 'supabase' && contentType !== 'text' && (
          <div className="space-y-4 p-4 bg-accent/30 rounded-lg border border-border">
            <div className="space-y-2">
              <Label className="flex items-center gap-2"><UploadCloud className="h-4 w-4"/> Arquivo</Label>
              <Input 
                type="file" 
                onChange={(e) => setSelectedFile(e.target.files[0])} 
                accept={contentType === 'audio' ? 'audio/*' : contentType === 'pdf' ? '.pdf' : 'image/*'}
              />
              {isNew ? (
                <p className="text-xs text-muted-foreground mt-1">Obrigatório para novos conteúdos de arquivo.</p>
              ) : (
                <p className="text-xs text-muted-foreground mt-1">Deixe vazio para manter o arquivo atual.</p>
              )}
            </div>

            {/* Preview Section */}
            {!isNew && previewUrl && !selectedFile && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <Label className="block mb-2">Pré-visualização Atual</Label>
                {contentType === 'audio' && (
                  <audio controls src={previewUrl} className="w-full" />
                )}
                {contentType === 'image' && (
                  <img src={previewUrl} alt="Preview" className="max-h-64 rounded-lg object-contain bg-black/5" />
                )}
                {contentType === 'pdf' && (
                  <a href={previewUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-primary hover:underline text-sm font-medium">
                    <ExternalLink className="h-4 w-4" /> Abrir PDF Original
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          <Label>Duração (segundos)</Label>
          <Input type="number" {...register('duration_seconds')} placeholder="Ex: 120" />
        </div>

        <div className="space-y-6 rounded-xl border border-border bg-accent/20 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-medium text-primary">Governança Editorial</h2>
              <p className="text-sm text-muted-foreground">
                Registre apenas dados verificados; o sistema não presume autoria, licença ou revisão.
              </p>
            </div>
            {!isNew && (
              <span className="rounded-full bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                Versão {originalData?.version || 1}
              </span>
            )}
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Autoria / responsabilidade *</Label>
              <Input {...register('author_name')} placeholder="Nome conforme a fonte" />
            </div>
            <div className="space-y-2">
              <Label>Fonte verificável *</Label>
              <Input {...register('source_reference')} placeholder="Obra, edição, URL ou arquivo interno" />
            </div>
            <div className="space-y-2">
              <Label>Situação dos direitos *</Label>
              <Select
                value={watch('rights_status')}
                onValueChange={(value) => setValue('rights_status', value, { shouldDirty: true })}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RIGHTS_STATUS_OPTIONS.map(option => (
                    <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Titular dos direitos</Label>
              <Input {...register('rights_holder')} placeholder="Pessoa ou instituição, quando aplicável" />
            </div>
            <div className="space-y-2">
              <Label>Licença / autorização</Label>
              <Input {...register('license_name')} placeholder="Obrigatória quando o status for licenciado" />
            </div>
            <div className="space-y-2">
              <Label>Estado editorial *</Label>
              {isPublished || originalData?.archived_at ? (
                <Input value={editorialStatusLabel(originalData?.editorial_status)} disabled />
              ) : (
                <Select
                  value={watch('editorial_status')}
                  onValueChange={(value) => setValue('editorial_status', value, { shouldDirty: true })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EDITORIAL_STATUS_OPTIONS.map(option => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label>Responsável pela revisão *</Label>
              <Input {...register('reviewer_name')} placeholder="Nome de quem revisou" />
            </div>
            <div className="space-y-2">
              <Label>Data e hora da revisão *</Label>
              <Input type="datetime-local" {...register('reviewed_at')} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Notas da revisão</Label>
            <Textarea
              {...register('review_notes')}
              rows={3}
              placeholder="Pendências, referências conferidas e decisões editoriais."
            />
          </div>

          {readinessIssues.length > 0 && !isPublished && !originalData?.archived_at && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800">
              Para publicar: {readinessIssues.join('; ')}.
            </div>
          )}
        </div>

        <div className="flex gap-8 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <Switch 
              id="is_premium"
              checked={watch('is_premium')} 
              onCheckedChange={(v) => setValue('is_premium', v, { shouldDirty: true })}
            />
            <Label htmlFor="is_premium">Conteúdo Premium</Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch 
              id="active"
              checked={isPublished}
              disabled
            />
            <Label htmlFor="active">Ativo (Visível no app)</Label>
          </div>
        </div>

        {uploadStep > 0 && (
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 space-y-3">
            <p className="text-sm font-medium text-primary">Progresso do Upload</p>
            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <div className={`flex items-center gap-2 ${uploadStep >= 1 ? 'text-primary' : ''}`}>
                <CheckCircle2 className={`h-4 w-4 ${uploadStep >= 1 ? 'text-primary' : 'text-muted'}`} /> Preparando ambiente...
              </div>
              <div className={`flex items-center gap-2 ${uploadStep >= 2 ? 'text-primary' : ''}`}>
                {uploadStep === 2 ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <CheckCircle2 className={`h-4 w-4 ${uploadStep >= 2 ? 'text-primary' : 'text-muted'}`} />} 
                Enviando arquivo diretamente para o Supabase Storage...
              </div>
              <div className={`flex items-center gap-2 ${uploadStep >= 3 ? 'text-primary' : ''}`}>
                {uploadStep === 3 ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <CheckCircle2 className={`h-4 w-4 ${uploadStep >= 3 ? 'text-primary' : 'text-muted'}`} />} 
                Confirmando integridade do arquivo...
              </div>
              <div className={`flex items-center gap-2 ${uploadStep >= 4 ? 'text-green-600 font-medium' : ''}`}>
                <CheckCircle2 className={`h-4 w-4 ${uploadStep >= 4 ? 'text-green-600' : 'text-muted'}`} /> Upload concluído!
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-4 pt-6">
          <Button type="button" variant="ghost" onClick={() => navigate('/admin/conteudos')} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving || originalData?.archived_at}>
            {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</> : 'Salvar Conteúdo'}
          </Button>
        </div>
      </form>
    </div>
  );
}
