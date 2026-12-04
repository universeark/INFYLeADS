import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  Briefcase,
  Check,
  Compass,
  Database,
  Inbox,
  Lock,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { CountUpNumber, SpotlightCard } from '../components/motion/ReactBits';
import { Logo3D } from '../components/ui/Logo3D';

gsap.registerPlugin(useGSAP);

const DARK_HERO_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260818_072341_50851634-bbc3-4c33-9acc-7647d4db44aa.mp4';

const LIGHT_HERO_VIDEO =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260815_034306_165449ef-7d2e-4e81-850f-1939c5cb442d.mp4';

const PILLARS = [
  {
    step: '01',
    title: 'Discover & Extract',
    engines: 'AI Web Extractor · Dynamic Browser · Fast Crawler',
    desc: 'Turn any ICP prompt or buying signal into structured companies and decision-makers in seconds.',
    icon: <Compass className="h-5 w-5 text-violet-500" />,
  },
  {
    step: '02',
    title: 'Enrich at Vendor Cost',
    engines: '20+ Provider Waterfall · Zero-Waste Local Cache',
    desc: 'Bring your own API keys (~$0.02/email). Every verified record is cached locally so re-checks always cost $0.',
    icon: <Database className="h-5 w-5 text-emerald-500" />,
  },
  {
    step: '03',
    title: 'Qualify & Draft with Proof',
    engines: 'AI Fit Verdicts · Local Research Copilot',
    desc: 'Every lead gets a plain-language fit verdict with clickable source evidence and personalized email drafts.',
    icon: <Sparkles className="h-5 w-5 text-amber-500" />,
  },
  {
    step: '04',
    title: 'Approve, Close & Support',
    engines: 'CRM Pipeline · Sequence Engine · Unified Inbox',
    desc: 'Human-in-the-loop approval gates every send. Positive replies pause sequences and sync straight to your CRM.',
    icon: <Inbox className="h-5 w-5 text-sky-500" />,
  },
];

export const WelcomePage: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { setMode, theme, toggleTheme, user } = useApp();
  const isLight = theme === 'light';
  const [allowVideo, setAllowVideo] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('pipeline');

  useEffect(() => {
    const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
    const isSmall = window.innerWidth < 768;
    if (!conn?.saveData && !isSmall) {
      setAllowVideo(true);
    }
  }, []);

  useEffect(() => {
    const ids = ['pipeline', 'modes', 'proof', 'pricing'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  /* Transform-only subtle entrance so elements are NEVER stuck at opacity: 0 */
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      gsap.from('.hero-stagger', {
        y: 14,
        duration: 0.55,
        stagger: 0.07,
        ease: 'power2.out',
        clearProps: 'transform',
      });
    },
    { scope: containerRef }
  );

  const launchMode = (targetMode: 'personal' | 'b2b') => {
    setMode(targetMode);
    navigate(user ? '/dashboard' : `/auth?mode=${targetMode}`);
  };

  return (
    <div
      ref={containerRef}
      className={
        isLight
          ? 'min-h-screen bg-[#fcfcfc] text-slate-900 selection:bg-violet-500/20'
          : 'min-h-screen bg-[#000000] text-white selection:bg-violet-500/30'
      }
    >
      {/* Sticky Top Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${
          isLight
            ? 'border-slate-200/80 bg-[#fcfcfc]/85'
            : 'border-white/10 bg-black/75'
        }`}
      >
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-3.5 lg:px-10">
          <div className="flex items-center gap-2.5">
            <Logo3D size="sm" />
            <span className="text-[15.5px] font-semibold tracking-tight">InfinityLeads</span>
          </div>

          <nav
            aria-label="Primary navigation"
            className={`hidden items-center gap-7 text-sm md:flex ${
              isLight ? 'text-slate-600' : 'text-zinc-300'
            }`}
          >
            <a
              href="#pipeline"
              className={`transition-colors ${
                activeSection === 'pipeline'
                  ? isLight
                    ? 'font-semibold text-violet-700'
                    : 'font-semibold text-[#E8FF1F]'
                  : isLight
                  ? 'hover:text-slate-950'
                  : 'hover:text-white'
              }`}
            >
              Lead Pipeline
            </a>
            <a
              href="#modes"
              className={`transition-colors ${
                activeSection === 'modes'
                  ? isLight
                    ? 'font-semibold text-violet-700'
                    : 'font-semibold text-[#E8FF1F]'
                  : isLight
                  ? 'hover:text-slate-950'
                  : 'hover:text-white'
              }`}
            >
              Personal &amp; B2B
            </a>
            <a
              href="#pricing"
              className={`transition-colors ${
                activeSection === 'pricing'
                  ? isLight
                    ? 'font-semibold text-violet-700'
                    : 'font-semibold text-[#E8FF1F]'
                  : isLight
                  ? 'hover:text-slate-950'
                  : 'hover:text-white'
              }`}
            >
              Pricing
            </a>
            <button
              type="button"
              onClick={() => navigate(user ? '/integrations' : '/auth')}
              className={`cursor-pointer transition-colors ${
                isLight ? 'hover:text-slate-950' : 'hover:text-white'
              }`}
            >
              BYO Keys
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {isLight ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
              <span className="sr-only">{isLight ? 'Switch to dark mode' : 'Switch to light mode'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(user ? '/dashboard' : '/auth')}
              className={`hidden sm:inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-slate-900 text-white hover:bg-slate-800'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {user ? 'Open Workspace' : 'Login / Sign Up'} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors md:hidden cursor-pointer ${
                isLight
                  ? 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
              <span className="sr-only">{mobileMenuOpen ? 'Close menu' : 'Open menu'}</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className={`border-t px-6 py-4 md:hidden ${
              isLight ? 'border-slate-200 bg-white text-slate-800' : 'border-white/10 bg-[#050507] text-zinc-200'
            }`}
          >
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a href="#pipeline" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Lead Pipeline
              </a>
              <a href="#modes" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Personal &amp; B2B
              </a>
              <a href="#proof" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Customer Proof
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Pricing
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(user ? '/integrations' : '/auth');
                }}
                className="py-1.5 text-left"
              >
                BYO Keys
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(user ? '/dashboard' : '/auth');
                }}
                className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-violet-600 px-4 text-xs font-semibold text-white"
              >
                {user ? 'Open Workspace' : 'Login / Sign Up'} <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </nav>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative flex min-h-[calc(100vh-69px)] flex-col justify-between overflow-hidden pt-12">
        {allowVideo && (
          <video
            key={theme}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster="/og.jpg"
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
              isLight ? 'opacity-45' : 'opacity-65'
            }`}
            src={isLight ? LIGHT_HERO_VIDEO : DARK_HERO_VIDEO}
          />
        )}
        <div
          aria-hidden="true"
          className={
            isLight
              ? 'pointer-events-none absolute inset-0 bg-gradient-to-b from-white/75 via-white/45 to-[#fcfcfc]'
              : 'pointer-events-none absolute inset-0 bg-gradient-to-b from-black/75 via-black/45 to-black'
          }
        />

        {/* Center Hero Copy */}
        <main id="main" className="relative z-10 mx-auto my-auto flex max-w-4xl flex-col items-center px-6 py-12 text-center">
          <div
            className={`hero-stagger inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs backdrop-blur-md ${
              isLight
                ? 'border-slate-200 bg-white/85 text-slate-700'
                : 'border-white/15 bg-white/5 text-zinc-300'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>100% Docker-Free · BYO API Keys · Human-in-the-Loop</span>
          </div>

          <h1 className="hero-stagger fluid-h1 mt-6 font-semibold tracking-tight">
            One lead OS for{' '}
            <span
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className={`italic font-normal ${isLight ? 'text-violet-600' : 'text-violet-300'}`}
            >
              autonomous
            </span>{' '}
            discovery &amp; closing.
          </h1>

          <p
            className={`hero-stagger mt-5 max-w-xl text-sm leading-relaxed sm:text-base ${
              isLight ? 'text-slate-600' : 'text-zinc-300'
            }`}
          >
            One unified revenue &amp; relationship platform. Find verified buyers, enrich at vendor
            cost, qualify with proof, and close in a single workspace.
          </p>

          <div className="hero-stagger mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => launchMode('b2b')}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-violet-600 px-6 text-sm font-medium text-white shadow-lg shadow-violet-600/25 hover:bg-violet-500 transition-all cursor-pointer"
            >
              Launch B2B Scale Mode <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => launchMode('personal')}
              className={`inline-flex h-11 items-center gap-2 rounded-full border px-6 text-sm font-medium transition-all cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-white/90 text-slate-900 hover:bg-white'
                  : 'border-white/20 bg-black/50 text-white hover:bg-white/10'
              }`}
            >
              Try Personal / Solo Mode
            </button>
          </div>
          <p
            className={`hero-stagger mt-4 text-xs ${
              isLight ? 'text-slate-600' : 'text-zinc-300'
            }`}
          >
            Free tier forever · Pro starts at $29/mo · Zero enrichment markup
          </p>
        </main>

        {/* Bottom 3-Stat Bar */}
        <div
          className={`relative z-10 mx-auto grid w-full max-w-5xl grid-cols-3 gap-4 border-t px-6 py-7 text-center sm:text-left ${
            isLight ? 'border-slate-200' : 'border-white/15'
          }`}
        >
          <div>
            <p className="text-xl font-semibold sm:text-2xl">
              <CountUpNumber target={20} suffix="+ Providers" />
            </p>
            <p className={`mt-0.5 text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
              Unified BYO-key waterfall &amp; CRM
            </p>
          </div>
          <div>
            <p className="text-xl font-semibold text-emerald-500 sm:text-2xl">
              $<CountUpNumber target={0.02} decimals={2} suffix="/lead" />
            </p>
            <p className={`mt-0.5 text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
              BYO-key waterfall ($0 cached re-checks)
            </p>
          </div>
          <div>
            <p
              className={`text-xl font-semibold sm:text-2xl ${
                isLight ? 'text-violet-600' : 'text-violet-300'
              }`}
            >
              <CountUpNumber target={0} suffix=" Docker" />
            </p>
            <p className={`mt-0.5 text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
              Native SQLite WAL + FastAPI runtime
            </p>
          </div>
        </div>
      </section>

      {/* Section 1: 4-Stage Pipeline */}
      <section id="pipeline" className="mx-auto max-w-6xl px-6 py-24">
        <div className="mb-12 max-w-2xl">
          <p className={`text-xs font-semibold uppercase tracking-widest ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
            End-to-End Architecture
          </p>
          <h2 className="fluid-h2 mt-2 font-semibold tracking-tight">
            Every stage of the lead lifecycle,{' '}
            <span
              style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}
              className={`italic font-normal ${isLight ? 'text-slate-500' : 'text-zinc-300'}`}
            >
              connected.
            </span>
          </h2>
        </div>

        <div className="pillars-grid grid grid-cols-1 gap-5 md:grid-cols-2">
          {PILLARS.map((p) => (
            <SpotlightCard
              key={p.step}
              className={`p-6 ${
                isLight ? 'bg-white border-slate-200' : 'bg-zinc-950/90 border-white/10'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-white/5 border-white/10'
                  }`}
                >
                  {p.icon}
                </div>
                <span className="font-mono text-xs text-slate-400">STEP {p.step}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{p.title}</h3>
              <p
                className={`mt-1 font-mono text-[11px] ${
                  isLight ? 'text-violet-600' : 'text-violet-300'
                }`}
              >
                {p.engines}
              </p>
              <p className={`mt-2.5 text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
                {p.desc}
              </p>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Section 2: Dual Mode */}
      <section id="modes" className="modes-section mx-auto max-w-6xl px-6 pb-20">
        <div className="mb-8 max-w-2xl">
          <p className={`text-xs font-semibold uppercase tracking-widest ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
            Dual Workspace Modes
          </p>
          <h2 className="fluid-h2 mt-2 font-semibold tracking-tight">
            Built for solo operators and scaling revenue teams.
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <SpotlightCard
            spotlightColor="rgba(16, 185, 129, 0.16)"
            className={`p-7 ${
              isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-emerald-500 text-xs font-semibold uppercase tracking-wider">
              <User className="h-4 w-4" /> Personal &amp; Freelancer Mode
            </div>
            <h3 className="mt-3 text-2xl font-semibold">Simple, calm, inbox-first.</h3>
            <p className={`mt-2 text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              Built for solo founders, creators, and freelancers. 1-click lead capture, warm
              follow-up nudges, and a clean My Deals board without enterprise clutter.
            </p>
            <button
              type="button"
              onClick={() => launchMode('personal')}
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-emerald-500 hover:text-emerald-400 cursor-pointer"
            >
              Enter Personal Mode <ArrowRight className="h-4 w-4" />
            </button>
          </SpotlightCard>

          <SpotlightCard
            spotlightColor="rgba(124, 58, 237, 0.22)"
            className={`p-7 ${
              isLight ? 'bg-white border-slate-200' : 'bg-zinc-950 border-white/10'
            }`}
          >
            <div className="flex items-center gap-2 text-violet-500 text-xs font-semibold uppercase tracking-wider">
              <Briefcase className="h-4 w-4" /> B2B &amp; Agency Scale Mode
            </div>
            <h3 className="mt-3 text-2xl font-semibold">Full waterfall &amp; automation.</h3>
            <p className={`mt-2 text-sm ${isLight ? 'text-slate-600' : 'text-zinc-400'}`}>
              Shared company/person warehouse, 20+ BYO-key enrichment waterfalls, multi-sender
              campaigns with approval queues, and Trigger → Condition → Action workflows.
            </p>
            <button
              type="button"
              onClick={() => launchMode('b2b')}
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-violet-500 hover:text-violet-400 cursor-pointer"
            >
              Enter B2B Scale Mode <ArrowRight className="h-4 w-4" />
            </button>
          </SpotlightCard>
        </div>
      </section>

      {/* Section 3: Social Proof */}
      <section id="proof" className="mx-auto max-w-6xl px-6 pb-20">
        <div
          className={`rounded-2xl border p-8 sm:p-10 ${
            isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-zinc-950/90'
          }`}
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className={`text-xs font-semibold uppercase tracking-widest ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
                Trusted by Modern Teams
              </p>
              <h2 className="fluid-h2 mt-2 font-semibold tracking-tight">
                Real pipeline lift, zero per-seat tax.
              </h2>
            </div>
            <div className={`flex flex-wrap items-center gap-6 text-sm font-semibold tracking-tight ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" aria-hidden="true" /> Veloce Cloud
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" /> Northstar Ops
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rotate-45 bg-amber-400" aria-hidden="true" /> Kinetix Labs
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                quote:
                  'We cut our monthly enrichment spend by 74% after switching to InfinityLeads BYO-key waterfalls and local caching.',
                author: 'Maya Lin',
                role: 'Head of Growth, Veloce Cloud',
              },
              {
                quote:
                  'Personal Mode keeps my freelance pipeline calm, while the AI fit verdicts save hours of manual LinkedIn research.',
                author: 'Daniel Brooks',
                role: 'Independent GTM Consultant',
              },
              {
                quote:
                  'Having discovery, enrichment, approval-gated sequences, and CRM in one tab replaced four separate subscriptions.',
                author: 'Priya Nair',
                role: 'RevOps Lead, Northstar Ops',
              },
            ].map((t) => (
              <div
                key={t.author}
                className={`rounded-xl border p-5 ${
                  isLight ? 'border-slate-200 bg-slate-50/70' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
                  “{t.quote}”
                </p>
                <p className="mt-4 text-xs font-semibold">{t.author}</p>
                <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-10 max-w-2xl">
          <p className={`text-xs font-semibold uppercase tracking-widest ${isLight ? 'text-violet-700' : 'text-violet-300'}`}>
            Transparent Pricing
          </p>
          <h2 className="fluid-h2 mt-2 font-semibold tracking-tight">
            Start free. Scale with your own keys.
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div
            className={`rounded-2xl border p-7 ${
              isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-zinc-950'
            }`}
          >
            <h3 className="text-lg font-semibold">Free Starter</h3>
            <p className="mt-2 text-3xl font-semibold">
              $0 <span className={`text-sm font-normal ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>/ month</span>
            </p>
            <p className={`mt-2 text-sm ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
              Ideal for solo founders and freelancers testing AI lead discovery.
            </p>
            <ul className={`mt-5 space-y-2.5 text-sm ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Personal / Solo CRM workspace</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Native AI Web Extractor &amp; local cache</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Real-time Supabase cloud sync</li>
            </ul>
            <button
              type="button"
              onClick={() => launchMode('personal')}
              className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border text-sm font-medium transition-colors cursor-pointer ${
                isLight
                  ? 'border-slate-300 bg-slate-900 text-white hover:bg-slate-800'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              Get Started Free <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div
            className={`rounded-2xl border p-7 ${
              isLight
                ? 'border-violet-300 bg-violet-50/40'
                : 'border-violet-500/40 bg-gradient-to-br from-violet-950/50 to-zinc-950'
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Pro Scale</h3>
              <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Popular
              </span>
            </div>
            <p className="mt-2 text-3xl font-semibold">
              $29 <span className={`text-sm font-normal ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>/ month</span>
            </p>
            <p className={`mt-2 text-sm ${isLight ? 'text-slate-600' : 'text-zinc-300'}`}>
              For B2B teams running multi-provider waterfalls and automated outreach.
            </p>
            <ul className={`mt-5 space-y-2.5 text-sm ${isLight ? 'text-slate-700' : 'text-zinc-300'}`}>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> 20+ BYO-key waterfall providers at cost</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Approval-gated sequences &amp; Unified Inbox</li>
              <li className="flex items-center gap-2"><Check className="h-4 w-4 text-emerald-500" /> Trigger → Condition → Action automations</li>
            </ul>
            <button
              type="button"
              onClick={() => launchMode('b2b')}
              className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-violet-600 text-sm font-medium text-white hover:bg-violet-500 transition-colors cursor-pointer"
            >
              Launch Pro Scale <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Clean SaaS Footer */}
      <footer
        className={`border-t ${
          isLight ? 'border-slate-200 bg-white' : 'border-white/10 bg-[#050507]'
        }`}
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Logo3D size="sm" interactive={false} />
            <div>
              <p className="text-sm font-semibold">InfinityLeads</p>
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-zinc-400'}`}>
                Unified Lead &amp; Relationship Intelligence OS
              </p>
            </div>
          </div>

          <div
            className={`flex flex-wrap items-center gap-6 text-xs ${
              isLight ? 'text-slate-600' : 'text-zinc-300'
            }`}
          >
            {[
              { label: 'Dashboard', path: '/dashboard' },
              { label: 'Discovery', path: '/discovery' },
              { label: 'Prospects', path: '/prospects' },
              { label: 'Pipeline', path: '/pipeline' },
              { label: 'BYO Keys', path: '/integrations' },
            ].map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(user ? item.path : '/auth')}
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                title={user ? `Go to ${item.label}` : `Sign in to access ${item.label}`}
              >
                {!user && <Lock className="h-3 w-3 opacity-70" aria-hidden="true" />}
                {item.label}
              </button>
            ))}
          </div>

          <p className={`text-xs ${isLight ? 'text-slate-400' : 'text-zinc-500'}`}>
              © 2026 InfinityLeads. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
};
