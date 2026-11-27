import React, { useState } from 'react';
import { Database, Layers, Route } from 'lucide-react';

type SpecTab = 'flow' | 'schema' | 'stack';

const USER_FLOW_STEPS = [
  {
    step: '01',
    screen: 'Onboarding & App Lock Gate',
    entry: 'Launch Money Data (instant local workspace or Google Sign-In)',
    actions: 'Optional 4-digit SHA-256 PIN or WebAuthn biometric verification when locked',
    outcome: 'Private, zero-friction entry with automatic cloud sync across devices',
  },
  {
    step: '02',
    screen: 'Smart Dashboard',
    entry: 'Default home screen',
    actions: 'Inspect Total Balance, Monthly Income, Kharcha, Remaining Budget, 6-month Bar Graph & Category Pie Chart',
    outcome: 'Instant financial clarity plus 80%/100% budget alert banners and 1-tap logging triggers',
  },
  {
    step: '03',
    screen: 'Quick Expense & Income Entry Modal',
    entry: '1-tap "+ Quick Entry", "Log Kharcha", or "Log Income" button from any screen',
    actions: 'Toggle Expense/Income, tap +₹100/+₹500/+₹1,000 presets, choose custom category, payment method, timestamp, and note',
    outcome: 'Entry logged in <5 seconds; real-time budget threshold check triggers instant alert if >=80% or >=100%',
  },
  {
    step: '04',
    screen: 'Transactions Ledger',
    entry: 'Sidebar -> Transactions',
    actions: 'Filter by Daily/Weekly/Monthly/Custom Dates, Expense/Income, Category, or live text search; edit or delete rows',
    outcome: 'Auditable tabular ledger with real-time filtered net cash-flow totals',
  },
  {
    step: '05',
    screen: 'Udhaar (Lending & Borrowing) Tracker',
    entry: 'Sidebar -> Udhaar',
    actions: 'Log money lent/borrowed with due date & reminder flag; copy reminder text; record partial or full settlement',
    outcome: 'Clear You Will Get / You Will Pay summary with optional 1-tap sync into main transactions ledger',
  },
  {
    step: '06',
    screen: 'Budget Planner & Alerts',
    entry: 'Sidebar -> Budgets',
    actions: 'Set overall monthly spending cap and per-category monthly limits with 80% warning & 100% exceeded toggles',
    outcome: 'Visual utilization bars and proactive overspending warnings before month-end',
  },
  {
    step: '07',
    screen: 'Savings Goals',
    entry: 'Sidebar -> Goals',
    actions: 'Create goals (Emergency Fund, New Phone, Vacation) with target date; add incremental savings contributions',
    outcome: 'Progress tracking toward milestones with automatic completion state lock when target is reached',
  },
  {
    step: '08',
    screen: 'Reports, Export & Security Settings',
    entry: 'Sidebar -> Reports / Security',
    actions: 'Export filtered statements to PDF or Excel-compatible CSV; switch currency (INR/USD/EUR/etc.), Dark/Light mode, or PIN lock',
    outcome: 'Portable tax/accounting reports and fully backed-up personal financial records',
  },
];

const SCHEMA_TABLES = [
  {
    name: 'users',
    firestorePath: '/users/{userId}',
    purpose: 'Owner-isolated user preferences, currency, theme, custom categories, and PIN hash',
    fields: [
      { col: 'uid', type: 'STRING (PK)', constraints: 'Immutable, matches auth.uid, <= 128 chars' },
      { col: 'currency', type: 'ENUM', constraints: 'INR | USD | EUR | GBP | AED | SGD | JPY (default INR)' },
      { col: 'theme', type: 'ENUM', constraints: 'light | dark' },
      { col: 'language', type: 'ENUM', constraints: 'en | hinglish' },
      { col: 'monthly_budget_cap', type: 'DECIMAL(12,2)', constraints: '>= 0' },
      { col: 'custom_categories', type: 'STRING[]', constraints: 'Max 20 items, <= 48 chars each' },
      { col: 'pin_hash', type: 'STRING (nullable)', constraints: 'SHA-256 hex digest (<= 128 chars)' },
      { col: 'biometric_enabled', type: 'BOOLEAN', constraints: 'Default false' },
      { col: 'created_at / updated_at', type: 'TIMESTAMP', constraints: 'Server-enforced request.time' },
    ],
  },
  {
    name: 'transactions',
    firestorePath: '/users/{userId}/transactions/{transactionId}',
    purpose: 'All daily kharcha (expenses) and income ledger records',
    fields: [
      { col: 'id', type: 'STRING (PK)', constraints: '^[a-zA-Z0-9_-]+$ (<= 128 chars)' },
      { col: 'user_id', type: 'STRING (FK -> users.uid)', constraints: 'Immutable owner UID' },
      { col: 'type', type: 'ENUM', constraints: 'income | expense' },
      { col: 'amount', type: 'DECIMAL(12,2)', constraints: '> 0 and <= 1,000,000,000' },
      { col: 'category', type: 'STRING(48)', constraints: 'Food, Travel, Salary, or custom category' },
      { col: 'payment_method', type: 'ENUM', constraints: 'UPI | Cash | Card | Bank Transfer | Wallet' },
      { col: 'note', type: 'STRING(240)', constraints: 'Optional transaction memo' },
      { col: 'date', type: 'ISO DATETIME', constraints: 'YYYY-MM-DDTHH:mm indexed for period filtering' },
    ],
  },
  {
    name: 'udhaar',
    firestorePath: '/users/{userId}/udhaar/{udhaarId}',
    purpose: 'Lending & borrowing records with partial repayments and due-date reminders',
    fields: [
      { col: 'id', type: 'STRING (PK)', constraints: '^[a-zA-Z0-9_-]+$' },
      { col: 'user_id', type: 'STRING (FK -> users.uid)', constraints: 'Immutable owner UID' },
      { col: 'person_name', type: 'STRING(80)', constraints: 'Contact name' },
      { col: 'phone', type: 'STRING(24)', constraints: 'Optional contact number' },
      { col: 'direction', type: 'ENUM', constraints: 'lent (receivable) | borrowed (payable)' },
      { col: 'amount / paid_amount', type: 'DECIMAL(12,2)', constraints: '0 <= paid_amount <= amount' },
      { col: 'due_date', type: 'DATE', constraints: 'YYYY-MM-DD reminder trigger date' },
      { col: 'reminder_enabled', type: 'BOOLEAN', constraints: 'Due-date alert opt-in' },
      { col: 'status', type: 'ENUM', constraints: 'pending | settled (settled is terminal/locked)' },
    ],
  },
  {
    name: 'budgets',
    firestorePath: '/users/{userId}/budgets/{budgetId}',
    purpose: 'Monthly spending caps per category and 80%/100% alert thresholds',
    fields: [
      { col: 'id', type: 'STRING (PK)', constraints: '^[a-zA-Z0-9_-]+$' },
      { col: 'user_id', type: 'STRING (FK -> users.uid)', constraints: 'Immutable owner UID' },
      { col: 'category', type: 'STRING(48)', constraints: 'Expense category name' },
      { col: 'monthly_limit', type: 'DECIMAL(12,2)', constraints: '> 0' },
      { col: 'month_key', type: 'CHAR(7)', constraints: 'Pattern ^\\d{4}-\\d{2}$ (e.g., 2026-11)' },
      { col: 'alert_at_80 / alert_at_100', type: 'BOOLEAN', constraints: 'Threshold notification toggles' },
    ],
  },
  {
    name: 'goals',
    firestorePath: '/users/{userId}/goals/{goalId}',
    purpose: 'Savings targets and cumulative contribution progress',
    fields: [
      { col: 'id', type: 'STRING (PK)', constraints: '^[a-zA-Z0-9_-]+$' },
      { col: 'user_id', type: 'STRING (FK -> users.uid)', constraints: 'Immutable owner UID' },
      { col: 'name', type: 'STRING(80)', constraints: 'Goal title (e.g., Emergency Fund)' },
      { col: 'target_amount / current_amount', type: 'DECIMAL(12,2)', constraints: 'target > 0, current >= 0' },
      { col: 'target_date', type: 'DATE', constraints: 'YYYY-MM-DD deadline' },
      { col: 'category', type: 'STRING(40)', constraints: 'Safety Net, Gadgets, Travel, etc.' },
      { col: 'status', type: 'ENUM', constraints: 'active | completed (completed is terminal/locked)' },
    ],
  },
];

const TECH_STACK = [
  {
    layer: 'Frontend Web & Responsive PWA',
    implemented: 'React 19 + TypeScript + Vite + Tailwind CSS v4 + Recharts + Lucide Icons',
    why: 'Sub-200ms interactions, tabular numeral precision, seamless Dark/Light theming, and mobile-responsive drawer + thumb-bar navigation.',
  },
  {
    layer: 'Cloud Sync & Authentication (Live in App)',
    implemented: 'Firebase Firestore (Real-time onSnapshot) + Firebase Google Auth + Hardened Rules',
    why: 'Offline-first persistence, instant multi-device sync, zero-trust per-user subcollection isolation, and strict schema validation at the database edge.',
  },
  {
    layer: 'Client-Side Reporting & Security',
    implemented: 'jsPDF + jspdf-autotable (PDF), UTF-8 BOM CSV (Excel), Web Crypto SHA-256 PIN + WebAuthn Biometrics',
    why: 'Instant PDF/Excel statements without exposing sensitive financial data to third-party servers, paired with hardware-backed passkey unlock.',
  },
  {
    layer: 'Native Mobile Expansion Path',
    implemented: 'Capacitor (wrap current React codebase) or React Native + Expo with Firebase SDK & LocalAuthentication',
    why: 'Reuses the exact same Firestore schema, security rules, and TypeScript business logic while adding native FaceID/Fingerprint & local push notifications for Udhaar reminders.',
  },
];

export function BlueprintView() {
  const [tab, setTab] = useState<SpecTab>('flow');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Product Blueprint & Architecture
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Complete screen-by-screen user flow, database schema, and tech stack specification
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('flow')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'flow'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            User Flow
          </button>
          <button
            type="button"
            onClick={() => setTab('schema')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'schema'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            Database Schema
          </button>
          <button
            type="button"
            onClick={() => setTab('stack')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'stack'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Tech Stack
          </button>
        </div>
      </div>

      {tab === 'flow' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {USER_FLOW_STEPS.map((item) => (
              <div key={item.step} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                <div className="lg:col-span-3">
                  <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                    {item.step}.
                  </span>{' '}
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.screen}
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Entry: {item.entry}
                  </p>
                </div>
                <div className="lg:col-span-5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Core User Actions
                  </p>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{item.actions}</p>
                </div>
                <div className="lg:col-span-4">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                    System Outcome
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{item.outcome}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'schema' && (
        <div className="space-y-5">
          {SCHEMA_TABLES.map((table) => (
            <div
              key={table.name}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {table.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{table.purpose}</p>
                </div>
                <code className="font-mono text-xs text-emerald-700 dark:text-emerald-400">
                  {table.firestorePath}
                </code>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50/70 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 px-5 font-medium">Field / Column</th>
                      <th className="py-2.5 px-4 font-medium">Type</th>
                      <th className="py-2.5 px-5 font-medium">Validation & Security Rules</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {table.fields.map((f) => (
                      <tr key={f.col}>
                        <td className="py-2.5 px-5 font-mono font-medium text-slate-900 dark:text-slate-100">
                          {f.col}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                          {f.type}
                        </td>
                        <td className="py-2.5 px-5 text-slate-600 dark:text-slate-400">
                          {f.constraints}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'stack' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {TECH_STACK.map((item) => (
            <div
              key={item.layer}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-2.5"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.layer}
              </h3>
              <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400">
                {item.implemented}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.why}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
