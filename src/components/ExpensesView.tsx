import React, { useMemo, useState } from 'react';
import {
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AppData,
  Expense,
  ExpenseCategory,
  PaymentMethod,
} from '../types';
import {
  formatDate,
  formatMoneyFromSettings,
  getTodayISO,
  PAYMENT_METHOD_LABELS,
} from '../lib/calculations';

interface ExpensesViewProps {
  data: AppData;
  onSaveExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Software',
  'Travel',
  'Office',
  'Contractors',
  'Marketing',
  'Utilities',
  'Professional Services',
  'Equipment',
  'Other',
];

const emptyExpense = (): Expense => ({
  id: `exp-${Date.now()}`,
  date: getTodayISO(),
  vendor: '',
  category: 'Software',
  description: '',
  amount: 0,
  taxAmount: 0,
  paymentMethod: 'card_manual',
  clientId: '',
  billable: false,
  createdAt: getTodayISO(),
});

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  data,
  onSaveExpense,
  onDeleteExpense,
}) => {
  const { expenses, clients, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [editing, setEditing] = useState<Expense | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [receiptError, setReceiptError] = useState<string | null>(null);
  const [previewReceipt, setPreviewReceipt] = useState<Expense | null>(null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    expenses.forEach((e) => {
      if (e.date.length >= 7) set.add(e.date.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...expenses]
      .sort((a, b) => b.date.localeCompare(a.date))
      .filter((e) => {
        if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
        if (monthFilter !== 'all' && !e.date.startsWith(monthFilter)) return false;
        if (!q) return true;
        return (
          e.vendor.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
        );
      });
  }, [expenses, categoryFilter, monthFilter, search]);

  const summary = useMemo(() => {
    const total = filtered.reduce((s, e) => s + e.amount, 0);
    const totalTax = filtered.reduce((s, e) => s + e.taxAmount, 0);
    const billableTotal = filtered
      .filter((e) => e.billable)
      .reduce((s, e) => s + e.amount, 0);

    const byCategory = new Map<ExpenseCategory, number>();
    filtered.forEach((e) => {
      byCategory.set(e.category, (byCategory.get(e.category) || 0) + e.amount);
    });
    const categoryRows = Array.from(byCategory.entries())
      .map(([cat, amt]) => ({
        category: cat,
        amount: amt,
        pct: total > 0 ? (amt / total) * 100 : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    const byMonth = new Map<string, number>();
    expenses.forEach((e) => {
      const m = e.date.slice(0, 7);
      byMonth.set(m, (byMonth.get(m) || 0) + e.amount);
    });
    const monthlySummary = Array.from(byMonth.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6);

    return { total, totalTax, billableTotal, categoryRows, monthlySummary };
  }, [filtered, expenses]);

  const handleReceiptChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    if (file.size > 1.5 * 1024 * 1024) {
      setReceiptError('Receipt file must be under 1.5 MB for local browser storage.');
      return;
    }
    setReceiptError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditing({
          ...editing,
          receiptName: file.name,
          receiptMimeType: file.type,
          receiptDataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.vendor.trim()) return;
    onSaveExpense({
      ...editing,
      vendor: editing.vendor.trim(),
      description: editing.description.trim(),
      clientId: editing.clientId || undefined,
    });
    setEditing(null);
  };

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-[#767A74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search vendor or description"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as 'all' | ExpenseCategory)
            }
            aria-label="Filter by category"
            className="px-3 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
          >
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="px-3 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
          >
            <option value="all">All months</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setReceiptError(null);
            setEditing(emptyExpense());
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Record expense
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F6F4EE]/60 p-6 space-y-4"
        >
          <div className="flex items-center justify-between border-b border-[#E9E5DC] pb-3">
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
              {expenses.some((ex) => ex.id === editing.id) ? 'Edit expense' : 'Record expense'}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-[#767A74] hover:text-[#1E201E]"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Vendor / Merchant *
              </label>
              <input
                type="text"
                required
                value={editing.vendor}
                onChange={(e) => setEditing({ ...editing, vendor: e.target.value })}
                placeholder="e.g. Adobe Creative Cloud, Delta Air Lines"
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as ExpenseCategory })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">Date *</label>
              <input
                type="date"
                required
                value={editing.date}
                onChange={(e) => setEditing({ ...editing, date: e.target.value })}
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Total Amount ({templateSettings.currency.code}) *
              </label>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={editing.amount}
                onChange={(e) =>
                  setEditing({ ...editing, amount: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Included Tax / VAT
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={editing.taxAmount}
                onChange={(e) =>
                  setEditing({ ...editing, taxAmount: Number(e.target.value) || 0 })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Payment Method
              </label>
              <select
                value={editing.paymentMethod}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    paymentMethod: e.target.value as PaymentMethod,
                  })
                }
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
                Related Client (Optional)
              </label>
              <select
                value={editing.clientId || ''}
                onChange={(e) => setEditing({ ...editing, clientId: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                <option value="">None / Overhead</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Description
              </label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Purpose of expense"
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
              <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-[#4E524D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.billable}
                  onChange={(e) => setEditing({ ...editing, billable: e.target.checked })}
                  className="accent-[#3B5E4B]"
                />
                Mark as billable to client
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Receipt Attachment (Image or PDF, max 1.5 MB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#3B5E4B]" />
                  {editing.receiptName ? 'Replace receipt' : 'Attach receipt'}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={handleReceiptChange}
                    className="hidden"
                  />
                </label>
                {editing.receiptName && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#4E524D]">
                    <Paperclip className="w-3.5 h-3.5 text-[#3B5E4B]" />
                    <span className="truncate max-w-[180px]">{editing.receiptName}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          receiptName: undefined,
                          receiptDataUrl: undefined,
                          receiptMimeType: undefined,
                        })
                      }
                      className="text-[#A6342A] hover:underline text-[11px]"
                    >
                      Remove
                    </button>
                  </span>
                )}
              </div>
              {receiptError && <p className="text-xs text-[#A6342A] mt-1">{receiptError}</p>}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 text-xs font-medium text-[#4E524D] bg-[#F6F4EE] border border-[#E2DDD2] rounded-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm"
            >
              Save expense
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
        <section className="xl:col-span-8 bg-[#FCFBF8] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2DDD2] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-base font-semibold text-[#1E201E]">
                Expense ledger ({filtered.length})
              </h2>
              <p className="text-[11px] text-[#767A74] mt-0.5 font-mono tabular-nums">
                Total: {fmt(summary.total)} · Tax included: {fmt(summary.totalTax)} · Billable:{' '}
                {fmt(summary.billableTotal)}
              </p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#767A74]">
              No expenses match the current filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                    <th className="py-3 px-5">Date</th>
                    <th className="py-3 px-3">Vendor &amp; Description</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Receipt</th>
                    <th className="py-3 px-3 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filtered.map((e) => {
                    const client = e.clientId ? clientMap.get(e.clientId) : undefined;
                    return (
                      <tr key={e.id} className="hover:bg-[#F6F4EE]/60">
                        <td className="py-3 px-5 font-mono text-xs text-[#4E524D] whitespace-nowrap tabular-nums">
                          {formatDate(e.date, templateSettings.dateFormat)}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-xs font-semibold text-[#1E201E]">{e.vendor}</div>
                          <div className="text-[11px] text-[#767A74] truncate max-w-xs">
                            {[
                              e.description,
                              client ? `Client: ${client.company}` : '',
                              e.billable ? 'Billable' : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#4E524D] whitespace-nowrap">
                          {e.category}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          {e.receiptDataUrl ? (
                            <button
                              type="button"
                              onClick={() => setPreviewReceipt(e)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#3B5E4B] hover:underline"
                            >
                              <Paperclip className="w-3 h-3" />
                              View
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#767A74]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-[#1E201E] whitespace-nowrap tabular-nums">
                          {fmt(e.amount)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditing({ ...e })}
                              className="p-1.5 text-[#767A74] hover:text-[#1E201E]"
                              title="Edit expense"
                              aria-label={`Edit ${e.vendor}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteExpense(e.id)}
                              className="p-1.5 text-[#767A74] hover:text-[#A6342A]"
                              title="Delete expense"
                              aria-label={`Delete ${e.vendor}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-4 bg-[#FCFBF8] p-6 space-y-6">
          <div>
            <h3 className="font-serif text-base font-semibold text-[#1E201E]">
              Category breakdown
            </h3>
            {summary.categoryRows.length === 0 ? (
              <p className="text-xs text-[#767A74] mt-3">No category data yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {summary.categoryRows.map((row) => (
                  <div key={row.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#4E524D]">{row.category}</span>
                      <span className="font-mono text-[#1E201E] tabular-nums">
                        {fmt(row.amount)} · {row.pct.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#EDEAE1] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#3B5E4B]"
                        style={{ width: `${Math.min(100, row.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-5 border-t border-[#E9E5DC]">
            <h3 className="font-serif text-base font-semibold text-[#1E201E]">
              Monthly expense summaries
            </h3>
            {summary.monthlySummary.length === 0 ? (
              <p className="text-xs text-[#767A74] mt-3">No monthly totals recorded yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#EFECE4] text-xs">
                {summary.monthlySummary.map(([month, amt]) => (
                  <li key={month} className="py-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setMonthFilter(monthFilter === month ? 'all' : month)}
                      className={`font-mono ${
                        monthFilter === month
                          ? 'text-[#3B5E4B] font-semibold'
                          : 'text-[#4E524D] hover:text-[#1E201E]'
                      }`}
                    >
                      {month}
                    </button>
                    <span className="font-mono font-semibold text-[#1E201E] tabular-nums">
                      {fmt(amt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {previewReceipt && previewReceipt.receiptDataUrl && (
        <div
          className="fixed inset-0 z-50 bg-[#1E201E]/55 flex items-center justify-center p-4"
          onClick={() => setPreviewReceipt(null)}
        >
          <div
            className="bg-[#FCFBF8] border border-[#CFC9BC] rounded-sm max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#E2DDD2] flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[#1E201E]">
                  {previewReceipt.vendor} — Receipt
                </div>
                <div className="text-[11px] text-[#767A74]">
                  {previewReceipt.receiptName} · {fmt(previewReceipt.amount)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={previewReceipt.receiptDataUrl}
                  download={previewReceipt.receiptName || 'receipt'}
                  className="text-xs font-medium text-[#3B5E4B] hover:underline"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewReceipt(null)}
                  className="text-[#767A74] hover:text-[#1E201E]"
                  aria-label="Close receipt preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 overflow-auto flex-1 flex items-center justify-center bg-[#F6F4EE]">
              {previewReceipt.receiptMimeType?.startsWith('image/') ? (
                <img
                  src={previewReceipt.receiptDataUrl}
                  alt={previewReceipt.receiptName || 'Expense receipt'}
                  referrerPolicy="no-referrer"
                  className="max-h-[65vh] object-contain border border-[#E2DDD2] bg-white"
                />
              ) : (
                <iframe
                  src={previewReceipt.receiptDataUrl}
                  title="Receipt PDF preview"
                  className="w-full h-[65vh] border border-[#E2DDD2] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
// PR #064: feat(workspace): add core definitions & types in ExpensesView.tsx [part 1/5]
// PR #065: feat(workspace): add primary logic & state handlers in ExpensesView.tsx [part 2/5]
// PR #066: feat(workspace): add edge cases, helpers & integration in ExpensesView.tsx [part 3/5]
// PR #067: feat(workspace): add UI bindings & interactions in ExpensesView.tsx [part 4/5]
// PR #068: feat(workspace): add advanced features & exports in ExpensesView.tsx [part 5/5]
