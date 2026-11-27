import React, { useState } from 'react';
import {
  Cloud,
  CloudUpload,
  Download,
  Fingerprint,
  Globe,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useMoneyData } from '../../context/MoneyDataContext';
import { CURRENCIES, CurrencyCode } from '../../types/finance';

export function SecurityView() {
  const {
    user,
    isCloudSynced,
    profile,
    transactions,
    udhaar,
    budgets,
    goals,
    signInWithGoogle,
    signOutUser,
    importLocalToCloud,
    loadSampleData,
    clearAllData,
    updatePreferences,
    addCustomCategory,
    removeCustomCategory,
    setupPin,
    removePin,
    lockApp,
    toggleBiometric,
    pushToast,
  } = useMoneyData();

  const [pinInput, setPinInput] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [catInput, setCatInput] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('Enter a valid 4-digit numeric PIN.');
      return;
    }
    if (pinInput !== confirmPin) {
      setPinError('PIN entries do not match.');
      return;
    }
    setPinError('');
    await setupPin(pinInput);
    setPinInput('');
    setConfirmPin('');
  };

  const handleDownloadJsonBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'Money Data',
      profile: {
        currency: profile.currency,
        language: profile.language,
        monthlyBudgetCap: profile.monthlyBudgetCap,
        customCategories: profile.customCategories,
      },
      transactions,
      udhaar,
      budgets,
      goals,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `money-data-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushToast('JSON backup file downloaded.', 'success');
  };

  const handleAddCat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catInput.trim()) return;
    await addCustomCategory(catInput.trim());
    setCatInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Security, Cloud Backup & Preferences
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage real-time cloud sync, privacy lock, localization, and custom categories
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Cloud Backup & Sync */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Cloud className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Automatic Cloud Backup & Sync
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isCloudSynced
                    ? `Connected as ${user?.email}`
                    : 'Currently saving locally in this browser'}
                </p>
              </div>
            </div>
          </div>

          {isCloudSynced ? (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Every transaction, udhaar ledger entry, budget limit, and savings goal syncs
                automatically to your private Firebase Firestore vault in real time.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={importLocalToCloud}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <CloudUpload className="w-3.5 h-3.5" />
                  Push Local Records to Cloud
                </button>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Sign in with Google to activate instant, encrypted Firestore cloud sync across all
                your devices so your financial records are never lost.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google for Cloud Sync
              </button>
            </div>
          )}

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJsonBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download JSON Backup
            </button>
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Load Sample INR Data
            </button>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Data
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await clearAllData();
                    setConfirmClear(false);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-rose-600 rounded-lg cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-1.5 text-xs text-slate-500 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* App Lock (PIN / Biometric) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                App Lock (PIN & Biometric Privacy)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {profile.pinHash
                  ? '4-digit SHA-256 PIN lock is active'
                  : 'Protect balances and ledger entries with a 4-digit PIN'}
              </p>
            </div>
          </div>

          {profile.pinHash ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={lockApp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock App Now
                </button>
                <button
                  type="button"
                  onClick={removePin}
                  className="px-3.5 py-2 text-xs font-medium text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900/70 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  Disable PIN Lock
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Fingerprint className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                      Biometric Unlock (WebAuthn Passkey)
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Use Touch ID, Face ID, or device fingerprint when available
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleBiometric(!profile.biometricEnabled)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    profile.biometricEnabled
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {profile.biometricEnabled ? 'Enabled' : 'Enable'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSetPin} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    4-Digit PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full px-3.5 py-2 font-mono text-center tracking-widest text-base bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                    Confirm PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    placeholder="••••"
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full px-3.5 py-2 font-mono text-center tracking-widest text-base bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              {pinError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{pinError}</p>
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg cursor-pointer"
              >
                Activate 4-Digit PIN Lock
              </button>
            </form>
          )}
        </div>

        {/* Localization & Appearance */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Localization & Appearance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Multi-currency formatting, Dark/Light mode, and intuitive terminology
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                Display Currency (Default INR ₹)
              </label>
              <select
                value={profile.currency}
                onChange={(e) => updatePreferences({ currency: e.target.value as CurrencyCode })}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
              >
                {Object.values(CURRENCIES).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.symbol} — {c.code} ({c.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Color Theme
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => updatePreferences({ theme: 'light' })}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profile.theme === 'light'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    Light
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePreferences({ theme: 'dark' })}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profile.theme === 'dark'
                        ? 'bg-slate-800 text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    Dark
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Terminology Style
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => updatePreferences({ language: 'hinglish' })}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profile.language === 'hinglish'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Kharcha / Udhaar
                  </button>
                  <button
                    type="button"
                    onClick={() => updatePreferences({ language: 'en' })}
                    className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                      profile.language === 'en'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Standard English
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Custom Categories Manager */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Custom Categories ({profile.customCategories.length}/20)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add personal categories tailored to your daily spending habits
            </p>
          </div>

          <form onSubmit={handleAddCat} className="flex gap-2">
            <input
              type="text"
              maxLength={48}
              placeholder="e.g. Petrol, Pet Care, Gym, SIP"
              value={catInput}
              onChange={(e) => setCatInput(e.target.value)}
              className="flex-1 px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-slate-100 dark:text-slate-900 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </form>

          {profile.customCategories.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No custom categories added yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200 dark:border-slate-800 rounded-lg">
              {profile.customCategories.map((cat) => (
                <div
                  key={cat}
                  className="px-3.5 py-2 flex items-center justify-between text-xs text-slate-800 dark:text-slate-200"
                >
                  <span>{cat}</span>
                  <button
                    type="button"
                    onClick={() => removeCustomCategory(cat)}
                    aria-label={`Remove ${cat}`}
                    className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
