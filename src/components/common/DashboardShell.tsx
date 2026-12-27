import React, { useState } from 'react';
import {
  LogOut,
  Menu,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { LearnovaqLogo } from './LearnovaqLogo';
import { PWAInstallButton } from './PWAInstallButton';
import { School, User } from '../../types/learnovaq';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface DashboardShellProps {
  user: User;
  school: School | null;
  roleLabel: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onLogout: () => void;
  isOnline: boolean;
  simulatedOffline: boolean;
  onToggleSimulatedOffline: () => void;
  pendingSyncCount: number;
  onSyncNow: () => void;
  children: React.ReactNode;
}

export const DashboardShell: React.FC<DashboardShellProps> = ({
  user,
  school,
  roleLabel,
  navItems,
  activeTab,
  onSelectTab,
  onLogout,
  isOnline,
  simulatedOffline,
  onToggleSimulatedOffline,
  pendingSyncCount,
  onSyncNow,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeTab);

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-slate-200">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <LearnovaqLogo variant="dark" />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-slate-300 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 py-3.5 border-b border-white/10">
        <p className="text-[11px] font-medium text-[#D8B44B] truncate">{roleLabel}</p>
        <p className="text-sm font-semibold text-white truncate mt-0.5">
          {school ? school.name : 'LEARNOVAQ Platform'}
        </p>
        {school?.isDemo && (
          <p className="text-[11px] text-slate-400 mt-0.5">Demonstration workspace</p>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5" aria-label="Portal navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#1D3E6B] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D8B44B]' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="text-xs font-mono tabular-nums text-[#D8B44B] shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full object-cover shrink-0 border border-white/20"
            />
          ) : (
            <div className="w-9 h-9 rounded-full bg-[#1D3E6B] text-[#D8B44B] font-display text-xs font-bold flex items-center justify-center shrink-0">
              {user.fullName
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0])
                .join('')}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-200 border border-white/15 rounded-md hover:bg-white/10 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F8FB] text-[#0F172A]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[264px] max-w-[82vw] h-full shadow-2xl">{SidebarContent}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-md"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate">{school ? school.name : 'LEARNOVAQ'}</span>
                <span aria-hidden="true">/</span>
                <span className="text-[#0B1F3A] font-medium truncate">{activeNav?.label || 'Overview'}</span>
              </div>
              <h1 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                {activeNav?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSimulatedOffline}
              title="Toggle offline learning simulation to test caching and sync queue"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                isOnline
                  ? 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-700" /> : <WifiOff className="w-3.5 h-3.5 text-amber-700" />}
              <span className="hidden sm:inline">{simulatedOffline ? 'Offline Test' : isOnline ? 'Online' : 'Offline'}</span>
            </button>

            {pendingSyncCount > 0 && (
              <button
                type="button"
                onClick={onSyncNow}
                disabled={!isOnline}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[#0B1F3A] text-white disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync ({pendingSyncCount})
              </button>
            )}

            <PWAInstallButton />
          </div>
        </header>

        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2 no-print">
            <span>
              <strong>Offline Mode Active.</strong> Downloaded lessons, cached reading schedules, and local completion progress remain available. Online exams, live score submission, and email alerts pause until reconnected.
            </span>
            {simulatedOffline && (
              <button
                type="button"
                onClick={onToggleSimulatedOffline}
                className="font-semibold underline whitespace-nowrap"
              >
                Reconnect
              </button>
            )}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
