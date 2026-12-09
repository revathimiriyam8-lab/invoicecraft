import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  FilePlus2,
  FileSpreadsheet,
  Receipt,
  Wallet,
} from 'lucide-react';
import type { AppData, NavSection } from '../types';
import {
  formatDate,
  formatMoneyFromSettings,
  getInvoiceFinancials,
  PAYMENT_METHOD_LABELS,
} from '../lib/calculations';
import { InvoiceStatusText } from './StatusText';

interface DashboardViewProps {
  data: AppData;
  onNavigate: (section: NavSection) => void;
  onOpenInvoice: (invoiceId: string) => void;
  onCreateInvoice: () => void;
  onCreateQuotation: () => void;
}

interface MonthBucket {
  key: string;
  label: string;
  invoiced: number;
  collected: number;
  expenses: number;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  onNavigate,
  onOpenInvoice,
  onCreateInvoice,
  onCreateQuotation,
}) => {
  const { invoices, clients, payments, expenses, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalInvoiced = 0;
    let paidAmount = 0;
    let paidCount = 0;
    let pendingAmount = 0;
    let pendingCount = 0;
    let overdueAmount = 0;
    let overdueCount = 0;

    const invoiceRows = invoices.map((inv) => {
      const fin = getInvoiceFinancials(inv, payments, templateSettings.currency.decimals);
      if (fin.computedStatus !== 'void' && fin.computedStatus !== 'draft') {
        totalInvoiced += fin.calc.grandTotal;
      }
      if (fin.computedStatus === 'paid') {
        paidCount += 1;
      }
      paidAmount += fin.amountPaid;

      if (fin.computedStatus === 'sent' || fin.computedStatus === 'partial') {
        pendingAmount += fin.balanceDue;
        pendingCount += 1;
      }
      if (fin.computedStatus === 'overdue') {
        overdueAmount += fin.balanceDue;
        overdueCount += 1;
      }
      return { inv, fin };
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

    return {
      totalInvoiced,
      paidAmount,
      paidCount,
      pendingAmount,
      pendingCount,
      overdueAmount,
      overdueCount,
      totalExpenses,
      invoiceRows,
    };
  }, [invoices, payments, expenses, templateSettings.currency.decimals]);

  // Build rolling 6-month revenue overview
  const monthlyData = useMemo<MonthBucket[]>(() => {
    const now = new Date();
    const buckets: MonthBucket[] = [];
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = dt.getFullYear();
      const m = dt.getMonth() + 1;
      const key = `${y}-${String(m).padStart(2, '0')}`;
      buckets.push({
        key,
        label: `${monthNames[m - 1]} ${String(y).slice(2)}`,
        invoiced: 0,
        collected: 0,
        expenses: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));

    for (const { inv, fin } of summary.invoiceRows) {
      if (fin.computedStatus === 'void' || fin.computedStatus === 'draft') continue;
      const key = inv.issueDate.slice(0, 7);
      const b = map.get(key);
      if (b) b.invoiced += fin.calc.grandTotal;
    }

    for (const p of payments) {
      const key = p.date.slice(0, 7);
      const b = map.get(key);
      if (b) b.collected += p.amount;
    }

    for (const e of expenses) {
      const key = e.date.slice(0, 7);
      const b = map.get(key);
      if (b) b.expenses += e.amount;
    }

    return buckets;
  }, [summary.invoiceRows, payments, expenses]);

  const maxChartVal = useMemo(() => {
    const max = Math.max(
      ...monthlyData.flatMap((m) => [m.invoiced, m.collected, m.expenses]),
      1000
    );
    return Math.ceil(max / 1000) * 1000;
  }, [monthlyData]);

  // Recent unified transactions (payments + issued invoices)
  const recentTransactions = useMemo(() => {
    const invMap = new Map(invoices.map((i) => [i.id, i]));
    const items: Array<{
      id: string;
      date: string;
      kind: 'Payment' | 'Invoice' | 'Expense';
      title: string;
      subtitle: string;
      amount: number;
      isInflow: boolean;
      invoiceId?: string;
    }> = [];

    payments.forEach((p) => {
      const inv = invMap.get(p.invoiceId);
      const client = inv ? clientMap.get(inv.clientId) : undefined;
      items.push({
        id: `tx-pay-${p.id}`,
        date: p.date,
        kind: 'Payment',
        title: client?.company || 'Client payment',
        subtitle: `${inv?.invoiceNumber || 'Invoice'} · ${PAYMENT_METHOD_LABELS[p.method]}`,
        amount: p.amount,
        isInflow: true,
        invoiceId: inv?.id,
      });
    });

    summary.invoiceRows.forEach(({ inv, fin }) => {
      const client = clientMap.get(inv.clientId);
      items.push({
        id: `tx-inv-${inv.id}`,
        date: inv.issueDate,
        kind: 'Invoice',
        title: client?.company || 'Unassigned client',
        subtitle: `${inv.invoiceNumber} · Due ${formatDate(inv.dueDate, templateSettings.dateFormat)}`,
        amount: fin.calc.grandTotal,
        isInflow: true,
        invoiceId: inv.id,
      });
    });

    expenses.slice(0, 6).forEach((e) => {
      items.push({
        id: `tx-exp-${e.id}`,
        date: e.date,
        kind: 'Expense',
        title: e.vendor,
        subtitle: `${e.category} · ${e.description}`,
        amount: e.amount,
        isInflow: false,
      });
    });

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }, [payments, summary.invoiceRows, expenses, invoices, clientMap, templateSettings.dateFormat]);

  const openReceivables = useMemo(() => {
    return summary.invoiceRows
      .filter(
        ({ fin }) =>
          fin.balanceDue > 0 &&
          fin.computedStatus !== 'draft' &&
          fin.computedStatus !== 'void'
      )
      .sort((a, b) => a.inv.dueDate.localeCompare(b.inv.dueDate))
      .slice(0, 5);
  }, [summary.invoiceRows]);

  const activeBucket = monthlyData.find((m) => m.key === hoveredMonth) || null;

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      {/* KPI Ledger Strip */}
      <section
        aria-label="Financial summary"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2]"
      >
        <div className="p-6">
          <div className="text-xs font-medium text-[#767A74]">Total invoiced</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#1E201E] tabular-nums tracking-tight">
            {fmt(summary.totalInvoiced)}
          </div>
          <div className="mt-1.5 text-xs text-[#767A74]">
            {invoices.filter((i) => i.status !== 'draft' && i.status !== 'void').length} issued
            invoices · {invoices.filter((i) => i.status === 'draft').length} draft
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-[#767A74]">Paid &amp; collected</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#2E6044] tabular-nums tracking-tight">
            {fmt(summary.paidAmount)}
          </div>
          <div className="mt-1.5 text-xs text-[#767A74]">
            {summary.paidCount} paid in full · {payments.length} manual receipts
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-[#767A74]">Pending payments</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#9A6316] tabular-nums tracking-tight">
            {fmt(summary.pendingAmount)}
          </div>
          <div className="mt-1.5 text-xs text-[#767A74]">
            {summary.pendingCount} open{' '}
            {summary.pendingCount === 1 ? 'invoice' : 'invoices'} within terms
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-[#767A74]">Overdue invoices</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#A6342A] tabular-nums tracking-tight">
            {fmt(summary.overdueAmount)}
          </div>
          <div className="mt-1.5 text-xs text-[#767A74]">
            {summary.overdueCount} past due ·{' '}
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-[#3B5E4B] hover:underline font-medium"
            >
              Record payment
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Revenue Chart + Receivables & Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
        {/* Monthly Revenue Overview */}
        <section className="xl:col-span-8 bg-[#FCFBF8] p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
                Monthly revenue overview
              </h2>
              <p className="text-xs text-[#767A74] mt-0.5">
                Six-month comparison of invoiced volume, recorded collections, and expenses
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#4E524D]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#1E201E] inline-block" />
                Invoiced
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#3B5E4B] inline-block" />
                Collected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#CFC9BC] inline-block" />
                Expenses
              </span>
            </div>
          </div>

          {/* Interactive SVG Grouped Bar Chart */}
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 660 230"
              className="w-full h-56 min-w-[460px]"
              role="img"
              aria-label="Monthly revenue bar chart"
            >
              {/* Horizontal gridlines */}
              {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
                const y = 190 - tick * 165;
                const val = Math.round(maxChartVal * tick);
                return (
                  <g key={tick}>
                    <line
                      x1="64"
                      x2="646"
                      y1={y}
                      y2={y}
                      stroke="#E9E5DC"
                      strokeWidth="1"
                    />
                    <text
                      x="56"
                      y={y + 4}
                      textAnchor="end"
                      fill="#767A74"
                      fontSize="10"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {val === 0
                        ? '0'
                        : `${templateSettings.currency.symbol}${
                            val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val
                          }`}
                    </text>
                  </g>
                );
              })}

              {/* Month columns */}
              {monthlyData.map((m, idx) => {
                const groupW = 576 / monthlyData.length;
                const baseX = 72 + idx * groupW;
                const barW = 16;
                const gap = 4;
                const hInv = (m.invoiced / maxChartVal) * 165;
                const hCol = (m.collected / maxChartVal) * 165;
                const hExp = (m.expenses / maxChartVal) * 165;
                const isHovered = hoveredMonth === m.key;

                return (
                  <g
                    key={m.key}
                    onMouseEnter={() => setHoveredMonth(m.key)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={baseX - 8}
                      y={16}
                      width={groupW - 6}
                      height={180}
                      fill={isHovered ? '#F2EFE7' : 'transparent'}
                      rx="2"
                    />
                    {/* Invoiced */}
                    <rect
                      x={baseX + 8}
                      y={190 - hInv}
                      width={barW}
                      height={Math.max(hInv, m.invoiced > 0 ? 2 : 0)}
                      fill="#1E201E"
                      rx="1"
                    />
                    {/* Collected */}
                    <rect
                      x={baseX + 8 + barW + gap}
                      y={190 - hCol}
                      width={barW}
                      height={Math.max(hCol, m.collected > 0 ? 2 : 0)}
                      fill="#3B5E4B"
                      rx="1"
                    />
                    {/* Expenses */}
                    <rect
                      x={baseX + 8 + (barW + gap) * 2}
                      y={190 - hExp}
                      width={barW}
                      height={Math.max(hExp, m.expenses > 0 ? 2 : 0)}
                      fill="#C6C0B2"
                      rx="1"
                    />
                    <text
                      x={baseX + 8 + barW * 1.5 + gap}
                      y={212}
                      textAnchor="middle"
                      fill={isHovered ? '#1E201E' : '#767A74'}
                      fontSize="11"
                      fontWeight={isHovered ? '600' : '400'}
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {m.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive footer readout */}
          <div className="mt-4 pt-3.5 border-t border-[#E9E5DC] flex flex-wrap items-center justify-between gap-4 text-xs">
            {activeBucket ? (
              <>
                <span className="font-medium text-[#1E201E]">{activeBucket.label} breakdown</span>
                <div className="flex flex-wrap items-center gap-5 font-mono tabular-nums text-[#4E524D]">
                  <span>Invoiced: {fmt(activeBucket.invoiced)}</span>
                  <span className="text-[#2E6044]">
                    Collected: {fmt(activeBucket.collected)}
                  </span>
                  <span>Expenses: {fmt(activeBucket.expenses)}</span>
                </div>
              </>
            ) : (
              <>
                <span className="text-[#767A74]">
                  Hover over any month to inspect invoiced, collected, and expense totals
                </span>
                <span className="font-mono tabular-nums text-[#4E524D]">
                  Total expenses recorded: {fmt(summary.totalExpenses)}
                </span>
              </>
            )}
          </div>
        </section>

        {/* Quick Actions & Receivables Watchlist */}
        <section className="xl:col-span-4 bg-[#FCFBF8] p-6 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">Quick actions</h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onCreateInvoice}
                className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#1E201E] hover:bg-[#323632] rounded-sm transition-colors whitespace-nowrap"
              >
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                New invoice
              </button>
              <button
                type="button"
                onClick={onCreateQuotation}
                className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-[#3B5E4B]" />
                New quotation
              </button>
              <button
                type="button"
                onClick={() => onNavigate('payments')}
                className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 shrink-0 text-[#3B5E4B]" />
                Record payment
              </button>
              <button
                type="button"
                onClick={() => onNavigate('expenses')}
                className="flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors whitespace-nowrap"
              >
                <Receipt className="w-3.5 h-3.5 shrink-0 text-[#3B5E4B]" />
                Log expense
              </button>
            </div>
          </div>

          <div className="pt-5 border-t border-[#E9E5DC] flex-1 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#1E201E]">Open receivables</h3>
              <button
                type="button"
                onClick={() => onNavigate('invoices')}
                className="text-xs font-medium text-[#3B5E4B] hover:underline"
              >
                View all
              </button>
            </div>

            {openReceivables.length === 0 ? (
              <p className="text-xs text-[#767A74] py-4">
                All issued invoices are settled. No outstanding receivables.
              </p>
            ) : (
              <ul className="divide-y divide-[#E9E5DC] flex-1">
                {openReceivables.map(({ inv, fin }) => {
                  const client = clientMap.get(inv.clientId);
                  return (
                    <li key={inv.id} className="py-2.5 first:pt-0 last:pb-0">
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(inv.id)}
                        className="w-full text-left group flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#1E201E] group-hover:text-[#3B5E4B] truncate">
                            {client?.company || 'Unassigned client'}
                          </div>
                          <div className="text-[11px] text-[#767A74] font-mono tabular-nums mt-0.5">
                            {inv.invoiceNumber} ·{' '}
                            <InvoiceStatusText
                              status={fin.computedStatus}
                              daysOverdue={fin.daysOverdue}
                            />
                          </div>
                        </div>
                        <div className="font-mono text-xs font-semibold text-[#1E201E] tabular-nums shrink-0">
                          {fmt(fin.balanceDue)}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="bg-[#FCFBF8]">
        <div className="px-6 py-4 border-b border-[#E2DDD2] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">Recent transactions</h2>
            <p className="text-xs text-[#767A74] mt-0.5">
              Latest invoices issued, manual payments recorded, and business expenses
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#3B5E4B] hover:underline whitespace-nowrap shrink-0"
          >
            Financial reports
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-[#4E524D]">No transactions recorded yet.</p>
            <button
              type="button"
              onClick={onCreateInvoice}
              className="mt-3 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors"
            >
              Create first invoice
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Party / Description</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-sm">
                {recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-[#F6F4EE]/60 transition-colors"
                  >
                    <td className="py-3 px-6 font-mono text-xs text-[#4E524D] whitespace-nowrap tabular-nums">
                      {formatDate(tx.date, templateSettings.dateFormat)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          tx.kind === 'Payment'
                            ? 'text-[#2E6044]'
                            : tx.kind === 'Expense'
                              ? 'text-[#A6342A]'
                              : 'text-[#4E524D]'
                        }
                      >
                        {tx.kind}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {tx.invoiceId ? (
                        <button
                          type="button"
                          onClick={() => onOpenInvoice(tx.invoiceId!)}
                          className="text-left group"
                        >
                          <div className="text-xs font-semibold text-[#1E201E] group-hover:text-[#3B5E4B]">
                            {tx.title}
                          </div>
                          <div className="text-[11px] text-[#767A74] truncate max-w-md">
                            {tx.subtitle}
                          </div>
                        </button>
                      ) : (
                        <div>
                          <div className="text-xs font-semibold text-[#1E201E]">{tx.title}</div>
                          <div className="text-[11px] text-[#767A74] truncate max-w-md">
                            {tx.subtitle}
                          </div>
                        </div>
                      )}
                    </td>
                    <td
                      className={`py-3 px-6 text-right font-mono text-xs font-semibold whitespace-nowrap tabular-nums ${
                        tx.kind === 'Payment'
                          ? 'text-[#2E6044]'
                          : tx.kind === 'Expense'
                            ? 'text-[#A6342A]'
                            : 'text-[#1E201E]'
                      }`}
                    >
                      {tx.kind === 'Payment' ? '+' : tx.kind === 'Expense' ? '-' : ''}
                      {fmt(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
// PR #055: feat(workspace): add core definitions & types in DashboardView.tsx [part 1/5]
// PR #056: feat(workspace): add primary logic & state handlers in DashboardView.tsx [part 2/5]
// PR #057: feat(workspace): add edge cases, helpers & integration in DashboardView.tsx [part 3/5]
// PR #058: feat(workspace): add UI bindings & interactions in DashboardView.tsx [part 4/5]
// PR #059: feat(workspace): add advanced features & exports in DashboardView.tsx [part 5/5]
