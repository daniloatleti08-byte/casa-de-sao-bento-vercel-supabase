import React, { useState } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import {
  Check,
  Crown,
  Download,
  Laptop,
  Loader2,
  MessageCircle,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
  Trash2,
  Type,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAdminApi } from '@/hooks/useAdminApi';
import { buildCheckoutUrl } from '@/lib/commerce';

const THEME_OPTIONS = [
  { id: 'light', label: 'Claustro', description: 'Marfim e luz', icon: Sun },
  { id: 'dark', label: 'Vigília', description: 'Obsidiana e ouro', icon: Moon },
  { id: 'system', label: 'Sistema', description: 'Segue o aparelho', icon: Laptop },
];

const FONT_OPTIONS = [
  { value: 0.9, label: 'Menor', sample: 'A−' },
  { value: 1, label: 'Padrão', sample: 'A' },
  { value: 1.15, label: 'Maior', sample: 'A+' },
];

export default function SettingsPage() {
  const {
    profile,
    user,
    subscription,
    hasPremium,
    trialCountdown,
    updateProfile,
    logout,
  } = useAuth();
  const { get, post } = useAdminApi();
  const navigate = useNavigate();
  const [whatsapp, setWhatsapp] = useState({
    wa_country: profile?.wa_country || '55',
    wa_ddd: profile?.wa_ddd || '',
    wa_number: profile?.wa_number || '',
    wa_consent: !!profile?.wa_consent,
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('success');
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const announce = (text, type = 'success') => {
    setMessageType(type);
    setMessage(text);
  };

  const saveWhatsapp = async () => {
    if (
      whatsapp.wa_consent &&
      (!whatsapp.wa_ddd.trim() || !whatsapp.wa_number.trim())
    ) {
      announce('Preencha DDD e número antes de autorizar o aviso.', 'error');
      return;
    }

    setSavingWhatsapp(true);
    try {
      await updateProfile(whatsapp);
      announce('Preferências do WhatsApp salvas.');
    } catch {
      announce('Não foi possível salvar as preferências agora.', 'error');
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const setTheme = async (theme_mode) => {
    try {
      await updateProfile({ theme_mode });
      announce('Aparência atualizada.');
    } catch {
      announce('Não foi possível alterar a aparência.', 'error');
    }
  };

  const setFont = async (font_scale) => {
    try {
      await updateProfile({ font_scale });
      announce('Tamanho do texto atualizado.');
    } catch {
      announce('Não foi possível alterar o tamanho do texto.', 'error');
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const data = await get('/api/account/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8',
      });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `casa-de-sao-bento-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      announce('Sua cópia de dados foi preparada.');
    } catch (error) {
      announce(error.message || 'Não foi possível exportar seus dados agora.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    const confirmed = window.confirm(
      'Tem certeza? Primeiro confirmaremos o cancelamento de eventual assinatura e, somente depois, excluiremos permanentemente a conta e os dados.',
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await post('/api/account/delete', {});
      await logout();
      navigate('/');
    } catch {
      announce(
        'A conta não foi excluída porque não foi possível confirmar com segurança o cancelamento e a remoção. Tente novamente ou procure o suporte.',
        'error',
      );
    } finally {
      setDeleting(false);
    }
  };

  const checkout = buildCheckoutUrl({
    user,
    profile,
    source: 'settings',
  });

  const subscriptionLabel =
    subscription?.status === 'active' && hasPremium
      ? 'Premium ativo'
      : subscription?.status === 'trialing' && hasPremium
        ? 'Período de acolhida'
        : subscription?.status
          ? 'Sem acesso Premium'
          : 'Plano gratuito';

  return (
    <div className="px-5 py-6 sm:px-8 md:px-10 md:py-8">
      <Helmet>
        <title>Configurações — Casa de São Bento</title>
        <meta
          name="description"
          content="Gerencie sua conta, privacidade, assinatura e preferências de leitura."
        />
      </Helmet>

      <div className="mx-auto max-w-4xl">
        <header className="max-w-2xl">
          <p className="sacred-kicker">
            <Palette className="h-4 w-4" /> Seu espaço
          </p>
          <h1 className="mt-3 font-serif-display text-4xl font-semibold tracking-tight text-primary sm:text-5xl">
            Configurações
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Ajuste a Casa ao seu ritmo e cuide dos dados da sua conta.
          </p>
        </header>

        <div
          className={`mt-6 min-h-11 rounded-2xl border px-4 py-3 text-sm ${
            message
              ? messageType === 'error'
                ? 'border-destructive/25 bg-destructive/5 text-destructive'
                : 'border-success/25 bg-success/5 text-success'
              : 'sr-only'
          }`}
          role="status"
          aria-live="polite"
        >
          {message}
        </div>

        <div className="mt-2 grid gap-5">
          <Section title="Plano e assinatura" icon={Crown}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-medium text-foreground">{subscriptionLabel}</p>
                {hasPremium && trialCountdown && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    O período de acolhida termina em {trialCountdown.hours}h{' '}
                    {trialCountdown.minutes}min.
                  </p>
                )}
                {!hasPremium && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    A oração gratuita permanece disponível. O plano amplia os Caminhos e
                    a biblioteca.
                  </p>
                )}
              </div>
              {!hasPremium && checkout && (
                <a
                  href={checkout}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground"
                >
                  <Crown className="h-4 w-4 text-gold-light" />
                  Conhecer o Premium
                </a>
              )}
            </div>
          </Section>

          <Section title="Aviso pelo WhatsApp" icon={MessageCircle}>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Com sua autorização, o número será usado somente para avisar sobre o fim
              do período de acolhida. As orações não serão enviadas por WhatsApp.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-[100px_110px_minmax(0,1fr)]">
              <Field label="País">
                <input
                  inputMode="numeric"
                  autoComplete="tel-country-code"
                  value={whatsapp.wa_country}
                  onChange={(event) =>
                    setWhatsapp({ ...whatsapp, wa_country: event.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
              </Field>
              <Field label="DDD">
                <input
                  inputMode="numeric"
                  autoComplete="tel-area-code"
                  value={whatsapp.wa_ddd}
                  onChange={(event) =>
                    setWhatsapp({ ...whatsapp, wa_ddd: event.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
              </Field>
              <Field label="Número">
                <input
                  type="tel"
                  autoComplete="tel-local"
                  value={whatsapp.wa_number}
                  onChange={(event) =>
                    setWhatsapp({ ...whatsapp, wa_number: event.target.value })
                  }
                  className="min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
                />
              </Field>
            </div>

            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-background/50 p-4 text-sm leading-relaxed text-muted-foreground">
              <input
                type="checkbox"
                checked={whatsapp.wa_consent}
                onChange={(event) =>
                  setWhatsapp({ ...whatsapp, wa_consent: event.target.checked })
                }
                className="mt-1 h-4 w-4 accent-[hsl(var(--gold))]"
              />
              <span>
                Autorizo uma mensagem no WhatsApp quando meu período de acolhida
                terminar. Posso retirar esta autorização a qualquer momento.
              </span>
            </label>
            <button
              type="button"
              onClick={saveWhatsapp}
              disabled={savingWhatsapp}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              {savingWhatsapp ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Salvar preferências
            </button>
          </Section>

          <Section title="Aparência" icon={Palette}>
            <div
              className="grid gap-3 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Tema de aparência"
            >
              {THEME_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={(profile?.theme_mode || 'system') === option.id}
                  onClick={() => setTheme(option.id)}
                  className={`min-h-24 rounded-2xl border p-4 text-left transition ${
                    (profile?.theme_mode || 'system') === option.id
                      ? 'border-gold bg-gold/10'
                      : 'border-border bg-background/45 hover:border-gold/45'
                  }`}
                >
                  <option.icon className="h-5 w-5 text-gold" />
                  <span className="mt-2 block text-sm font-semibold text-foreground">
                    {option.label}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 border-t border-border pt-5">
              <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                <Type className="h-4 w-4 text-gold" /> Tamanho do texto
              </p>
              <div
                className="mt-3 flex flex-wrap gap-2"
                role="radiogroup"
                aria-label="Tamanho do texto"
              >
                {FONT_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={(profile?.font_scale || 1) === option.value}
                    onClick={() => setFont(option.value)}
                    className={`min-h-11 rounded-full border px-4 text-sm ${
                      (profile?.font_scale || 1) === option.value
                        ? 'border-gold bg-gold/10 text-primary'
                        : 'border-border text-muted-foreground'
                    }`}
                  >
                    <span className="mr-2 font-serif-display text-lg">{option.sample}</span>
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </Section>

          <Section title="Seus dados e privacidade" icon={ShieldCheck}>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Exporte uma cópia das informações da conta, preferências, intenções,
              progresso, Regra de Vida e favoritos. A exclusão só acontece depois da
              confirmação segura de eventual cancelamento.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={exportData}
                disabled={exporting}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold text-foreground hover:border-gold disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                Exportar meus dados
              </button>
              <button
                type="button"
                onClick={deleteAccount}
                disabled={deleting}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-destructive/40 px-5 text-sm font-semibold text-destructive disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Excluir minha conta
              </button>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon: Icon, children }) {
  return (
    <section className="sacred-surface p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 font-serif-display text-2xl font-semibold text-primary">
        {Icon && <Icon className="h-5 w-5 text-gold" />}
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}
