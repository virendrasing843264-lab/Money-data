import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMoneyData } from '../../context/MoneyDataContext';
import { BudgetLimit } from '../../types/finance';
import { formatMoney, formatMonthLabel, getCurrentMonthKey } from '../../lib/format';

export function BudgetsView() {
  const {
    profile,
    transactions,
    budgetStatuses,
    allExpenseCategories,
    upsertBudget,
    deleteBudget,
    updatePreferences,
    pushToast,
  } = useMoneyData();

  const currentMonthKey = getCurrentMonthKey();

  const [capInput, setCapInput] = useState(String(profile.monthlyBudgetCap || 50000));
  const [editingCap, setEditingCap] = useState(false);

  // Add/Edit Budget Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetLimit | null>(null);
  const [category, setCategory] = useState<string>('Food');
  const [limitAmount, setLimitAmount] = useState('');
  const [alertAt80, setAlertAt80] = useState(true);
  const [alertAt100, setAlertAt100] = useState(true);

  const totalMonthlySpent = useMemo(
    () =>
      transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(currentMonthKey))
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions, currentMonthKey]
  );

  const overallCap = profile.monthlyBudgetCap || 50000;
  const overallPct = overallCap > 0 ? (totalMonthlySpent / overallCap) * 100 : 0;

  const counts = useMemo(() => {
    let exceeded = 0;
    let warning = 0;
    let nominal = 0;
    for (const s of budgetStatuses) {
      if (s.level === 'exceeded') exceeded++;
      else if (s.level === 'warning') warning++;
      else nominal++;
    }
    return { exceeded, warning, nominal };
  }, [budgetStatuses]);

  const openAddModal = () => {
    setEditingBudget(null);
    const existingCats = new Set(budgetStatuses.map((s) => s.budget.category));
    const nextCat = allExpenseCategories.find((c) => !existingCats.has(c)) || allExpenseCategories[0];
    setCategory(nextCat);
    setLimitAmount('5000');
    setAlertAt80(true);
    setAlertAt100(true);
    setModalOpen(true);
  };

  const openEditModal = (budget: BudgetLimit) => {
    setEditingBudget(budget);
    setCategory(budget.category);
    setLimitAmount(String(budget.monthlyLimit));
    setAlertAt80(budget.alertAt80);
    setAlertAt100(budget.alertAt100);
    setModalOpen(true);
  };

  const handleSaveCap = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(capInput);
    if (!Number.isFinite(num) || num <= 0) return;
    await updatePreferences({ monthlyBudgetCap: num });
    setEditingCap(false);
    pushToast('Overall monthly budget cap updated.', 'success');
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(limitAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    await upsertBudget({
      id: editingBudget?.id,
      category,
      monthlyLimit: numeric,
      monthKey: currentMonthKey,
      alertAt80,
      alertAt100,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Budget Planner & Alerts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formatMonthLabel(currentMonthKey)} · Automatic alerts at 80% warning and 100% limit
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Set Category Limit
        </button>
      </div>

      {/* Overall Monthly Spending Cap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Overall Monthly Spending Cap
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatMoney(totalMonthlySpent, profile.currency)}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                / {formatMoney(overallCap, profile.currency)} ({Math.round(overallPct)}%)
              </span>
            </div>
          </div>

          {editingCap ? (
            <form onSubmit={handleSaveCap} className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                step="any"
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                className="w-36 px-3 py-1.5 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-lg cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setEditingCap(false)}
                className="px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setCapInput(String(overallCap));
                setEditingCap(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer self-start sm:self-auto"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Monthly Cap
            </button>
          )}
        </div>

        <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              overallPct >= 100
                ? 'bg-rose-600'
                : overallPct >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-600'
            }`}
            style={{ width: `${Math.min(100, overallPct)}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Exceeded (100%+):{' '}
            <strong className="font-mono text-rose-600 dark:text-rose-400">{counts.exceeded}</strong>
          </span>
          <span>
            Warning (80%+):{' '}
            <strong className="font-mono text-amber-600 dark:text-amber-400">{counts.warning}</strong>
          </span>
          <span>
            On Track:{' '}
            <strong className="font-mono text-emerald-600 dark:text-emerald-400">{counts.nominal}</strong>
          </span>
        </div>
      </div>

      {/* Category Budgets List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Category Spending Limits
          </h3>
        </div>

        {budgetStatuses.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No category budgets configured for this month
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Create spending caps for Food, Travel, Shopping, or Bills to receive 80% and 100% alerts.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
            >
              Create First Budget
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {budgetStatuses.map(({ budget, spent, remaining, percentage, level }) => {
              const barColor =
                level === 'exceeded'
                  ? 'bg-rose-600'
                  : level === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

              return (
                <div key={budget.id} className="p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {budget.category}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium ${
                          level === 'exceeded'
                            ? 'text-rose-600 dark:text-rose-400'
                            : level === 'warning'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {level === 'nominal' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        )}
                        {level === 'exceeded'
                          ? 'Exceeded (100%+)'
                          : level === 'warning'
                            ? 'Warning (80%+)'
                            : 'On Track'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100">
                        <span className="font-semibold">
                          {formatMoney(spent, profile.currency)}
                        </span>{' '}
                        <span className="text-slate-400 dark:text-slate-500">
                          / {formatMoney(budget.monthlyLimit, profile.currency)}
                        </span>
                      </div>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(budget)}
                          aria-label={`Edit ${budget.category} budget`}
                          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBudget(budget.id)}
                          aria-label={`Delete ${budget.category} budget`}
                          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${Math.min(100, percentage)}%` }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {remaining >= 0
                        ? `${formatMoney(remaining, profile.currency)} remaining`
                        : `${formatMoney(Math.abs(remaining), profile.currency)} over budget`}
                      {' · '}
                      Alerts: {budget.alertAt80 ? '80%' : '—'} / {budget.alertAt100 ? '100%' : '—'}
                    </span>
                    <span className="font-mono font-medium tabular-nums">
                      {Math.round(percentage)}% used
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Budget Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingBudget ? `Edit ${editingBudget.category} Budget` : 'Set Category Budget'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBudget} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Expense Category
                </label>
                <select
                  disabled={Boolean(editingBudget)}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 disabled:opacity-60"
                >
                  {allExpenseCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Monthly Limit ({profile.currency})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={limitAmount}
                  onChange={(e) => setLimitAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-lg font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertAt80}
                    onChange={(e) => setAlertAt80(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                  />
                  Alert me when spending crosses 80% of this limit
                </label>
                <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alertAt100}
                    onChange={(e) => setAlertAt100(e.target.checked)}
                    className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                  />
                  Alert me when spending reaches or exceeds 100%
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg cursor-pointer"
                >
                  Save Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
