import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  generateValidId,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeAmount,
  sanitizeString,
} from '../lib/firebase';
import { getCurrentMonthKey, sha256Hex } from '../lib/format';
import {
  buildDefaultProfile,
  buildSeedBudgets,
  buildSeedGoals,
  buildSeedTransactions,
  buildSeedUdhaar,
} from '../data/seedData';
import {
  BudgetLimit,
  BudgetStatus,
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  LanguageMode,
  PaymentMethod,
  SavingsGoal,
  ThemeMode,
  Transaction,
  TransactionType,
  UdhaarDirection,
  UdhaarEntry,
  UserProfile,
} from '../types/finance';

const STORAGE_KEY = 'money_data_local_v1';
const BIOMETRIC_CRED_KEY = 'money_data_webauthn_cred_v1';

interface LocalStoreShape {
  profile: UserProfile;
  transactions: Transaction[];
  udhaar: UdhaarEntry[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
}

function loadLocalStore(): LocalStoreShape {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalStoreShape;
      if (parsed && parsed.profile && Array.isArray(parsed.transactions)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seed data
  }
  const uid = 'local_user';
  return {
    profile: buildDefaultProfile(uid),
    transactions: buildSeedTransactions(uid),
    udhaar: buildSeedUdhaar(uid),
    budgets: buildSeedBudgets(uid),
    goals: buildSeedGoals(uid),
  };
}

function saveLocalStore(data: LocalStoreShape) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}

interface MoneyDataContextValue {
  user: User | null;
  authReady: boolean;
  isCloudSynced: boolean;
  isLoadingData: boolean;
  profile: UserProfile;
  transactions: Transaction[];
  udhaar: UdhaarEntry[];
  budgets: BudgetLimit[];
  goals: SavingsGoal[];
  budgetStatuses: BudgetStatus[];
  activeBudgetAlerts: BudgetStatus[];
  allExpenseCategories: string[];
  allIncomeCategories: string[];
  isLocked: boolean;
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  pushToast: (message: string, tone?: ToastNotice['tone']) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  importLocalToCloud: () => Promise<void>;
  loadSampleData: () => Promise<void>;
  clearAllData: () => Promise<void>;
  addTransaction: (input: {
    type: TransactionType;
    amount: number;
    category: string;
    paymentMethod: PaymentMethod;
    note: string;
    date: string;
  }) => Promise<void>;
  updateTransaction: (
    id: string,
    input: {
      type: TransactionType;
      amount: number;
      category: string;
      paymentMethod: PaymentMethod;
      note: string;
      date: string;
    }
  ) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addUdhaar: (input: {
    personName: string;
    phone: string;
    direction: UdhaarDirection;
    amount: number;
    dueDate: string;
    reminderEnabled: boolean;
    note: string;
  }) => Promise<void>;
  updateUdhaar: (
    id: string,
    input: {
      personName: string;
      phone: string;
      direction: UdhaarDirection;
      amount: number;
      dueDate: string;
      reminderEnabled: boolean;
      note: string;
    }
  ) => Promise<void>;
  recordUdhaarPayment: (
    id: string,
    paymentAmount: number,
    alsoLogTransaction: boolean
  ) => Promise<void>;
  deleteUdhaar: (id: string) => Promise<void>;
  upsertBudget: (input: {
    id?: string;
    category: string;
    monthlyLimit: number;
    monthKey: string;
    alertAt80: boolean;
    alertAt100: boolean;
  }) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    category: string;
  }) => Promise<void>;
  updateGoal: (
    id: string,
    input: {
      name: string;
      targetAmount: number;
      targetDate: string;
      category: string;
    }
  ) => Promise<void>;
  contributeToGoal: (
    id: string,
    amount: number,
    alsoLogTransaction: boolean
  ) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  updatePreferences: (patch: {
    currency?: CurrencyCode;
    theme?: ThemeMode;
    language?: LanguageMode;
    monthlyBudgetCap?: number;
    customCategories?: string[];
  }) => Promise<void>;
  addCustomCategory: (name: string) => Promise<void>;
  removeCustomCategory: (name: string) => Promise<void>;
  setupPin: (pin: string) => Promise<void>;
  removePin: () => Promise<void>;
  lockApp: () => void;
  unlockWithPin: (pin: string) => Promise<boolean>;
  toggleBiometric: (enabled: boolean) => Promise<boolean>;
  unlockWithBiometric: () => Promise<boolean>;
}

const MoneyDataContext = createContext<MoneyDataContextValue | null>(null);

export function MoneyDataProvider({ children }: { children: React.ReactNode }) {
  const initialLocal = useMemo(() => loadLocalStore(), []);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(initialLocal.profile);
  const [transactions, setTransactions] = useState<Transaction[]>(initialLocal.transactions);
  const [udhaar, setUdhaar] = useState<UdhaarEntry[]>(initialLocal.udhaar);
  const [budgets, setBudgets] = useState<BudgetLimit[]>(initialLocal.budgets);
  const [goals, setGoals] = useState<SavingsGoal[]>(initialLocal.goals);
  const [isLocked, setIsLocked] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const isCloudSynced = Boolean(user);

  const pushToast = useCallback((message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = generateValidId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync theme to documentElement for Tailwind v4 dark:* utilities
  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  // Persist local mode changes to localStorage
  useEffect(() => {
    if (!user && authReady) {
      saveLocalStore({ profile, transactions, udhaar, budgets, goals });
    }
  }, [user, authReady, profile, transactions, udhaar, budgets, goals]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Ensure parent user document exists & attach Firestore real-time listeners when authenticated
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const local = loadLocalStore();
      setProfile(local.profile);
      setTransactions(local.transactions);
      setUdhaar(local.udhaar);
      setBudgets(local.budgets);
      setGoals(local.goals);
      setIsLoadingData(false);
      return;
    }

    let cancelled = false;
    const unsubscribers: Array<() => void> = [];
    const uid = user.uid;

    async function bootstrapCloudUser() {
      setIsLoadingData(true);
      const userDocPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const defaultProf = buildDefaultProfile(uid);
          await setDoc(userRef, {
            uid,
            currency: defaultProf.currency,
            theme: profile.theme,
            language: defaultProf.language,
            monthlyBudgetCap: defaultProf.monthlyBudgetCap,
            customCategories: defaultProf.customCategories,
            biometricEnabled: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, userDocPath);
      }

      if (cancelled) return;

      // 1. Profile listener
      unsubscribers.push(
        onSnapshot(
          userRef,
          (snap) => {
            if (snap.exists()) {
              const data = snap.data() as UserProfile;
              setProfile({
                uid: data.uid,
                currency: data.currency || 'INR',
                theme: data.theme || 'light',
                language: data.language || 'hinglish',
                monthlyBudgetCap: Number(data.monthlyBudgetCap) || 50000,
                customCategories: Array.isArray(data.customCategories) ? data.customCategories : [],
                pinHash: data.pinHash || undefined,
                biometricEnabled: Boolean(data.biometricEnabled),
              });
            }
          },
          (error) => handleFirestoreError(error, OperationType.GET, userDocPath)
        )
      );

      // 2. Transactions listener
      const txPath = `users/${uid}/transactions`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'users', uid, 'transactions'), where('userId', '==', uid)),
          (snap) => {
            const list: Transaction[] = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<Transaction, 'id'>) }))
              .sort((a, b) => b.date.localeCompare(a.date));
            setTransactions(list);
            setIsLoadingData(false);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, txPath)
        )
      );

      // 3. Udhaar listener
      const udhaarPath = `users/${uid}/udhaar`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'users', uid, 'udhaar'), where('userId', '==', uid)),
          (snap) => {
            const list: UdhaarEntry[] = snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as Omit<UdhaarEntry, 'id'>) }))
              .sort((a, b) => {
                if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
                return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
              });
            setUdhaar(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, udhaarPath)
        )
      );

      // 4. Budgets listener
      const budgetPath = `users/${uid}/budgets`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'users', uid, 'budgets'), where('userId', '==', uid)),
          (snap) => {
            const list: BudgetLimit[] = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<BudgetLimit, 'id'>),
            }));
            setBudgets(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, budgetPath)
        )
      );

      // 5. Goals listener
      const goalPath = `users/${uid}/goals`;
      unsubscribers.push(
        onSnapshot(
          query(collection(db, 'users', uid, 'goals'), where('userId', '==', uid)),
          (snap) => {
            const list: SavingsGoal[] = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<SavingsGoal, 'id'>),
            }));
            setGoals(list);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, goalPath)
        )
      );
    }

    bootstrapCloudUser();

    return () => {
      cancelled = true;
      unsubscribers.forEach((fn) => fn());
    };
  }, [authReady, user]);

  // Derived categories
  const allExpenseCategories = useMemo(() => {
    const merged = new Set<string>([...EXPENSE_CATEGORIES, ...(profile.customCategories || [])]);
    return Array.from(merged);
  }, [profile.customCategories]);

  const allIncomeCategories = useMemo(() => {
    const merged = new Set<string>([...INCOME_CATEGORIES, ...(profile.customCategories || [])]);
    return Array.from(merged);
  }, [profile.customCategories]);

  // Derived monthly budget statuses & alerts
  const currentMonthKey = getCurrentMonthKey();

  const budgetStatuses = useMemo<BudgetStatus[]>(() => {
    const monthlySpendByCategory = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(currentMonthKey)) {
        monthlySpendByCategory.set(
          tx.category,
          (monthlySpendByCategory.get(tx.category) || 0) + tx.amount
        );
      }
    }

    return budgets
      .filter((b) => b.monthKey === currentMonthKey)
      .map((budget) => {
        const spent = monthlySpendByCategory.get(budget.category) || 0;
        const percentage = budget.monthlyLimit > 0 ? (spent / budget.monthlyLimit) * 100 : 0;
        const remaining = budget.monthlyLimit - spent;
        const level: BudgetStatus['level'] =
          percentage >= 100 ? 'exceeded' : percentage >= 80 ? 'warning' : 'nominal';
        return { budget, spent, remaining, percentage, level };
      })
      .sort((a, b) => b.percentage - a.percentage);
  }, [budgets, transactions, currentMonthKey]);

  const activeBudgetAlerts = useMemo(
    () =>
      budgetStatuses.filter(
        (s) =>
          (s.level === 'exceeded' && s.budget.alertAt100) ||
          (s.level === 'warning' && s.budget.alertAt80)
      ),
    [budgetStatuses]
  );

  // Auth Actions
  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast('Signed in with Google. Cloud sync is now active.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        pushToast(`Sign-in failed: ${msg}`, 'error');
      }
    }
  }, [pushToast]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      setIsLocked(false);
      pushToast('Signed out. Switched back to local workspace.', 'info');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-out failed';
      pushToast(msg, 'error');
    }
  }, [pushToast]);

  // Helper to batch seed/import into Firestore
  const batchUploadToCloud = useCallback(
    async (
      uid: string,
      txs: Transaction[],
      uds: UdhaarEntry[],
      buds: BudgetLimit[],
      gls: SavingsGoal[]
    ) => {
      const batch = writeBatch(db);
      for (const tx of txs) {
        const id = generateValidId('tx');
        batch.set(doc(db, 'users', uid, 'transactions', id), {
          userId: uid,
          type: tx.type,
          amount: sanitizeAmount(tx.amount),
          category: sanitizeString(tx.category, 48) || 'Other',
          paymentMethod: tx.paymentMethod,
          note: sanitizeString(tx.note || '', 240),
          date: sanitizeString(tx.date, 32),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const u of uds) {
        const id = generateValidId('ud');
        batch.set(doc(db, 'users', uid, 'udhaar', id), {
          userId: uid,
          personName: sanitizeString(u.personName, 80) || 'Contact',
          phone: sanitizeString(u.phone || '', 24),
          direction: u.direction,
          amount: sanitizeAmount(u.amount),
          paidAmount: Math.min(sanitizeAmount(u.paidAmount, true), sanitizeAmount(u.amount)),
          dueDate: sanitizeString(u.dueDate || '', 32),
          reminderEnabled: Boolean(u.reminderEnabled),
          note: sanitizeString(u.note || '', 240),
          status: u.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const b of buds) {
        const id = generateValidId('bud');
        batch.set(doc(db, 'users', uid, 'budgets', id), {
          userId: uid,
          category: sanitizeString(b.category, 48) || 'Other',
          monthlyLimit: sanitizeAmount(b.monthlyLimit),
          monthKey: b.monthKey.slice(0, 7),
          alertAt80: Boolean(b.alertAt80),
          alertAt100: Boolean(b.alertAt100),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const g of gls) {
        const id = generateValidId('goal');
        batch.set(doc(db, 'users', uid, 'goals', id), {
          userId: uid,
          name: sanitizeString(g.name, 80) || 'Savings Goal',
          targetAmount: sanitizeAmount(g.targetAmount),
          currentAmount: sanitizeAmount(g.currentAmount, true),
          targetDate: sanitizeString(g.targetDate || '', 32),
          category: sanitizeString(g.category || 'General', 40),
          status: g.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}/*`);
      }
    },
    []
  );

  const importLocalToCloud = useCallback(async () => {
    if (!user) return;
    const local = loadLocalStore();
    await batchUploadToCloud(
      user.uid,
      local.transactions,
      local.udhaar,
      local.budgets,
      local.goals
    );
    pushToast('Local data backed up to your cloud account.', 'success');
  }, [user, batchUploadToCloud, pushToast]);

  const loadSampleData = useCallback(async () => {
    const uid = user ? user.uid : 'local_user';
    const seedTx = buildSeedTransactions(uid);
    const seedUd = buildSeedUdhaar(uid);
    const seedBud = buildSeedBudgets(uid);
    const seedGoal = buildSeedGoals(uid);

    if (user) {
      await batchUploadToCloud(uid, seedTx, seedUd, seedBud, seedGoal);
      pushToast('Sample INR dataset loaded into your cloud account.', 'success');
    } else {
      setTransactions(seedTx);
      setUdhaar(seedUd);
      setBudgets(seedBud);
      setGoals(seedGoal);
      pushToast('Sample INR dataset restored.', 'success');
    }
  }, [user, batchUploadToCloud, pushToast]);

  const clearAllData = useCallback(async () => {
    if (user) {
      const uid = user.uid;
      try {
        const batch = writeBatch(db);
        transactions.forEach((t) => batch.delete(doc(db, 'users', uid, 'transactions', t.id)));
        udhaar.forEach((u) => batch.delete(doc(db, 'users', uid, 'udhaar', u.id)));
        budgets.forEach((b) => batch.delete(doc(db, 'users', uid, 'budgets', b.id)));
        goals.forEach((g) => batch.delete(doc(db, 'users', uid, 'goals', g.id)));
        await batch.commit();
        pushToast('All cloud financial records cleared.', 'info');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `users/${uid}/*`);
      }
    } else {
      setTransactions([]);
      setUdhaar([]);
      setBudgets([]);
      setGoals([]);
      pushToast('Local financial records cleared.', 'info');
    }
  }, [user, transactions, udhaar, budgets, goals, pushToast]);

  // Transactions CRUD
  const addTransaction = useCallback(
    async (input: {
      type: TransactionType;
      amount: number;
      category: string;
      paymentMethod: PaymentMethod;
      note: string;
      date: string;
    }) => {
      const id = generateValidId('tx');
      const uid = user ? user.uid : 'local_user';
      const amount = sanitizeAmount(input.amount);
      const category = sanitizeString(input.category, 48) || 'Other';
      const note = sanitizeString(input.note, 240);
      const date = sanitizeString(input.date, 32);

      if (user) {
        const path = `users/${uid}/transactions/${id}`;
        try {
          await setDoc(doc(db, 'users', uid, 'transactions', id), {
            userId: uid,
            type: input.type,
            amount,
            category,
            paymentMethod: input.paymentMethod,
            note,
            date,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        setTransactions((prev) =>
          [
            {
              id,
              userId: uid,
              type: input.type,
              amount,
              category,
              paymentMethod: input.paymentMethod,
              note,
              date,
            },
            ...prev,
          ].sort((a, b) => b.date.localeCompare(a.date))
        );
      }

      // Check budget threshold alerts when logging an expense
      if (input.type === 'expense' && date.startsWith(currentMonthKey)) {
        const matchedBudget = budgets.find(
          (b) => b.category === category && b.monthKey === currentMonthKey
        );
        if (matchedBudget) {
          const priorSpent = transactions
            .filter(
              (t) =>
                t.type === 'expense' &&
                t.category === category &&
                t.date.startsWith(currentMonthKey)
            )
            .reduce((sum, t) => sum + t.amount, 0);
          const newPct = ((priorSpent + amount) / matchedBudget.monthlyLimit) * 100;
          if (newPct >= 100 && matchedBudget.alertAt100) {
            pushToast(
              `Budget alert: ${category} reached ${Math.round(newPct)}% of your monthly limit!`,
              'error'
            );
            return;
          }
          if (newPct >= 80 && matchedBudget.alertAt80) {
            pushToast(
              `Budget warning: ${category} is at ${Math.round(newPct)}% of your monthly limit.`,
              'warning'
            );
            return;
          }
        }
      }

      pushToast(
        input.type === 'income' ? 'Income logged successfully.' : 'Expense logged successfully.',
        'success'
      );
    },
    [user, budgets, transactions, currentMonthKey, pushToast]
  );

  const updateTransaction = useCallback(
    async (
      id: string,
      input: {
        type: TransactionType;
        amount: number;
        category: string;
        paymentMethod: PaymentMethod;
        note: string;
        date: string;
      }
    ) => {
      const amount = sanitizeAmount(input.amount);
      const category = sanitizeString(input.category, 48) || 'Other';
      const note = sanitizeString(input.note, 240);
      const date = sanitizeString(input.date, 32);

      if (user) {
        const path = `users/${user.uid}/transactions/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'transactions', id), {
            type: input.type,
            amount,
            category,
            paymentMethod: input.paymentMethod,
            note,
            date,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setTransactions((prev) =>
          prev
            .map((tx) =>
              tx.id === id
                ? { ...tx, type: input.type, amount, category, paymentMethod: input.paymentMethod, note, date }
                : tx
            )
            .sort((a, b) => b.date.localeCompare(a.date))
        );
      }
      pushToast('Transaction updated.', 'success');
    },
    [user, pushToast]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/transactions/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'transactions', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      }
      pushToast('Transaction deleted.', 'info');
    },
    [user, pushToast]
  );

  // Udhaar CRUD
  const addUdhaar = useCallback(
    async (input: {
      personName: string;
      phone: string;
      direction: UdhaarDirection;
      amount: number;
      dueDate: string;
      reminderEnabled: boolean;
      note: string;
    }) => {
      const id = generateValidId('ud');
      const uid = user ? user.uid : 'local_user';
      const payload: UdhaarEntry = {
        id,
        userId: uid,
        personName: sanitizeString(input.personName, 80) || 'Contact',
        phone: sanitizeString(input.phone, 24),
        direction: input.direction,
        amount: sanitizeAmount(input.amount),
        paidAmount: 0,
        dueDate: sanitizeString(input.dueDate, 32),
        reminderEnabled: Boolean(input.reminderEnabled),
        note: sanitizeString(input.note, 240),
        status: 'pending',
      };

      if (user) {
        const path = `users/${uid}/udhaar/${id}`;
        try {
          await setDoc(doc(db, 'users', uid, 'udhaar', id), {
            userId: uid,
            personName: payload.personName,
            phone: payload.phone,
            direction: payload.direction,
            amount: payload.amount,
            paidAmount: 0,
            dueDate: payload.dueDate,
            reminderEnabled: payload.reminderEnabled,
            note: payload.note,
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        setUdhaar((prev) => [payload, ...prev]);
      }
      pushToast(
        input.direction === 'lent'
          ? `Lent entry added for ${payload.personName}.`
          : `Borrowed entry added for ${payload.personName}.`,
        'success'
      );
    },
    [user, pushToast]
  );

  const updateUdhaar = useCallback(
    async (
      id: string,
      input: {
        personName: string;
        phone: string;
        direction: UdhaarDirection;
        amount: number;
        dueDate: string;
        reminderEnabled: boolean;
        note: string;
      }
    ) => {
      const existingItem = udhaar.find((u) => u.id === id);
      if (!existingItem || existingItem.status === 'settled') return;

      const safeAmount = Math.max(sanitizeAmount(input.amount), existingItem.paidAmount);
      const patch = {
        personName: sanitizeString(input.personName, 80) || existingItem.personName,
        phone: sanitizeString(input.phone, 24),
        direction: input.direction,
        amount: safeAmount,
        dueDate: sanitizeString(input.dueDate, 32),
        reminderEnabled: Boolean(input.reminderEnabled),
        note: sanitizeString(input.note, 240),
      };

      if (user) {
        const path = `users/${user.uid}/udhaar/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'udhaar', id), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setUdhaar((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
      }
      pushToast('Udhaar record updated.', 'success');
    },
    [user, udhaar, pushToast]
  );

  const recordUdhaarPayment = useCallback(
    async (id: string, paymentAmount: number, alsoLogTransaction: boolean) => {
      const target = udhaar.find((u) => u.id === id);
      if (!target || target.status === 'settled') return;

      const remaining = Math.max(0, target.amount - target.paidAmount);
      const applied = Math.min(sanitizeAmount(paymentAmount), remaining);
      const nextPaid = Number((target.paidAmount + applied).toFixed(2));
      const nextStatus = nextPaid >= target.amount ? 'settled' : 'pending';

      if (user) {
        const path = `users/${user.uid}/udhaar/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'udhaar', id), {
            paidAmount: nextPaid,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setUdhaar((prev) =>
          prev.map((u) =>
            u.id === id ? { ...u, paidAmount: nextPaid, status: nextStatus } : u
          )
        );
      }

      if (alsoLogTransaction && applied > 0) {
        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        await addTransaction({
          type: target.direction === 'lent' ? 'income' : 'expense',
          amount: applied,
          category: target.direction === 'lent' ? 'Udhaar Return' : 'Other',
          paymentMethod: 'UPI',
          note:
            target.direction === 'lent'
              ? `Udhaar repayment received from ${target.personName}`
              : `Udhaar repayment paid to ${target.personName}`,
          date: dateStr,
        });
      } else {
        pushToast(
          nextStatus === 'settled'
            ? `Settled udhaar with ${target.personName}.`
            : `Recorded payment for ${target.personName}.`,
          'success'
        );
      }
    },
    [user, udhaar, addTransaction, pushToast]
  );

  const deleteUdhaar = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/udhaar/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'udhaar', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setUdhaar((prev) => prev.filter((u) => u.id !== id));
      }
      pushToast('Udhaar entry deleted.', 'info');
    },
    [user, pushToast]
  );

  // Budgets CRUD
  const upsertBudget = useCallback(
    async (input: {
      id?: string;
      category: string;
      monthlyLimit: number;
      monthKey: string;
      alertAt80: boolean;
      alertAt100: boolean;
    }) => {
      const uid = user ? user.uid : 'local_user';
      const category = sanitizeString(input.category, 48) || 'Other';
      const monthlyLimit = sanitizeAmount(input.monthlyLimit);
      const monthKey = /^\d{4}-\d{2}$/.test(input.monthKey)
        ? input.monthKey
        : getCurrentMonthKey();

      const existingBudget =
        (input.id && budgets.find((b) => b.id === input.id)) ||
        budgets.find((b) => b.category === category && b.monthKey === monthKey);

      if (existingBudget) {
        if (user) {
          const path = `users/${uid}/budgets/${existingBudget.id}`;
          try {
            await updateDoc(doc(db, 'users', uid, 'budgets', existingBudget.id), {
              monthlyLimit,
              alertAt80: Boolean(input.alertAt80),
              alertAt100: Boolean(input.alertAt100),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, path);
          }
        } else {
          setBudgets((prev) =>
            prev.map((b) =>
              b.id === existingBudget.id
                ? {
                    ...b,
                    monthlyLimit,
                    alertAt80: Boolean(input.alertAt80),
                    alertAt100: Boolean(input.alertAt100),
                  }
                : b
            )
          );
        }
        pushToast(`Updated ${category} budget.`, 'success');
      } else {
        const id = generateValidId('bud');
        if (user) {
          const path = `users/${uid}/budgets/${id}`;
          try {
            await setDoc(doc(db, 'users', uid, 'budgets', id), {
              userId: uid,
              category,
              monthlyLimit,
              monthKey,
              alertAt80: Boolean(input.alertAt80),
              alertAt100: Boolean(input.alertAt100),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, path);
          }
        } else {
          setBudgets((prev) => [
            ...prev,
            {
              id,
              userId: uid,
              category,
              monthlyLimit,
              monthKey,
              alertAt80: Boolean(input.alertAt80),
              alertAt100: Boolean(input.alertAt100),
            },
          ]);
        }
        pushToast(`Budget created for ${category}.`, 'success');
      }
    },
    [user, budgets, pushToast]
  );

  const deleteBudget = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/budgets/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'budgets', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setBudgets((prev) => prev.filter((b) => b.id !== id));
      }
      pushToast('Budget removed.', 'info');
    },
    [user, pushToast]
  );

  // Goals CRUD
  const addGoal = useCallback(
    async (input: {
      name: string;
      targetAmount: number;
      currentAmount: number;
      targetDate: string;
      category: string;
    }) => {
      const id = generateValidId('goal');
      const uid = user ? user.uid : 'local_user';
      const targetAmount = sanitizeAmount(input.targetAmount);
      const currentAmount = sanitizeAmount(input.currentAmount, true);
      const status = currentAmount >= targetAmount ? 'completed' : 'active';
      const payload: SavingsGoal = {
        id,
        userId: uid,
        name: sanitizeString(input.name, 80) || 'Savings Goal',
        targetAmount,
        currentAmount,
        targetDate: sanitizeString(input.targetDate, 32),
        category: sanitizeString(input.category, 40) || 'General',
        status,
      };

      if (user) {
        const path = `users/${uid}/goals/${id}`;
        try {
          await setDoc(doc(db, 'users', uid, 'goals', id), {
            userId: uid,
            name: payload.name,
            targetAmount: payload.targetAmount,
            currentAmount: payload.currentAmount,
            targetDate: payload.targetDate,
            category: payload.category,
            status: payload.status,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      } else {
        setGoals((prev) => [payload, ...prev]);
      }
      pushToast(`Savings goal "${payload.name}" created.`, 'success');
    },
    [user, pushToast]
  );

  const updateGoal = useCallback(
    async (
      id: string,
      input: {
        name: string;
        targetAmount: number;
        targetDate: string;
        category: string;
      }
    ) => {
      const existingGoal = goals.find((g) => g.id === id);
      if (!existingGoal || existingGoal.status === 'completed') return;

      const patch = {
        name: sanitizeString(input.name, 80) || existingGoal.name,
        targetAmount: sanitizeAmount(input.targetAmount),
        targetDate: sanitizeString(input.targetDate, 32),
        category: sanitizeString(input.category, 40) || existingGoal.category,
      };

      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'goals', id), {
            ...patch,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
      }
      pushToast('Goal updated.', 'success');
    },
    [user, goals, pushToast]
  );

  const contributeToGoal = useCallback(
    async (id: string, amount: number, alsoLogTransaction: boolean) => {
      const target = goals.find((g) => g.id === id);
      if (!target || target.status === 'completed') return;

      const added = sanitizeAmount(amount);
      const nextCurrent = Number((target.currentAmount + added).toFixed(2));
      const nextStatus = nextCurrent >= target.targetAmount ? 'completed' : 'active';

      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await updateDoc(doc(db, 'users', user.uid, 'goals', id), {
            currentAmount: nextCurrent,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      } else {
        setGoals((prev) =>
          prev.map((g) =>
            g.id === id ? { ...g, currentAmount: nextCurrent, status: nextStatus } : g
          )
        );
      }

      if (alsoLogTransaction) {
        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        await addTransaction({
          type: 'expense',
          amount: added,
          category: 'Savings',
          paymentMethod: 'Bank Transfer',
          note: `Goal contribution: ${target.name}`,
          date: dateStr,
        });
      } else {
        pushToast(
          nextStatus === 'completed'
            ? `Goal "${target.name}" completed!`
            : `Contribution added to "${target.name}".`,
          'success'
        );
      }
    },
    [user, goals, addTransaction, pushToast]
  );

  const deleteGoal = useCallback(
    async (id: string) => {
      if (user) {
        const path = `users/${user.uid}/goals/${id}`;
        try {
          await deleteDoc(doc(db, 'users', user.uid, 'goals', id));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      } else {
        setGoals((prev) => prev.filter((g) => g.id !== id));
      }
      pushToast('Savings goal deleted.', 'info');
    },
    [user, pushToast]
  );

  // Preferences & Categories
  const updatePreferences = useCallback(
    async (patch: {
      currency?: CurrencyCode;
      theme?: ThemeMode;
      language?: LanguageMode;
      monthlyBudgetCap?: number;
      customCategories?: string[];
    }) => {
      const next: UserProfile = {
        ...profile,
        currency: patch.currency ?? profile.currency,
        theme: patch.theme ?? profile.theme,
        language: patch.language ?? profile.language,
        monthlyBudgetCap:
          patch.monthlyBudgetCap !== undefined
            ? sanitizeAmount(patch.monthlyBudgetCap, true)
            : profile.monthlyBudgetCap,
        customCategories:
          patch.customCategories !== undefined
            ? patch.customCategories.slice(0, 20).map((c) => sanitizeString(c, 48)).filter(Boolean)
            : profile.customCategories,
      };

      setProfile(next);

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            currency: next.currency,
            theme: next.theme,
            language: next.language,
            monthlyBudgetCap: next.monthlyBudgetCap,
            customCategories: next.customCategories,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
    },
    [user, profile]
  );

  const addCustomCategory = useCallback(
    async (name: string) => {
      const clean = sanitizeString(name, 48);
      if (!clean) return;
      if (profile.customCategories.length >= 20) {
        pushToast('Maximum of 20 custom categories reached.', 'warning');
        return;
      }
      if (
        allExpenseCategories.some((c) => c.toLowerCase() === clean.toLowerCase()) ||
        allIncomeCategories.some((c) => c.toLowerCase() === clean.toLowerCase())
      ) {
        pushToast('That category already exists.', 'warning');
        return;
      }
      await updatePreferences({
        customCategories: [...profile.customCategories, clean],
      });
      pushToast(`Category "${clean}" added.`, 'success');
    },
    [profile.customCategories, allExpenseCategories, allIncomeCategories, updatePreferences, pushToast]
  );

  const removeCustomCategory = useCallback(
    async (name: string) => {
      await updatePreferences({
        customCategories: profile.customCategories.filter((c) => c !== name),
      });
      pushToast(`Category "${name}" removed.`, 'info');
    },
    [profile.customCategories, updatePreferences, pushToast]
  );

  // Security: PIN & Biometric Lock
  const setupPin = useCallback(
    async (pin: string) => {
      if (!/^\d{4}$/.test(pin)) {
        pushToast('PIN must be exactly 4 digits.', 'error');
        return;
      }
      const hash = await sha256Hex(`moneydata:${pin}`);
      setProfile((prev) => ({ ...prev, pinHash: hash }));

      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            pinHash: hash,
            biometricEnabled: profile.biometricEnabled,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      pushToast('4-digit App Lock PIN enabled.', 'success');
    },
    [user, profile.biometricEnabled, pushToast]
  );

  const removePin = useCallback(async () => {
    setProfile((prev) => ({ ...prev, pinHash: undefined, biometricEnabled: false }));
    setIsLocked(false);
    localStorage.removeItem(BIOMETRIC_CRED_KEY);

    if (user) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          pinHash: '',
          biometricEnabled: false,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    pushToast('App Lock PIN disabled.', 'info');
  }, [user, pushToast]);

  const lockApp = useCallback(() => {
    if (!profile.pinHash) {
      pushToast('Set a 4-digit PIN first to lock the app.', 'warning');
      return;
    }
    setIsLocked(true);
  }, [profile.pinHash, pushToast]);

  const unlockWithPin = useCallback(
    async (pin: string) => {
      if (!profile.pinHash) {
        setIsLocked(false);
        return true;
      }
      const hash = await sha256Hex(`moneydata:${pin}`);
      if (hash === profile.pinHash) {
        setIsLocked(false);
        return true;
      }
      return false;
    },
    [profile.pinHash]
  );

  const toggleBiometric = useCallback(
    async (enabled: boolean) => {
      if (enabled) {
        if (
          typeof window === 'undefined' ||
          !window.PublicKeyCredential ||
          !navigator.credentials
        ) {
          pushToast('Biometric passkeys are not supported in this browser.', 'warning');
          return false;
        }
        try {
          const challenge = new Uint8Array(32);
          crypto.getRandomValues(challenge);
          const userIdBytes = new TextEncoder().encode(user?.uid || 'local_user');
          const cred = (await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: { name: 'Money Data' },
              user: {
                id: userIdBytes,
                name: user?.email || 'moneydata@local',
                displayName: user?.displayName || 'Money Data User',
              },
              pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required',
              },
              timeout: 30000,
            },
          })) as PublicKeyCredential | null;

          if (!cred) return false;
          localStorage.setItem(BIOMETRIC_CRED_KEY, cred.id);
        } catch {
          pushToast('Biometric enrollment was cancelled or unavailable on this device.', 'warning');
          return false;
        }
      } else {
        localStorage.removeItem(BIOMETRIC_CRED_KEY);
      }

      setProfile((prev) => ({ ...prev, biometricEnabled: enabled }));
      if (user) {
        const path = `users/${user.uid}`;
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            pinHash: profile.pinHash || '',
            biometricEnabled: enabled,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      pushToast(
        enabled ? 'Biometric unlock enabled.' : 'Biometric unlock disabled.',
        enabled ? 'success' : 'info'
      );
      return true;
    },
    [user, profile.pinHash, pushToast]
  );

  const unlockWithBiometric = useCallback(async () => {
    if (!window.PublicKeyCredential || !navigator.credentials) return false;
    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const assertion = await navigator.credentials.get({
        publicKey: {
          challenge,
          userVerification: 'required',
          timeout: 30000,
        },
      });
      if (assertion) {
        setIsLocked(false);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const value: MoneyDataContextValue = {
    user,
    authReady,
    isCloudSynced,
    isLoadingData,
    profile,
    transactions,
    udhaar,
    budgets,
    goals,
    budgetStatuses,
    activeBudgetAlerts,
    allExpenseCategories,
    allIncomeCategories,
    isLocked,
    toasts,
    dismissToast,
    pushToast,
    signInWithGoogle,
    signOutUser,
    importLocalToCloud,
    loadSampleData,
    clearAllData,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addUdhaar,
    updateUdhaar,
    recordUdhaarPayment,
    deleteUdhaar,
    upsertBudget,
    deleteBudget,
    addGoal,
    updateGoal,
    contributeToGoal,
    deleteGoal,
    updatePreferences,
    addCustomCategory,
    removeCustomCategory,
    setupPin,
    removePin,
    lockApp,
    unlockWithPin,
    toggleBiometric,
    unlockWithBiometric,
  };

  return <MoneyDataContext.Provider value={value}>{children}</MoneyDataContext.Provider>;
}

export function useMoneyData() {
  const ctx = useContext(MoneyDataContext);
  if (!ctx) throw new Error('useMoneyData must be used inside MoneyDataProvider');
  return ctx;
}
