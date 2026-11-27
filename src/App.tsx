/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Cloud,
  FileBarChart2,
  HandCoins,
  LayoutDashboard,
  Lock,
  Menu,
  Moon,
  PieChart as PieChartIcon,
  Plus,
  Shield,
  Sun,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MoneyDataProvider, useMoneyData } from './context/MoneyDataContext';
import { QuickEntryModal } from './components/QuickEntryModal';
import { AppLockScreen } from './components/AppLockScreen';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { DashboardView } from './components/views/DashboardView';
import { TransactionsView } from './components/views/TransactionsView';
import { UdhaarView } from './components/views/UdhaarView';
import { BudgetsView } from './components/views/BudgetsView';
import { GoalsView } from './components/views/GoalsView';
import { ReportsView } from './components/views/ReportsView';
import { SecurityView } from './components/views/SecurityView';
import { BlueprintView } from './components/views/BlueprintView';
import { NavTab, Transaction, TransactionType } from './types/finance';

interface NavItem {
  id: NavTab;
  label: string;
  hinglishLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', hinglishLabel: 'Kharcha & Income', icon: ArrowLeftRight },
  { id: 'udhaar', label: 'Lending & Borrowing', hinglishLabel: 'Udhaar Tracker', icon: HandCoins },
  { id: 'budgets', label: 'Budgets & Alerts', icon: PieChartIcon },
  { id: 'goals', label: 'Savings Goals', icon: Target },
  { id: 'reports', label: 'Reports & Export', icon: FileBarChart2 },
  { id: 'security', label: 'Security & Backup', icon: Shield },
  { id: 'blueprint', label: 'App Blueprint', icon: BookOpen },
];

const MOBILE_PRIMARY_TABS: NavTab[] = ['dashboard', 'transactions', 'udhaar', 'budgets', 'goals'];

function MoneyDataWorkspace() {
  const {
    user,
    isCloudSynced,
    profile,
    activeBudgetAlerts,
    isLocked,
    lockApp,
    updatePreferences,
    signInWithGoogle,
    toasts,
    dismissToast,
  } = useMoneyData();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [entryModalType, setEntryModalType] = useState<TransactionType>('expense');
  const [entryModalDate, setEntryModalDate] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const isHinglish = profile.language === 'hinglish';
  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];
  const currentTitle =
    isHinglish && currentNavItem.hinglishLabel ? currentNavItem.hinglishLabel : currentNavItem.label;

  const openQuickEntry = (
    type: TransactionType = 'expense',
    editing?: Transaction,
    initialDate?: string | null
  ) => {
    setEntryModalType(type);
    setEditingTx(editing || null);
    setEntryModalDate(initialDate || null);
    setEntryModalOpen(true);
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const toggleTheme = () => {
    updatePreferences({ theme: profile.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {/* Brand Wordmark */}
        <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Money Data
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            const label = isHinglish && item.hinglishLabel ? item.hinglishLabel : item.label;
            const showAlertCount = item.id === 'budgets' && activeBudgetAlerts.length > 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {showAlertCount && (
                  <span
                    className={`font-mono text-[11px] font-semibold tabular-nums ${
                      active ? 'text-amber-300 dark:text-amber-700' : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {activeBudgetAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Install PWA + Account Sync + Theme / Lock Utilities */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
          <PWAInstallButton compact />
          {isCloudSynced ? (
            <button
              type="button"
              onClick={() => handleSelectTab('security')}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                  {user?.displayName || 'Cloud Sync Active'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user?.email}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Enable Cloud Backup
            </button>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {profile.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  Dark Mode
                </>
              )}
            </button>
            {profile.pinHash && (
              <button
                type="button"
                onClick={lockApp}
                aria-label="Lock Money Data"
                title="Lock Money Data"
                className="w-9 h-8.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-full">
            <div className="h-14 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-emerald-600 text-white flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Money Data
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const label = isHinglish && item.hinglishLabel ? item.hinglishLabel : item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <PWAInstallButton compact />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                >
                  {profile.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {profile.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                </button>
                {profile.pinHash && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      lockApp();
                    }}
                    className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  >
                    Lock
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                Money Data
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">/</span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openQuickEntry('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Quick Entry
          </button>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView onOpenQuickEntry={openQuickEntry} onNavigate={handleSelectTab} />
          )}
          {activeTab === 'transactions' && (
            <TransactionsView onOpenQuickEntry={openQuickEntry} />
          )}
          {activeTab === 'udhaar' && <UdhaarView />}
          {activeTab === 'budgets' && <BudgetsView />}
          {activeTab === 'goals' && <GoalsView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'security' && <SecurityView />}
          {activeTab === 'blueprint' && <BlueprintView />}
        </main>
      </div>

      {/* Compact Mobile Bottom Thumb Navigation (<= 56px height to respect 15% sticky budget) */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeTab === tabId;
          const shortLabel =
            tabId === 'dashboard'
              ? 'Home'
              : tabId === 'transactions'
                ? 'Ledger'
                : tabId === 'udhaar'
                  ? 'Udhaar'
                  : tabId === 'budgets'
                    ? 'Budgets'
                    : 'Goals';
          return (
            <button
              key={tabId}
              type="button"
              onClick={() => handleSelectTab(tabId)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Quick Entry Modal */}
      <QuickEntryModal
        isOpen={entryModalOpen}
        onClose={() => {
          setEntryModalOpen(false);
          setEditingTx(null);
          setEntryModalDate(null);
        }}
        initialType={entryModalType}
        initialDate={entryModalDate}
        editingTransaction={editingTx}
      />

      {/* PIN / Biometric Lock Screen Overlay */}
      {isLocked && <AppLockScreen />}

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />

      {/* Non-Intrusive Toast Notifications */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-16 lg:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-lg border shadow-lg flex items-center justify-between gap-3 text-xs font-medium ${
                t.tone === 'error'
                  ? 'bg-rose-950 text-rose-100 border-rose-800'
                  : t.tone === 'warning'
                    ? 'bg-amber-950 text-amber-100 border-amber-800'
                    : t.tone === 'success'
                      ? 'bg-emerald-950 text-emerald-100 border-emerald-800'
                      : 'bg-slate-900 text-slate-100 border-slate-700'
              }`}
            >
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MoneyDataProvider>
        <MoneyDataWorkspace />
      </MoneyDataProvider>
    </ErrorBoundary>
  );
}
