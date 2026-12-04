import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Lock, Mail, Moon, ShieldCheck, Sun, UserCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useApp } from '../lib/store';
import { BentoCard, Button, Input, Tab, Tabs } from '../components/ui/Primitives';
import { Logo3D } from '../components/ui/Logo3D';
import Lightfall from '../components/motion/Lightfall';

export const AuthPage: React.FC = () => {
  const { user, theme, toggleTheme, setMode, pushToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'signup' ? 'signup' : 'login';
  const requestedMode = searchParams.get('mode') as 'personal' | 'b2b' | null;

  const [tab, setTab] = useState<'login' | 'signup'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (requestedMode) setMode(requestedMode);
      navigate('/dashboard', { replace: true });
    }
  }, [user, navigate, requestedMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (tab === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (requestedMode) setMode(requestedMode);
        pushToast('Signed in successfully');
        navigate('/dashboard', { replace: true });
      } else {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() || email.split('@')[0] },
          },
        });
        if (err) throw err;
        if (data.session) {
          if (requestedMode) setMode(requestedMode);
          pushToast('Account created — welcome to InfinityLeads!');
          navigate('/dashboard', { replace: true });
        } else {
          setInfo('Account created! Please check your email inbox to confirm your address, then sign in.');
          setTab('login');
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const isLight = theme === 'light';
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  const handleResetPassword = async () => {
    setError(null);
    setInfo(null);
    if (!email.trim()) {
      setError('Enter your work email above first, then click Forgot password.');
      return;
    }
    setLoading(true);
    try {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth`,
      });
      if (err) throw err;
      setInfo('Password reset link sent! Check your email inbox.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not send reset email');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* WebGL2 Lightfall Background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <Lightfall
          colors={['#E8FF1F', '#A9B2FF', '#ffffff']}
          backgroundColor={isLight ? '#94a3b8' : '#2e43ff'}
          lightMode={isLight}
          opacity={isLight ? 0.25 : 0.45}
          speed={0.32}
          streakCount={isMobile ? 1 : 2}
          bloom={isMobile ? 0.16 : 0.28}
          dpr={isMobile ? 1 : undefined}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] backdrop-blur-md cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] backdrop-blur-md cursor-pointer"
        >
          {isLight ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
          <span className="sr-only">{isLight ? 'Switch to dark mode' : 'Switch to light mode'}</span>
        </button>
      </header>

      {/* Center Bento Auth Card */}
      <main id="main" className="relative z-10 mx-auto flex w-full max-w-md flex-col items-center px-4 py-8">
        <BentoCard variant="graphite" className="w-full p-7 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <Logo3D size="md" />
            <h1 className="mt-4 text-2xl font-bold tracking-tight text-white">
              {tab === 'login' ? 'Welcome back' : 'Create your workspace'}
            </h1>
            <p className="mt-1 text-xs text-white/70">
              {tab === 'login'
                ? 'Sign in to access your InfinityLeads pipeline and AI copilot.'
                : 'Start finding, enriching, and closing leads in 30 seconds.'}
            </p>
          </div>

          <div className="mt-5 flex justify-center">
            <Tabs
              value={tab}
              onChange={(v) => {
                setTab(v as 'login' | 'signup');
                setError(null);
                setInfo(null);
              }}
              className="grid w-full grid-cols-2"
            >
              <Tab value="login">Login</Tab>
              <Tab value="signup">Sign Up</Tab>
            </Tabs>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {tab === 'signup' && (
              <div>
                <label htmlFor="auth-fullname" className="mb-1 block text-xs font-medium text-white/80">
                  Full Name
                </label>
                <div className="relative">
                  <UserCheck className="absolute left-3 top-3 sm:top-2.5 h-3.5 w-3.5 text-white/50" aria-hidden="true" />
                  <Input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="pl-9"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-white/80">
                Work Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 sm:top-2.5 h-3.5 w-3.5 text-white/50" aria-hidden="true" />
                <Input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-white/80">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 sm:top-2.5 h-3.5 w-3.5 text-white/50" aria-hidden="true" />
                <Input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="pl-9"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-xl border border-[#E8FF1F]/40 bg-[#E8FF1F]/15 px-3 py-2 text-xs text-[#E8FF1F]">
                {info}
              </div>
            )}

            <Button type="submit" loading={loading} className="w-full mt-2">
              <span>{tab === 'login' ? 'Sign In to Workspace' : 'Create Account'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>

            {tab === 'login' && (
              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-[11px] text-white/70 hover:text-white underline-offset-2 hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-white/60">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E8FF1F]" />
            <span>Secured by Supabase Auth &amp; Row-Level Security</span>
          </div>
        </BentoCard>
      </main>

      <footer className="relative z-10 py-5 text-center text-xs text-[var(--text-muted)]">
        © 2026 InfinityLeads. All rights reserved.
      </footer>
    </div>
  );
};
