import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Trash2, X } from 'lucide-react';
import type { AppData, Payment, PaymentMethod } from '../types';
import {
  formatDate,
  formatMoneyFromSettings,
  getInvoiceFinancials,
  getTodayISO,
  PAYMENT_METHOD_LABELS,
} from '../lib/calculations';
import { InvoiceStatusText } from './StatusText';

interface PaymentsViewProps {
  data: AppData;
  onRecordPayment: (payment: Payment) => void;
  onDeletePayment: (paymentId: string) => void;
  onOpenInvoice: (invoiceId: string) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  data,
  onRecordPayment,
  onDeletePayment,
  onOpenInvoice,
}) => {
  const { invoices, clients, payments, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const invoiceMap = useMemo(() => new Map(invoices.map((i) => [i.id, i])), [invoices]);

  const [showForm, setShowForm] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('bank_transfer');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [toast, setToast] = useState<string | null>(null);

  const invoiceBalances = useMemo(() => {
    return invoices
      .filter((inv) => inv.status !== 'void')
      .map((inv) => ({
        inv,
        client: clientMap.get(inv.clientId),
        fin: getInvoiceFinancials(inv, payments, templateSettings.currency.decimals),
      }))
      .sort((a, b) => a.inv.dueDate.localeCompare(b.inv.dueDate));
  }, [invoices, clientMap, payments, templateSettings.currency.decimals]);

  const openInvoices = useMemo(
    () => invoiceBalances.filter((row) => row.fin.balanceDue > 0),
    [invoiceBalances]
  );

  const totals = useMemo(() => {
    const collected = payments.reduce((s, p) => s + p.amount, 0);
    const outstanding = openInvoices.reduce(
      (s, r) => (r.inv.status === 'draft' ? s : s + r.fin.balanceDue),
      0
    );
    const partialCount = invoiceBalances.filter((r) => r.fin.computedStatus === 'partial').length;
    return { collected, outstanding, partialCount };
  }, [payments, openInvoices, invoiceBalances]);

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...payments]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((p) => {
        if (methodFilter !== 'all' && p.method !== methodFilter) return false;
        if (!q) return true;
        const inv = invoiceMap.get(p.invoiceId);
        const client = inv ? clientMap.get(inv.clientId) : undefined;
        return (
          (inv?.invoiceNumber || '').toLowerCase().includes(q) ||
          (client?.company || '').toLowerCase().includes(q) ||
          p.reference.toLowerCase().includes(q) ||
          p.notes.toLowerCase().includes(q)
        );
      });
  }, [payments, methodFilter, search, invoiceMap, clientMap]);

  const openFormForInvoice = (invoiceId: string, balanceDue: number) => {
    setSelectedInvoiceId(invoiceId);
    setAmount(balanceDue.toFixed(templateSettings.currency.decimals));
    setDate(getTodayISO());
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!selectedInvoiceId || !numeric || numeric <= 0) return;

    onRecordPayment({
      id: `pay-${Date.now()}`,
      invoiceId: selectedInvoiceId,
      date,
      amount: numeric,
      method,
      reference: reference.trim(),
      notes: notes.trim(),
      createdAt: getTodayISO(),
    });

    setShowForm(false);
    setAmount('');
    setReference('');
    setNotes('');
    setToast('Manual payment recorded and balance updated');
    setTimeout(() => setToast(null), 2600);
  };

  const selectedInvoiceRow = invoiceBalances.find((r) => r.inv.id === selectedInvoiceId);

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      <div className="bg-[#FCFBF8] px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-[#4E524D]">
          <span className="font-semibold text-[#1E201E]">Manual payment ledger.</span> Payments
          logged here reconcile balances and update invoice statuses locally. InvoiceCraft does not
          process live card or bank transactions.
        </p>
        <div className="flex items-center gap-3">
          {toast && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6044]">
              <Check className="w-3.5 h-3.5" />
              {toast}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              const first = openInvoices[0];
              if (first) {
                openFormForInvoice(first.inv.id, first.fin.balanceDue);
              } else {
                setShowForm(true);
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Record manual payment
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2]">
        <div className="p-5">
          <div className="text-xs text-[#767A74]">Total payments recorded</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#2E6044] tabular-nums">
            {fmt(totals.collected)}
          </div>
          <div className="mt-1 text-[11px] text-[#767A74]">
            {payments.length} ledger {payments.length === 1 ? 'entry' : 'entries'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#767A74]">Outstanding receivables</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#9A6316] tabular-nums">
            {fmt(totals.outstanding)}
          </div>
          <div className="mt-1 text-[11px] text-[#767A74]">
            Across {openInvoices.filter((r) => r.inv.status !== 'draft').length} open invoices
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-[#767A74]">Partially paid invoices</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#1E201E] tabular-nums">
            {totals.partialCount}
          </div>
          <div className="mt-1 text-[11px] text-[#767A74]">
            Supports split deposits &amp; installment tracking
          </div>
        </div>
      </section>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F6F4EE]/60 p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E9E5DC] pb-3">
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
              Record manual payment
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-[#767A74] hover:text-[#1E201E]"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Invoice *
              </label>
              <select
                required
                value={selectedInvoiceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedInvoiceId(id);
                  const row = invoiceBalances.find((r) => r.inv.id === id);
                  if (row) {
                    setAmount(row.fin.balanceDue.toFixed(templateSettings.currency.decimals));
                  }
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                <option value="">Select an invoice…</option>
                {invoiceBalances.map(({ inv, client, fin }) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {client?.company || 'Unassigned'} (Balance:{' '}
                    {fmt(fin.balanceDue)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Amount ({templateSettings.currency.code}) *
              </label>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm tabular-nums"
              />
              {selectedInvoiceRow && (
                <div className="mt-1 flex items-center justify-between text-[11px] text-[#767A74]">
                  <span>Balance: {fmt(selectedInvoiceRow.fin.balanceDue)}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setAmount(
                        (selectedInvoiceRow.fin.balanceDue / 2).toFixed(
                          templateSettings.currency.decimals
                        )
                      )
                    }
                    className="text-[#3B5E4B] hover:underline"
                  >
                    50% partial
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Payment Date *
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Payment Method
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Reference / Wire / Check #
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="ACH-88412"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment memo or bank deposit details"
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#4E524D] bg-[#F6F4EE] border border-[#E2DDD2] rounded-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm"
            >
              Save payment entry
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
        <section className="xl:col-span-5 bg-[#FCFBF8] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2DDD2]">
            <h2 className="font-serif text-base font-semibold text-[#1E201E]">
              Outstanding invoice balances
            </h2>
            <p className="text-[11px] text-[#767A74] mt-0.5">
              Select any open invoice to apply a full or partial manual payment
            </p>
          </div>

          {openInvoices.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#767A74]">
              No invoices currently have an unpaid balance.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFECE4]">
              {openInvoices.map(({ inv, client, fin }) => (
                <li
                  key={inv.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F6F4EE]/60"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenInvoice(inv.id)}
                      className="font-mono text-xs font-semibold text-[#1E201E] hover:text-[#3B5E4B]"
                    >
                      {inv.invoiceNumber}
                    </button>
                    <div className="text-xs text-[#4E524D] truncate">
                      {client?.company || 'Unassigned'}
                    </div>
                    <div className="text-[11px] text-[#767A74] mt-0.5 font-mono tabular-nums">
                      Paid {fmt(fin.amountPaid)} of {fmt(fin.calc.grandTotal)} ·{' '}
                      <InvoiceStatusText
                        status={fin.computedStatus}
                        daysOverdue={fin.daysOverdue}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono text-xs font-semibold text-[#1E201E] tabular-nums">
                      {fmt(fin.balanceDue)}
                    </div>
                    <button
                      type="button"
                      onClick={() => openFormForInvoice(inv.id, fin.balanceDue)}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#3B5E4B] hover:bg-[#EAF0EC] border border-[#CFC9BC] rounded-sm whitespace-nowrap"
                    >
                      Log payment
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="xl:col-span-7 bg-[#FCFBF8] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2DDD2] flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-base font-semibold text-[#1E201E]">
              Payment history
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#767A74] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search reference or client"
                  className="pl-8 pr-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm w-48"
                />
              </div>
              <select
                value={methodFilter}
                onChange={(e) =>
                  setMethodFilter(e.target.value as 'all' | PaymentMethod)
                }
                aria-label="Filter by payment method"
                className="px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                <option value="all">All methods</option>
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#767A74]">
              No payment entries match your filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-3">Invoice / Client</th>
                    <th className="py-3 px-3">Method &amp; Ref</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredPayments.map((p) => {
                    const inv = invoiceMap.get(p.invoiceId);
                    const client = inv ? clientMap.get(inv.clientId) : undefined;
                    return (
                      <tr key={p.id} className="hover:bg-[#F6F4EE]/60">
                        <td className="py-3 px-5 font-mono text-xs text-[#4E524D] whitespace-nowrap tabular-nums">
                          {formatDate(p.date, templateSettings.dateFormat)}
                        </td>
                        <td className="py-3 px-3">
                          {inv ? (
                            <button
                              type="button"
                              onClick={() => onOpenInvoice(inv.id)}
                              className="text-left group"
                            >
                              <div className="font-mono text-xs font-semibold text-[#1E201E] group-hover:text-[#3B5E4B]">
                                {inv.invoiceNumber}
                              </div>
                              <div className="text-[11px] text-[#767A74]">
                                {client?.company || 'Unassigned'}
                              </div>
                            </button>
                          ) : (
                            <span className="text-xs text-[#767A74]">Deleted invoice</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#4E524D]">
                          <div>{PAYMENT_METHOD_LABELS[p.method]}</div>
                          {(p.reference || p.notes) && (
                            <div className="text-[11px] text-[#767A74] truncate max-w-[200px]">
                              {[p.reference, p.notes].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#2E6044] whitespace-nowrap tabular-nums">
                          {fmt(p.amount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onDeletePayment(p.id)}
                            className="p-1.5 text-[#767A74] hover:text-[#A6342A]"
                            title="Delete payment record"
                            aria-label="Delete payment record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
// PR #078: feat(workspace): add core definitions & types in PaymentsView.tsx [part 1/4]
// PR #079: feat(workspace): add primary logic & state handlers in PaymentsView.tsx [part 2/4]
// PR #080: feat(workspace): add edge cases, helpers & integration in PaymentsView.tsx [part 3/4]
// PR #081: feat(workspace): add UI bindings & interactions in PaymentsView.tsx [part 4/4]
