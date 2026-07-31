import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import supabase from '@/lib/supabaseClient';

const AuthContext = createContext(null);

function premiumActive(subscription, now = Date.now()) {
  if (!subscription) return false;
  if (subscription.status === 'trialing') {
    return !!subscription.trial_ends_at
      && new Date(subscription.trial_ends_at).getTime() > now;
  }
  if (subscription.status !== 'active') return false;
  return !!subscription.current_period_end
    && new Date(subscription.current_period_end).getTime() > now;
}

function normalizeUser(raw, admin = false) {
  if (!raw) return null;
  return {
    ...raw,
    name: raw.user_metadata?.name || raw.user_metadata?.full_name || '',
    is_admin: admin,
  };
}

export function AuthProvider({ children }) {
  const [rawUser, setRawUser] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  const loadData = useCallback(async (authUser) => {
    if (!authUser) {
      setProfile(null);
      setSubscription(null);
      setUser(null);
      return;
    }

    const [{ data: profileData, error: profileError }, { data: subData, error: subError }, { data: adminData }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle(),
      supabase.from('subscriptions').select('*').eq('user_id', authUser.id).maybeSingle(),
      supabase.rpc('is_admin'),
    ]);

    if (profileError) console.error('Erro ao carregar perfil:', profileError.message);
    if (subError) console.error('Erro ao carregar assinatura:', subError.message);

    setProfile(profileData ? { ...profileData, owner: profileData.id } : null);
    setSubscription(subData || null);
    setUser(normalizeUser(authUser, !!adminData));
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const authUser = data.session?.user || null;
      setRawUser(authUser);
      await loadData(authUser);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const authUser = session?.user || null;
      setRawUser(authUser);
      setTimeout(() => loadData(authUser), 0);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadData]);

  useEffect(() => {
    if (!rawUser) return undefined;
    const channel = supabase
      .channel(`subscription-${rawUser.id}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'subscriptions', filter: `user_id=eq.${rawUser.id}`,
      }, (payload) => setSubscription(payload.new || null))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [rawUser]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const mode = profile?.theme_mode || 'system';
      const dark = mode === 'dark' || (mode === 'system' && media.matches);
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.dataset.theme = dark ? 'vigilia' : 'claustro';
    };

    applyTheme();
    media.addEventListener?.('change', applyTheme);
    return () => media.removeEventListener?.('change', applyTheme);
  }, [profile?.theme_mode]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${(profile?.font_scale || 1) * 100}%`;
  }, [profile?.font_scale]);

  const hasPremium = useMemo(() => premiumActive(subscription, now), [subscription, now]);
  const trialCountdown = useMemo(() => {
    if (!subscription || subscription.status !== 'trialing' || !subscription.trial_ends_at) return null;
    const msLeft = new Date(subscription.trial_ends_at).getTime() - now;
    if (msLeft <= 0) return null;
    const totalMinutes = Math.max(0, Math.floor(msLeft / 60000));
    return { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60, msLeft };
  }, [subscription, now]);

  const updateProfile = async (input) => {
    if (!rawUser) throw new Error('Sessão inválida.');
    const allowed = [
      'first_name','goals','feeling','duration','moments','practices','onboarding_done',
      'onboarding_step','prayer_tags','theme_mode','font_scale','wa_country','wa_ddd','wa_number','wa_consent','wa_consent_at',
    ];
    const payload = Object.fromEntries(Object.entries(input).filter(([key]) => allowed.includes(key)));
    if ('wa_consent' in payload) payload.wa_consent_at = payload.wa_consent ? new Date().toISOString() : null;
    const { data, error } = await supabase.from('profiles').update(payload).eq('id', rawUser.id).select('*').single();
    if (error) throw error;
    const normalized = { ...data, owner: data.id };
    setProfile(normalized);
    return normalized;
  };

  const value = {
    user,
    profile,
    subscription,
    hasPremium,
    trialCountdown,
    loading,
    isAuthed: !!rawUser,
    isAdmin: !!user?.is_admin,
    login: async (email, password) => {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data;
    },
    signup: async (name, email, password) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name }, emailRedirectTo: `${window.location.origin}/entrar` },
      });
      if (error) throw error;
      return data;
    },
    logout: async () => {
      await supabase.auth.signOut();
      setRawUser(null); setUser(null); setProfile(null); setSubscription(null);
    },
    requestReset: async (email) => {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      if (error) throw error;
    },
    updatePassword: async (password) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    updateProfile,
    reloadProfile: () => loadData(rawUser),
    reloadSubscription: () => loadData(rawUser),
    getAccessToken: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token || '';
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}
