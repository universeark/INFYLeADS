import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppProvider, useApp } from './lib/store';
import { RouteSeo } from './components/seo/RouteSeo';

const WelcomePage = lazy(() =>
  import('./pages/WelcomePage').then((m) => ({ default: m.WelcomePage }))
);
const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const AppShell = lazy(() =>
  import('./components/layout/AppShell').then((m) => ({ default: m.AppShell }))
);
const OverviewPage = lazy(() =>
  import('./pages/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const AutopilotPage = lazy(() =>
  import('./pages/AutopilotPage').then((m) => ({ default: m.AutopilotPage }))
);
const DiscoveryPage = lazy(() =>
  import('./pages/DiscoveryPage').then((m) => ({ default: m.DiscoveryPage }))
);
const ProspectsPage = lazy(() =>
  import('./pages/ProspectsPage').then((m) => ({ default: m.ProspectsPage }))
);
const PipelinePage = lazy(() =>
  import('./pages/PipelinePage').then((m) => ({ default: m.PipelinePage }))
);
const CampaignsPage = lazy(() =>
  import('./pages/CampaignsPage').then((m) => ({ default: m.CampaignsPage }))
);
const InboxPage = lazy(() =>
  import('./pages/InboxPage').then((m) => ({ default: m.InboxPage }))
);
const AutomationsPage = lazy(() =>
  import('./pages/AutomationsPage').then((m) => ({ default: m.AutomationsPage }))
);
const ApprovalsPage = lazy(() =>
  import('./pages/ApprovalsPage').then((m) => ({ default: m.ApprovalsPage }))
);
const CompaniesPage = lazy(() =>
  import('./pages/SecondaryPages').then((m) => ({ default: m.CompaniesPage }))
);
const AnalyticsPage = lazy(() =>
  import('./pages/SecondaryPages').then((m) => ({ default: m.AnalyticsPage }))
);
const IntegrationsPage = lazy(() =>
  import('./pages/SecondaryPages').then((m) => ({ default: m.IntegrationsPage }))
);
const SettingsPage = lazy(() =>
  import('./pages/SecondaryPages').then((m) => ({ default: m.SettingsPage }))
);

const queryClient = new QueryClient();

const PageFallback: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-xs text-[var(--text-muted)]">
    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-[#E8FF1F]" />
  </div>
);

const RequireAuth: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authLoading } = useApp();
  if (authLoading) return <PageFallback />;
  if (!user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AppProvider>
        <BrowserRouter>
          <RouteSeo />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route path="/" element={<WelcomePage />} />
              <Route path="/welcome" element={<Navigate to="/" replace />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="*"
                element={
                  <RequireAuth>
                    <AppShell>
                      <Suspense fallback={<PageFallback />}>
                        <Routes>
                          <Route path="/dashboard" element={<OverviewPage />} />
                          <Route path="/autopilot" element={<AutopilotPage />} />
                          <Route path="/discovery" element={<DiscoveryPage />} />
                          <Route path="/prospects" element={<ProspectsPage />} />
                          <Route path="/companies" element={<CompaniesPage />} />
                          <Route path="/pipeline" element={<PipelinePage />} />
                          <Route path="/campaigns" element={<CampaignsPage />} />
                          <Route path="/inbox" element={<InboxPage />} />
                          <Route path="/automations" element={<AutomationsPage />} />
                          <Route path="/approvals" element={<ApprovalsPage />} />
                          <Route path="/analytics" element={<AnalyticsPage />} />
                          <Route path="/integrations" element={<IntegrationsPage />} />
                          <Route path="/settings" element={<SettingsPage />} />
                          <Route path="*" element={<Navigate to="/dashboard" replace />} />
                        </Routes>
                      </Suspense>
                    </AppShell>
                  </RequireAuth>
                }
              />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AppProvider>
    </QueryClientProvider>
  );
};

export default App;
