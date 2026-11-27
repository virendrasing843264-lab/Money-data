export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'SGD' | 'JPY';
export type ThemeMode = 'light' | 'dark';
export type LanguageMode = 'en' | 'hinglish';
export type TransactionType = 'income' | 'expense';
export type PaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Wallet';
export type UdhaarDirection = 'lent' | 'borrowed';
export type UdhaarStatus = 'pending' | 'settled';
export type GoalStatus = 'active' | 'completed';

export type NavTab =
  | 'dashboard'
  | 'transactions'
  | 'udhaar'
  | 'budgets'
  | 'goals'
  | 'reports'
  | 'security'
  | 'blueprint';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  maxFractionDigits: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', maxFractionDigits: 0 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', maxFractionDigits: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'de-DE', maxFractionDigits: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', maxFractionDigits: 2 },
  AED: { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', locale: 'en-AE', maxFractionDigits: 2 },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', locale: 'en-SG', maxFractionDigits: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', locale: 'ja-JP', maxFractionDigits: 0 },
};

export const EXPENSE_CATEGORIES = [
  'Food',
  'Groceries',
  'Travel',
  'Bills',
  'Rent',
  'Shopping',
  'Health',
  'Entertainment',
  'Education',
  'Savings',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Business',
  'Freelance',
  'Investment',
  'Udhaar Return',
  'Gift',
  'Other',
] as const;

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Card',
  'Bank Transfer',
  'Wallet',
];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#0f766e',
  Groceries: '#16a34a',
  Travel: '#0284c7',
  Bills: '#d97706',
  Rent: '#4f46e5',
  Shopping: '#e11d48',
  Health: '#0891b2',
  Entertainment: '#7c3aed',
  Education: '#2563eb',
  Savings: '#059669',
  Salary: '#16a34a',
  Business: '#0d9488',
  Freelance: '#0284c7',
  Investment: '#4f46e5',
  'Udhaar Return': '#65a30d',
  Gift: '#db2777',
  Other: '#64748b',
};

export interface UserProfile {
  uid: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  language: LanguageMode;
  monthlyBudgetCap: number;
  customCategories: string[];
  pinHash?: string;
  biometricEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  paymentMethod: PaymentMethod;
  note: string;
  date: string; // YYYY-MM-DDTHH:mm
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UdhaarEntry {
  id: string;
  userId: string;
  personName: string;
  phone: string;
  direction: UdhaarDirection;
  amount: number;
  paidAmount: number;
  dueDate: string; // YYYY-MM-DD
  reminderEnabled: boolean;
  note: string;
  status: UdhaarStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetLimit {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  monthKey: string; // YYYY-MM
  alertAt80: boolean;
  alertAt100: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  category: string;
  status: GoalStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BudgetStatus {
  budget: BudgetLimit;
  spent: number;
  remaining: number;
  percentage: number;
  level: 'nominal' | 'warning' | 'exceeded';
}
