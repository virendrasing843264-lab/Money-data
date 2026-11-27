import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, X } from 'lucide-react';
import { useMoneyData } from '../context/MoneyDataContext';
import { CURRENCIES, PAYMENT_METHODS, PaymentMethod, Transaction, TransactionType } from '../types/finance';
import { getNowDateTimeLocal } from '../lib/format';

interface QuickEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: TransactionType;
  initialDate?: string | null;
  editingTransaction?: Transaction | null;
}

const QUICK_AMOUNTS = [100, 500, 1000, 5000];

export function QuickEntryModal({
  isOpen,
  onClose,
  initialType = 'expense',
  initialDate = null,
  editingTransaction = null,
}: QuickEntryModalProps) {
  const {
    profile,
    allExpenseCategories,
    allIncomeCategories,
    addTransaction,
    updateTransaction,
    addCustomCategory,
  } = useMoneyData();

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>('Food');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [date, setDate] = useState(getNowDateTimeLocal());
  const [note, setNote] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const categories = type === 'expense' ? allExpenseCategories : allIncomeCategories;
  const currencySymbol = CURRENCIES[profile.currency].symbol;
  const isHinglish = profile.language === 'hinglish';

  useEffect(() => {
    if (!isOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setPaymentMethod(editingTransaction.paymentMethod);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
    } else {
      setType(initialType);
      setAmount('');
      setCategory(initialType === 'expense' ? 'Food' : 'Salary');
      setPaymentMethod('UPI');
      setDate(initialDate ? `${initialDate}T12:00` : getNowDateTimeLocal());
      setNote('');
    }
    setError('');
    setShowAddCategory(false);
    setNewCategoryName('');
  }, [isOpen, initialType, initialDate, editingTransaction]);

  if (!isOpen) return null;

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const nextList = nextType === 'expense' ? allExpenseCategories : allIncomeCategories;
    if (!nextList.includes(category)) {
      setCategory(nextList[0] || 'Other');
    }
  };

  const handleQuickBump = (bump: number) => {
    const current = parseFloat(amount) || 0;
    setAmount(String(current + bump));
    setError('');
  };

  const handleCreateCustomCategory = async () => {
    const clean = newCategoryName.trim();
    if (!clean) return;
    await addCustomCategory(clean);
    setCategory(clean);
    setNewCategoryName('');
    setShowAddCategory(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type,
        amount: numeric,
        category,
        paymentMethod,
        note: note.trim(),
        date: date || getNowDateTimeLocal(),
      };
      if (editingTransaction) {
        await updateTransaction(editingTransaction.id, payload);
      } else {
        await addTransaction(payload);
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-entry-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="quick-entry-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {editingTransaction
              ? 'Edit Transaction'
              : isHinglish
                ? 'Quick Kharcha / Income Entry'
                : 'Quick Expense & Income Entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Segmented Type Selector */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              {isHinglish ? 'Expense (Kharcha)' : 'Expense'}
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Income
            </button>
          </div>

          {/* Amount Input + 1-Tap Preset Bumps */}
          <div className="space-y-2.5">
            <label
              htmlFor="tx-amount"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Amount ({profile.currency})
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-xl font-semibold text-slate-400 dark:text-slate-500">
                {currencySymbol}
              </span>
              <input
                id="tx-amount"
                type="number"
                step="any"
                min="0.01"
                required
                autoFocus
                placeholder="0"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError('');
                }}
                className="w-full pl-11 pr-4 py-3 font-mono text-2xl font-semibold tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-600"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleQuickBump(val)}
                  className="px-3 py-1.5 text-xs font-mono font-medium tabular-nums rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  +{currencySymbol}
                  {val.toLocaleString('en-IN')}
                </button>
              ))}
            </div>
          </div>

          {/* Category Selector + Custom Category */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Category
              </label>
              <button
                type="button"
                onClick={() => setShowAddCategory((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Custom category
              </button>
            </div>

            {showAddCategory && (
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={48}
                  placeholder="e.g. Chai & Snacks, Gym"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={handleCreateCustomCategory}
                  className="px-3.5 py-2 text-xs font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 cursor-pointer whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment Method & Date/Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="tx-method"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Payment Method
              </label>
              <select
                id="tx-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="tx-date"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Date & Time
              </label>
              <input
                id="tx-date"
                type="datetime-local"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="tx-note"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Note (optional)
            </label>
            <input
              id="tx-note"
              type="text"
              maxLength={240}
              placeholder={
                type === 'expense'
                  ? 'e.g. Lunch with colleagues, electricity bill'
                  : 'e.g. Monthly salary, client invoice'
              }
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-5 py-2 text-sm font-medium text-white rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                type === 'expense'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {submitting
                ? 'Saving...'
                : editingTransaction
                  ? 'Save Changes'
                  : type === 'expense'
                    ? 'Save Expense'
                    : 'Save Income'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
