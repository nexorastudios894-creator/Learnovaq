import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  ShieldCheck,
  Users,
  WifiOff,
} from 'lucide-react';
import { LearnovaqLogo } from '../common/LearnovaqLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { Modal } from '../common/Modal';
import { GENERATED_ASSETS } from '../../data/seedData';
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { SubscriptionTier } from '../../types/learnovaq';
import { formatNgn } from '../../utils/helpers';

interface PublicSiteProps {
  store: LearnovaqStore;
}

const DEMO_ACCOUNTS = [
  { role: 'School Admin', name: 'Dr. Adebayo Ogunleye', email: 'principal@crownbridge.edu.ng', detail: 'Crownbridge Academy, Lagos' },
  { role: 'Teacher', name: 'Mrs. Chidinma Okafor', email: 'chidinma.okafor@crownbridge.edu.ng', detail: 'Mathematics & Physics · SS 2A' },
  { role: 'Student', name: 'Tomiwa Adesina', email: 'tomiwa.adesina@crownbridge.edu.ng', detail: 'SS 2A · Offline Study & CBT' },
  { role: 'Parent', name: 'Mr. Babatunde Adesina', email: 'babatunde.adesina@example.ng', detail: '2 linked children' },
  { role: 'Super Admin', name: 'Olumide Adeyemi', email: 'superadmin@learnovaq.edu.ng', detail: 'Platform oversight' },
];

export const PublicSite: React.FC<PublicSiteProps> = ({ store }) => {
  const [authModal, setAuthModal] = useState<'login' | 'register' | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [regForm, setRegForm] = useState({
    schoolName: '',
    motto: '',
    state: 'Lagos',
    address: '',
    phone: '',
    adminName: '',
    adminEmail: '',
    password: '',
    tier: 'standard' as SubscriptionTier,
  });
  const [regError, setRegError] = useState('');

  const [contactForm, setContactForm] = useState({
    schoolName: '',
    contactName: '',
    email: '',
    subject: 'School Onboarding Inquiry',
    message: '',
  });
  const [contactSent, setContactSent] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const res = store.login(loginEmail, loginPassword);
    if (!res.ok) setLoginError(res.error || 'Unable to sign in.');
  };

  const handleQuickDemoFill = (email: string) => {
    setLoginEmail(email);
    setLoginPassword('demo1234');
    setLoginError('');
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    if (regForm.password.length < 6) {
      setRegError('Password must be at least 6 characters.');
      return;
    }
    const res = store.registerSchool(regForm);
    if (!res.ok) setRegError(res.error || 'Unable to register school.');
  };

  const handleContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.email || !contactForm.message) return;
    store.submitSupportTicket({
      schoolName: contactForm.schoolName || 'Prospective School',
      contactName: contactForm.contactName || 'School Inquiry',
      email: contactForm.email,
      subject: contactForm.subject,
      message: contactForm.message,
    });
    setContactSent(true);
    setContactForm({ schoolName: '', contactName: '', email: '', subject: 'School Onboarding Inquiry', message: '' });
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0" aria-label="LEARNOVAQ home">
            <LearnovaqLogo variant="light" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Primary navigation">
            <a href="#features" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">Features</a>
            <a href="#for-schools" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">For Schools</a>
            <a href="#about" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">About</a>
            <a href="#contact" className="hover:text-[#0B1F3A] transition-colors whitespace-nowrap shrink-0">Contact</a>
          </nav>

          <button
            type="button"
            onClick={() => setAuthModal('login')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <section id="top" className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.06em] text-[#9A7819]">
              Built for Nigerian Primary &amp; Secondary Schools
            </p>
            <h1 className="font-display mt-3 text-[clamp(2.25rem,4vw,3.6rem)] leading-[1.08] font-extrabold text-[#0B1F3A] tracking-tight [text-wrap:balance]">
              Smarter Schools. Better Learning.
            </h1>
            <p className="mt-5 text-[15px] sm:text-base leading-relaxed text-slate-600 max-w-[54ch]">
              LEARNOVAQ unifies school administration, digital classrooms, automated CBT examinations, WAEC-style report cards, parent communication, and offline study packs inside one isolated academic ecosystem.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setAuthModal('register')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E] transition-colors whitespace-nowrap"
              >
                Register Your School
                <ArrowRight className="w-4 h-4 text-[#D8B44B]" />
              </button>
              <button
                type="button"
                onClick={() => setAuthModal('login')}
                className="px-5 py-3 text-sm font-semibold text-[#0B1F3A] border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                Explore Demo Portals
              </button>
              <PWAInstallButton />
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
              <span>5 Role-Based Portals</span>
              <span aria-hidden="true">·</span>
              <span>Offline Study Caching</span>
              <span aria-hidden="true">·</span>
              <span>School-Level Data Isolation</span>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-lg overflow-hidden bg-[#0B1F3A] min-h-[300px] lg:min-h-[430px]">
            <img
              src={GENERATED_ASSETS.heroCampus}
              alt="Modern Nigerian secondary school campus courtyard in warm golden hour sunlight"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#061326]/75 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-xs font-medium text-[#D8B44B]">Crownbridge Academy · Sample Deployment</p>
              <p className="text-sm font-semibold mt-0.5">Unified academic records, CBT testing, and offline revision in one workspace.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Proof Strip */}
      <section className="bg-[#0B1F3A] text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#D8B44B] tabular-nums">100%</p>
            <p className="text-xs text-slate-300 mt-1">Auto-assigned class subjects per term</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">40 / 60</p>
            <p className="text-xs text-slate-300 mt-1">Configurable CA &amp; Exam weighting</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-white tabular-nums">A1 – F9</p>
            <p className="text-xs text-slate-300 mt-1">Custom WAEC-ready grading scales</p>
          </div>
          <div>
            <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#D8B44B] tabular-nums">PWA</p>
            <p className="text-xs text-slate-300 mt-1">Offline notes &amp; progress sync queue</p>
          </div>
        </div>
      </section>

      {/* Asymmetric Capabilities Showcase */}
      <section id="features" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-24 space-y-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#9A7819]">Platform Capabilities</p>
          <h2 className="font-display mt-2 text-2xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight [text-wrap:balance]">
            Everything a modern school runs on, connected end to end.
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="h-64 sm:h-72 bg-[#122B4E] overflow-hidden">
              <img
                src={GENERATED_ASSETS.classroom}
                alt="Nigerian secondary school teacher guiding students using both textbooks and tablets"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0B1F3A]">01. Digital Classroom &amp; Auto-Assigned Subjects</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Organize PDF notes, presentations, Word documents, videos, and revision sheets by session, term, class, subject, topic, and lesson. The moment an administrator assigns subjects to a class, every student automatically sees the exact curriculum.
                </p>
              </div>
              <p className="mt-5 text-xs text-slate-500">Lesson completion tracking · Teacher-verified uploads · Sequential study flow</p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="h-64 sm:h-72 bg-[#0B1F3A] overflow-hidden">
              <img
                src={GENERATED_ASSETS.library}
                alt="Focused Nigerian student studying in a calm library with open notebook and tablet"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0B1F3A]">02. Offline Study &amp; Smart Sync</h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Students download approved notes and revision packs for data-free studying. Lesson completions and reading schedules save locally and synchronize cleanly once connectivity returns.
                </p>
              </div>
              <p className="mt-5 text-xs text-slate-500">Clear offline vs. online boundaries · Sync queue recovery</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <ClipboardCheck className="w-5 h-5 text-[#9A7819]" />
            <h3 className="font-display mt-4 text-lg font-bold text-[#0B1F3A]">03. Automated CBT Exams</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Countdown timers, question navigation, auto-saved answers, tab-switch integrity warnings, instant objective grading, and teacher theory marking queues.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <FileBarChart2 className="w-5 h-5 text-[#9A7819]" />
            <h3 className="font-display mt-4 text-lg font-bold text-[#0B1F3A]">04. Principal-Approved Reports</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Combines CA1, CA2, Exams, custom grading scales, attendance summaries, and teacher remarks into printable PDF report cards locked until approved.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <Users className="w-5 h-5 text-[#9A7819]" />
            <h3 className="font-display mt-4 text-lg font-bold text-[#0B1F3A]">05. Parent &amp; Attendance Loop</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Daily attendance alerts, targeted announcements, homework visibility, result publication notifications, and direct parent-teacher messaging.
            </p>
          </div>
        </div>
      </section>

      {/* For Schools / Plans */}
      <section id="for-schools" className="bg-white border-y border-slate-200 py-16 lg:py-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#9A7819]">For Schools</p>
            <h2 className="font-display mt-2 text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
              Structured plans built for Nigerian academic operations.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {store.db.plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-lg border p-6 flex flex-col justify-between ${
                  plan.tier === 'standard' ? 'border-[#0B1F3A] bg-[#F6F8FB]' : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{plan.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{plan.targetAudience}</p>
                  <p className="mt-5 font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                    {formatNgn(plan.monthlyPriceNgn)}
                    <span className="text-xs font-sans font-normal text-slate-500"> / month</span>
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0B1F3A] shrink-0" />Up to {plan.maxStudents.toLocaleString()} students</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0B1F3A] shrink-0" />Up to {plan.maxTeachers} teachers</li>
                    <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#0B1F3A] shrink-0" />CBT exams &amp; automated reports</li>
                    <li className="flex items-center gap-2">
                      {plan.offlineLearning ? (
                        <CheckCircle2 className="w-4 h-4 text-[#9A7819] shrink-0" />
                      ) : (
                        <WifiOff className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      {plan.offlineLearning ? 'Offline study packs & sync' : 'Online classroom only'}
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRegForm((f) => ({ ...f, tier: plan.tier }));
                    setAuthModal('register');
                  }}
                  className={`mt-8 w-full py-2.5 text-sm font-semibold rounded-md transition-colors ${
                    plan.tier === 'standard'
                      ? 'bg-[#0B1F3A] text-white hover:bg-[#122B4E]'
                      : 'border border-slate-300 text-[#0B1F3A] hover:bg-slate-50'
                  }`}
                >
                  Choose {plan.name}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About & NDPA Compliance */}
      <section id="about" className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold text-[#9A7819]">About LEARNOVAQ</p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
            Built for strict multi-school isolation and everyday classroom reliability.
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every registered school operates inside its own isolated data partition. Principals control academic sessions, teacher assignments, approval workflows, and parent links. Teachers only view classes and subjects assigned to them, and parents only see children linked to their guardian account.
          </p>
          <div className="pt-2 flex items-center gap-2 text-xs text-slate-700 font-medium">
            <ShieldCheck className="w-4 h-4 text-[#0B1F3A]" />
            Designed around Nigeria Data Protection Act (NDPA) isolation and audit logging principles.
          </div>
          <div className="pt-2 flex items-center gap-2 text-xs text-slate-700 font-medium">
            <BookOpen className="w-4 h-4 text-[#0B1F3A]" />
            Local persistence active: demonstration data is clearly tagged and stored in your browser for safe offline testing.
          </div>
        </div>

        <div id="contact" className="lg:col-span-6 bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <h3 className="font-display text-lg font-bold text-[#0B1F3A]">Contact LEARNOVAQ</h3>
          <p className="text-xs text-slate-500 mt-1">Request onboarding guidance or ask about multi-campus plans.</p>
          {contactSent ? (
            <div className="mt-6 p-4 rounded-md bg-emerald-50 border border-emerald-200 text-sm text-emerald-900">
              Your inquiry has been submitted to the LEARNOVAQ Super Admin support queue. We will respond promptly.
            </div>
          ) : (
            <form onSubmit={handleContact} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    required
                    value={contactForm.contactName}
                    onChange={(e) => setContactForm((f) => ({ ...f, contactName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    placeholder="Mrs. Adeola Martins"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">School Name</label>
                  <input
                    required
                    value={contactForm.schoolName}
                    onChange={(e) => setContactForm((f) => ({ ...f, schoolName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    placeholder="Royal Heritage College"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
                <input
                  required
                  type="email"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  placeholder="principal@school.edu.ng"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
                <textarea
                  required
                  rows={3}
                  value={contactForm.message}
                  onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  placeholder="Tell us about your student population and target term launch."
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E] transition-colors"
              >
                Send Inquiry
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <LearnovaqLogo variant="light" />
            <p className="text-xs text-slate-500 mt-1.5">Smarter Schools. Better Learning. · © 2026 LEARNOVAQ</p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600">
            <a href="#features" className="hover:text-[#0B1F3A]">Features</a>
            <a href="#for-schools" className="hover:text-[#0B1F3A]">For Schools</a>
            <button type="button" onClick={() => setAuthModal('login')} className="hover:text-[#0B1F3A]">Sign In</button>
            <button type="button" onClick={() => setAuthModal('register')} className="hover:text-[#0B1F3A]">Register School</button>
          </div>
        </div>
      </footer>

      {/* Login Modal */}
      <Modal
        open={authModal === 'login'}
        onClose={() => setAuthModal(null)}
        title="Sign in to LEARNOVAQ"
        subtitle="Access your isolated school workspace using your registered account."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleLogin} className="space-y-4">
          {loginError && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md">
              {loginError}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              placeholder="name@school.edu.ng"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
            />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setAuthModal('register')}
              className="text-xs font-medium text-[#0B1F3A] underline"
            >
              Register a new school
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
            >
              Sign In
            </button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold text-slate-700">Demonstration Accounts (click to autofill · password: <span className="font-mono">demo1234</span>)</p>
          <div className="mt-3 divide-y divide-slate-200 border border-slate-200 rounded-md overflow-hidden">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleQuickDemoFill(acc.email)}
                className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0B1F3A]">{acc.role} · {acc.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{acc.detail} — {acc.email}</p>
                </div>
                <span className="text-xs font-medium text-[#9A7819] shrink-0 ml-3">Use</span>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* School Registration Modal */}
      <Modal
        open={authModal === 'register'}
        onClose={() => setAuthModal(null)}
        title="Register Your School"
        subtitle="Creates a fresh, isolated school workspace with Principal Administrator access."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleRegister} className="space-y-4">
          {regError && (
            <div className="p-3 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md">
              {regError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">School Name</label>
              <input
                required
                value={regForm.schoolName}
                onChange={(e) => setRegForm((f) => ({ ...f, schoolName: e.target.value }))}
                placeholder="St. Margaret Scholars Academy"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">State</label>
              <input
                required
                value={regForm.state}
                onChange={(e) => setRegForm((f) => ({ ...f, state: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subscription Plan</label>
              <select
                value={regForm.tier}
                onChange={(e) => setRegForm((f) => ({ ...f, tier: e.target.value as SubscriptionTier }))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
              >
                <option value="starter">Starter ({formatNgn(45000)}/mo)</option>
                <option value="standard">Standard ({formatNgn(95000)}/mo)</option>
                <option value="premium">Premium ({formatNgn(175000)}/mo)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
              <input
                required
                value={regForm.address}
                onChange={(e) => setRegForm((f) => ({ ...f, address: e.target.value }))}
                placeholder="12 Victoria Island Close"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">School Motto</label>
              <input
                value={regForm.motto}
                onChange={(e) => setRegForm((f) => ({ ...f, motto: e.target.value }))}
                placeholder="Discipline & Excellence"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">School Phone</label>
              <input
                required
                value={regForm.phone}
                onChange={(e) => setRegForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+234 803 000 0000"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Principal / Admin Name</label>
              <input
                required
                value={regForm.adminName}
                onChange={(e) => setRegForm((f) => ({ ...f, adminName: e.target.value }))}
                placeholder="Dr. Folake Adeyinka"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Admin Email</label>
              <input
                required
                type="email"
                value={regForm.adminEmail}
                onChange={(e) => setRegForm((f) => ({ ...f, adminEmail: e.target.value }))}
                placeholder="principal@stmargaret.edu.ng"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Admin Password</label>
              <input
                required
                type="password"
                value={regForm.password}
                onChange={(e) => setRegForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="At least 6 characters"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <button type="button" onClick={() => setAuthModal('login')} className="text-xs font-medium text-[#0B1F3A] underline">
              Already have an account? Sign in
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
            >
              Create School Workspace
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
