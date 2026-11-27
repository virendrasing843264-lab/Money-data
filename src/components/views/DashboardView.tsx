import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Plus,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMoneyData } from '../../context/MoneyDataContext';
import { CATEGORY_COLORS, NavTab, Transaction, TransactionType } from '../../types/finance';
import {
  formatCompactMoney,
  formatDisplayDate,
  formatDisplayDateTime,
  formatMoney,
  formatMonthLabel,
  getCurrentMonthKey,
} from '../../lib/format';

interface DashboardViewProps {
  onOpenQuickEntry: (type: TransactionType, editing?: Transaction) => void;
  onNavigate: (tab: NavTab) => void;
}

function getLastSixMonths(currentKey: string): string[] {
  const [y, m] = currentKey.split('-').map(Number);
  const months: string[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - 1 - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}

export function DashboardView({ onOpenQuickEntry, onNavigate }: DashboardViewProps) {
  const {
    profile,
    transactions,
    udhaar,
    goals,
    activeBudgetAlerts,
    isLoadingData,
  } = useMoneyData();

  const currentMonthKey = getCurrentMonthKey();
  const isDark = profile.theme === 'dark';
  const isHinglish = profile.language === 'hinglish';

  const metrics = useMemo(() => {
    let totalIncomeAll = 0;
    let totalExpenseAll = 0;
    let monthlyIncome = 0;
    let monthlyExpense = 0;

    for (const tx of transactions) {
      if (tx.type === 'income') {
        totalIncomeAll += tx.amount;
        if (tx.date.startsWith(currentMonthKey)) monthlyIncome += tx.amount;
      } else {
        totalExpenseAll += tx.amount;
        if (tx.date.startsWith(currentMonthKey)) monthlyExpense += tx.amount;
      }
    }

    const totalBalance = totalIncomeAll - totalExpenseAll;
    const budgetCap = profile.monthlyBudgetCap || 50000;
    const remainingBudget = budgetCap - monthlyExpense;
    const budgetUsedPct = budgetCap > 0 ? (monthlyExpense / budgetCap) * 100 : 0;
    const savingsRate =
      monthlyIncome > 0 ? Math.round(((monthlyIncome - monthlyExpense) / monthlyIncome) * 100) : 0;

    return {
      totalBalance,
      monthlyIncome,
      monthlyExpense,
      budgetCap,
      remainingBudget,
      budgetUsedPct,
      savingsRate,
    };
  }, [transactions, currentMonthKey, profile.monthlyBudgetCap]);

  // 6-Month Bar Chart Data
  const monthlyTrendData = useMemo(() => {
    const keys = getLastSixMonths(currentMonthKey);
    return keys.map((key) => {
      const [y, m] = key.split('-').map(Number);
      const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
      let income = 0;
      let expense = 0;
      for (const tx of transactions) {
        if (tx.date.startsWith(key)) {
          if (tx.type === 'income') income += tx.amount;
          else expense += tx.amount;
        }
      }
      return { month: label, income, expense };
    });
  }, [transactions, currentMonthKey]);

  // Current Month Expense Breakdown Pie Chart Data
  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(currentMonthKey)) {
        map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
      }
    }
    const entries = Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name] || '#64748b',
      }))
      .sort((a, b) => b.value - a.value);

    const total = entries.reduce((sum, e) => sum + e.value, 0);
    return entries.map((e) => ({
      ...e,
      share: total > 0 ? Math.round((e.value / total) * 100) : 0,
    }));
  }, [transactions, currentMonthKey]);

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  const pendingUdhaar = useMemo(
    () => udhaar.filter((u) => u.status === 'pending').slice(0, 3),
    [udhaar]
  );

  const activeGoals = useMemo(
    () => goals.filter((g) => g.status === 'active').slice(0, 3),
    [goals]
  );

  if (isLoadingData) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
          <div className="lg:col-span-5 h-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Row with Quick 1-Tap Expense / Income Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Financial Overview
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formatMonthLabel(currentMonthKey)} · Currency {profile.currency}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenQuickEntry('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/70 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowUpRight className="w-4 h-4" />
            {isHinglish ? 'Log Kharcha' : 'Log Expense'}
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickEntry('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/70 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-950 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="w-4 h-4" />
            Log Income
          </button>
        </div>
      </div>

      {/* Active Budget Alerts (80% / 100%) */}
      {activeBudgetAlerts.length > 0 && (
        <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/70 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Budget Threshold Alert ({activeBudgetAlerts.length}{' '}
                {activeBudgetAlerts.length === 1 ? 'category' : 'categories'})
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {activeBudgetAlerts
                  .map(
                    (a) =>
                      `${a.budget.category} at ${Math.round(a.percentage)}% (${
                        a.level === 'exceeded' ? 'Exceeded limit' : 'Above 80%'
                      })`
                  )
                  .join(' · ')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budgets')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Review Budgets
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Balance
            </span>
            <Wallet className="w-4 h-4 text-slate-400 dark:text-slate-500" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(metrics.totalBalance, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Net cumulative cash across {transactions.length} entries
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly Income
            </span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{formatMoney(metrics.monthlyIncome, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Savings rate {metrics.savingsRate}% this month
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {isHinglish ? 'Monthly Expenses (Kharcha)' : 'Monthly Expenses'}
            </span>
            <ArrowUpRight className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <p className="font-mono text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatMoney(metrics.monthlyExpense, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {Math.round(metrics.budgetUsedPct)}% of monthly spending cap
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Remaining Budget
            </span>
            <TrendingUp
              className={`w-4 h-4 ${
                metrics.remainingBudget < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
          </div>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums ${
              metrics.remainingBudget < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatMoney(metrics.remainingBudget, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Cap {formatMoney(metrics.budgetCap, profile.currency)} ·{' '}
            {metrics.remainingBudget < 0 ? 'Over budget' : 'Available'}
          </p>
        </div>
      </div>

      {/* Visual Charts Row: Bar Graph + Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Bar Graph: 6-Month Income vs Expenses */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Income vs Expenses (6-Month Trend)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly cash inflow compared with total spending
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                Income
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-rose-500" />
                Expense
              </span>
            </div>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={monthlyTrendData}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? '#1e293b' : '#e2e8f0'}
                />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={56}
                  tickFormatter={(v) => formatCompactMoney(Number(v), profile.currency)}
                  tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(30,41,59,0.5)' : 'rgba(241,245,249,0.8)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#0f172a' : '#ffffff',
                    borderColor: isDark ? '#1e293b' : '#e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: isDark ? '#f1f5f9' : '#0f172a',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatMoney(Number(value), profile.currency),
                    name === 'income' ? 'Income' : 'Expense',
                  ]}
                />
                <Bar dataKey="income" fill="#16a34a" radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expense" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pie Chart: Monthly Spending by Category */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Expense Split by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatMonthLabel(currentMonthKey)} spending distribution
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No expenses logged this month yet.
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickEntry('expense')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log First Expense
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-4">
              <div className="w-44 h-44 shrink-0 relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                      stroke="none"
                    >
                      {categoryBreakdown.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#1e293b' : '#e2e8f0',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: isDark ? '#f1f5f9' : '#0f172a',
                      }}
                      formatter={(val: unknown) => formatMoney(Number(val), profile.currency)}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Total</span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCompactMoney(metrics.monthlyExpense, profile.currency)}
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2 max-h-52 overflow-y-auto pr-1">
                {categoryBreakdown.slice(0, 6).map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate text-slate-700 dark:text-slate-300 font-medium">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 font-mono tabular-nums">
                      <span className="text-slate-900 dark:text-slate-100 font-medium">
                        {formatMoney(item.value, profile.currency)}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500 w-8 text-right">
                        {item.share}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Split: Recent Transactions + Pending Udhaar / Savings Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Ledger */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Transactions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              View ledger
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Your transaction ledger is empty.
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickEntry('expense')}
                className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
              >
                Add First Entry
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentTransactions.map((tx) => (
                <button
                  key={tx.id}
                  type="button"
                  onClick={() => onOpenQuickEntry(tx.type, tx)}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {tx.note || tx.category}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {tx.category} · {tx.paymentMethod} · {formatDisplayDateTime(tx.date)}
                    </p>
                  </div>
                  <span
                    className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMoney(tx.amount, profile.currency)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Pending Udhaar & Top Savings Goals */}
        <div className="lg:col-span-5 space-y-6">
          {/* Pending Udhaar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isHinglish ? 'Pending Udhaar Reminders' : 'Pending Lending & Borrowing'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('udhaar')}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            {pendingUdhaar.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                All lending & borrowing accounts are settled.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {pendingUdhaar.map((item) => {
                  const balance = Math.max(0, item.amount - item.paidAmount);
                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.personName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.direction === 'lent' ? 'To receive' : 'To pay'} · Due{' '}
                          {formatDisplayDate(item.dueDate)}
                        </p>
                      </div>
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                          item.direction === 'lent'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.direction === 'lent' ? '+' : '-'}
                        {formatMoney(balance, profile.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Savings Goals Progress */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Active Savings Goals
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                All goals
              </button>
            </div>
            {activeGoals.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">
                Create a goal to start tracking your savings milestones.
              </p>
            ) : (
              <div className="p-5 space-y-4">
                {activeGoals.map((goal) => {
                  const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
                  return (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {goal.name}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                          {formatMoney(goal.currentAmount, profile.currency)} /{' '}
                          {formatMoney(goal.targetAmount, profile.currency)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
