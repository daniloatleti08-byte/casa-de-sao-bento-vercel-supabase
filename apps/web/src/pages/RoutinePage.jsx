import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  FileText,
  Headphones,
  Loader2,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Type,
  Video,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';
import { useCurrentTrack } from '@/hooks/useCurrentTrack';
import supabase from '@/lib/supabaseClient';

export default function RoutinePage() {
  const { profile, updateProfile } = useAuth();
  const navigate = useNavigate();
  const { get, post, patch } = useAdminApi();
  const { data, loading: initialLoading, error } = useCurrentTrack(true);
  const reduceMotion = useReducedMotion();
  const articleRef = useRef(null);
  const saveTimerRef = useRef(null);

  const [fontLevel, setFontLevel] = useState(0);
  const [night, setNight] = useState(profile?.theme_mode === 'dark');
  const [finishing, setFinishing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [idx, setIdx] = useState(0);
  const [intentions, setIntentions] = useState([]);
  const [selectedIntention, setSelectedIntention] = useState('');
  const [resourceState, setResourceState] = useState({
    contentId: '',
    loading: false,
    access: null,
    error: '',
  });
  const [resourceRetry, setResourceRetry] = useState(0);

  const trackData = data?.track;
  const dayData = data?.day;
  const progressIdentity = useMemo(() => {
    const progressId = data?.progress?.id;
    const trackId = data?.progress?.track_id || trackData?.id;
    const day = Number(data?.progress?.current_day);
    const trackVersion = Number(
      data?.progress?.track_version || trackData?.version,
    );

    if (
      !progressId
      || !trackId
      || !Number.isInteger(day)
      || day < 1
      || day > 7
      || !Number.isInteger(trackVersion)
      || trackVersion < 1
    ) {
      return null;
    }

    return {
      progress_id: progressId,
      track_id: trackId,
      day,
      track_version: trackVersion,
    };
  }, [
    data?.progress?.current_day,
    data?.progress?.id,
    data?.progress?.track_id,
    data?.progress?.track_version,
    trackData?.id,
    trackData?.version,
  ]);

  const steps = useMemo(() => {
    if (!dayData) return [];
    const list = [];

    if (dayData.introduction) {
      list.push({
        id: 'introduction',
        eyebrow: 'Preparação',
        title: dayData.title,
        body: dayData.introduction,
      });
    }

    if (dayData.reflection) {
      list.push({
        id: 'reflection',
        eyebrow: 'Palavra e reflexão',
        title: 'Escute com o coração',
        guidance: dayData.scripture_reference || '',
        body: dayData.reflection,
      });
    }

    if (dayData.main_prayer) {
      list.push({
        id: 'prayer',
        eyebrow: 'Oração principal',
        title: 'Permaneça na presença de Deus',
        body: dayData.main_prayer,
      });
    }

    [
      {
        contentId: dayData.audio_content_id,
        resourceType: 'audio',
        eyebrow: 'Escuta',
        title: 'Permaneça e escute',
        body: 'Um conteúdo em áudio acompanha este dia do seu Caminho.',
      },
      {
        contentId: dayData.video_content_id,
        resourceType: 'video',
        eyebrow: 'Contemplação',
        title: 'Veja com atenção serena',
        body: 'Este vídeo foi escolhido para aprofundar a oração de hoje.',
      },
      {
        contentId: dayData.pdf_content_id,
        resourceType: 'pdf',
        eyebrow: 'Leitura',
        title: 'Leve esta leitura com você',
        body: 'Abra o material de apoio e avance quando estiver pronto.',
      },
    ].forEach((resource) => {
      if (resource.contentId) {
        list.push({
          id: `resource-${resource.resourceType}`,
          ...resource,
          interactive: 'resource',
        });
      }
    });

    if (dayData.intention_prompt) {
      list.push({
        id: 'intention',
        eyebrow: 'Sua intenção',
        title: 'Apresente aquilo que você traz',
        body: dayData.intention_prompt,
        interactive: 'intention',
      });
    }

    if (dayData.spiritual_practice) {
      list.push({
        id: 'practice',
        eyebrow: 'Prática espiritual',
        title: 'Leve a oração para o seu dia',
        body: dayData.spiritual_practice,
      });
    }

    if (dayData.closing_message) {
      list.push({
        id: 'closing',
        eyebrow: 'Encerramento',
        title: 'Guarde este momento',
        body: dayData.closing_message,
      });
    }

    if (list.length === 0) {
      list.push({
        id: 'empty',
        eyebrow: 'Oração de hoje',
        title: dayData.title,
        body: 'Este conteúdo está sendo preparado com cuidado.',
      });
    }

    return list;
  }, [dayData]);

  const step = steps[idx];
  const isLast = idx === steps.length - 1;
  const fontClasses = ['text-lg sm:text-xl', 'text-xl sm:text-2xl', 'text-2xl sm:text-3xl'];

  useEffect(() => {
    if (!data?.progress || steps.length === 0) return;
    const savedStep = Math.min(
      steps.length - 1,
      Math.max(0, Number(data.progress.last_step_index) || 0),
    );
    setIdx(savedStep);
    setSelectedIntention(data.progress.current_intention_id || '');
  }, [
    data?.progress?.current_intention_id,
    data?.progress?.id,
    data?.progress?.last_step_index,
    steps.length,
  ]);

  useEffect(() => {
    if (data?.progress?.status !== 'paused' || !data?.track?.id) return;
    post('/api/user/tracks/resume', { track_id: data.track.id }).catch(() => {
      toast.error('Não foi possível retomar o Caminho agora.');
    });
  }, [data?.progress?.status, data?.track?.id, post]);

  useEffect(() => {
    let active = true;
    supabase
      .from('prayer_intentions')
      .select('id, title')
      .eq('status', 'ativa')
      .order('updated_at', { ascending: false })
      .limit(20)
      .then(({ data: items }) => {
        if (active) setIntentions(items || []);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!progressIdentity || finished) return undefined;
    window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      post('/api/user/tracks/progress', {
        ...progressIdentity,
        step_index: idx,
      }).catch(() => {
        // O usuário pode continuar; uma nova tentativa ocorre na próxima etapa.
      });
    }, 250);
    return () => window.clearTimeout(saveTimerRef.current);
  }, [finished, idx, post, progressIdentity]);

  useEffect(() => {
    articleRef.current?.focus({ preventScroll: true });
  }, [idx]);

  useEffect(() => {
    if (step?.interactive !== 'resource' || !step.contentId) {
      setResourceState({
        contentId: '',
        loading: false,
        access: null,
        error: '',
      });
      return undefined;
    }

    let active = true;
    setResourceState({
      contentId: step.contentId,
      loading: true,
      access: null,
      error: '',
    });

    get(`/api/content/${encodeURIComponent(step.contentId)}/access`)
      .then((access) => {
        if (!active) return;
        setResourceState({
          contentId: step.contentId,
          loading: false,
          access,
          error: '',
        });
        patch('/api/user/content-progress', {
          content_id: step.contentId,
          progress_seconds: 0,
          progress_percentage: 0,
          completed: false,
        }).catch(() => {});
      })
      .catch((resourceError) => {
        if (!active) return;
        setResourceState({
          contentId: step.contentId,
          loading: false,
          access: null,
          error:
            resourceError.message ||
            'Não foi possível abrir este recurso. Você pode continuar a oração.',
        });
      });

    return () => {
      active = false;
    };
  }, [get, patch, resourceRetry, step?.contentId, step?.interactive]);

  const toggleTheme = async () => {
    const next = !night;
    setNight(next);
    try {
      await updateProfile({ theme_mode: next ? 'dark' : 'light' });
    } catch {
      // A preferência local continua válida mesmo se a sincronização falhar.
    }
  };

  const complete = async () => {
    if (!progressIdentity) {
      toast.error('Atualize o Caminho antes de concluir este momento.');
      return;
    }

    try {
      setFinishing(true);
      await post('/api/user/tracks/complete-day', progressIdentity);
      setFinished(true);
      toast.success('Seu momento de oração foi concluído.');
    } catch (completeError) {
      if (
        completeError.message.includes('já concluiu') ||
        completeError.message.includes('Não foi possível concluir')
      ) {
        toast.error('Este dia já foi encerrado. Volte amanhã para continuar.');
        navigate('/app');
      } else {
        toast.error(completeError.message || 'Não foi possível encerrar este momento.');
      }
    } finally {
      setFinishing(false);
    }
  };

  const exitPrayer = async () => {
    try {
      if (progressIdentity) {
        await post('/api/user/tracks/progress', {
          ...progressIdentity,
          step_index: idx,
        });
      }
    } catch {
      // A navegação não fica presa se a conexão caiu.
    }
    navigate('/app');
  };

  const errorMessage = error?.message || '';
  const premiumError =
    errorMessage.includes('Assinatura ou trial inativos') || errorMessage.includes('expirou');

  if (initialLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-primary text-primary-foreground">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-gold" />
          <p className="mt-4 text-sm text-primary-foreground/60">Preparando a Casa…</p>
        </div>
      </div>
    );
  }

  if (error || !dayData) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-background p-6 text-center text-foreground">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-gold">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h1 className="mt-5 font-serif-display text-3xl font-semibold text-primary">
          {premiumError ? 'Continue sua Regra de Vida' : 'A Casa está sendo preparada'}
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          {premiumError
            ? 'Seu período de teste terminou. Você pode voltar ao início para conhecer o plano.'
            : errorMessage || 'O conteúdo de hoje ainda não está disponível.'}
        </p>
        <button
          onClick={() => navigate('/app')}
          className="mt-7 rounded-full bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground"
        >
          Voltar ao início
        </button>
      </div>
    );
  }

  return (
    <div className={night ? 'dark' : ''}>
      <div className="min-h-[100dvh] bg-background text-foreground transition-colors duration-300">
        <Helmet>
          <title>Oração de hoje — Casa de São Bento</title>
        </Helmet>

        <div className="mx-auto flex min-h-[100dvh] max-w-3xl flex-col px-5 py-5 sm:px-8 sm:py-7">
          <header className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
            <button
              onClick={exitPrayer}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
              aria-label="Sair do momento de oração"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="min-w-0 text-center">
              <p className="truncate text-xs font-medium text-muted-foreground">{trackData?.title}</p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold">
                Dia {dayData.day_number} de 7
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setFontLevel((level) => (level + 1) % 3)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
                aria-label="Aumentar tamanho do texto"
              >
                <Type className="h-4 w-4" />
              </button>
              <button
                onClick={toggleTheme}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:text-primary"
                aria-label={night ? 'Ativar modo claro' : 'Ativar modo noturno'}
              >
                {night ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {!finished ? (
            <>
              <div
                className="mt-5 flex gap-1.5"
                role="progressbar"
                aria-label="Progresso da oração"
                aria-valuemin={1}
                aria-valuemax={steps.length}
                aria-valuenow={idx + 1}
              >
                {steps.map((item, index) => (
                  <span
                    key={item.id}
                    className={`h-1 flex-1 rounded-full transition-colors ${
                      index <= idx ? 'bg-gold' : 'bg-border'
                    }`}
                  />
                ))}
              </div>

              <main className="flex flex-1 items-center py-10 sm:py-14">
                <AnimatePresence mode="wait">
                  <motion.article
                    key={step.id}
                    ref={articleRef}
                    tabIndex={-1}
                    aria-live="polite"
                    initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: reduceMotion ? 0 : 0.28 }}
                    className="mx-auto w-full max-w-2xl outline-none"
                  >
                    <div className="mb-8 flex items-center justify-center gap-3" aria-hidden="true">
                      <span className="h-px w-10 bg-gold/40" />
                      <svg className="h-4 w-4 text-gold" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="10.5" y="3" width="3" height="18" rx="1.5" />
                        <rect x="4" y="8.5" width="16" height="3" rx="1.5" />
                      </svg>
                      <span className="h-px w-10 bg-gold/40" />
                    </div>

                    <p className="text-center text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                      {step.eyebrow}
                    </p>
                    <h1 className="mx-auto mt-3 max-w-xl text-center font-serif-display text-3xl font-semibold leading-tight text-primary sm:text-4xl">
                      {step.title}
                    </h1>

                    {step.guidance && (
                      <p className="mx-auto mt-4 max-w-xl text-center text-sm italic text-muted-foreground">
                        {step.guidance}
                      </p>
                    )}

                    <p
                      className={`mx-auto mt-8 max-w-xl whitespace-pre-wrap text-center font-serif-display leading-[1.7] text-foreground ${fontClasses[fontLevel]}`}
                    >
                      {step.body}
                    </p>

                    {step.interactive === 'intention' && (
                      <div className="mx-auto mt-8 max-w-md rounded-2xl border border-border bg-card p-5 text-left">
                        <label
                          htmlFor="prayer-intention"
                          className="text-sm font-medium text-foreground"
                        >
                          Intenção para este momento
                        </label>
                        <select
                          id="prayer-intention"
                          value={selectedIntention}
                          onChange={(event) => {
                            const intentionId = event.target.value;
                            setSelectedIntention(intentionId);
                            post('/api/user/tracks/progress', {
                              ...progressIdentity,
                              step_index: idx,
                              intention_id: intentionId || null,
                            }).catch(() => {
                              toast.error('Não foi possível vincular esta intenção.');
                            });
                          }}
                          className="mt-2 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm text-foreground"
                        >
                          <option value="">Rezar em silêncio</option>
                          {intentions.map((intention) => (
                            <option key={intention.id} value={intention.id}>
                              {intention.title}
                            </option>
                          ))}
                        </select>
                        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                          O texto da sua intenção permanece privado e não entra nas métricas.
                        </p>
                      </div>
                    )}

                    {step.interactive === 'resource' && (
                      <PrayerResource
                        state={resourceState}
                        resourceType={step.resourceType}
                        title={step.title}
                        onRetry={() => setResourceRetry((value) => value + 1)}
                        onComplete={() =>
                          patch('/api/user/content-progress', {
                            content_id: step.contentId,
                            progress_seconds: 0,
                            progress_percentage: 100,
                            completed: true,
                          }).catch(() => {})
                        }
                      />
                    )}
                  </motion.article>
                </AnimatePresence>
              </main>

              <footer>
                <div className="mb-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Clock3 className="h-4 w-4 text-gold" />
                  Aproximadamente {dayData.estimated_minutes || 7} minutos
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <button
                    onClick={() => setIdx((value) => Math.max(0, value - 1))}
                    disabled={idx === 0 || finishing}
                    className="flex items-center gap-2 justify-self-start rounded-full px-3 py-3 text-sm font-medium text-muted-foreground disabled:invisible"
                  >
                    <ArrowLeft className="h-4 w-4" /> Voltar
                  </button>

                  <span className="text-xs text-muted-foreground">
                    {idx + 1} de {steps.length}
                  </span>

                  {isLast ? (
                    <button
                      onClick={complete}
                      disabled={finishing}
                      className="flex items-center gap-2 justify-self-end rounded-full bg-gold px-5 py-3 text-sm font-semibold text-primary disabled:opacity-50"
                    >
                      {finishing ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Check className="h-4 w-4" />
                      )}
                      Encerrar
                    </button>
                  ) : (
                    <button
                      onClick={() => setIdx((value) => Math.min(steps.length - 1, value + 1))}
                      className="flex items-center gap-2 justify-self-end rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
                    >
                      Continuar <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </footer>
            </>
          ) : (
            <main className="flex flex-1 flex-col items-center justify-center py-10 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                <Check className="h-9 w-9" strokeWidth={1.5} />
              </div>
              <p className="mt-7 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold">
                Momento concluído
              </p>
              <h1 className="mt-3 font-serif-display text-4xl font-semibold text-primary sm:text-5xl">
                Guarde a paz deste momento.
              </h1>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                Você concluiu o dia {dayData.day_number} deste Caminho. A Casa continuará aberta
                quando for hora de dar o próximo passo.
              </p>
              <button
                onClick={() => navigate('/app')}
                className="mt-8 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground"
              >
                Voltar ao início
              </button>
              <button
                onClick={() => {
                  setFinished(false);
                  setIdx(0);
                }}
                className="mt-4 flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Rever este momento
              </button>
            </main>
          )}
        </div>
      </div>
    </div>
  );
}

function PrayerResource({
  state,
  resourceType,
  title,
  onRetry,
  onComplete,
}) {
  if (state.loading) {
    return (
      <div className="mx-auto mt-8 flex max-w-xl items-center justify-center gap-3 rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin text-gold" />
        Abrindo o recurso…
      </div>
    );
  }

  if (state.error || !state.access) {
    return (
      <div
        className="mx-auto mt-8 max-w-xl rounded-2xl border border-gold/25 bg-card p-5 text-center"
        role="status"
      >
        <p className="text-sm leading-relaxed text-muted-foreground">
          {state.error || 'Este recurso ainda não está disponível.'}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-foreground"
        >
          <RefreshCw className="h-4 w-4 text-gold" /> Tentar novamente
        </button>
      </div>
    );
  }

  const signedUrl = state.access.signed_url;
  const vimeoId = state.access.external_video_id;

  return (
    <div className="mx-auto mt-8 max-w-xl overflow-hidden rounded-2xl border border-border bg-card p-4 text-left sm:p-5">
      {resourceType === 'audio' && signedUrl && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Headphones className="h-4 w-4 text-gold" /> Áudio do dia
          </p>
          <audio src={signedUrl} controls className="w-full" onEnded={onComplete}>
            Seu navegador não suporta reprodução de áudio.
          </audio>
        </div>
      )}

      {resourceType === 'video' && signedUrl && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Video className="h-4 w-4 text-gold" /> Vídeo do dia
          </p>
          <video
            src={signedUrl}
            controls
            className="max-h-[60vh] w-full rounded-xl bg-black"
            onEnded={onComplete}
          >
            Seu navegador não suporta reprodução de vídeo.
          </video>
        </div>
      )}

      {resourceType === 'video' && vimeoId && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <Video className="h-4 w-4 text-gold" /> Vídeo do dia
          </p>
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <iframe
              title={title}
              src={`https://player.vimeo.com/video/${vimeoId}`}
              className="h-full w-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="mt-4 min-h-11 text-sm font-semibold text-primary underline decoration-gold/50 underline-offset-4"
          >
            Marcar vídeo como concluído
          </button>
        </div>
      )}

      {resourceType === 'pdf' && signedUrl && (
        <div>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium text-foreground">
            <FileText className="h-4 w-4 text-gold" /> Leitura do dia
          </p>
          <iframe
            title={title}
            src={signedUrl}
            className="h-[55vh] w-full rounded-xl border border-border bg-white"
          />
          <button
            type="button"
            onClick={onComplete}
            className="mt-4 min-h-11 text-sm font-semibold text-primary underline decoration-gold/50 underline-offset-4"
          >
            Marcar leitura como concluída
          </button>
        </div>
      )}
    </div>
  );
}
