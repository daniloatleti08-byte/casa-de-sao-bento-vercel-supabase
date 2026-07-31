import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';

const GOALS = [
  'Minha fé',
  'Paz interior',
  'Família',
  'Saúde',
  'Trabalho',
  'Vida financeira',
  'Relacionamento',
  'Proteção',
  'Gratidão',
  'Superar um momento difícil',
  'Criar constância na oração',
  'Outro',
];
const FEELINGS = [
  'Em paz',
  'Agradecido',
  'Ansioso ou preocupado',
  'Desanimado',
  'Com medo',
  'Triste',
  'Confuso',
  'Esperançoso',
  'Sobrecarregado',
  'Prefiro não responder',
];
const DURATIONS = [3, 5, 10, 15, 20];
const MOMENTS = [
  'Ao acordar',
  'Durante a manhã',
  'Na hora do almoço',
  'No final da tarde',
  'Antes de dormir',
];
const PRACTICES = [
  'Oração espontânea',
  'Salmos',
  'Evangelho do dia',
  'Terço',
  'Novena',
  'Oração de gratidão',
  'Oração de proteção',
  'Oração pela família',
  'Reflexão',
  'Silêncio e meditação cristã',
  'Exame de consciência',
  'Intenção do dia',
];

const TAG_MAP = {
  'Minha fé': ['fe'],
  'Paz interior': ['paz', 'silencio'],
  Família: ['familia'],
  Proteção: ['protecao', 'sao bento'],
  Gratidão: ['gratidao'],
  'Superar um momento difícil': ['perseveranca', 'esperanca'],
  'Criar constância na oração': ['perseveranca', 'constancia'],
  'Ansioso ou preocupado': ['paz', 'silencio'],
  Desanimado: ['esperanca', 'perseveranca'],
  'Com medo': ['protecao', 'confianca'],
  Triste: ['consolacao', 'esperanca'],
  Sobrecarregado: ['paz', 'silencio'],
  Salmos: ['salmos'],
  'Evangelho do dia': ['evangelho', 'lectio divina'],
  'Silêncio e meditação cristã': ['silencio', 'paz'],
  'Exame de consciência': ['exame'],
};

function derivePrayerTags(data) {
  const selected = [...data.goals, data.feeling, ...data.practices];
  return [...new Set(selected.flatMap((item) => TAG_MAP[item] || []))];
}

function periodFromMoment(moment) {
  if (moment === 'Na hora do almoço') return 'midday';
  if (moment === 'No final da tarde' || moment === 'Antes de dormir') return 'evening';
  if (moment === 'Ao acordar' || moment === 'Durante a manhã') return 'morning';
  return 'anytime';
}

function timeFromMoment(moment) {
  const times = {
    'Ao acordar': '07:00',
    'Durante a manhã': '09:00',
    'Na hora do almoço': '12:00',
    'No final da tarde': '18:00',
    'Antes de dormir': '21:00',
  };
  return times[moment] || null;
}

function practiceType(label) {
  if (label.includes('Silêncio')) return 'silence';
  if (label.includes('Evangelho') || label.includes('Salmos')) return 'scripture';
  if (label.includes('Intenção')) return 'intention';
  if (label.includes('Exame')) return 'examen';
  return 'prayer';
}

export default function OnboardingPage() {
  const { profile, updateProfile } = useAuth();
  const { put } = useAdminApi();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const draftKey = `csb:onboarding:${profile?.owner || 'pending'}`;
  const localDraft = useMemo(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(draftKey) || 'null');
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }, [draftKey]);
  const [step, setStep] = useState(() =>
    Math.min(
      7,
      Math.max(0, Number(localDraft?.step ?? profile?.onboarding_step) || 0),
    ),
  );
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState(() => ({
    first_name: localDraft?.data?.first_name ?? profile?.first_name ?? '',
    goals: localDraft?.data?.goals ?? profile?.goals ?? [],
    feeling: localDraft?.data?.feeling ?? profile?.feeling ?? '',
    duration: localDraft?.data?.duration ?? profile?.duration ?? 5,
    moments: localDraft?.data?.moments ?? profile?.moments ?? [],
    practices: localDraft?.data?.practices ?? profile?.practices ?? [],
    wa_country: localDraft?.data?.wa_country ?? profile?.wa_country ?? '55',
    wa_ddd: localDraft?.data?.wa_ddd ?? profile?.wa_ddd ?? '',
    wa_number: localDraft?.data?.wa_number ?? profile?.wa_number ?? '',
    wa_consent: localDraft?.data?.wa_consent ?? profile?.wa_consent ?? false,
  }));

  const total = 8;
  const prayerTags = useMemo(() => derivePrayerTags(data), [data]);
  const primaryMoment = data.moments[0] || 'No seu melhor momento';
  const recommendation = useMemo(() => {
    const goal = data.goals[0]?.toLocaleLowerCase('pt-BR') || 'cultivar constância';
    const practice = data.practices[0]?.toLocaleLowerCase('pt-BR') || 'oração guiada';
    return `Escolhemos um Caminho voltado a ${goal}, com ${practice} e momentos de cerca de ${data.duration} minutos.`;
  }, [data.duration, data.goals, data.practices]);

  const set = (key, value) => setData((current) => ({ ...current, [key]: value }));
  const toggle = (key, value, max) => {
    setData((current) => {
      const selected = current[key];
      const next = selected.includes(value)
        ? selected.filter((item) => item !== value)
        : max && selected.length >= max
          ? selected
          : [...selected, value];
      return { ...current, [key]: next };
    });
  };

  useEffect(() => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ step, data }));
    } catch {
      // O salvamento no servidor continua sendo a fonte principal.
    }
  }, [data, draftKey, step]);

  useEffect(() => {
    document.getElementById('onboarding-title')?.focus({ preventScroll: true });
  }, [step]);

  const profilePayload = (nextStep, done = false) => ({
    ...data,
    prayer_tags: prayerTags,
    onboarding_step: nextStep,
    onboarding_done: done,
  });

  const next = async () => {
    const nextStep = Math.min(step + 1, total - 1);
    try {
      setSaving(true);
      await updateProfile(profilePayload(nextStep));
      setStep(nextStep);
    } catch (error) {
      toast.error(error.message || 'Não foi possível salvar esta etapa.');
    } finally {
      setSaving(false);
    }
  };

  const back = () => setStep((current) => Math.max(current - 1, 0));

  const finish = async () => {
    const period = periodFromMoment(data.moments[0]);
    const preferredTime = timeFromMoment(data.moments[0]);
    const items = data.practices.slice(0, 3).map((label, index) => ({
      label,
      practice_type: practiceType(label),
      period,
      scheduled_time: preferredTime,
      estimated_minutes: Math.max(1, Math.round(data.duration / Math.min(3, data.practices.length || 1))),
      position: index,
      enabled: true,
    }));

    try {
      setSaving(true);
      await updateProfile(profilePayload(total - 1, true));
      await put('/api/user/life-rule', {
        name: 'Regra Essencial',
        preferred_period: period,
        preferred_time: preferredTime,
        estimated_minutes: data.duration,
        items,
      });
      window.localStorage.removeItem(draftKey);
      navigate('/app/rotina');
    } catch (error) {
      toast.error(error.message || 'Não foi possível concluir sua Regra de Vida.');
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    {
      valid: data.first_name.trim().length > 0,
      render: (
        <Question title="Como podemos chamar você?">
          <label className="block text-sm font-medium text-foreground" htmlFor="first-name">
            Seu primeiro nome
          </label>
          <input
            id="first-name"
            autoFocus
            autoComplete="given-name"
            value={data.first_name}
            onChange={(event) => set('first_name', event.target.value)}
            className="mt-2 w-full rounded-2xl border border-input bg-card px-4 py-3 text-lg outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
          />
        </Question>
      ),
    },
    {
      valid: data.goals.length > 0,
      render: (
        <Question
          title="O que você mais deseja fortalecer neste momento?"
          hint="Selecione até três opções."
        >
          <Chips
            options={GOALS}
            selected={data.goals}
            onToggle={(value) => toggle('goals', value, 3)}
          />
        </Question>
      ),
    },
    {
      valid: !!data.feeling,
      render: (
        <Question
          title="Como você tem se sentido nos últimos dias?"
          hint="A resposta acolhe seu momento; ela não é usada para diagnóstico."
        >
          <Chips
            options={FEELINGS}
            selected={[data.feeling]}
            onToggle={(value) => set('feeling', value)}
          />
        </Question>
      ),
    },
    {
      valid: true,
      render: (
        <Question title="Quanto tempo cabe de verdade no seu dia?">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {DURATIONS.map((duration) => (
              <button
                type="button"
                key={duration}
                onClick={() => set('duration', duration)}
                aria-pressed={data.duration === duration}
                className={`min-h-14 rounded-2xl border px-4 py-3 text-sm font-medium transition ${
                  data.duration === duration
                    ? 'border-gold bg-gold/10 text-foreground ring-2 ring-gold/15'
                    : 'border-border bg-card text-foreground'
                }`}
              >
                {duration === 20 ? '20 min ou mais' : `${duration} minutos`}
              </button>
            ))}
          </div>
        </Question>
      ),
    },
    {
      valid: data.moments.length > 0,
      render: (
        <Question
          title="Quando a Casa pode encontrar você?"
          hint="Escolha um ou mais momentos possíveis."
        >
          <Chips
            options={MOMENTS}
            selected={data.moments}
            onToggle={(value) => toggle('moments', value)}
          />
        </Question>
      ),
    },
    {
      valid: data.practices.length > 0,
      render: (
        <Question title="Quais práticas deseja cultivar?">
          <Chips
            options={PRACTICES}
            selected={data.practices}
            onToggle={(value) => toggle('practices', value)}
          />
        </Question>
      ),
    },
    {
      valid: true,
      render: (
        <Question
          title="Deseja receber um aviso ao fim do período de acolhida?"
          hint="Opcional. O WhatsApp será usado apenas com seu consentimento."
        >
          <div className="grid gap-3 sm:grid-cols-[88px_88px_1fr]">
            <Field
              id="wa-country"
              label="País"
              value={data.wa_country}
              onChange={(value) => set('wa_country', value)}
              inputMode="numeric"
            />
            <Field
              id="wa-ddd"
              label="DDD"
              value={data.wa_ddd}
              onChange={(value) => set('wa_ddd', value)}
              inputMode="numeric"
            />
            <Field
              id="wa-number"
              label="Número"
              value={data.wa_number}
              onChange={(value) => set('wa_number', value)}
              inputMode="tel"
            />
          </div>
          <label className="mt-5 flex items-start gap-3 text-sm leading-relaxed text-muted-foreground">
            <input
              type="checkbox"
              checked={data.wa_consent}
              onChange={(event) => set('wa_consent', event.target.checked)}
              className="mt-1 h-4 w-4"
            />
            Autorizo uma mensagem quando o período gratuito terminar. Posso retirar esta
            autorização nas configurações.
          </label>
        </Question>
      ),
    },
    {
      valid: true,
      render: (
        <Question title="Sua primeira Regra de Vida está pronta.">
          <div className="rounded-[1.25rem] border border-gold/30 bg-card p-6">
            <Sparkles className="h-6 w-6 text-gold" aria-hidden="true" />
            <p className="mt-4 text-sm leading-relaxed text-foreground">{recommendation}</p>
            <dl className="mt-5 space-y-3 border-t border-border pt-5 text-sm">
              <SummaryRow label="Momento" value={primaryMoment} />
              <SummaryRow label="Duração" value={`${data.duration} minutos`} />
              <SummaryRow
                label="Primeira prática"
                value={data.practices[0] || 'Oração guiada'}
              />
            </dl>
            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              Você poderá ajustar tudo depois. Seu próximo toque abre a primeira oração.
            </p>
          </div>
        </Question>
      ),
    },
  ];

  const current = steps[step];

  return (
    <div className="min-h-[100dvh] bg-background">
      <Helmet>
        <title>Personalize sua Regra — Casa de São Bento</title>
        <meta
          name="description"
          content="Configure sua primeira Regra de Vida e receba um Caminho de oração."
        />
      </Helmet>

      <div className="mx-auto flex min-h-[100dvh] max-w-xl flex-col px-5 py-7 sm:px-8 sm:py-10">
        <header>
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Casa de São Bento</span>
            <span aria-live="polite">
              {step + 1} de {total}
            </span>
          </div>
          <div
            className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={step + 1}
          >
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-300"
              style={{ width: `${((step + 1) / total) * 100}%` }}
            />
          </div>
        </header>

        <main className="flex flex-1 items-center py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={reduceMotion ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, x: -16 }}
              transition={{ duration: reduceMotion ? 0 : 0.22 }}
              className="w-full"
            >
              {current.render}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={back}
            disabled={step === 0 || saving}
            className="flex min-h-11 items-center gap-1 rounded-full px-4 py-2 text-sm text-muted-foreground disabled:invisible"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </button>

          {step < total - 1 ? (
            <button
              type="button"
              onClick={next}
              disabled={!current.valid || saving}
              className="flex min-h-11 items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Continuar <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={saving}
              className="flex min-h-11 items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-semibold text-gold-foreground disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Começar oração
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}

function Question({ title, hint = '', children }) {
  return (
    <section aria-labelledby="onboarding-title">
      <h1
        id="onboarding-title"
        tabIndex={-1}
        className="font-serif-display text-4xl font-semibold leading-[1.05] text-primary sm:text-5xl"
      >
        {title}
      </h1>
      {hint && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{hint}</p>}
      <div className="mt-7">{children}</div>
    </section>
  );
}

function Chips({ options, selected, onToggle }) {
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((option) => {
        const active = selected.includes(option);
        return (
          <button
            type="button"
            key={option}
            onClick={() => onToggle(option)}
            aria-pressed={active}
            className={`min-h-11 rounded-full border px-4 py-2 text-sm transition ${
              active
                ? 'border-gold bg-gold/15 font-medium text-foreground ring-2 ring-gold/10'
                : 'border-border bg-card text-foreground/80 hover:border-gold/60'
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function Field({ id, label, value, onChange, inputMode }) {
  return (
    <label htmlFor={id} className="block min-w-0 text-xs font-medium text-muted-foreground">
      {label}
      <input
        id={id}
        value={value}
        inputMode={inputMode}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        className="mt-2 w-full min-w-0 rounded-xl border border-input bg-card px-3 py-3 text-sm text-foreground outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
      />
    </label>
  );
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="max-w-[65%] text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}
