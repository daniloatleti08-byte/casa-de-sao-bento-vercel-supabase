import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const inputClass =
  'min-h-12 w-full rounded-xl border border-input bg-white px-4 text-base text-[hsl(var(--ink-hsl))] shadow-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-[hsl(var(--gold-readable-hsl)/0.14)] disabled:cursor-not-allowed disabled:opacity-60 sm:text-sm';
const buttonClass =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[hsl(var(--obsidian-hsl))] px-5 text-sm font-semibold text-[hsl(var(--claustro-hsl))] transition-transform hover:-translate-y-0.5 disabled:pointer-events-none disabled:opacity-60';

function CrossMark({ className = 'h-7 w-7' }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path
        d="M11.5 39V22.5C11.5 13.8 17.1 8 24 8s12.5 5.8 12.5 14.5V39"
        stroke="currentColor"
        strokeWidth="1.3"
        opacity="0.5"
      />
      <path d="M24 14v22M17.5 22.5h13" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M15 39h18" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" opacity="0.72" />
    </svg>
  );
}

function PublicBrand({ dark = false }) {
  return (
    <Link
      to="/"
      className={`inline-flex min-h-11 items-center gap-3 rounded-xl ${
        dark ? 'text-[hsl(var(--claustro-hsl))]' : 'text-[hsl(var(--ink-hsl))]'
      }`}
      aria-label="Casa de São Bento — voltar à página inicial"
    >
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border ${
          dark
            ? 'border-[hsl(var(--gold-light-hsl)/0.42)] bg-[hsl(var(--vigil-hsl))] text-[hsl(var(--gold-light-hsl))]'
            : 'border-[hsl(var(--gold-readable-hsl)/0.34)] bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--gold-light-hsl))]'
        }`}
      >
        <CrossMark />
      </span>
      <span>
        <span className="block font-serif-display text-xl font-semibold leading-none">
          Casa de São Bento
        </span>
        <span
          className={`mt-1 block text-[0.58rem] font-semibold uppercase tracking-[0.19em] ${
            dark ? 'text-[hsl(var(--gold-light-hsl))]' : 'text-[hsl(var(--gold-readable-hsl))]'
          }`}
        >
          Oração e constância
        </span>
      </span>
    </Link>
  );
}

function Shell({ title, subtitle, children }) {
  return (
    <div className="min-h-[100dvh] bg-[hsl(var(--claustro-hsl))] text-[hsl(var(--ink-hsl))]">
      <main className="mx-auto grid min-h-[100dvh] max-w-7xl lg:grid-cols-[minmax(320px,0.82fr)_minmax(480px,1.18fr)] lg:p-6">
        <aside className="relative hidden overflow-hidden rounded-[2rem] border border-[hsl(var(--border-dark-hsl))] bg-[hsl(var(--obsidian-hsl))] p-10 text-[hsl(var(--claustro-hsl))] lg:flex lg:flex-col">
          <div
            className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full border border-[hsl(var(--gold-light-hsl)/0.14)]"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full border border-[hsl(var(--gold-light-hsl)/0.08)]"
            aria-hidden="true"
          />

          <div className="relative">
            <PublicBrand dark />
          </div>

          <div className="relative my-auto max-w-lg py-12">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-light-hsl))]">
              Luz no Claustro
            </p>
            <h2 className="mt-5 font-serif-display text-5xl font-semibold leading-[1.02]">
              Silêncio para entrar.
              <span className="block text-[hsl(var(--gold-light-hsl))]">
                Clareza para continuar.
              </span>
            </h2>
            <p className="mt-6 text-sm leading-relaxed text-[hsl(var(--copy-muted-dark-hsl))]">
              Sua conta reúne o momento de hoje, os Caminhos percorridos e a Regra de
              Vida que você escolher construir.
            </p>
          </div>

          <ul className="relative space-y-3 text-sm text-[hsl(var(--copy-muted-dark-hsl))]">
            {['Cadastro sem cartão', 'Acesso gratuito identificado', 'Sem ranking ou competição'].map(
              (item) => (
                <li key={item} className="flex items-center gap-3">
                  <span className="grid h-6 w-6 place-items-center rounded-full border border-[hsl(var(--gold-light-hsl)/0.3)] text-[hsl(var(--gold-light-hsl))]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ),
            )}
          </ul>
        </aside>

        <section className="flex min-w-0 flex-col px-4 py-5 min-[390px]:px-6 sm:px-10 sm:py-8 lg:px-16 lg:py-10">
          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <div className="lg:hidden">
              <PublicBrand />
            </div>
            <Link
              to="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-medium text-[hsl(var(--copy-muted-hsl))] hover:text-[hsl(var(--gold-readable-hsl))]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden min-[390px]:inline">Voltar</span>
            </Link>
          </div>

          <div className="my-auto w-full max-w-lg self-center py-10 sm:py-14">
            <p className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--gold-readable-hsl))]">
              Casa de São Bento
            </p>
            <h1 className="mt-3 font-serif-display text-4xl font-semibold leading-tight sm:text-5xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[hsl(var(--copy-muted-hsl))] sm:text-base">
                {subtitle}
              </p>
            )}
            <div className="mt-8">{children}</div>
          </div>

          <p className="text-center text-xs text-[hsl(var(--copy-muted-hsl))]">
            Oração e constância, um dia de cada vez.
          </p>
        </section>
      </main>
    </div>
  );
}

function Field({ id, label, hint = '', errorId = '', children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-[hsl(var(--ink-hsl))]">
        {label}
      </label>
      <div className="mt-2">{children}</div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-[hsl(var(--copy-muted-hsl))]">
          {hint}
        </p>
      )}
      {errorId && <span className="sr-only">Consulte a mensagem de erro abaixo.</span>}
    </div>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint = '',
  errorId = '',
  disabled,
  minLength = undefined,
}) {
  const [visible, setVisible] = useState(false);
  const describedBy = [hint ? `${id}-hint` : null, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <Field id={id} label={label} hint={hint} errorId={errorId}>
      <div className="relative">
        <input
          id={id}
          name="password"
          className={`${inputClass} pr-12`}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required
          minLength={minLength}
          autoComplete={autoComplete}
          aria-invalid={!!errorId}
          aria-describedby={describedBy}
          disabled={disabled}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[hsl(var(--copy-muted-hsl))] hover:text-[hsl(var(--gold-readable-hsl))]"
          aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </Field>
  );
}

function FormMessage({ id, children, tone = 'error', messageRef = null }) {
  if (!children) return null;
  const isError = tone === 'error';

  return (
    <div
      id={id}
      ref={messageRef}
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      tabIndex={isError ? -1 : undefined}
      className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${
        isError
          ? 'border-destructive/30 bg-destructive/5 text-destructive'
          : 'border-gold/30 bg-gold/10 text-[hsl(var(--ink-hsl))]'
      }`}
    >
      {children}
    </div>
  );
}

function useFocusOnError(error) {
  const ref = useRef(null);

  useEffect(() => {
    if (error) ref.current?.focus();
  }, [error]);

  return ref;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const errorRef = useFocusOnError(err);

  const searchParams = new URLSearchParams(window.location.search);
  const needsVerify = searchParams.get('verifique') === '1';

  const submit = async (event) => {
    event.preventDefault();
    setErr('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/app');
    } catch (requestError) {
      const message = requestError?.message || '';
      if (
        message.toLowerCase().includes('invalid login') ||
        message.toLowerCase().includes('invalid credentials')
      ) {
        setErr('E-mail ou senha incorretos. Verifique os dados e tente novamente.');
      } else if (message.toLowerCase().includes('email not confirmed')) {
        setErr('Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.');
      } else if (message.toLowerCase().includes('rate limit') || message.includes('429')) {
        setErr('Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.');
      } else {
        setErr('Não foi possível entrar. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell title="Entre na Casa" subtitle="Retome seu Caminho e sua Regra de Vida de onde parou.">
      <Helmet>
        <title>Entrar — Casa de São Bento</title>
        <meta name="description" content="Acesse sua conta na Casa de São Bento." />
      </Helmet>

      <div className="space-y-4">
        {needsVerify && (
          <FormMessage id="login-verification" tone="status">
            <strong>Confirme seu e-mail.</strong> Abra o link enviado para sua caixa de
            entrada e depois volte para entrar.
          </FormMessage>
        )}

        <form onSubmit={submit} className="space-y-5" aria-busy={loading}>
          <Field id="login-email" label="E-mail" errorId={err ? 'login-error' : undefined}>
            <input
              id="login-email"
              name="email"
              className={inputClass}
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              aria-invalid={!!err}
              aria-describedby={err ? 'login-error' : undefined}
              disabled={loading}
            />
          </Field>

          <PasswordField
            id="login-password"
            label="Senha"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            errorId={err ? 'login-error' : undefined}
            disabled={loading}
          />

          <div className="flex justify-end">
            <Link
              to="/recuperar"
              className="inline-flex min-h-11 items-center text-sm font-medium text-[hsl(var(--gold-readable-hsl))] underline-offset-4 hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>

          <FormMessage id="login-error" messageRef={errorRef}>
            {err}
          </FormMessage>

          <button type="submit" className={buttonClass} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>

      <p className="mt-6 text-center text-sm text-[hsl(var(--copy-muted-hsl))]">
        Ainda não tem conta?{' '}
        <Link to="/cadastro" className="font-semibold text-[hsl(var(--gold-readable-hsl))] underline-offset-4 hover:underline">
          Criar conta
        </Link>
      </p>
    </Shell>
  );
}

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accept, setAccept] = useState(false);
  const [err, setErr] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const errorRef = useFocusOnError(err);

  const submit = async (event) => {
    event.preventDefault();
    setErr('');
    setNotice('');

    if (!accept) {
      setErr('É necessário aceitar os termos de uso e a política de privacidade.');
      return;
    }
    if (password.length < 10) {
      setErr('A senha precisa ter ao menos 10 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const result = await signup(name, email, password);

      if (result.user && result.user.identities && result.user.identities.length === 0) {
        setErr('Este e-mail já está cadastrado.');
        return;
      }

      if (result.session) {
        navigate('/onboarding');
      } else {
        setNotice('Conta criada. Verifique sua caixa de e-mail para confirmar o cadastro.');
        setTimeout(() => navigate('/entrar?verifique=1'), 3000);
      }
    } catch (requestError) {
      const message = requestError?.message || '';
      const status = requestError?.status;
      const code = requestError?.code;

      if (code === 'user_already_exists' || message.toLowerCase().includes('already registered')) {
        setErr('Este e-mail já está cadastrado.');
      } else if (code === 'weak_password' || message.toLowerCase().includes('password')) {
        setErr('A senha precisa ter ao menos 10 caracteres.');
      } else if (status === 429 || message.toLowerCase().includes('rate limit')) {
        setErr('Muitas tentativas. Aguarde alguns minutos.');
      } else if (
        message.toLowerCase().includes('fetch') ||
        message.toLowerCase().includes('network')
      ) {
        setErr('Não foi possível conectar ao servidor.');
      } else {
        setErr('Não foi possível criar a conta. Tente novamente mais tarde.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell title="Crie sua conta" subtitle="Comece sem cartão e organize seu primeiro momento de oração.">
      <Helmet>
        <title>Criar conta — Casa de São Bento</title>
        <meta
          name="description"
          content="Crie sua conta para começar um Caminho de oração na Casa de São Bento."
        />
      </Helmet>

      <form onSubmit={submit} className="space-y-5" aria-busy={loading}>
        <Field id="signup-name" label="Como podemos chamar você?" errorId={err ? 'signup-error' : undefined}>
          <input
            id="signup-name"
            name="name"
            className={inputClass}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            autoComplete="name"
            aria-invalid={!!err}
            aria-describedby={err ? 'signup-error' : undefined}
            disabled={loading}
          />
        </Field>

        <Field id="signup-email" label="E-mail" errorId={err ? 'signup-error' : undefined}>
          <input
            id="signup-email"
            name="email"
            className={inputClass}
            type="email"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
            aria-invalid={!!err}
            aria-describedby={err ? 'signup-error' : undefined}
            disabled={loading}
          />
        </Field>

        <PasswordField
          id="signup-password"
          label="Senha"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          hint="Use pelo menos 10 caracteres."
          errorId={err ? 'signup-error' : undefined}
          disabled={loading}
          minLength={10}
        />

        <div className="flex items-start gap-3 rounded-xl border border-border bg-[hsl(var(--parchment-hsl))] p-4">
          <input
            id="signup-terms"
            type="checkbox"
            checked={accept}
            onChange={(event) => setAccept(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[hsl(var(--gold-readable-hsl))]"
            aria-invalid={!!err && !accept}
            aria-describedby={err ? 'signup-error' : undefined}
            disabled={loading}
          />
          <label htmlFor="signup-terms" className="text-sm leading-relaxed text-[hsl(var(--copy-muted-hsl))]">
            Li e aceito os{' '}
            <Link
              to="/termos"
              className="font-medium text-[hsl(var(--gold-readable-hsl))] underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              termos de uso
            </Link>{' '}
            e a{' '}
            <Link
              to="/privacidade"
              className="font-medium text-[hsl(var(--gold-readable-hsl))] underline underline-offset-2"
              target="_blank"
              rel="noreferrer"
            >
              política de privacidade
            </Link>
            .
          </label>
        </div>

        <FormMessage id="signup-error" messageRef={errorRef}>
          {err}
        </FormMessage>
        <FormMessage id="signup-status" tone="status">
          {notice}
        </FormMessage>

        <button type="submit" className={buttonClass} disabled={loading || !!notice}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? 'Criando conta…' : notice ? 'Conta criada' : 'Criar minha conta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[hsl(var(--copy-muted-hsl))]">
        Já tem conta?{' '}
        <Link to="/entrar" className="font-semibold text-[hsl(var(--gold-readable-hsl))] underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </Shell>
  );
}

export function ResetPage() {
  const { requestReset } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await requestReset(email);
    } catch {
      // A mesma resposta evita revelar se um e-mail está cadastrado.
    }
    setSent(true);
    setLoading(false);
  };

  return (
    <Shell title="Recupere sua senha" subtitle="Enviaremos as instruções para o e-mail informado.">
      <Helmet>
        <title>Recuperar senha — Casa de São Bento</title>
        <meta name="description" content="Solicite a redefinição da senha da sua conta." />
      </Helmet>

      {sent ? (
        <div className="space-y-5">
          <div
            className="rounded-2xl border border-gold/30 bg-gold/10 p-5"
            role="status"
            aria-live="polite"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[hsl(var(--obsidian-hsl))] text-[hsl(var(--gold-light-hsl))]">
              <Check className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-4 text-sm leading-relaxed text-[hsl(var(--ink-hsl))]">
              Se houver uma conta com este e-mail, você receberá as instruções para
              redefinir a senha.
            </p>
          </div>
          <Link to="/entrar" className={buttonClass}>
            Voltar ao login
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" aria-busy={loading}>
          <Field
            id="reset-email"
            label="E-mail da conta"
            hint="Por segurança, a resposta será a mesma para qualquer endereço."
          >
            <input
              id="reset-email"
              name="email"
              className={inputClass}
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              autoComplete="email"
              aria-describedby="reset-email-hint"
              disabled={loading}
            />
          </Field>
          <button type="submit" className={buttonClass} disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {loading ? 'Enviando…' : 'Enviar instruções'}
          </button>
          <Link
            to="/entrar"
            className="flex min-h-11 items-center justify-center text-sm font-medium text-[hsl(var(--copy-muted-hsl))] hover:text-[hsl(var(--gold-readable-hsl))]"
          >
            Voltar ao login
          </Link>
        </form>
      )}
    </Shell>
  );
}

export function UpdatePasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const errorRef = useFocusOnError(err);

  const submit = async (event) => {
    event.preventDefault();
    setErr('');
    if (password.length < 10) {
      setErr('A senha precisa ter ao menos 10 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await updatePassword(password);
      navigate('/app');
    } catch {
      setErr('Não foi possível atualizar a senha. Solicite um novo link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Shell title="Crie uma nova senha" subtitle="Escolha uma senha diferente da anterior.">
      <Helmet>
        <title>Nova senha — Casa de São Bento</title>
        <meta name="description" content="Defina uma nova senha para sua conta." />
      </Helmet>

      <form onSubmit={submit} className="space-y-5" aria-busy={loading}>
        <div className="flex items-center gap-3 rounded-xl border border-border bg-[hsl(var(--parchment-hsl))] p-4 text-sm text-[hsl(var(--copy-muted-hsl))]">
          <LockKeyhole className="h-5 w-5 shrink-0 text-[hsl(var(--gold-readable-hsl))]" aria-hidden="true" />
          O novo acesso será aplicado à sua conta após salvar.
        </div>

        <PasswordField
          id="update-password"
          label="Nova senha"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          hint="Use pelo menos 10 caracteres."
          errorId={err ? 'update-password-error' : undefined}
          disabled={loading}
          minLength={10}
        />

        <FormMessage id="update-password-error" messageRef={errorRef}>
          {err}
        </FormMessage>

        <button type="submit" className={buttonClass} disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? 'Salvando…' : 'Salvar nova senha'}
        </button>
      </form>
    </Shell>
  );
}
