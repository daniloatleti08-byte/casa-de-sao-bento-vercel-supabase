import React, { Suspense, lazy } from 'react';
import { Route, Routes, BrowserRouter as Router } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import ScrollToTop from './components/ScrollToTop';
import { AuthProvider } from '@/context/AuthContext';
import ProtectedRoute from '@/components/ProtectedRoute';
import AppShell from '@/components/AppShell';

const LandingPage = lazy(() => import('@/pages/LandingPage'));
const LoginPage = lazy(() =>
  import('@/pages/AuthPages').then((module) => ({ default: module.LoginPage })),
);
const SignupPage = lazy(() =>
  import('@/pages/AuthPages').then((module) => ({ default: module.SignupPage })),
);
const ResetPage = lazy(() =>
  import('@/pages/AuthPages').then((module) => ({ default: module.ResetPage })),
);
const UpdatePasswordPage = lazy(() =>
  import('@/pages/AuthPages').then((module) => ({
    default: module.UpdatePasswordPage,
  })),
);
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const RoutinePage = lazy(() => import('@/pages/RoutinePage'));
const PathsPage = lazy(() => import('@/pages/PathsPage'));
const PathDetailPage = lazy(() => import('@/pages/PathDetailPage'));
const LifeRulePage = lazy(() => import('@/pages/LifeRulePage'));
const LibraryPage = lazy(() => import('@/pages/LibraryPage'));
const IntentionsPage = lazy(() => import('@/pages/IntentionsPage'));
const ProgressPage = lazy(() => import('@/pages/ProgressPage'));
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ProfilePage = lazy(() =>
  import('@/pages/SimplePages').then((module) => ({ default: module.ProfilePage })),
);
const HelpPage = lazy(() =>
  import('@/pages/SimplePages').then((module) => ({ default: module.HelpPage })),
);
const TermsPage = lazy(() =>
  import('@/pages/SimplePages').then((module) => ({ default: module.TermsPage })),
);
const PrivacyPage = lazy(() =>
  import('@/pages/SimplePages').then((module) => ({ default: module.PrivacyPage })),
);
const CancellationPage = lazy(() =>
  import('@/pages/SimplePages').then((module) => ({
    default: module.CancellationPage,
  })),
);
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'));
const ContentListPage = lazy(() => import('@/pages/admin/ContentListPage'));
const ContentEditorPage = lazy(() => import('@/pages/admin/ContentEditorPage'));
const TrackListPage = lazy(() => import('@/pages/admin/TrackListPage'));
const TrackEditorPage = lazy(() => import('@/pages/admin/TrackEditorPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
      <div className="text-center" role="status" aria-live="polite">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-gold" />
        <p className="mt-3 text-sm">Abrindo a Casa…</p>
      </div>
    </div>
  );
}

function Shell({ children }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/cadastro" element={<SignupPage />} />
          <Route path="/recuperar" element={<ResetPage />} />
          <Route path="/redefinir-senha" element={<UpdatePasswordPage />} />
          <Route path="/termos" element={<TermsPage />} />
          <Route path="/privacidade" element={<PrivacyPage />} />
          <Route path="/cancelamento" element={<CancellationPage />} />
          <Route path="/onboarding" element={<ProtectedRoute requireOnboarding={false}><OnboardingPage /></ProtectedRoute>} />

          <Route path="/app" element={<Shell><DashboardPage /></Shell>} />
          <Route path="/app/rotina" element={<ProtectedRoute><RoutinePage /></ProtectedRoute>} />
          <Route path="/app/caminhos" element={<Shell><PathsPage /></Shell>} />
          <Route path="/app/caminhos/:id" element={<Shell><PathDetailPage /></Shell>} />
          <Route path="/app/regra" element={<Shell><LifeRulePage /></Shell>} />
          <Route path="/app/biblioteca" element={<Shell><LibraryPage /></Shell>} />
          <Route path="/app/progresso" element={<Shell><ProgressPage /></Shell>} />
          <Route path="/app/intencoes" element={<Shell><IntentionsPage /></Shell>} />
          <Route path="/app/favoritas" element={<Shell><FavoritesPage /></Shell>} />
          <Route path="/app/perfil" element={<Shell><ProfilePage /></Shell>} />
          <Route path="/app/configuracoes" element={<Shell><SettingsPage /></Shell>} />
          <Route path="/app/ajuda" element={<Shell><HelpPage /></Shell>} />
          <Route
            path="/app/*"
            element={(
              <Shell>
                <NotFoundPage contained homePath="/app" homeLabel="Voltar ao início do app" />
              </Shell>
            )}
          />

          {/* Admin Routes */}
          <Route path="/admin" element={<ProtectedRoute requireAdmin><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="conteudos" element={<ContentListPage />} />
            <Route path="conteudos/:id" element={<ContentEditorPage />} />
            <Route path="trilhas" element={<TrackListPage />} />
            <Route path="trilhas/:id" element={<TrackEditorPage />} />
            <Route
              path="*"
              element={<NotFoundPage contained homePath="/admin" homeLabel="Voltar ao painel" eyebrow="Área não encontrada" />}
            />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </Router>
    </AuthProvider>
  );
}

export default App;
