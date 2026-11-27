import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CurrencyCode, Transaction } from '../types/finance';
import {
  formatCompactMoney,
  formatDisplayDate,
  formatMoney,
  formatMonthLabel,
  getCurrentMonthKey,
  getTodayDateString,
} from '../lib/format';

interface TransactionsCalendarProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  viewMonth: string; // YYYY-MM
  selectedDate: string | null; // YYYY-MM-DD | null
  onChangeMonth: (nextMonth: string) => void;
  onSelectDate: (date: string | null) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface DaySummary {
  income: number;
  expense: number;
  count: number;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function TransactionsCalendar({
  transactions,
  currency,
  viewMonth,
  selectedDate,
  onChangeMonth,
  onSelectDate,
}: TransactionsCalendarProps) {
  const todayStr = getTodayDateString();
  const currentMonthKey = getCurrentMonthKey();

  const { cells, dailyMap, monthIncome, monthExpense, activeDays } = useMemo(() => {
    const [year, month] = viewMonth.split('-').map(Number);
    const firstDayOfWeek = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();

    const map = new Map<string, DaySummary>();
    let mInc = 0;
    let mExp = 0;

    for (const tx of transactions) {
      if (!tx.date.startsWith(viewMonth)) continue;
      const dayKey = tx.date.slice(0, 10);
      const current = map.get(dayKey) || { income: 0, expense: 0, count: 0 };
      if (tx.type === 'income') {
        current.income += tx.amount;
        mInc += tx.amount;
      } else {
        current.expense += tx.amount;
        mExp += tx.amount;
      }
      current.count += 1;
      map.set(dayKey, current);
    }

    const gridCells: Array<{ dateKey: string; day: number } | null> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      gridCells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${viewMonth}-${String(d).padStart(2, '0')}`;
      gridCells.push({ dateKey, day: d });
    }
    while (gridCells.length % 7 !== 0) {
      gridCells.push(null);
    }

    return {
      cells: gridCells,
      dailyMap: map,
      monthIncome: mInc,
      monthExpense: mExp,
      activeDays: map.size,
    };
  }, [transactions, viewMonth]);

  const handleJumpToday = () => {
    onChangeMonth(currentMonthKey);
    onSelectDate(todayStr);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Calendar Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(viewMonth, -1))}
              aria-label="Previous month"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(viewMonth, 1))}
              aria-label="Next month"
              className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatMonthLabel(viewMonth)}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeDays} active {activeDays === 1 ? 'day' : 'days'} · Click any date to filter ledger
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <div className="flex items-center gap-3 font-mono tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
              +{formatMoney(monthIncome, currency)}
            </span>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-medium">
              -{formatMoney(monthExpense, currency)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleJumpToday}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-md hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            Today
          </button>

          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              Clear {formatDisplayDate(selectedDate)}
            </button>
          )}
        </div>
      </div>

      {/* Weekday Column Headers */}
      <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="py-2 text-center text-[11px] font-medium text-slate-500 dark:text-slate-400"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
        {cells.map((cell, idx) => {
          if (!cell) {
            return (
              <div
                key={`empty-${idx}`}
                className="min-h-[60px] sm:min-h-[76px] bg-slate-50/40 dark:bg-slate-950/40"
              />
            );
          }

          const summary = dailyMap.get(cell.dateKey);
          const isSelected = selectedDate === cell.dateKey;
          const isToday = cell.dateKey === todayStr;

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : cell.dateKey)}
              aria-pressed={isSelected}
              aria-label={`${formatDisplayDate(cell.dateKey)}${
                summary ? `, ${summary.count} transactions` : ', no transactions'
              }`}
              className={`min-h-[60px] sm:min-h-[76px] p-1.5 sm:p-2 flex flex-col justify-between text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                isSelected
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : summary
                    ? 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    : 'bg-white dark:bg-slate-900 hover:bg-slate-50/70 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  className={`font-mono text-xs tabular-nums leading-none ${
                    isSelected
                      ? 'font-bold text-white dark:text-slate-900'
                      : isToday
                        ? 'font-bold text-emerald-700 dark:text-emerald-400 underline underline-offset-4'
                        : 'font-medium text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {cell.day}
                </span>

                {summary && (
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      isSelected
                        ? 'text-slate-300 dark:text-slate-600'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {summary.count}
                  </span>
                )}
              </div>

              {summary ? (
                <div className="mt-1 space-y-0.5 w-full overflow-hidden">
                  {summary.income > 0 && (
                    <p
                      className={`font-mono text-[10px] sm:text-[11px] font-medium tabular-nums truncate ${
                        isSelected
                          ? 'text-emerald-300 dark:text-emerald-700'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      +{formatCompactMoney(summary.income, currency)}
                    </p>
                  )}
                  {summary.expense > 0 && (
                    <p
                      className={`font-mono text-[10px] sm:text-[11px] font-medium tabular-nums truncate ${
                        isSelected
                          ? 'text-rose-300 dark:text-rose-700'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      -{formatCompactMoney(summary.expense, currency)}
                    </p>
                  )}
                </div>
              ) : (
                <div className="h-3" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
