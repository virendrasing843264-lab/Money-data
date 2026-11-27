import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  BudgetStatus,
  CURRENCIES,
  CurrencyCode,
  SavingsGoal,
  Transaction,
  UdhaarEntry,
} from '../types/finance';

export function formatMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: cfg.maxFractionDigits,
  }).format(abs);
  return `${sign}${cfg.symbol}${formatted}`;
}

export function formatCompactMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (currency === 'INR') {
    if (abs >= 10000000) return `${sign}${cfg.symbol}${(abs / 10000000).toFixed(1)}Cr`;
    if (abs >= 100000) return `${sign}${cfg.symbol}${(abs / 100000).toFixed(1)}L`;
    if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }
  if (abs >= 1000000) return `${sign}${cfg.symbol}${(abs / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}${cfg.symbol}${(abs / 1000).toFixed(1)}k`;
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNowDateTimeLocal(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const hours = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayDateTime(isoDateTime: string): string {
  if (!isoDateTime) return '—';
  const parsed = new Date(isoDateTime);
  if (Number.isNaN(parsed.getTime())) return isoDateTime;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function exportTransactionsToCSV(
  transactions: Transaction[],
  currency: CurrencyCode,
  periodLabel: string
): void {
  const headers = ['Date', 'Type', 'Category', 'Payment Method', `Amount (${currency})`, 'Note'];
  const rows = transactions.map((tx) => [
    tx.date.replace('T', ' '),
    tx.type === 'income' ? 'Income' : 'Expense',
    tx.category,
    tx.paymentMethod,
    tx.type === 'income' ? tx.amount.toFixed(2) : (-tx.amount).toFixed(2),
    `"${(tx.note || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `money-data-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportReportToPDF(params: {
  transactions: Transaction[];
  budgetStatuses: BudgetStatus[];
  udhaar: UdhaarEntry[];
  goals: SavingsGoal[];
  currency: CurrencyCode;
  periodLabel: string;
  totalIncome: number;
  totalExpense: number;
  netSavings: number;
}): void {
  const {
    transactions,
    budgetStatuses,
    udhaar,
    goals,
    currency,
    periodLabel,
    totalIncome,
    totalExpense,
    netSavings,
  } = params;

  const docPdf = new jsPDF();
  const currencyPrefix = currency === 'INR' ? 'INR ' : `${CURRENCIES[currency].symbol}`;
  const fmtPdf = (val: number) => {
    const sign = val < 0 ? '-' : '';
    const num = new Intl.NumberFormat(CURRENCIES[currency].locale, {
      maximumFractionDigits: CURRENCIES[currency].maxFractionDigits,
    }).format(Math.abs(val));
    return `${sign}${currencyPrefix}${num}`;
  };

  // Header
  docPdf.setFontSize(18);
  docPdf.setTextColor(15, 23, 42);
  docPdf.text('Money Data — Financial Statement', 14, 20);

  docPdf.setFontSize(10);
  docPdf.setTextColor(100, 116, 139);
  docPdf.text(`Period: ${periodLabel}   |   Generated: ${new Date().toLocaleDateString('en-IN')}`, 14, 27);

  // Summary Table
  autoTable(docPdf, {
    startY: 33,
    head: [['Metric', 'Amount']],
    body: [
      ['Total Income', fmtPdf(totalIncome)],
      ['Total Expenses', fmtPdf(totalExpense)],
      ['Net Cash Flow', fmtPdf(netSavings)],
      ['Transactions Count', String(transactions.length)],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    styles: { fontSize: 9 },
  });

  // Transactions Table
  const lastY1 = (docPdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 72;
  docPdf.setFontSize(12);
  docPdf.setTextColor(15, 23, 42);
  docPdf.text('Transactions Ledger', 14, lastY1 + 10);

  autoTable(docPdf, {
    startY: lastY1 + 14,
    head: [['Date', 'Type', 'Category', 'Method', 'Note', 'Amount']],
    body: transactions.map((tx) => [
      tx.date.slice(0, 10),
      tx.type === 'income' ? 'Income' : 'Expense',
      tx.category,
      tx.paymentMethod,
      tx.note || '-',
      `${tx.type === 'income' ? '+' : '-'}${fmtPdf(tx.amount)}`,
    ]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    styles: { fontSize: 8 },
  });

  // Budgets Section (if present)
  if (budgetStatuses.length > 0) {
    const lastY2 = (docPdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 120;
    docPdf.setFontSize(12);
    docPdf.setTextColor(15, 23, 42);
    docPdf.text('Category Budgets Summary', 14, lastY2 + 10);

    autoTable(docPdf, {
      startY: lastY2 + 14,
      head: [['Category', 'Monthly Limit', 'Spent', 'Utilization', 'Status']],
      body: budgetStatuses.map((b) => [
        b.budget.category,
        fmtPdf(b.budget.monthlyLimit),
        fmtPdf(b.spent),
        `${Math.round(b.percentage)}%`,
        b.level === 'exceeded' ? 'Exceeded (100%+)' : b.level === 'warning' ? 'Warning (80%+)' : 'On Track',
      ]),
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      styles: { fontSize: 8 },
    });
  }

  // Udhaar & Goals summary footer if space allows
  const pendingUdhaar = udhaar.filter((u) => u.status === 'pending');
  if (pendingUdhaar.length > 0 || goals.length > 0) {
    const lastY3 = (docPdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 180;
    const totalLent = pendingUdhaar
      .filter((u) => u.direction === 'lent')
      .reduce((acc, u) => acc + (u.amount - u.paidAmount), 0);
    const totalBorrowed = pendingUdhaar
      .filter((u) => u.direction === 'borrowed')
      .reduce((acc, u) => acc + (u.amount - u.paidAmount), 0);
    const totalSavedGoals = goals.reduce((acc, g) => acc + g.currentAmount, 0);

    docPdf.setFontSize(10);
    docPdf.setTextColor(71, 85, 105);
    docPdf.text(
      `Pending Udhaar Receivable: ${fmtPdf(totalLent)}   |   Pending Payable: ${fmtPdf(totalBorrowed)}   |   Savings Goals Pool: ${fmtPdf(totalSavedGoals)}`,
      14,
      Math.min(lastY3 + 12, 282)
    );
  }

  docPdf.save(`money-data-report-${periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}
