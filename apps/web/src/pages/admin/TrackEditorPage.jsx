import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAdminApi } from '@/hooks/useAdminApi';
import { Loader2, ArrowLeft, Archive, CheckCircle2, AlertCircle, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

const daySchema = z.object({
  id: z.string().optional(),
  day_number: z.number(),
  title: z.string().min(1, 'Obrigatório'),
  introduction: z.string().optional(),
  scripture_reference: z.string().optional(),
  reflection: z.string().optional(),
  main_prayer: z.string().optional(),
  intention_prompt: z.string().optional(),
  spiritual_practice: z.string().optional(),
  closing_message: z.string().optional(),
  estimated_minutes: z.number().int().min(1).default(10),
  audio_content_id: z.string().uuid().or(z.literal('')).transform(v => v === '' ? null : v).optional().nullable(),
  video_content_id: z.string().uuid().or(z.literal('')).transform(v => v === '' ? null : v).optional().nullable(),
  pdf_content_id: z.string().uuid().or(z.literal('')).transform(v => v === '' ? null : v).optional().nullable(),
});

const trackSchema = z.object({
  title: z.string().min(3, 'Mínimo de 3 caracteres').max(100),
  description: z.string().optional(),
  theme: z.string().min(1, 'ObrigatÃ³rio'),
  tags: z.array(z.string()).optional().default([]),
  cover_url: z.string().url('URL inválida').optional().or(z.literal('')),
  is_premium: z.boolean().default(true),
  active: z.boolean().default(false),
  display_order: z.number().int().default(0),
  tags_text: z.string().optional(),
  author_name: z.string().max(255).optional(),
  source_reference: z.string().max(2000).optional(),
  rights_status: z.enum(['unverified', 'original', 'public_domain', 'licensed', 'permission_granted', 'not_applicable']),
  rights_holder: z.string().max(255).optional(),
  license_name: z.string().max(255).optional(),
  reviewer_name: z.string().max(255).optional(),
  reviewed_at: z.string().optional(),
  review_notes: z.string().max(5000).optional(),
  editorial_status: z.enum(['draft', 'doctrinal_review', 'text_review', 'rights_review', 'approved', 'scheduled', 'published', 'archived']),
  days: z.array(daySchema).optional().default([]),
});

export default function TrackEditorPage() {
  const { id } = useParams();
  const isNew = id === 'nova';
  const navigate = useNavigate();
  const { get, post, put, patch, del } = useAdminApi();
  
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [trackData, setTrackData] = useState(null);
  const [allContents, setAllContents] = useState([]);

  // Fake states para preview
  const [showPreview, setShowPreview] = useState(false);

  const { register, control, handleSubmit, reset, setValue, watch, formState: { errors, isDirty } } = useForm({
    resolver: zodResolver(trackSchema),
    defaultValues: {
      is_premium: true,
      active: false,
      display_order: 0,
      tags_text: '',
      author_name: '',
      source_reference: '',
      rights_status: 'unverified',
      rights_holder: '',
      license_name: '',
      reviewer_name: '',
      reviewed_at: '',
      review_notes: '',
      editorial_status: 'draft',
      days: Array.from({ length: 7 }, (_, i) => ({
        day_number: i + 1,
        title: `Dia ${i + 1}`,
        estimated_minutes: 10,
      })),
    }
  });

  const { fields: daysFields } = useFieldArray({ control, name: "days" });
  const formDays = watch('days');
  const validDaysCount = formDays?.filter(d => d.title && d.title.trim().length > 0 && d.id).length || 0; // Contar apenas os dias que já foram salvos (têm ID)
  const formValues = watch();
  const readinessIssues = editorialReadinessIssues(formValues);
  const canPublish = validDaysCount === 7 && readinessIssues.length === 0 && !isDirty;

  useEffect(() => {
    if (!isNew) {
      loadTrack();
    } else {
      loadContents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNew, id]);

  async function loadContents() {
    try {
      const contentsData = await get('/api/admin/content');
      setAllContents(contentsData || []);
    } catch (e) {
      console.error(e);
    }
  }

  async function loadTrack() {
    try {
      setLoading(true);
      const data = await get(`/api/admin/tracks/${id}`);
      setTrackData(data);
      
      // Carregar dias
      const daysData = await get(`/api/admin/tracks/${id}/days`);
      
      // Carregar conteúdos disponíveis para os selects
      await loadContents();
      
      // Merge dos dias salvos com os 7 default
      const mergedDays = Array.from({ length: 7 }, (_, i) => {
        const savedDay = daysData.find(d => d.day_number === i + 1);
        return savedDay || {
          day_number: i + 1,
          title: `Dia ${i + 1}`,
          estimated_minutes: 10,
        };
      });
      reset({
        ...data,
        active: isEditoriallyPublished(data) && data.active === true,
        description: data.description || '',
        cover_url: data.cover_url || '',
        tags_text: (data.tags || []).join(', '),
        reviewed_at: toDateTimeLocal(data.reviewed_at),
        days: mergedDays,
      });
      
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
      let currentTrackId = id;

      // 1. Salvar Trilha
      const trackPayload = {
        title: data.title,
        description: data.description,
        theme: data.theme,
        tags: parseTags(data.tags_text),
        cover_url: data.cover_url,
        is_premium: data.is_premium,
        active: isPublished,
        display_order: data.display_order,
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
        trackPayload.editorial_status = data.editorial_status;
      }

      if (isNew) {
        const created = await post('/api/admin/tracks', trackPayload);
        currentTrackId = created.id;
      } else {
        await patch(`/api/admin/tracks/${currentTrackId}`, trackPayload);
      }

      // 2. Salvar Dias (só salva os que foram preenchidos além do título padrão)
      for (const day of data.days) {
        // Simple logic: if reflection or main_prayer is filled, or it already has an ID, we save it.
        const hasContent = [
          day.reflection,
          day.main_prayer,
          day.introduction,
          day.scripture_reference,
          day.intention_prompt,
          day.spiritual_practice,
          day.closing_message,
          day.audio_content_id,
          day.video_content_id,
          day.pdf_content_id,
        ].some(Boolean);
        
        if (hasContent || day.id) {
          const dayPayload = {
            track_id: currentTrackId,
            day_number: day.day_number,
            title: day.title,
            introduction: day.introduction,
            scripture_reference: day.scripture_reference,
            reflection: day.reflection,
            main_prayer: day.main_prayer,
            intention_prompt: day.intention_prompt,
            spiritual_practice: day.spiritual_practice,
            closing_message: day.closing_message,
            estimated_minutes: day.estimated_minutes || 10,
            audio_content_id: day.audio_content_id || null,
            video_content_id: day.video_content_id || null,
            pdf_content_id: day.pdf_content_id || null,
          };

          if (day.id) {
            await put(`/api/admin/track-days/${day.id}`, dayPayload);
          } else {
            await post('/api/admin/track-days', dayPayload);
          }
        }
      }

      if (isNew) {
        navigate(`/admin/trilhas/${currentTrackId}`);
      } else {
        await loadTrack();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (confirm('Tem certeza que deseja arquivar esta trilha? Ela deixará de aparecer no app para novos usuários.')) {
      try {
        await del(`/api/admin/tracks/${id}`);
        navigate('/admin/trilhas');
      } catch (err) {
        setError(`Erro ao arquivar: ${err.message}`);
      }
    }
  }

  async function handlePublish() {
    try {
      await patch(`/api/admin/tracks/${id}`, {
        published_at: new Date().toISOString(),
        active: true,
      });
      await loadTrack();
    } catch (err) {
      setError(`Erro ao publicar: ${err.message}`);
    }
  }

  async function handleRestore() {
    try {
      await patch(`/api/admin/tracks/${id}`, {
        archived_at: null,
        published_at: null,
        active: false,
      });
      await loadTrack();
    } catch (err) {
      setError(`Erro ao restaurar: ${err.message}`);
    }
  }

  if (loading) return <div className="p-8 flex"><Loader2 className="h-5 w-5 animate-spin" /></div>;

  const isArchived = trackData?.archived_at != null;
  const isPublished = isEditoriallyPublished(trackData);

  return (
    <div className="max-w-4xl space-y-8 animate-in fade-in duration-500 pb-12">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin/trilhas')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 flex justify-between items-center">
          <h1 className="font-serif-display text-2xl font-semibold text-primary flex items-center gap-2">
            {isNew ? 'Nova Trilha' : trackData?.title}
            {!isNew && isPublished && <span className="rounded-full bg-green-500/10 px-2 py-0.5 text-xs font-medium text-green-600">Publicada</span>}
            {!isNew && isArchived && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">Arquivada</span>}
          </h1>
          
          {!isNew && (
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setShowPreview(!showPreview)} className="gap-2">
                <Eye className="h-4 w-4" /> Pré-visualizar Trilha
              </Button>
              {isArchived ? (
                <Button type="button" variant="outline" onClick={handleRestore} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" /> Restaurar
                </Button>
              ) : !isPublished ? (
                <>
                  <div title={!canPublish ? 'Salve os dados, complete os 7 dias e finalize a governança editorial.' : ''}>
                    <Button type="button" variant="default" className="gap-2 bg-green-600 hover:bg-green-700 text-white" disabled={!canPublish} onClick={handlePublish}>
                      <CheckCircle2 className="h-4 w-4" /> Publicar
                    </Button>
                  </div>
                  <Button type="button" variant="destructive" onClick={handleArchive} className="gap-2">
                    <Archive className="h-4 w-4" /> Arquivar
                  </Button>
                </>
              ) : (
                <Button type="button" variant="destructive" onClick={handleArchive} className="gap-2 bg-red-600 hover:bg-red-700 text-white">
                  <Archive className="h-4 w-4" /> Arquivar
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {error && <div className="p-4 bg-destructive/10 text-destructive rounded-lg">{error}</div>}

      {showPreview && (
        <div className="p-6 bg-accent rounded-xl border border-border">
          <h2 className="font-serif-display text-xl mb-4 text-primary">Modo de Pré-visualização</h2>
          <div className="flex gap-4 overflow-x-auto pb-4">
            {formDays.map(day => (
              <div key={day.day_number} className="min-w-[300px] bg-card p-4 rounded-lg shadow-sm">
                <h3 className="font-medium text-primary">Dia {day.day_number}: {day.title}</h3>
                {day.scripture_reference && <p className="text-sm italic text-muted-foreground mt-2">"{day.scripture_reference}"</p>}
                <div className="mt-4 space-y-2 text-sm">
                  {day.introduction && <div><strong>Introdução:</strong> <p className="line-clamp-2 text-muted-foreground">{day.introduction}</p></div>}
                  {day.reflection && <div><strong>Reflexão:</strong> <p className="line-clamp-2 text-muted-foreground">{day.reflection}</p></div>}
                  {day.main_prayer && <div><strong>Oração:</strong> <p className="line-clamp-2 text-muted-foreground">{day.main_prayer}</p></div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        
        {/* Editor da Trilha (Main Info) */}
        <div className="bg-card p-6 rounded-xl border border-border space-y-6">
          <h2 className="font-serif-display text-lg font-medium text-primary">Informações da Trilha</h2>
          
          <div className="grid sm:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Título *</Label>
              <Input {...register('title')} placeholder="Ex: Jornada de Confiança" />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label>Tema</Label>
              <Input {...register('theme')} placeholder="Ex: Paz Interior" />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Descricão</Label>
            <Textarea {...register('description')} rows={3} />
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
             <div className="space-y-2">
              <Label>URL da Capa</Label>
              <Input {...register('cover_url')} placeholder="https://..." />
            </div>
            <div className="space-y-2">
              <Label>Ordem de Exibição (menor aparece primeiro)</Label>
              <Input type="number" {...register('display_order', { valueAsNumber: true })} />
            </div>
          </div>

          <div className="flex gap-8 pt-4 border-t border-border">
            <div className="flex items-center gap-2">
              <Switch 
                id="is_premium_track"
                checked={watch('is_premium')} 
                onCheckedChange={(v) => setValue('is_premium', v)} 
              />
              <Label htmlFor="is_premium_track">Trilha Premium</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch 
                id="active_track"
                checked={isPublished}
                disabled={!isPublished || isArchived}
              />
              <Label htmlFor="active_track">Ativo</Label>
            </div>
          </div>
        </div>

        <div className="bg-card p-6 rounded-xl border border-border space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-serif-display text-lg font-medium text-primary">Governança Editorial</h2>
              <p className="text-sm text-muted-foreground">
                Registre somente autoria, fonte, direitos e revisão que tenham sido verificados por uma pessoa responsável.
              </p>
            </div>
            {!isNew && (
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">
                Versão {trackData?.version || 1}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <Label>Tags</Label>
            <Input {...register('tags_text')} placeholder="oração, confiança, silêncio" />
            <p className="text-xs text-muted-foreground">Separe as tags por vírgulas.</p>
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
              {isPublished || isArchived ? (
                <Input value={editorialStatusLabel(trackData?.editorial_status)} disabled />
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

          {readinessIssues.length > 0 && !isPublished && !isArchived && (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800">
              Para publicar: {readinessIssues.join('; ')}.
            </div>
          )}
        </div>

        {/* Editor dos 7 Dias */}
        <div className="bg-card p-6 rounded-xl border border-border space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-lg font-medium text-primary">Conteúdo dos 7 Dias</h2>
            {!isNew && (
              <span className={`text-sm ${canPublish ? 'text-green-600' : 'text-destructive flex items-center gap-1'}`}>
                {!canPublish && <AlertCircle className="h-4 w-4"/>}
                {validDaysCount} de 7 dias preenchidos
              </span>
            )}
          </div>

          {isNew ? (
            <div className="p-4 bg-accent text-accent-foreground text-sm rounded-lg">
              Salve a trilha inicialmente para habilitar a edição dos dias e anexar mídias.
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {daysFields.map((item, index) => (
                <AccordionItem value={`day-${index}`} key={item.id || index}>
                  <AccordionTrigger className="text-primary hover:no-underline hover:bg-accent/50 px-4 rounded-lg">
                    <div className="flex items-center gap-2 text-left">
                      <span className="font-medium">Dia {index + 1}</span>
                      <span className="text-sm font-normal text-muted-foreground">— {watch(`days.${index}.title`)}</span>
                      {watch(`days.${index}.id`) && <CheckCircle2 className="h-4 w-4 text-green-500 ml-2" />}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="p-4 pt-4 space-y-6 border-t">
                    
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Título do Dia</Label>
                        <Input {...register(`days.${index}.title`)} />
                      </div>
                      <div className="space-y-2">
                        <Label>Duração (minutos)</Label>
                        <Input type="number" min="1" {...register(`days.${index}.estimated_minutes`, { valueAsNumber: true })} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Referência Bíblica</Label>
                      <Input {...register(`days.${index}.scripture_reference`)} placeholder="Ex: Salmos 23:1-4" />
                    </div>

                    <div className="space-y-2">
                      <Label>Introdução</Label>
                      <Textarea {...register(`days.${index}.introduction`)} rows={2} />
                    </div>

                    <div className="space-y-2">
                      <Label>Reflexão Central</Label>
                      <Textarea {...register(`days.${index}.reflection`)} rows={4} />
                    </div>

                    <div className="space-y-2">
                      <Label>Oração Principal</Label>
                      <Textarea {...register(`days.${index}.main_prayer`)} rows={3} />
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Intenção do Dia</Label>
                        <Input {...register(`days.${index}.intention_prompt`)} />
                      </div>
                      <div className="space-y-2">
                        <Label>Prática Espiritual</Label>
                        <Input {...register(`days.${index}.spiritual_practice`)} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Encerramento</Label>
                      <Textarea {...register(`days.${index}.closing_message`)} rows={2} />
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t">
                       <div className="space-y-2">
                        <Label className="flex justify-between items-center">
                          Áudio
                          <a href="/admin/conteudos/novo" target="_blank" className="text-xs text-primary hover:underline">Novo</a>
                        </Label>
                        <Select 
                          value={watch(`days.${index}.audio_content_id`) || ''} 
                          onValueChange={(v) => setValue(`days.${index}.audio_content_id`, v === 'none' ? null : v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Nenhum" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {allContents.filter(c => c.content_type === 'audio').map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex justify-between items-center">
                          Vídeo
                          <a href="/admin/conteudos/novo" target="_blank" className="text-xs text-primary hover:underline">Novo</a>
                        </Label>
                        <Select 
                          value={watch(`days.${index}.video_content_id`) || ''} 
                          onValueChange={(v) => setValue(`days.${index}.video_content_id`, v === 'none' ? null : v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Nenhum" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {allContents.filter(c => c.content_type === 'video').map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex justify-between items-center">
                          PDF
                          <a href="/admin/conteudos/novo" target="_blank" className="text-xs text-primary hover:underline">Novo</a>
                        </Label>
                        <Select 
                          value={watch(`days.${index}.pdf_content_id`) || ''} 
                          onValueChange={(v) => setValue(`days.${index}.pdf_content_id`, v === 'none' ? null : v)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Nenhum" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {allContents.filter(c => c.content_type === 'pdf').map(c => (
                              <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>

        <div className="flex justify-end gap-4 pt-6">
          <Button type="button" variant="ghost" onClick={() => navigate('/admin/trilhas')} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" disabled={saving || isArchived}>
            {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Salvando...</> : 'Salvar Trilha e Dias'}
          </Button>
        </div>
      </form>
    </div>
  );
}
