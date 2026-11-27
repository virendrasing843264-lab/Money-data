import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Copy,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMoneyData } from '../../context/MoneyDataContext';
import { UdhaarDirection, UdhaarEntry } from '../../types/finance';
import { formatDisplayDate, formatMoney, getTodayDateString } from '../../lib/format';

export function UdhaarView() {
  const {
    profile,
    udhaar,
    addUdhaar,
    updateUdhaar,
    recordUdhaarPayment,
    deleteUdhaar,
    pushToast,
  } = useMoneyData();

  const [filter, setFilter] = useState<'all' | 'lent' | 'borrowed' | 'settled'>('all');
  const [search, setSearch] = useState('');

  // Add / Edit Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<UdhaarEntry | null>(null);
  const [personName, setPersonName] = useState('');
  const [phone, setPhone] = useState('');
  const [direction, setDirection] = useState<UdhaarDirection>('lent');
  const [amount, setAmount] = useState('');
  const [dueDate, setDueDate] = useState(getTodayDateString());
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [note, setNote] = useState('');

  // Payment / Settle Modal State
  const [settling, setSettling] = useState<UdhaarEntry | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [logAsTx, setLogAsTx] = useState(true);

  const today = getTodayDateString();

  const summary = useMemo(() => {
    let receivable = 0;
    let payable = 0;
    let overdueCount = 0;

    for (const u of udhaar) {
      if (u.status === 'pending') {
        const rem = Math.max(0, u.amount - u.paidAmount);
        if (u.direction === 'lent') receivable += rem;
        else payable += rem;
        if (u.dueDate && u.dueDate < today) overdueCount++;
      }
    }

    return {
      receivable,
      payable,
      net: receivable - payable,
      overdueCount,
    };
  }, [udhaar, today]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return udhaar.filter((u) => {
      if (filter === 'lent' && (u.direction !== 'lent' || u.status !== 'pending')) return false;
      if (filter === 'borrowed' && (u.direction !== 'borrowed' || u.status !== 'pending'))
        return false;
      if (filter === 'settled' && u.status !== 'settled') return false;
      if (q) {
        const hay = `${u.personName} ${u.note} ${u.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [udhaar, filter, search]);

  const openNewModal = (defaultDir: UdhaarDirection = 'lent') => {
    setEditing(null);
    setPersonName('');
    setPhone('');
    setDirection(defaultDir);
    setAmount('');
    setDueDate(getTodayDateString());
    setReminderEnabled(true);
    setNote('');
    setFormOpen(true);
  };

  const openEditModal = (entry: UdhaarEntry) => {
    if (entry.status === 'settled') return;
    setEditing(entry);
    setPersonName(entry.personName);
    setPhone(entry.phone);
    setDirection(entry.direction);
    setAmount(String(entry.amount));
    setDueDate(entry.dueDate);
    setReminderEnabled(entry.reminderEnabled);
    setNote(entry.note);
    setFormOpen(true);
  };

  const openSettleModal = (entry: UdhaarEntry) => {
    const remaining = Math.max(0, entry.amount - entry.paidAmount);
    setSettling(entry);
    setPayAmount(String(remaining));
    setLogAsTx(true);
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!personName.trim() || !Number.isFinite(numeric) || numeric <= 0) return;

    const payload = {
      personName: personName.trim(),
      phone: phone.trim(),
      direction,
      amount: numeric,
      dueDate,
      reminderEnabled,
      note: note.trim(),
    };

    if (editing) {
      await updateUdhaar(editing.id, payload);
    } else {
      await addUdhaar(payload);
    }
    setFormOpen(false);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settling) return;
    const numeric = parseFloat(payAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    await recordUdhaarPayment(settling.id, numeric, logAsTx);
    setSettling(null);
  };

  const handleCopyReminder = async (entry: UdhaarEntry) => {
    const rem = Math.max(0, entry.amount - entry.paidAmount);
    const formatted = formatMoney(rem, profile.currency);
    const text =
      entry.direction === 'lent'
        ? `Hi ${entry.personName}, gentle reminder regarding ${formatted} (${entry.note || 'shared expense'}) due on ${formatDisplayDate(entry.dueDate)}. Thanks!`
        : `Hi ${entry.personName}, noting my pending payment of ${formatted} (${entry.note || 'udhaar'}) planned by ${formatDisplayDate(entry.dueDate)}.`;
    try {
      await navigator.clipboard.writeText(text);
      pushToast(`Reminder message copied for ${entry.personName}.`, 'success');
    } catch {
      pushToast('Could not access clipboard.', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Udhaar — Lending & Borrowing
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track money lent to friends or family, repayments, and due-date reminders
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openNewModal('lent')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Record Lent
          </button>
          <button
            type="button"
            onClick={() => openNewModal('borrowed')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Record Borrowed
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            You Will Get (Lent)
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            +{formatMoney(summary.receivable, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Outstanding receivables</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            You Will Pay (Borrowed)
          </span>
          <p className="font-mono text-2xl font-semibold tabular-nums text-rose-600 dark:text-rose-400">
            -{formatMoney(summary.payable, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Outstanding payables</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Udhaar Position
          </span>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums ${
              summary.net >= 0
                ? 'text-slate-900 dark:text-slate-100'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {summary.net >= 0 ? '+' : ''}
            {formatMoney(summary.net, profile.currency)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {summary.overdueCount > 0
              ? `${summary.overdueCount} overdue payment reminder(s)`
              : 'No overdue reminders'}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
          {(
            [
              ['all', 'All'],
              ['lent', 'Lent (Receivable)'],
              ['borrowed', 'Borrowed (Payable)'],
              ['settled', 'Settled'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                filter === key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search person or note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
          />
        </div>
      </div>

      {/* Udhaar List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No udhaar records in this view
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Track money shared with friends or family with automatic due-date reminders.
            </p>
            <button
              type="button"
              onClick={() => openNewModal('lent')}
              className="px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg cursor-pointer"
            >
              Add Udhaar Entry
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {filtered.map((item) => {
              const remaining = Math.max(0, item.amount - item.paidAmount);
              const pct = item.amount > 0 ? Math.round((item.paidAmount / item.amount) * 100) : 0;
              const isOverdue =
                item.status === 'pending' && Boolean(item.dueDate) && item.dueDate < today;

              return (
                <div
                  key={item.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.personName}
                      </h3>
                      <span
                        className={`text-xs font-medium ${
                          item.status === 'settled'
                            ? 'text-slate-500 dark:text-slate-400'
                            : item.direction === 'lent'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {item.status === 'settled'
                          ? 'Settled'
                          : item.direction === 'lent'
                            ? 'Lent · Receivable'
                            : 'Borrowed · Payable'}
                      </span>
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                          <Clock className="w-3.5 h-3.5" />
                          Overdue
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.note || 'No note'}
                      {item.phone ? ` · ${item.phone}` : ''}
                      {item.dueDate ? ` · Due ${formatDisplayDate(item.dueDate)}` : ''}
                      {item.reminderEnabled && item.status === 'pending' ? ' · Reminder on' : ''}
                    </p>

                    <div className="max-w-md space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>
                          Paid {formatMoney(item.paidAmount, profile.currency)} of{' '}
                          {formatMoney(item.amount, profile.currency)}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            item.status === 'settled'
                              ? 'bg-slate-400 dark:bg-slate-600'
                              : item.direction === 'lent'
                                ? 'bg-emerald-600'
                                : 'bg-rose-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="text-left lg:text-right mr-1">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {item.status === 'settled' ? 'Total Settled' : 'Remaining'}
                      </p>
                      <p
                        className={`font-mono text-base font-semibold tabular-nums ${
                          item.status === 'settled'
                            ? 'text-slate-500 dark:text-slate-400'
                            : item.direction === 'lent'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(
                          item.status === 'settled' ? item.amount : remaining,
                          profile.currency
                        )}
                      </p>
                    </div>

                    {item.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openSettleModal(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Record / Settle
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyReminder(item)}
                          aria-label="Copy payment reminder"
                          title="Copy payment reminder text"
                          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label="Edit udhaar entry"
                          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteUdhaar(item.id)}
                      aria-label="Delete udhaar entry"
                      className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Udhaar Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editing ? 'Edit Udhaar Record' : 'New Udhaar Entry'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setDirection('lent')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    direction === 'lent'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  I Lent (Receivable)
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('borrowed')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    direction === 'borrowed'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  I Borrowed (Payable)
                </button>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Person Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g. Rohan Sharma"
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Amount ({profile.currency})
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    placeholder="2500"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Phone (optional)
                </label>
                <input
                  type="text"
                  maxLength={24}
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Note
                </label>
                <input
                  type="text"
                  maxLength={240}
                  placeholder="e.g. Dinner bill split, trip advance"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                />
                <Bell className="w-3.5 h-3.5 text-slate-400" />
                Enable due-date payment reminder
              </label>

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
                  {editing ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settle / Partial Payment Modal */}
      {settling && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Record Payment — {settling.personName}
              </h3>
              <button
                type="button"
                onClick={() => setSettling(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-6 space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Remaining balance:{' '}
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                  {formatMoney(Math.max(0, settling.amount - settling.paidAmount), profile.currency)}
                </span>
              </p>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Payment Amount ({profile.currency})
                </label>
                <input
                  type="number"
                  required
                  min="0.01"
                  max={Math.max(0.01, settling.amount - settling.paidAmount)}
                  step="any"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 font-mono text-lg font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logAsTx}
                  onChange={(e) => setLogAsTx(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 accent-emerald-600"
                />
                Also record as {settling.direction === 'lent' ? 'Income' : 'Expense'} in main ledger
              </label>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSettling(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
