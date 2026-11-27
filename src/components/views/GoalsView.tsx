import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Plus,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import { useMoneyData } from '../../context/MoneyDataContext';
import { SavingsGoal } from '../../types/finance';
import { formatDisplayDate, formatMoney } from '../../lib/format';

const GOAL_CATEGORIES = ['Safety Net', 'Gadgets', 'Travel', 'Home', 'Vehicle', 'Education', 'Insurance', 'General'];

export function GoalsView() {
  const { profile, goals, addGoal, updateGoal, contributeToGoal, deleteGoal } = useMoneyData();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialSaved, setInitialSaved] = useState('0');
  const [targetDate, setTargetDate] = useState('2027-06-30');
  const [category, setCategory] = useState('Safety Net');

  // Contribute Modal
  const [contributing, setContributing] = useState<SavingsGoal | null>(null);
  const [contribAmount, setContribAmount] = useState('');
  const [logTx, setLogTx] = useState(false);

  const summary = useMemo(() => {
    const totalSaved = goals.reduce((s, g) => s + g.currentAmount, 0);
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const completedCount = goals.filter((g) => g.status === 'completed').length;
    const pct = totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalSaved, totalTarget, completedCount, pct };
  }, [goals]);

  const openAddModal = () => {
    setEditing(null);
    setName('');
    setTargetAmount('');
    setInitialSaved('0');
    setTargetDate('2027-06-30');
    setCategory('Safety Net');
    setFormOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    if (goal.status === 'completed') return;
    setEditing(goal);
    setName(goal.name);
    setTargetAmount(String(goal.targetAmount));
    setInitialSaved(String(goal.currentAmount));
    setTargetDate(goal.targetDate);
    setCategory(goal.category);
    setFormOpen(true);
  };

  const openContributeModal = (goal: SavingsGoal) => {
    setContributing(goal);
    setContribAmount('5000');
    setLogTx(false);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(targetAmount);
    const current = parseFloat(initialSaved) || 0;
    if (!name.trim() || !Number.isFinite(target) || target <= 0) return;

    if (editing) {
      await updateGoal(editing.id, {
        name: name.trim(),
        targetAmount: target,
        targetDate,
        category,
      });
    } else {
      await addGoal({
        name: name.trim(),
        targetAmount: target,
        currentAmount: Math.max(0, current),
        targetDate,
        category,
      });
    }
    setFormOpen(false);
  };

  const handleConfirmContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contributing) return;
    const amt = parseFloat(contribAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    await contributeToGoal(contributing.id, amt, logTx);
    setContributing(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Savings Goals
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Plan targets like your Emergency Fund, New Phone, or Vacation and track milestones
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New Savings Goal
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Saved Across Goals
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatMoney(summary.totalSaved, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {goals.length} total goals · {summary.completedCount} completed
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Combined Target
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatMoney(summary.totalTarget, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatMoney(Math.max(0, summary.totalTarget - summary.totalSaved), profile.currency)} remaining
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Overall Progress
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {summary.pct}%
          </p>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all"
              style={{ width: `${summary.pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-3">
          <Target className="w-8 h-8 mx-auto text-slate-400" />
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            No savings goals created yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Set up an Emergency Fund, New Phone, or Vacation goal to track progress visually.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
          >
            Create First Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {goals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

            return (
              <div
                key={goal.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {goal.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {goal.category} · Target {formatDisplayDate(goal.targetDate)}
                        {goal.status === 'completed' ? ' · Completed' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {goal.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => openEditModal(goal)}
                          aria-label={`Edit ${goal.name}`}
                          className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        aria-label={`Delete ${goal.name}`}
                        className="w-8 h-8 rounded-md flex items-center justify-center text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 font-mono tabular-nums">
                      <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                        {formatMoney(goal.currentAmount, profile.currency)}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        of {formatMoney(goal.targetAmount, profile.currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          goal.status === 'completed' ? 'bg-emerald-600' : 'bg-teal-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  {goal.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Target Reached
                    </span>
                  ) : (
                    <>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {formatMoney(remaining, profile.currency)} to go
                      </span>
                      <button
                        type="button"
                        onClick={() => openContributeModal(goal)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Savings
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGoal} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Goal Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g. Emergency Fund, New Phone, Goa Trip"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Target Amount ({profile.currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="50000"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                {!editing && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                      Already Saved
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={initialSaved}
                      onChange={(e) => setInitialSaved(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {GOAL_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Target Date
                  </label>
                  <input
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg cursor-pointer"
                >
                  {editing ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contribute Modal */}
      {contributing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Add Savings — {contributing.name}
              </h3>
              <button
                type="button"
                onClick={() => setContributing(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmContribution} className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Contribution Amount ({profile.currency})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-lg font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logTx}
                  onChange={(e) => setLogTx(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                />
                Also log as a &quot;Savings&quot; transfer in main transactions ledger
              </label>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setContributing(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                >
                  Add Contribution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
