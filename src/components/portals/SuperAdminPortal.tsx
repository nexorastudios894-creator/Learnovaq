import React, { useMemo, useState } from 'react';
import {
  Building2,
  CreditCard,
  Download,
  HelpCircle,
  LayoutDashboard,
  LineChart as LineChartIcon,
  RotateCcw,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, NavItem } from '../common/DashboardShell';
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { SchoolStatus, SubscriptionTier } from '../../types/learnovaq';
import { downloadJsonFile, formatNgn, formatShortDate } from '../../utils/helpers';

export const SuperAdminPortal: React.FC<{ store: LearnovaqStore }> = ({ store }) => {
  const [tab, setTab] = useState('overview');
  const { currentUser, db } = store;

  const openTicketsCount = db.supportTickets.filter((t) => t.status === 'open').length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'schools', label: 'Schools', icon: Building2 },
    { id: 'subscriptions', label: 'Subscriptions', icon: CreditCard },
    { id: 'analytics', label: 'Analytics', icon: LineChartIcon },
    { id: 'support', label: 'Support', icon: HelpCircle, badge: openTicketsCount },
    { id: 'settings', label: 'System Settings', icon: Settings },
  ];

  const schoolMetrics = useMemo(() => {
    return db.schools.map((s) => ({
      id: s.id,
      name: s.name.split(' ')[0],
      fullName: s.name,
      students: db.users.filter((u) => u.schoolId === s.id && u.role === 'student').length,
      teachers: db.users.filter((u) => u.schoolId === s.id && u.role === 'teacher').length,
      status: s.status,
      tier: s.tier,
    }));
  }, [db.schools, db.users]);

  const totalStudents = db.users.filter((u) => u.role === 'student').length;
  const totalTeachers = db.users.filter((u) => u.role === 'teacher').length;
  const monthlyMrr = db.schools
    .filter((s) => s.status === 'active')
    .reduce((sum, s) => {
      const plan = db.plans.find((p) => p.tier === s.tier);
      return sum + (plan?.monthlyPriceNgn || 0);
    }, 0);

  if (!currentUser) return null;

  return (
    <DashboardShell
      user={currentUser}
      school={null}
      roleLabel="Platform Super Admin"
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onLogout={store.logout}
      isOnline={store.isOnline}
      simulatedOffline={store.simulatedOffline}
      onToggleSimulatedOffline={() => store.setSimulatedOffline((v) => !v)}
      pendingSyncCount={store.syncQueue.filter((q) => q.status === 'pending').length}
      onSyncNow={store.syncNow}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Registered Schools</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{db.schools.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">{db.schools.filter((s) => s.status === 'active').length} active</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Total Students</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{totalStudents}</p>
              <p className="text-[11px] text-slate-500 mt-1">Across all tenants</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Total Teachers</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{totalTeachers}</p>
              <p className="text-[11px] text-slate-500 mt-1">Active faculty accounts</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Active Monthly MRR</p>
              <p className="font-mono text-2xl font-bold text-[#9A7819] mt-1 tabular-nums">{formatNgn(monthlyMrr)}</p>
              <p className="text-[11px] text-slate-500 mt-1">Recurring school billing</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
              <h2 className="font-display text-sm font-bold text-[#0B1F3A]">Population by School Tenant</h2>
              <p className="text-xs text-slate-500 mt-0.5">Students and teachers isolated per workspace</p>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={schoolMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#475569' }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="students" name="Students" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="teachers" name="Teachers" fill="#C59B27" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
              <h2 className="font-display text-sm font-bold text-[#0B1F3A]">Recent Platform Audit Log</h2>
              <div className="mt-4 divide-y divide-slate-200">
                {db.auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2.5 text-xs">
                    <p className="font-medium text-slate-900">{log.details}</p>
                    <p className="text-slate-500 mt-0.5">
                      {log.actorName} · {log.action} · {formatShortDate(log.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'schools' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">Registered Schools</h2>
              <p className="text-xs text-slate-500">Manage tenant status, subscriptions, and workspace isolation</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-4 font-semibold">School</th>
                  <th className="py-3 px-4 font-semibold">Location</th>
                  <th className="py-3 px-4 font-semibold text-right">Students</th>
                  <th className="py-3 px-4 font-semibold">Plan</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {db.schools.map((sch) => {
                  const sCount = db.users.filter((u) => u.schoolId === sch.id && u.role === 'student').length;
                  return (
                    <tr key={sch.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0B1F3A]">{sch.name}</p>
                        <p className="text-slate-500">{sch.email}{sch.isDemo ? ' · Demo' : ''}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{sch.state}, {sch.country}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{sCount}</td>
                      <td className="py-3 px-4">
                        <select
                          value={sch.tier}
                          onChange={(e) => store.updateSchoolTier(sch.id, e.target.value as SubscriptionTier)}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="starter">Starter</option>
                          <option value="standard">Standard</option>
                          <option value="premium">Premium</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-medium">
                        <span className={sch.status === 'active' ? 'text-emerald-700' : sch.status === 'suspended' ? 'text-red-700' : 'text-amber-700'}>
                          {sch.status === 'active' ? 'Active' : sch.status === 'suspended' ? 'Suspended' : 'Trial'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          value={sch.status}
                          onChange={(e) => store.updateSchoolStatus(sch.id, e.target.value as SchoolStatus)}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                        >
                          <option value="active">Activate</option>
                          <option value="trial">Trial</option>
                          <option value="suspended">Suspend</option>
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'subscriptions' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {db.plans.map((p) => {
            const count = db.schools.filter((s) => s.tier === p.tier).length;
            return (
              <div key={p.id} className="bg-white border border-slate-200 rounded-lg p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{p.name}</h3>
                <p className="text-xs text-slate-500">{p.targetAudience}</p>
                <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">{formatNgn(p.monthlyPriceNgn)}/mo</p>
                <p className="text-xs text-slate-600">Annual: <span className="font-mono tabular-nums">{formatNgn(p.annualPriceNgn)}</span></p>
                <div className="pt-3 border-t border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <p>Schools on plan: <strong className="font-mono tabular-nums">{count}</strong></p>
                  <p>Student cap: <strong className="font-mono tabular-nums">{p.maxStudents.toLocaleString()}</strong></p>
                  <p>Teacher cap: <strong className="font-mono tabular-nums">{p.maxTeachers}</strong></p>
                  <p>Offline Learning: <strong>{p.offlineLearning ? 'Enabled' : 'Disabled'}</strong></p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Digital Classroom Materials</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{db.materials.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Published Examinations</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{db.examinations.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Published Report Cards</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
                {db.reportCards.filter((r) => r.status === 'published').length}
              </p>
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="font-display text-sm font-bold text-[#0B1F3A]">Tenant Comparison</h2>
            <div className="h-72 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={schoolMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="fullName" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="students" name="Students" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="teachers" name="Teachers" fill="#C59B27" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'support' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">Support &amp; Onboarding Requests</h2>
            <p className="text-xs text-slate-500">Inquiries submitted via the public contact form or schools</p>
          </div>
          {db.supportTickets.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No support requests at this time.</div>
          ) : (
            db.supportTickets.map((t) => (
              <div key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{t.subject}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {t.schoolName} · {t.contactName} ({t.email}) · {formatShortDate(t.createdAt)}
                  </p>
                  <p className="text-sm text-slate-700 mt-2">{t.message}</p>
                </div>
                <div className="shrink-0 flex items-center gap-3">
                  <span className={`text-xs font-semibold ${t.status === 'resolved' ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {t.status === 'resolved' ? 'Resolved' : 'Open'}
                  </span>
                  {t.status === 'open' && (
                    <button
                      type="button"
                      onClick={() => store.resolveSupportTicket(t.id)}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0B1F3A]" />
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">NDPA Compliance &amp; Backups</h2>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every tenant query is filtered by <span className="font-mono text-xs">schoolId</span> to prevent cross-school data exposure. Export a full JSON platform backup or reset demonstration records below.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => downloadJsonFile(`learnovaq-platform-backup-${new Date().toISOString().slice(0, 10)}.json`, db)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
              >
                <Download className="w-4 h-4" />
                Export Platform Backup (JSON)
              </button>
              <button
                type="button"
                onClick={store.resetDemoWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-md hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};
