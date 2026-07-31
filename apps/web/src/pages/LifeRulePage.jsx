import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  Check,
  Clock3,
  Edit3,
  Leaf,
  Loader2,
  Moon,
  PauseCircle,
  Play,
  Plus,
  Save,
  Sun,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';

const PERIODS = [
  { value: 'morning', label: 'Manhã', icon: Sun },
  { value: 'midday', label: 'Meio do dia', icon: Leaf },
  { value: 'evening', label: 'Noite', icon: Moon },
  { value: 'anytime', label: 'Em qualquer momento', icon: Clock3 },
];

const DEFAULT_ITEMS = [
  {
    label: 'Silêncio e presença',
    practice_type: 'silence',
    period: 'morning',
    scheduled_time: '07:00',
    estimated_minutes: 2,
    enabled: true,
  },
  {
    label: 'Caminho de oração',
    practice_type: 'track',
    period: 'morning',
    scheduled_time: '07:00',
    estimated_minutes: 5,
    enabled: true,
  },
];

function periodLabel(value) {
  return PERIODS.find((period) => period.value === value)?.label || 'Em qualquer momento';
}

function normalizeRule(rule, profile) {
  const preferredPeriod = rule?.preferred_period || 'morning';
  const preferredTime = rule?.preferred_time?.slice(0, 5) || '';
  const fallbackPractices = (profile?.practices || []).slice(0, 3).map((label, index) => ({
    label,
    practice_type: label.includes('Silêncio') ? 'silence' : 'prayer',
    period: preferredPeriod,
    scheduled_time: preferredTime,
    estimated_minutes: Math.max(1, Math.round((profile?.duration || 5) / 3)),
    position: index,
    enabled: true,
  }));

  return {
    id: rule?.id || null,
    status: rule?.status || 'active',
    name: rule?.name || 'Regra Essencial',
    preferred_period: preferredPeriod,
    preferred_time: preferredTime,
    estimated_minutes: rule?.estimated_minutes || profile?.duration || 5,
    items:
      rule?.life_rule_items?.length > 0
        ? rule.life_rule_items.map((item) => ({
            ...item,
            scheduled_time: item.scheduled_time?.slice(0, 5) || '',
          }))
        : fallbackPractices.length > 0
          ? fallbackPractices
          : DEFAULT_ITEMS,
  };
}

export default function LifeRulePage() {
  const { profile } = useAuth();
  const { get, put, patch } = useAdminApi();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatus, setChangingStatus] = useState(false);
  const [editing, setEditing] = useState(false);
  const [rule, setRule] = useState(() => normalizeRule(null, profile));

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const loaded = await get('/api/user/life-rule');
      setRule(normalizeRule(loaded, profile));
      setEditing(!loaded);
    } catch (error) {
      toast.error(error.message || 'Não foi possível carregar sua Regra de Vida.');
      setRule(normalizeRule(null, profile));
      setEditing(true);
    } finally {
      setLoading(false);
    }
  }, [get, profile]);

  useEffect(() => {
    load();
  }, [load]);

  const totalMinutes = useMemo(
    () =>
      rule.items
        .filter((item) => item.enabled !== false)
        .reduce((sum, item) => sum + (Number(item.estimated_minutes) || 0), 0),
    [rule.items],
  );

  const changeRule = (key, value) => {
    setRule((current) => ({ ...current, [key]: value }));
  };

  const changeItem = (index, key, value) => {
    setRule((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    }));
  };

  const addItem = () => {
    setRule((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          label: 'Nova prática',
          practice_type: 'custom',
          period: current.preferred_period,
          scheduled_time: current.preferred_time,
          estimated_minutes: 5,
          enabled: true,
        },
      ],
    }));
  };

  const removeItem = (index) => {
    setRule((current) => ({
      ...current,
      items: current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
  };

  const save = async () => {
    if (!rule.name.trim() || rule.items.length === 0) {
      toast.error('Dê um nome à Regra e mantenha ao menos uma prática.');
      return;
    }

    try {
      setSaving(true);
      await put('/api/user/life-rule', {
        name: rule.name,
        preferred_period: rule.preferred_period,
        preferred_time: rule.preferred_time || null,
        estimated_minutes: Math.max(1, totalMinutes || rule.estimated_minutes),
        items: rule.items.map((item, index) => ({ ...item, position: index })),
      });
      toast.success('Sua Regra de Vida foi guardada.');
      setEditing(false);
      await load();
    } catch (error) {
      toast.error(error.message || 'Não foi possível salvar sua Regra de Vida.');
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (status) => {
    try {
      setChangingStatus(true);
      await patch('/api/user/life-rule', { status });
      toast.success(
        status === 'paused'
          ? 'Sua Regra foi pausada sem perder o que você construiu.'
          : 'Sua Regra de Vida está ativa novamente.',
      );
      setEditing(false);
      await load();
    } catch (error) {
      toast.error(error.message || 'Não foi possível alterar sua Regra de Vida.');
    } finally {
      setChangingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70dvh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-gold" aria-label="Carregando" />
      </div>
    );
  }

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Regra de Vida — Casa de São Bento</title>
        <meta
          name="description"
          content="Organize uma prática de oração simples, possível e constante."
        />
      </Helmet>

      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="sacred-kicker">
              <Leaf className="h-4 w-4" /> Ora et labora
            </p>
            <h1 className="mt-3 font-serif-display text-4xl font-semibold leading-none text-primary sm:text-5xl">
              Sua Regra de Vida
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Uma estrutura pequena o bastante para caber no dia e firme o bastante para
              sustentar a constância.
            </p>
          </div>
          {!editing && (
            <div className="flex flex-wrap gap-2">
              {rule.status === 'paused' ? (
                <button
                  type="button"
                  onClick={() => changeStatus('active')}
                  disabled={changingStatus}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-gold-foreground disabled:opacity-60"
                >
                  {changingStatus ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  Retomar Regra
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground hover:border-gold"
                  >
                    <Edit3 className="h-4 w-4" /> Ajustar Regra
                  </button>
                  <button
                    type="button"
                    onClick={() => changeStatus('paused')}
                    disabled={changingStatus}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-muted-foreground hover:border-gold disabled:opacity-60"
                  >
                    {changingStatus ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PauseCircle className="h-4 w-4" />
                    )}
                    Pausar
                  </button>
                </>
              )}
            </div>
          )}
        </header>

        {!editing ? (
          <RuleSummary rule={rule} totalMinutes={totalMinutes} />
        ) : (
          <section className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-5">
              <div className="sacred-surface p-5 sm:p-6">
                <label htmlFor="rule-name" className="text-sm font-medium text-foreground">
                  Nome da sua Regra
                </label>
                <input
                  id="rule-name"
                  value={rule.name}
                  onChange={(event) => changeRule('name', event.target.value)}
                  className="mt-2 min-h-12 w-full rounded-xl border border-input bg-background px-4 text-foreground outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
                />

                <fieldset className="mt-6">
                  <legend className="text-sm font-medium text-foreground">
                    Momento principal
                  </legend>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {PERIODS.map(({ value, label, icon: Icon }) => (
                      <button
                        type="button"
                        key={value}
                        onClick={() => changeRule('preferred_period', value)}
                        aria-pressed={rule.preferred_period === value}
                        className={`flex min-h-12 items-center gap-3 rounded-xl border px-4 text-left text-sm transition ${
                          rule.preferred_period === value
                            ? 'border-gold bg-gold/10 text-foreground'
                            : 'border-border bg-background text-muted-foreground'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-gold" /> {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label
                  htmlFor="preferred-time"
                  className="mt-6 block text-sm font-medium text-foreground"
                >
                  Horário preferido
                </label>
                <input
                  id="preferred-time"
                  type="time"
                  value={rule.preferred_time}
                  onChange={(event) => changeRule('preferred_time', event.target.value)}
                  className="mt-2 min-h-12 rounded-xl border border-input bg-background px-4 text-foreground"
                />
              </div>

              <div className="sacred-surface p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-serif-display text-2xl font-semibold text-primary">
                      Práticas
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Mantenha somente o que é possível viver com serenidade.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addItem}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-foreground hover:border-gold"
                  >
                    <Plus className="h-4 w-4" /> Adicionar
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {rule.items.map((item, index) => (
                    <div
                      key={item.id || `${item.label}-${index}`}
                      className="rounded-2xl border border-border bg-background p-4"
                    >
                      <div className="grid gap-3 sm:grid-cols-[1fr_110px_92px_auto] sm:items-end">
                        <label className="text-xs font-medium text-muted-foreground">
                          Prática
                          <input
                            value={item.label}
                            onChange={(event) =>
                              changeItem(index, 'label', event.target.value)
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                          />
                        </label>
                        <label className="text-xs font-medium text-muted-foreground">
                          Período
                          <select
                            value={item.period}
                            onChange={(event) =>
                              changeItem(index, 'period', event.target.value)
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-input bg-card px-2 text-sm text-foreground"
                          >
                            {PERIODS.map((period) => (
                              <option key={period.value} value={period.value}>
                                {period.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="text-xs font-medium text-muted-foreground">
                          Minutos
                          <input
                            type="number"
                            min="1"
                            max="120"
                            value={item.estimated_minutes}
                            onChange={(event) =>
                              changeItem(
                                index,
                                'estimated_minutes',
                                Number(event.target.value),
                              )
                            }
                            className="mt-1 min-h-11 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => removeItem(index)}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-border text-muted-foreground hover:border-destructive hover:text-destructive"
                          aria-label={`Remover ${item.label}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-8 lg:self-start">
              <div className="sacred-dark-card p-6">
                <p className="sacred-kicker text-gold-light">Resumo diário</p>
                <p className="mt-4 font-serif-display text-4xl font-semibold text-primary-foreground">
                  {totalMinutes || rule.estimated_minutes}
                  <span className="ml-2 text-lg font-normal text-primary-foreground/60">
                    min
                  </span>
                </p>
                <p className="mt-2 text-sm text-primary-foreground/65">
                  {periodLabel(rule.preferred_period)}
                  {rule.preferred_time ? `, às ${rule.preferred_time}` : ''}
                </p>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="mt-7 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-gold-foreground disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Guardar Regra
                </button>
              </div>
            </aside>
          </section>
        )}
      </div>
    </div>
  );
}

function RuleSummary({ rule, totalMinutes }) {
  return (
    <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.6fr)]">
      <div className="sacred-dark-card relative overflow-hidden p-7 sm:p-9">
        <div className="sacred-halo -right-20 -top-20 h-64 w-64" aria-hidden="true" />
        <p className="sacred-kicker text-gold-light">
          {rule.status === 'paused' ? 'Regra pausada' : 'Regra ativa'}
        </p>
        <h2 className="mt-4 max-w-xl font-serif-display text-4xl font-semibold text-primary-foreground sm:text-5xl">
          {rule.name}
        </h2>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-primary-foreground/68">
          {periodLabel(rule.preferred_period)}
          {rule.preferred_time ? `, às ${rule.preferred_time}` : ''}. Uma prática de{' '}
          {totalMinutes || rule.estimated_minutes} minutos para ordenar o dia.
        </p>
        <div className="mt-8 space-y-3">
          {rule.items
            .filter((item) => item.enabled !== false)
            .map((item) => (
              <div
                key={item.id || item.label}
                className="flex items-center gap-3 rounded-xl border border-primary-foreground/10 bg-primary-foreground/5 px-4 py-3"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-gold-foreground">
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="flex-1 text-sm text-primary-foreground">{item.label}</span>
                <span className="text-xs text-primary-foreground/50">
                  {item.estimated_minutes} min
                </span>
              </div>
            ))}
        </div>
      </div>

      <div className="sacred-surface p-6">
        <Clock3 className="h-6 w-6 text-gold" />
        <p className="mt-5 text-sm text-muted-foreground">Constância possível</p>
        <p className="mt-1 font-serif-display text-3xl font-semibold text-primary">
          {totalMinutes || rule.estimated_minutes} minutos
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {rule.status === 'paused'
            ? 'Sua estrutura permanece guardada e pode ser retomada quando fizer sentido.'
            : 'A Regra não é uma cobrança. É um lugar simples para voltar, também nos dias imperfeitos.'}
        </p>
      </div>
    </section>
  );
}
