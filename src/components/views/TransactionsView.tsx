import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMoneyData } from '../../context/MoneyDataContext';
import { Transaction, TransactionType } from '../../types/finance';
import {
  formatDisplayDate,
  formatDisplayDateTime,
  formatMoney,
  getCurrentMonthKey,
  getTodayDateString,
} from '../../lib/format';
import { TransactionsCalendar } from '../TransactionsCalendar';

interface TransactionsViewProps {
  onOpenQuickEntry: (
    type: TransactionType,
    editing?: Transaction,
    initialDate?: string | null
  ) => void;
}

type DatePreset = 'all' | 'daily' | 'weekly' | 'monthly' | 'custom';

export function TransactionsView({ onOpenQuickEntry }: TransactionsViewProps) {
  const {
    profile,
    transactions,
    allExpenseCategories,
    allIncomeCategories,
    deleteTransaction,
  } = useMoneyData();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('monthly');
  const [customStart, setCustomStart] = useState(() => `${getCurrentMonthKey()}-01`);
  const [customEnd, setCustomEnd] = useState(() => getTodayDateString());

  // Monthly calendar state
  const [showCalendar, setShowCalendar] = useState(true);
  const [viewMonth, setViewMonth] = useState(() => getCurrentMonthKey());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const isHinglish = profile.language === 'hinglish';
  const allCategories = useMemo(
    () => Array.from(new Set([...allExpenseCategories, ...allIncomeCategories])),
    [allExpenseCategories, allIncomeCategories]
  );

  // Transactions matching type/category/search (used by the calendar so daily dots/totals respect active filters)
  const calendarTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.category} ${tx.note} ${tx.paymentMethod} ${tx.amount}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, search]);

  const filtered = useMemo(() => {
    const today = getTodayDateString();
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const weekAgoStr = `${weekAgo.getFullYear()}-${String(weekAgo.getMonth() + 1).padStart(2, '0')}-${String(weekAgo.getDate()).padStart(2, '0')}`;

    return calendarTransactions.filter((tx) => {
      const txDay = tx.date.slice(0, 10);

      // If a specific day is clicked on the calendar, strictly filter to that date
      if (selectedDate) {
        return txDay === selectedDate;
      }

      if (datePreset === 'daily' && txDay !== today) return false;
      if (datePreset === 'weekly' && txDay < weekAgoStr) return false;
      if (datePreset === 'monthly' && !tx.date.startsWith(viewMonth)) return false;
      if (datePreset === 'custom') {
        if (customStart && txDay < customStart) return false;
        if (customEnd && txDay > customEnd) return false;
      }

      return true;
    });
  }, [calendarTransactions, selectedDate, datePreset, viewMonth, customStart, customEnd]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filtered) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return { income, expense, net: income - expense };
  }, [filtered]);

  const handleSelectDate = (date: string | null) => {
    setSelectedDate(date);
    if (date) {
      setViewMonth(date.slice(0, 7));
    }
  };

  const handleChangeMonth = (nextMonth: string) => {
    setViewMonth(nextMonth);
    setSelectedDate(null);
    setDatePreset('monthly');
  };

  const handlePresetClick = (preset: DatePreset) => {
    setDatePreset(preset);
    setSelectedDate(null);
    if (preset === 'monthly' || preset === 'daily') {
      setViewMonth(getCurrentMonthKey());
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {isHinglish ? 'Kharcha & Income Ledger' : 'Transactions Ledger'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Explore daily activity on the monthly calendar or filter every logged transaction
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCalendar((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-4 h-4" />
            {showCalendar ? 'Hide Calendar' : 'Show Calendar'}
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickEntry('expense', undefined, selectedDate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {isHinglish ? 'Add Kharcha' : 'Add Expense'}
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickEntry('income', undefined, selectedDate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add Income
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          {/* Live Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search note, category, or UPI/Card..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
          </div>

          {/* Type Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 shrink-0">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === t
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
              </button>
            ))}
          </div>

          {/* Category Dropdown */}
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
          >
            <option value="all">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['daily', 'Today'],
                ['weekly', 'Last 7 Days'],
                ['monthly', 'Monthly'],
                ['all', 'All Time'],
                ['custom', 'Custom Dates'],
              ] as const
            ).map(([key, label]) => {
              const isActive = !selectedDate && datePreset === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handlePresetClick(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {!selectedDate && datePreset === 'custom' && (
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
      </div>

      {/* Interactive Monthly Calendar */}
      {showCalendar && (
        <TransactionsCalendar
          transactions={calendarTransactions}
          currency={profile.currency}
          viewMonth={viewMonth}
          selectedDate={selectedDate}
          onChangeMonth={handleChangeMonth}
          onSelectDate={handleSelectDate}
        />
      )}

      {/* Filtered Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {selectedDate ? 'Day Income' : 'Filtered Income'}
          </span>
          <span className="font-mono text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{formatMoney(totals.income, profile.currency)}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {selectedDate ? 'Day Expenses' : 'Filtered Expenses'}
          </span>
          <span className="font-mono text-base font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatMoney(totals.expense, profile.currency)}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-5 py-4 flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Cash Flow ({filtered.length})
          </span>
          <span
            className={`font-mono text-base font-semibold tabular-nums ${
              totals.net >= 0
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {totals.net >= 0 ? '+' : ''}
            {formatMoney(totals.net, profile.currency)}
          </span>
        </div>
      </div>

      {/* High-Density Ledger Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {selectedDate && (
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
              Showing transactions for{' '}
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                {formatDisplayDate(selectedDate)}
              </strong>{' '}
              · {filtered.length} {filtered.length === 1 ? 'entry' : 'entries'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenQuickEntry('expense', undefined, selectedDate)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Log on this day
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-white dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Show full month
              </button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {selectedDate
                ? `No transactions logged on ${formatDisplayDate(selectedDate)}`
                : 'No transactions match your current filters'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedDate
                ? 'Log an entry for this date or click another highlighted day on the calendar.'
                : 'Adjust your date range or log a new expense or income entry.'}
            </p>
            <div className="pt-1 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenQuickEntry('expense', undefined, selectedDate)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {selectedDate ? `Log for ${formatDisplayDate(selectedDate)}` : 'Log Transaction'}
              </button>
              {selectedDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
                >
                  Clear Date
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                  <th className="py-3 px-5">Description & Metadata</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-5 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {filtered.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-5">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {tx.note || tx.category}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {tx.category} · {tx.paymentMethod}
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          tx.type === 'income'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {tx.type === 'income' ? 'Income' : 'Expense'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDisplayDateTime(tx.date)}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'}
                      {formatMoney(tx.amount, profile.currency)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenQuickEntry(tx.type, tx)}
                          aria-label="Edit transaction"
                          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
                          aria-label="Delete transaction"
                          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
