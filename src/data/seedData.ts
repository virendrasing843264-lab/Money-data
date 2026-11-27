import { BudgetLimit, SavingsGoal, Transaction, UdhaarEntry, UserProfile } from '../types/finance';
import { getCurrentMonthKey } from '../lib/format';

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function buildDefaultProfile(uid: string): UserProfile {
  return {
    uid,
    currency: 'INR',
    theme: 'light',
    language: 'hinglish',
    monthlyBudgetCap: 55000,
    customCategories: ['Chai & Snacks', 'Subscriptions'],
    biometricEnabled: false,
  };
}

export function buildSeedTransactions(uid: string): Transaction[] {
  const m0 = getCurrentMonthKey();
  const m1 = shiftMonth(m0, -1);
  const m2 = shiftMonth(m0, -2);
  const m3 = shiftMonth(m0, -3);
  const m4 = shiftMonth(m0, -4);
  const m5 = shiftMonth(m0, -5);

  return [
    // Current month (rich, realistic INR entries)
    {
      id: 'tx_seed_01',
      userId: uid,
      type: 'income',
      amount: 92000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Monthly salary credit',
      date: `${m0}-01T09:30`,
    },
    {
      id: 'tx_seed_02',
      userId: uid,
      type: 'expense',
      amount: 18500,
      category: 'Rent',
      paymentMethod: 'UPI',
      note: '2BHK apartment monthly rent',
      date: `${m0}-02T10:15`,
    },
    {
      id: 'tx_seed_03',
      userId: uid,
      type: 'expense',
      amount: 4650,
      category: 'Groceries',
      paymentMethod: 'UPI',
      note: 'Monthly staples, vegetables & dairy',
      date: `${m0}-05T18:40`,
    },
    {
      id: 'tx_seed_04',
      userId: uid,
      type: 'expense',
      amount: 3420,
      category: 'Bills',
      paymentMethod: 'UPI',
      note: 'Electricity, broadband & mobile recharge',
      date: `${m0}-07T11:20`,
    },
    {
      id: 'tx_seed_05',
      userId: uid,
      type: 'income',
      amount: 18500,
      category: 'Freelance',
      paymentMethod: 'Bank Transfer',
      note: 'UI design consultation milestone',
      date: `${m0}-10T16:00`,
    },
    {
      id: 'tx_seed_06',
      userId: uid,
      type: 'expense',
      amount: 4280,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Team lunch, coffee & weekend dinner',
      date: `${m0}-12T20:10`,
    },
    {
      id: 'tx_seed_07',
      userId: uid,
      type: 'expense',
      amount: 6400,
      category: 'Shopping',
      paymentMethod: 'Card',
      note: 'Running shoes & winter jacket',
      date: `${m0}-15T14:35`,
    },
    {
      id: 'tx_seed_08',
      userId: uid,
      type: 'expense',
      amount: 3850,
      category: 'Travel',
      paymentMethod: 'UPI',
      note: 'Fuel refill, metro card & airport cab',
      date: `${m0}-18T08:50`,
    },
    {
      id: 'tx_seed_09',
      userId: uid,
      type: 'expense',
      amount: 2150,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Biryani & family takeout',
      date: `${m0}-22T19:45`,
    },
    {
      id: 'tx_seed_10',
      userId: uid,
      type: 'expense',
      amount: 1680,
      category: 'Health',
      paymentMethod: 'Card',
      note: 'Pharmacy & dental checkup',
      date: `${m0}-24T12:15`,
    },
    {
      id: 'tx_seed_11',
      userId: uid,
      type: 'expense',
      amount: 1290,
      category: 'Entertainment',
      paymentMethod: 'UPI',
      note: 'Movie tickets & streaming plan',
      date: `${m0}-26T21:00`,
    },
    // Prior 5 months for 6-month trend bar chart
    {
      id: 'tx_seed_m1_in',
      userId: uid,
      type: 'income',
      amount: 102000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Salary + festive bonus',
      date: `${m1}-01T09:30`,
    },
    {
      id: 'tx_seed_m1_ex',
      userId: uid,
      type: 'expense',
      amount: 54200,
      category: 'Shopping',
      paymentMethod: 'Card',
      note: 'Monthly living & festival expenses',
      date: `${m1}-14T15:00`,
    },
    {
      id: 'tx_seed_m2_in',
      userId: uid,
      type: 'income',
      amount: 95000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Monthly salary credit',
      date: `${m2}-01T09:30`,
    },
    {
      id: 'tx_seed_m2_ex',
      userId: uid,
      type: 'expense',
      amount: 46800,
      category: 'Rent',
      paymentMethod: 'UPI',
      note: 'Rent, groceries & travel expenses',
      date: `${m2}-12T12:00`,
    },
    {
      id: 'tx_seed_m3_in',
      userId: uid,
      type: 'income',
      amount: 98000,
      category: 'Business',
      paymentMethod: 'Bank Transfer',
      note: 'Salary + weekend workshop fee',
      date: `${m3}-02T10:00`,
    },
    {
      id: 'tx_seed_m3_ex',
      userId: uid,
      type: 'expense',
      amount: 49500,
      category: 'Travel',
      paymentMethod: 'Card',
      note: 'Living expenses & short road trip',
      date: `${m3}-19T18:00`,
    },
    {
      id: 'tx_seed_m4_in',
      userId: uid,
      type: 'income',
      amount: 92000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Monthly salary credit',
      date: `${m4}-01T09:30`,
    },
    {
      id: 'tx_seed_m4_ex',
      userId: uid,
      type: 'expense',
      amount: 43100,
      category: 'Bills',
      paymentMethod: 'UPI',
      note: 'Rent, utilities & daily expenses',
      date: `${m4}-16T11:30`,
    },
    {
      id: 'tx_seed_m5_in',
      userId: uid,
      type: 'income',
      amount: 90000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Monthly salary credit',
      date: `${m5}-01T09:30`,
    },
    {
      id: 'tx_seed_m5_ex',
      userId: uid,
      type: 'expense',
      amount: 47900,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Rent, dining & regular household costs',
      date: `${m5}-15T13:20`,
    },
  ];
}

export function buildSeedBudgets(uid: string): BudgetLimit[] {
  const m0 = getCurrentMonthKey();
  return [
    {
      id: 'bud_seed_food',
      userId: uid,
      category: 'Food',
      monthlyLimit: 7500, // 6430 spent -> 86% (Warning >= 80%)
      monthKey: m0,
      alertAt80: true,
      alertAt100: true,
    },
    {
      id: 'bud_seed_shopping',
      userId: uid,
      category: 'Shopping',
      monthlyLimit: 6000, // 6400 spent -> 107% (Exceeded >= 100%)
      monthKey: m0,
      alertAt80: true,
      alertAt100: true,
    },
    {
      id: 'bud_seed_groceries',
      userId: uid,
      category: 'Groceries',
      monthlyLimit: 7000, // 4650 spent -> 66% (On track)
      monthKey: m0,
      alertAt80: true,
      alertAt100: true,
    },
    {
      id: 'bud_seed_travel',
      userId: uid,
      category: 'Travel',
      monthlyLimit: 5000, // 3850 spent -> 77% (On track)
      monthKey: m0,
      alertAt80: true,
      alertAt100: true,
    },
    {
      id: 'bud_seed_bills',
      userId: uid,
      category: 'Bills',
      monthlyLimit: 4500, // 3420 spent -> 76% (On track)
      monthKey: m0,
      alertAt80: true,
      alertAt100: true,
    },
  ];
}

export function buildSeedUdhaar(uid: string): UdhaarEntry[] {
  const m0 = getCurrentMonthKey();
  return [
    {
      id: 'ud_seed_01',
      userId: uid,
      personName: 'Rohan Sharma',
      phone: '+91 98765 43210',
      direction: 'lent',
      amount: 8500,
      paidAmount: 2500,
      dueDate: `${m0}-30`,
      reminderEnabled: true,
      note: 'Concert tickets & hotel split',
      status: 'pending',
    },
    {
      id: 'ud_seed_02',
      userId: uid,
      personName: 'Ananya Verma',
      phone: '+91 98112 34567',
      direction: 'lent',
      amount: 4000,
      paidAmount: 0,
      dueDate: `${m0}-20`, // Overdue reminder demo
      reminderEnabled: true,
      note: 'Emergency cab & flight booking help',
      status: 'pending',
    },
    {
      id: 'ud_seed_03',
      userId: uid,
      personName: 'Vikram Patel',
      phone: '+91 99201 77889',
      direction: 'borrowed',
      amount: 3200,
      paidAmount: 1000,
      dueDate: `${m0}-29`,
      reminderEnabled: true,
      note: 'Shared office farewell gift contribution',
      status: 'pending',
    },
    {
      id: 'ud_seed_04',
      userId: uid,
      personName: 'Priya Nair',
      phone: '+91 97654 22110',
      direction: 'lent',
      amount: 5000,
      paidAmount: 5000,
      dueDate: `${m0}-10`,
      reminderEnabled: false,
      note: 'Home appliance deposit',
      status: 'settled',
    },
  ];
}

export function buildSeedGoals(uid: string): SavingsGoal[] {
  return [
    {
      id: 'goal_seed_01',
      userId: uid,
      name: 'Emergency Fund (6 Months)',
      targetAmount: 300000,
      currentAmount: 195000,
      targetDate: '2027-06-30',
      category: 'Safety Net',
      status: 'active',
    },
    {
      id: 'goal_seed_02',
      userId: uid,
      name: 'New Smartphone Upgrade',
      targetAmount: 65000,
      currentAmount: 48000,
      targetDate: '2027-02-15',
      category: 'Gadgets',
      status: 'active',
    },
    {
      id: 'goal_seed_03',
      userId: uid,
      name: 'Goa & Kerala Vacation',
      targetAmount: 45000,
      currentAmount: 27500,
      targetDate: '2027-04-10',
      category: 'Travel',
      status: 'active',
    },
    {
      id: 'goal_seed_04',
      userId: uid,
      name: 'Annual Health Insurance Buffer',
      targetAmount: 25000,
      currentAmount: 25000,
      targetDate: '2026-11-15',
      category: 'Insurance',
      status: 'completed',
    },
  ];
}
