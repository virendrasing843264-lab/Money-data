import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMoneyData } from '../../context/MoneyDataContext';
import {
  exportReportToPDF,
  exportTransactionsToCSV,
  formatCompactMoney,
  formatMoney,
  getCurrentMonthKey,
  getTodayDateString,
} from '../../lib/format';

type ReportPeriod = 'daily' | 'weekly' | 'monthly' | 'all' | 'custom';

export function ReportsView() {
  const { profile, transactions, budgetStatuses, udhaar, goals, pushToast } = useMoneyData();
  const [period, setPeriod] = useState<ReportPeriod>('monthly');
  const [customStart, setCustomStart] = useState(() => `${getCurrentMonthKey()}-01`);
  const [customEnd, setCustomEnd] = useState(() => getTodayDateString());

  const isDark = profile.theme === 'dark';

  const periodLabel = useMemo(() => {
    if (period === 'daily') return `Daily (${getTodayDateString()})`;
    if (period === 'weekly') return 'Last 7 Days';
    if (period === 'monthly') return `Monthly (${getCurrentMonthKey()})`;
    if (period === 'custom') return `${customStart} to ${customEnd}`;
    return 'All Time';
  }, [period, customStart, customEnd]);

  const filteredTransactions = useMemo(() => {
    const today = getTodayDateString();
    const currentMonth = getCurrentMonthKey();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    return transactions.filter((tx) => {
      const txDay = tx.date.slice(0, 10);
      if (period === 'daily') return txDay === today;
      if (period === 'weekly') return txDay >= weekAgoStr;
      if (period === 'monthly') return tx.date.startsWith(currentMonth);
      if (period === 'custom') {
        if (customStart && txDay < customStart) return false;
        if (customEnd && txDay > customEnd) return false;
        return true;
      }
      return true;
    });
  }, [transactions, period, customStart, customEnd]);

  const analytics = useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    const catMap = new Map<string, { amount: number; count: number }>();
    const methodMap = new Map<string, { amount: number; count: number }>();

    for (const tx of filteredTransactions) {
      if (tx.type === 'income') {
        totalIncome += tx.amount;
      } else {
        totalExpense += tx.amount;
        const c = catMap.get(tx.category) || { amount: 0, count: 0 };
        catMap.set(tx.category, { amount: c.amount + tx.amount, count: c.count + 1 });
      }
      const m = methodMap.get(tx.paymentMethod) || { amount: 0, count: 0 };
      methodMap.set(tx.paymentMethod, { amount: m.amount + tx.amount, count: m.count + 1 });
    }

    const categories = Array.from(catMap.entries())
      .map(([category, info]) => ({
        category,
        amount: info.amount,
        count: info.count,
        share: totalExpense > 0 ? Math.round((info.amount / totalExpense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const methods = Array.from(methodMap.entries())
      .map(([method, info]) => ({
        method,
        amount: info.amount,
        count: info.count,
      }))
      .sort((a, b) => b.amount - a.amount);

    const netSavings = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

    return { totalIncome, totalExpense, netSavings, savingsRate, categories, methods };
  }, [filteredTransactions]);

  const handleExportCSV = () => {
    exportTransactionsToCSV(filteredTransactions, profile.currency, periodLabel);
    pushToast(`Exported ${filteredTransactions.length} rows to Excel/CSV.`, 'success');
  };

  const handleExportPDF = () => {
    exportReportToPDF({
      transactions: filteredTransactions,
      budgetStatuses,
      udhaar,
      goals,
      currency: profile.currency,
      periodLabel,
      totalIncome: analytics.totalIncome,
      totalExpense: analytics.totalExpense,
      netSavings: analytics.netSavings,
    });
    pushToast('PDF financial statement downloaded.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Reports & Data Export
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Filter transactions by period and export statements in PDF or Excel/CSV format
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            Export Excel / CSV
          </button>
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={filteredTransactions.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Period Filter Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
          {(
            [
              ['daily', 'Daily'],
              ['weekly', 'Weekly'],
              ['monthly', 'Monthly'],
              ['all', 'All Time'],
              ['custom', 'Custom Dates'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                period === key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md text-slate-900 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Period Income
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{formatMoney(analytics.totalIncome, profile.currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Period Expenses
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatMoney(analytics.totalExpense, profile.currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Cash Flow
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {analytics.netSavings >= 0 ? '+' : ''}
            {formatMoney(analytics.netSavings, profile.currency)}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1.5">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Savings Rate · Entries
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {analytics.savingsRate}%{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ({filteredTransactions.length} tx)
            </span>
          </p>
        </div>
      </div>

      {/* Category Spending Chart + Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Category Bar Graph */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Expense Volume by Category
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{periodLabel}</p>
          </div>

          {analytics.categories.length === 0 ? (
            <p className="py-16 text-center text-xs text-slate-500 dark:text-slate-400">
              No expense entries in the selected date window.
            </p>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={analytics.categories.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={false}
                    stroke={isDark ? '#1e293b' : '#e2e8f0'}
                  />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => formatCompactMoney(Number(v), profile.currency)}
                    tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    width={84}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: isDark ? '#cbd5e1' : '#334155', fontSize: 12 }}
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
                    formatter={(val: unknown) => [
                      formatMoney(Number(val), profile.currency),
                      'Spent',
                    ]}
                  />
                  <Bar dataKey="amount" fill="#0f766e" radius={[0, 4, 4, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Breakdown Tables */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Category Breakdown
              </h3>
            </div>
            {analytics.categories.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">No data available.</p>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-5 font-medium">Category</th>
                    <th className="py-2.5 px-3 font-medium text-right">Share</th>
                    <th className="py-2.5 px-5 font-medium text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {analytics.categories.map((row) => (
                    <tr key={row.category}>
                      <td className="py-2.5 px-5 font-medium text-slate-900 dark:text-slate-100">
                        {row.category}{' '}
                        <span className="text-slate-400 font-normal">({row.count})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {row.share}%
                      </td>
                      <td className="py-2.5 px-5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatMoney(row.amount, profile.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Payment Methods Volume
              </h3>
              <Download className="w-4 h-4 text-slate-400" />
            </div>
            {analytics.methods.length === 0 ? (
              <p className="p-5 text-xs text-slate-500 dark:text-slate-400">No data available.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {analytics.methods.map((m) => (
                  <div
                    key={m.method}
                    className="px-5 py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {m.method} <span className="text-slate-400 font-normal">· {m.count} tx</span>
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatMoney(m.amount, profile.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
