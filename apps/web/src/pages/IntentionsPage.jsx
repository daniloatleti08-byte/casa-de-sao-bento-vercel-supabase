import React, { useCallback, useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import {
  AlertTriangle,
  Check,
  HeartHandshake,
  Loader2,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import pb from '@/lib/dataClient';
import { useAuth } from '@/context/AuthContext';
import { CATEGORIES } from '@/data/content';
import { detectSensitive } from '@/lib/engine';

const STATUS = [
  { value: 'ativa', label: 'Ativa' },
  { value: 'respondida', label: 'Respondida' },
  { value: 'arquivada', label: 'Arquivada' },
];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  is_private: true,
  in_routine: false,
};

export default function IntentionsPage() {
  const { profile } = useAuth();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);
  const [warning, setWarning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');

  const announce = (text, type = 'success') => {
    setMessage(text);
    setMessageType(type);
  };

  const load = useCallback(async () => {
    if (!profile?.owner) return;
    setLoading(true);
    try {
      const result = await pb
        .collection('prayer_intentions')
        .getFullList({ sort: '-created' });
      setItems(result);
    } catch {
      announce('Não foi possível carregar suas intenções agora.', 'error');
    } finally {
      setLoading(false);
    }
  }, [profile?.owner]);

  useEffect(() => {
    load();
  }, [load]);

  const add = async (event) => {
    event.preventDefault();
    setMessage('');
    if (detectSensitive(`${form.title} ${form.description}`)) {
      setWarning(true);
      return;
    }

    setSaving(true);
    try {
      await pb.collection('prayer_intentions').create({
        ...form,
        owner: profile.owner,
        status: 'ativa',
      });
      setForm(EMPTY_FORM);
      setOpen(false);
      announce('Sua intenção foi guardada com privacidade.');
      await load();
    } catch {
      announce('Não foi possível guardar esta intenção.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (item, status) => {
    setBusyId(item.id);
    try {
      await pb.collection('prayer_intentions').update(item.id, { status });
      announce('Estado da intenção atualizado.');
      await load();
    } catch {
      announce('Não foi possível atualizar esta intenção.', 'error');
    } finally {
      setBusyId('');
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Excluir permanentemente a intenção “${item.title}”?`)) return;
    setBusyId(item.id);
    try {
      await pb.collection('prayer_intentions').delete(item.id);
      announce('Intenção excluída.');
      await load();
    } catch {
      announce('Não foi possível excluir esta intenção.', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Minhas intenções — Casa de São Bento</title>
        <meta
          name="description"
          content="Registre e acompanhe suas intenções de oração com privacidade."
        />
      </Helmet>

      <div className="mx-auto max-w-4xl">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="sacred-kicker">
              <HeartHandshake className="h-4 w-4" /> Diante de Deus
            </p>
            <h1 className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
              Minhas intenções
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Guarde aquilo que você entrega em oração. Suas intenções ficam visíveis
              somente na sua conta.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
          >
            {open ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {open ? 'Fechar' : 'Nova intenção'}
          </button>
        </header>

        {message && (
          <p
            className={`mt-5 rounded-2xl border p-4 text-sm ${
              messageType === 'error'
                ? 'border-destructive/25 bg-destructive/5 text-destructive'
                : 'border-success/25 bg-success/5 text-success'
            }`}
            role="status"
            aria-live="polite"
          >
            {message}
          </p>
        )}

        {warning && (
          <div
            className="mt-5 flex gap-3 rounded-2xl border border-destructive/35 bg-destructive/5 p-5"
            role="alert"
          >
            <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
            <div>
              <p className="font-medium text-foreground">Você não precisa passar por isso sozinho.</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Se houver risco imediato ou pensamentos de se machucar, procure agora uma
                pessoa de confiança e um serviço de emergência. No Brasil, o Centro de
                Valorização da Vida oferece apoio emocional pelo telefone 188 e por chat.
                Este aplicativo não substitui atendimento profissional.
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                <a
                  href="tel:188"
                  className="inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
                >
                  Ligar 188
                </a>
                <a
                  href="https://www.cvv.org.br/chat/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm font-semibold text-foreground"
                >
                  Abrir chat do CVV
                </a>
                <button
                  type="button"
                  onClick={() => setWarning(false)}
                  className="min-h-11 text-sm font-semibold text-primary"
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>
        )}

        {open && (
          <form
            onSubmit={add}
            className="sacred-surface mt-6 grid gap-4 p-5 sm:p-6"
            aria-labelledby="new-intention-title"
          >
            <div>
              <p className="sacred-kicker">Nova intenção</p>
              <h2
                id="new-intention-title"
                className="mt-2 font-serif-display text-2xl font-semibold text-primary"
              >
                O que você deseja entregar?
              </h2>
            </div>

            <Field label="Título" htmlFor="intention-title">
              <input
                id="intention-title"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
                maxLength={140}
                autoComplete="off"
                className="min-h-11 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </Field>

            <Field label="Descrição (opcional)" htmlFor="intention-description">
              <textarea
                id="intention-description"
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                rows={4}
                maxLength={2000}
                className="min-h-28 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
              />
            </Field>

            <Field label="Categoria (opcional)" htmlFor="intention-category">
              <select
                id="intention-category"
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
                className="min-h-11 w-full rounded-xl border border-input bg-background px-4 text-sm text-foreground outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
              >
                <option value="">Sem categoria</option>
                {CATEGORIES.map((category) => (
                  <option key={category.id} value={category.label}>
                    {category.label}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <CheckOption
                checked={form.is_private}
                onChange={(checked) => setForm({ ...form, is_private: checked })}
                label="Manter marcada como privada"
              />
              <CheckOption
                checked={form.in_routine}
                onChange={(checked) => setForm({ ...form, in_routine: checked })}
                label="Disponibilizar no Momento de oração"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-gold-foreground disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Guardar intenção
            </button>
          </form>
        )}

        {loading ? (
          <p className="mt-8 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-gold" />
            Reunindo suas intenções…
          </p>
        ) : items.length === 0 ? (
          <div className="sacred-surface mt-8 border-dashed p-8 text-center">
            <HeartHandshake className="mx-auto h-8 w-8 text-gold" />
            <p className="mt-4 font-serif-display text-2xl font-semibold text-primary">
              Seu caderno de intenções está aberto
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Quando desejar, registre aqui uma intenção para apresentá-la no seu
              Momento de oração.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            {items.map((item) => (
              <IntentionCard
                key={item.id}
                item={item}
                busy={busyId === item.id}
                onStatus={(status) => setStatus(item, status)}
                onRemove={() => remove(item)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function IntentionCard({ item, busy, onStatus, onRemove }) {
  return (
    <article className="sacred-surface flex min-h-64 flex-col p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-serif-display text-2xl font-semibold leading-tight text-primary">
              {item.title}
            </h2>
            {item.is_private && (
              <Lock className="h-3.5 w-3.5 shrink-0 text-gold" aria-label="Privada" />
            )}
          </div>
          {item.category && (
            <span className="mt-2 inline-block rounded-full bg-secondary px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-foreground/70">
              {item.category}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={busy}
          aria-label={`Excluir intenção ${item.title}`}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-destructive/40 hover:text-destructive disabled:opacity-50"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      </div>

      {item.description && (
        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
          {item.description}
        </p>
      )}

      <div className="mt-auto pt-5">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Estado
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Estado de ${item.title}`}>
          {STATUS.map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => onStatus(status.value)}
              disabled={busy}
              aria-pressed={item.status === status.value}
              className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3 text-xs font-medium ${
                item.status === status.value
                  ? 'border-success bg-success/10 text-success'
                  : 'border-border text-muted-foreground hover:border-gold'
              }`}
            >
              {item.status === status.value && <Check className="h-3 w-3" />}
              {status.label}
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}

function Field({ label, htmlFor, children }) {
  return (
    <label htmlFor={htmlFor}>
      <span className="mb-1.5 block text-sm font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}

function CheckOption({ checked, onChange, label }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-border bg-background/55 p-4 text-sm text-muted-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-[hsl(var(--gold))]"
      />
      {label}
    </label>
  );
}
