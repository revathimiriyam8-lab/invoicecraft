import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import type { AppData } from '../types';
import {
  addDaysISO,
  formatDate,
  formatMoneyFromSettings,
  getInvoiceFinancials,
  getTodayISO,
} from '../lib/calculations';
import { downloadCsv } from '../lib/exporters';
import { InvoiceStatusText } from './StatusText';

interface ReportsViewProps {
  data: AppData;
  onOpenInvoice: (invoiceId: string) => void;
}

type ReportTab = 'revenue' | 'outstanding' | 'tax' | 'expenses' | 'clients';
type DateRangePreset = 'all' | 'ytd' | '90d' | 'month' | 'custom';

export const ReportsView: React.FC<ReportsViewProps> = ({ data, onOpenInvoice }) => {
  const { invoices, clients, payments, expenses, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const dec = templateSettings.currency.decimals;
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [activeTab, setActiveTab] = useState<ReportTab>('revenue');
  const [rangePreset, setRangePreset] = useState<DateRangePreset>('all');
  const [customStart, setCustomStart] = useState(() => addDaysISO(getTodayISO(), -90));
  const [customEnd, setCustomEnd] = useState(() => getTodayISO());

  const dateBounds = useMemo(() => {
    const today = getTodayISO();
    if (rangePreset === 'all') return { start: '0000-01-01', end: '9999-12-31' };
    if (rangePreset === 'ytd') return { start: `${today.slice(0, 4)}-01-01`, end: today };
    if (rangePreset === '90d') return { start: addDaysISO(today, -90), end: today };
    if (rangePreset === 'month') return { start: `${today.slice(0, 7)}-01`, end: today };
    return { start: customStart || '0000-01-01', end: customEnd || '9999-12-31' };
  }, [rangePreset, customStart, customEnd]);

  const inRange = (iso: string) => iso >= dateBounds.start && iso <= dateBounds.end;

  const rangedInvoices = useMemo(
    () =>
      invoices
        .filter((i) => i.status !== 'void' && i.status !== 'draft' && inRange(i.issueDate))
        .map((inv) => ({
          inv,
          client: clientMap.get(inv.clientId),
          fin: getInvoiceFinancials(inv, payments, dec),
        })),
    [invoices, payments, clientMap, dec, dateBounds]
  );

  const rangedPayments = useMemo(
    () => payments.filter((p) => inRange(p.date)),
    [payments, dateBounds]
  );

  const rangedExpenses = useMemo(
    () => expenses.filter((e) => inRange(e.date)),
    [expenses, dateBounds]
  );

  const revenueReport = useMemo(() => {
    const map = new Map<
      string,
      { month: string; invoiced: number; collected: number; expenses: number }
    >();
    const ensure = (m: string) => {
      if (!map.has(m)) map.set(m, { month: m, invoiced: 0, collected: 0, expenses: 0 });
      return map.get(m)!;
    };
    rangedInvoices.forEach(({ inv, fin }) => {
      ensure(inv.issueDate.slice(0, 7)).invoiced += fin.calc.grandTotal;
    });
    rangedPayments.forEach((p) => {
      ensure(p.date.slice(0, 7)).collected += p.amount;
    });
    rangedExpenses.forEach((e) => {
      ensure(e.date.slice(0, 7)).expenses += e.amount;
    });
    const rows = Array.from(map.values()).sort((a, b) => b.month.localeCompare(a.month));
    const totals = rows.reduce(
      (acc, r) => ({
        invoiced: acc.invoiced + r.invoiced,
        collected: acc.collected + r.collected,
        expenses: acc.expenses + r.expenses,
      }),
      { invoiced: 0, collected: 0, expenses: 0 }
    );
    return { rows, totals };
  }, [rangedInvoices, rangedPayments, rangedExpenses]);

  const outstandingReport = useMemo(() => {
    const open = invoices
      .filter((i) => i.status !== 'void' && i.status !== 'draft')
      .map((inv) => ({
        inv,
        client: clientMap.get(inv.clientId),
        fin: getInvoiceFinancials(inv, payments, dec),
      }))
      .filter((r) => r.fin.balanceDue > 0)
      .sort((a, b) => b.fin.daysOverdue - a.fin.daysOverdue);

    const aging = { current: 0, d1_30: 0, d31_60: 0, d61_plus: 0 };
    open.forEach(({ fin }) => {
      if (fin.daysOverdue <= 0) aging.current += fin.balanceDue;
      else if (fin.daysOverdue <= 30) aging.d1_30 += fin.balanceDue;
      else if (fin.daysOverdue <= 60) aging.d31_60 += fin.balanceDue;
      else aging.d61_plus += fin.balanceDue;
    });
    return { open, aging };
  }, [invoices, payments, clientMap, dec]);

  const taxReport = useMemo(() => {
    const rateMap = new Map<
      string,
      { label: string; rate: number; taxableBase: number; taxCollected: number }
    >();
    let exemptRevenue = 0;

    rangedInvoices.forEach(({ fin }) => {
      if (fin.calc.taxBreakdown.length === 0) {
        exemptRevenue += fin.calc.taxableSubtotal;
      } else {
        const taxedBase = fin.calc.taxBreakdown.reduce((s, t) => s + t.taxableBase, 0);
        const untaxedRemainder = Math.max(0, fin.calc.taxableSubtotal - taxedBase);
        exemptRevenue += untaxedRemainder;
        fin.calc.taxBreakdown.forEach((tb) => {
          const key = `${tb.label}__${tb.rate}`;
          const curr = rateMap.get(key);
          if (curr) {
            curr.taxableBase += tb.taxableBase;
            curr.taxCollected += tb.taxAmount;
          } else {
            rateMap.set(key, {
              label: tb.label,
              rate: tb.rate,
              taxableBase: tb.taxableBase,
              taxCollected: tb.taxAmount,
            });
          }
        });
      }
    });

    const rows = Array.from(rateMap.values()).sort((a, b) => b.rate - a.rate);
    const totalTaxCollected = rows.reduce((s, r) => s + r.taxCollected, 0);
    const totalTaxOnExpenses = rangedExpenses.reduce((s, e) => s + e.taxAmount, 0);
    return {
      rows,
      exemptRevenue,
      totalTaxCollected,
      totalTaxOnExpenses,
      netTaxPosition: totalTaxCollected - totalTaxOnExpenses,
    };
  }, [rangedInvoices, rangedExpenses]);

  const expenseReport = useMemo(() => {
    const catMap = new Map<
      string,
      { category: string; count: number; total: number; tax: number; billable: number }
    >();
    rangedExpenses.forEach((e) => {
      const curr = catMap.get(e.category) || {
        category: e.category,
        count: 0,
        total: 0,
        tax: 0,
        billable: 0,
      };
      curr.count += 1;
      curr.total += e.amount;
      curr.tax += e.taxAmount;
      if (e.billable) curr.billable += e.amount;
      catMap.set(e.category, curr);
    });
    const rows = Array.from(catMap.values()).sort((a, b) => b.total - a.total);
    const grandTotal = rows.reduce((s, r) => s + r.total, 0);
    return { rows, grandTotal };
  }, [rangedExpenses]);

  const clientReport = useMemo(() => {
    const rows = clients.map((c) => {
      const invs = rangedInvoices.filter((r) => r.inv.clientId === c.id);
      const invoiced = invs.reduce((s, r) => s + r.fin.calc.grandTotal, 0);
      const paid = invs.reduce((s, r) => s + r.fin.amountPaid, 0);
      const balance = invs.reduce((s, r) => s + r.fin.balanceDue, 0);
      const avg = invs.length > 0 ? invoiced / invs.length : 0;
      return { client: c, count: invs.length, invoiced, paid, balance, avg };
    });
    return rows.sort((a, b) => b.invoiced - a.invoiced);
  }, [clients, rangedInvoices]);

  const handleExportActiveCsv = () => {
    const stamp = getTodayISO();
    if (activeTab === 'revenue') {
      downloadCsv(
        `invoicecraft-revenue-report-${stamp}.csv`,
        ['Month', 'Invoiced', 'Collected', 'Expenses', 'Net Cash Flow'],
        revenueReport.rows.map((r) => [
          r.month,
          r.invoiced.toFixed(dec),
          r.collected.toFixed(dec),
          r.expenses.toFixed(dec),
          (r.collected - r.expenses).toFixed(dec),
        ])
      );
    } else if (activeTab === 'outstanding') {
      downloadCsv(
        `invoicecraft-outstanding-report-${stamp}.csv`,
        ['Invoice Number', 'Client', 'Due Date', 'Days Overdue', 'Total', 'Paid', 'Balance Due'],
        outstandingReport.open.map(({ inv, client, fin }) => [
          inv.invoiceNumber,
          client?.company || 'Unassigned',
          inv.dueDate,
          fin.daysOverdue,
          fin.calc.grandTotal.toFixed(dec),
          fin.amountPaid.toFixed(dec),
          fin.balanceDue.toFixed(dec),
        ])
      );
    } else if (activeTab === 'tax') {
      downloadCsv(
        `invoicecraft-tax-summary-${stamp}.csv`,
        ['Tax Label', 'Rate (%)', 'Taxable Base', 'Tax Collected'],
        taxReport.rows.map((r) => [
          r.label,
          r.rate,
          r.taxableBase.toFixed(dec),
          r.taxCollected.toFixed(dec),
        ])
      );
    } else if (activeTab === 'expenses') {
      downloadCsv(
        `invoicecraft-expense-report-${stamp}.csv`,
        ['Category', 'Entries', 'Total Spend', 'Included Tax', 'Billable'],
        expenseReport.rows.map((r) => [
          r.category,
          r.count,
          r.total.toFixed(dec),
          r.tax.toFixed(dec),
          r.billable.toFixed(dec),
        ])
      );
    } else {
      downloadCsv(
        `invoicecraft-client-billing-${stamp}.csv`,
        ['Client', 'Invoices', 'Total Invoiced', 'Collected', 'Outstanding', 'Average Invoice'],
        clientReport.map((r) => [
          r.client.company,
          r.count,
          r.invoiced.toFixed(dec),
          r.paid.toFixed(dec),
          r.balance.toFixed(dec),
          r.avg.toFixed(dec),
        ])
      );
    }
  };

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'revenue', label: 'Revenue' },
    { id: 'outstanding', label: 'Outstanding & Aging' },
    { id: 'tax', label: 'Tax Summary' },
    { id: 'expenses', label: 'Expenses' },
    { id: 'clients', label: 'Client Billing' },
  ];

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      <div className="no-print px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EDEAE1] rounded-sm overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#FCFBF8] text-[#1E201E] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#4E524D] hover:text-[#1E201E]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab !== 'outstanding' && (
            <>
              <select
                value={rangePreset}
                onChange={(e) => setRangePreset(e.target.value as DateRangePreset)}
                aria-label="Date range"
                className="px-3 py-1.5 text-xs bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm"
              >
                <option value="all">All time</option>
                <option value="ytd">Year to date</option>
                <option value="90d">Last 90 days</option>
                <option value="month">This month</option>
                <option value="custom">Custom range</option>
              </select>
              {rangePreset === 'custom' && (
                <div className="flex items-center gap-1.5 text-xs font-mono">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="px-2 py-1 bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm"
                  />
                  <span className="text-[#767A74]">to</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="px-2 py-1 bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm"
                  />
                </div>
              )}
            </>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E201E] bg-[#FCFBF8] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={handleExportActiveCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="print-only-container divide-y divide-[#E2DDD2]">
        {activeTab === 'revenue' && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2]">
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Invoiced revenue</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
                  {fmt(revenueReport.totals.invoiced)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Cash collected</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#2E6044] tabular-nums">
                  {fmt(revenueReport.totals.collected)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Recorded expenses</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#A6342A] tabular-nums">
                  {fmt(revenueReport.totals.expenses)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Net cash flow</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
                  {fmt(revenueReport.totals.collected - revenueReport.totals.expenses)}
                </div>
              </div>
            </section>

            <section className="bg-[#FCFBF8] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2DDD2]">
                <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                  Monthly revenue &amp; cash flow breakdown
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                      <th className="py-3 px-6">Month</th>
                      <th className="py-3 px-4 text-right">Invoiced</th>
                      <th className="py-3 px-4 text-right">Collected</th>
                      <th className="py-3 px-4 text-right">Expenses</th>
                      <th className="py-3 px-6 text-right">Net Cash Flow</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] font-mono text-xs tabular-nums">
                    {revenueReport.rows.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center font-sans text-[#767A74]">
                          No revenue activity in the selected period.
                        </td>
                      </tr>
                    ) : (
                      revenueReport.rows.map((r) => (
                        <tr key={r.month}>
                          <td className="py-3 px-6 font-semibold text-[#1E201E]">{r.month}</td>
                          <td className="py-3 px-4 text-right text-[#1E201E]">
                            {fmt(r.invoiced)}
                          </td>
                          <td className="py-3 px-4 text-right text-[#2E6044]">
                            {fmt(r.collected)}
                          </td>
                          <td className="py-3 px-4 text-right text-[#A6342A]">
                            {fmt(r.expenses)}
                          </td>
                          <td className="py-3 px-6 text-right font-semibold text-[#1E201E]">
                            {fmt(r.collected - r.expenses)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeTab === 'outstanding' && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2]">
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Current (not due)</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
                  {fmt(outstandingReport.aging.current)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">1–30 days overdue</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#9A6316] tabular-nums">
                  {fmt(outstandingReport.aging.d1_30)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">31–60 days overdue</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#A6342A] tabular-nums">
                  {fmt(outstandingReport.aging.d31_60)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">61+ days overdue</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#A6342A] tabular-nums">
                  {fmt(outstandingReport.aging.d61_plus)}
                </div>
              </div>
            </section>

            <section className="bg-[#FCFBF8] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2DDD2]">
                <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                  Outstanding invoices ({outstandingReport.open.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                      <th className="py-3 px-6">Invoice</th>
                      <th className="py-3 px-4">Client</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4 text-right">Paid</th>
                      <th className="py-3 px-6 text-right">Balance Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] text-xs">
                    {outstandingReport.open.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-[#767A74]">
                          All issued invoices are settled.
                        </td>
                      </tr>
                    ) : (
                      outstandingReport.open.map(({ inv, client, fin }) => (
                        <tr
                          key={inv.id}
                          onClick={() => onOpenInvoice(inv.id)}
                          className="cursor-pointer hover:bg-[#F6F4EE]/60"
                        >
                          <td className="py-3 px-6 font-mono font-semibold text-[#1E201E]">
                            {inv.invoiceNumber}
                          </td>
                          <td className="py-3 px-4 text-[#1E201E]">
                            {client?.company || 'Unassigned'}
                          </td>
                          <td className="py-3 px-4 font-mono text-[#4E524D] tabular-nums">
                            {formatDate(inv.dueDate, templateSettings.dateFormat)}
                          </td>
                          <td className="py-3 px-4">
                            <InvoiceStatusText
                              status={fin.computedStatus}
                              daysOverdue={fin.daysOverdue}
                            />
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {fmt(fin.calc.grandTotal)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-[#2E6044] tabular-nums">
                            {fmt(fin.amountPaid)}
                          </td>
                          <td className="py-3 px-6 text-right font-mono font-semibold text-[#A6342A] tabular-nums">
                            {fmt(fin.balanceDue)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeTab === 'tax' && (
          <>
            <section className="grid grid-cols-1 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2]">
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Tax billed on invoices</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
                  {fmt(taxReport.totalTaxCollected)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Tax paid on expenses</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#2E6044] tabular-nums">
                  {fmt(taxReport.totalTaxOnExpenses)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Net tax position</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
                  {fmt(taxReport.netTaxPosition)}
                </div>
              </div>
              <div className="p-5">
                <div className="text-xs text-[#767A74]">Zero-rated / exempt sales</div>
                <div className="mt-1.5 font-mono text-xl font-semibold text-[#4E524D] tabular-nums">
                  {fmt(taxReport.exemptRevenue)}
                </div>
              </div>
            </section>

            <section className="bg-[#FCFBF8] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2DDD2]">
                <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                  Tax summary by rate
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                      <th className="py-3 px-6">Tax Label</th>
                      <th className="py-3 px-4 text-right">Rate</th>
                      <th className="py-3 px-4 text-right">Taxable Revenue</th>
                      <th className="py-3 px-6 text-right">Tax Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] text-xs">
                    {taxReport.rows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-[#767A74]">
                          No taxed invoices in the selected date range.
                        </td>
                      </tr>
                    ) : (
                      taxReport.rows.map((r) => (
                        <tr key={`${r.label}-${r.rate}`}>
                          <td className="py-3 px-6 font-medium text-[#1E201E]">{r.label}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {r.rate}%
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums">
                            {fmt(r.taxableBase)}
                          </td>
                          <td className="py-3 px-6 text-right font-mono font-semibold text-[#1E201E] tabular-nums">
                            {fmt(r.taxCollected)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeTab === 'expenses' && (
          <section className="bg-[#FCFBF8] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2DDD2] flex items-center justify-between">
              <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                Expenses by category
              </h2>
              <span className="font-mono text-xs font-semibold text-[#1E201E] tabular-nums">
                Total: {fmt(expenseReport.grandTotal)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                    <th className="py-3 px-6">Category</th>
                    <th className="py-3 px-4 text-right">Entries</th>
                    <th className="py-3 px-4 text-right">Included Tax</th>
                    <th className="py-3 px-4 text-right">Billable</th>
                    <th className="py-3 px-6 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-xs">
                  {expenseReport.rows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#767A74]">
                        No expenses recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    expenseReport.rows.map((r) => (
                      <tr key={r.category}>
                        <td className="py-3 px-6 font-medium text-[#1E201E]">{r.category}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.count}</td>
                        <td className="py-3 px-4 text-right font-mono text-[#767A74] tabular-nums">
                          {fmt(r.tax)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#3B5E4B] tabular-nums">
                          {fmt(r.billable)}
                        </td>
                        <td className="py-3 px-6 text-right font-mono font-semibold text-[#1E201E] tabular-nums">
                          {fmt(r.total)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'clients' && (
          <section className="bg-[#FCFBF8] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2DDD2]">
              <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                Client billing summary
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                    <th className="py-3 px-6">Client</th>
                    <th className="py-3 px-4 text-right">Invoices</th>
                    <th className="py-3 px-4 text-right">Total Invoiced</th>
                    <th className="py-3 px-4 text-right">Collected</th>
                    <th className="py-3 px-4 text-right">Outstanding</th>
                    <th className="py-3 px-6 text-right">Average Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-xs">
                  {clientReport.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#767A74]">
                        No client billing records yet.
                      </td>
                    </tr>
                  ) : (
                    clientReport.map((r) => (
                      <tr key={r.client.id}>
                        <td className="py-3 px-6">
                          <div className="font-semibold text-[#1E201E]">{r.client.company}</div>
                          {r.client.name && (
                            <div className="text-[11px] text-[#767A74]">{r.client.name}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{r.count}</td>
                        <td className="py-3 px-4 text-right font-mono text-[#1E201E] tabular-nums">
                          {fmt(r.invoiced)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-[#2E6044] tabular-nums">
                          {fmt(r.paid)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#9A6316] tabular-nums">
                          {fmt(r.balance)}
                        </td>
                        <td className="py-3 px-6 text-right font-mono text-[#4E524D] tabular-nums">
                          {fmt(r.avg)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
// PR #086: feat(workspace): add core definitions & types in ReportsView.tsx [part 1/6]
// PR #087: feat(workspace): add primary logic & state handlers in ReportsView.tsx [part 2/6]
// PR #088: feat(workspace): add edge cases, helpers & integration in ReportsView.tsx [part 3/6]
// PR #089: feat(workspace): add UI bindings & interactions in ReportsView.tsx [part 4/6]
// PR #090: feat(workspace): add advanced features & exports in ReportsView.tsx [part 5/6]
// PR #091: feat(workspace): add final layout & polish in ReportsView.tsx [part 6/6]
