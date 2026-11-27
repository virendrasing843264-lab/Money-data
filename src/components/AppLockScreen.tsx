import React, { useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useMoneyData } from '../context/MoneyDataContext';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function AppLockScreen() {
  const { profile, unlockWithPin, unlockWithBiometric } = useMoneyData();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleDigit = async (digit: string) => {
    if (checking || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError('');

    if (next.length === 4) {
      setChecking(true);
      const ok = await unlockWithPin(next);
      setChecking(false);
      if (!ok) {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      }
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError('');
  };

  const handleBiometric = async () => {
    setError('');
    const ok = await unlockWithBiometric();
    if (!ok) {
      setError('Biometric verification did not succeed. Use your 4-digit PIN.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-6">
        <div className="space-y-2">
          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Money Data Locked
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Enter your 4-digit PIN to view your finances.
          </p>
        </div>

        {/* PIN Indicators */}
        <div className="flex items-center justify-center gap-4 py-2" aria-label="PIN progress">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border transition-all ${
                pin.length > idx
                  ? 'bg-emerald-600 border-emerald-600 scale-110'
                  : 'bg-transparent border-slate-300 dark:border-slate-700'
              }`}
            />
          ))}
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[240px] mx-auto">
          {DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-lg font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <div className="h-12 flex items-center justify-center">
            {profile.biometricEnabled && (
              <button
                type="button"
                onClick={handleBiometric}
                aria-label="Unlock with biometrics"
                className="w-full h-12 rounded-lg flex items-center justify-center text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 hover:bg-emerald-100 dark:hover:bg-emerald-950 transition-colors cursor-pointer"
              >
                <Fingerprint className="w-5 h-5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-12 rounded-lg font-mono text-lg font-semibold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Delete digit"
            className="h-12 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
