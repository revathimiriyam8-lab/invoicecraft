import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Plus,
  Printer,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import type {
  AppData,
  Client,
  ComputedInvoiceStatus,
  Invoice,
  Payment,
  PaymentMethod,
  StoredInvoiceStatus,
} from '../types';
import {
  addDaysISO,
  formatDate,
  formatDocumentNumber,
  formatMoneyFromSettings,
  getInvoiceFinancials,
  getTodayISO,
  PAYMENT_METHOD_LABELS,
} from '../lib/calculations';
import { exportInvoiceToPdf } from '../lib/exporters';
import { DocumentPreview } from './DocumentPreview';
import { LineItemsEditor } from './LineItemsEditor';
import { InvoiceStatusText } from './StatusText';

interface InvoicesViewProps {
  data: AppData;
  activeInvoiceId: string | null;
  onSelectInvoice: (id: string | null) => void;
  onSaveInvoice: (invoice: Invoice, incrementSequence?: boolean) => void;
  onDeleteInvoice: (invoiceId: string) => void;
  onSaveClient: (client: Client) => void;
  onRecordPayment: (payment: Payment) => void;
  initialNewForClientId?: string | null;
  onClearInitialNew?: () => void;
}

type FilterTab = 'all' | ComputedInvoiceStatus;

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  data,
  activeInvoiceId,
  onSelectInvoice,
  onSaveInvoice,
  onDeleteInvoice,
  onSaveClient,
  onRecordPayment,
  initialNewForClientId,
  onClearInitialNew,
}) => {
  const { invoices, clients, payments, businessProfile, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [filter, setFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [draftInvoice, setDraftInvoice] = useState<Invoice | null>(null);
  const [isNewInvoice, setIsNewInvoice] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showQuickClient, setShowQuickClient] = useState(false);
  const [quickClientCompany, setQuickClientCompany] = useState('');
  const [quickClientEmail, setQuickClientEmail] = useState('');
  const [showPaymentBox, setShowPaymentBox] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');

  const createBlankInvoice = (preselectedClientId?: string): Invoice => {
    const today = getTodayISO();
    const client =
      clients.find((c) => c.id === preselectedClientId) || clients[0];
    const terms = client?.defaultTermsDays ?? 30;
    const invNum = formatDocumentNumber(
      templateSettings.invoicePrefix,
      templateSettings.nextInvoiceNumber
    );
    return {
      id: `inv-${Date.now()}`,
      invoiceNumber: invNum,
      clientId: client?.id || '',
      issueDate: today,
      dueDate: addDaysISO(today, terms),
      status: 'draft',
      lineItems: [
        {
          id: `li-${Date.now()}`,
          description: '',
          quantity: 1,
          unit: 'hrs',
          unitPrice: 0,
          discountType: 'percent',
          discountValue: 0,
          taxRate: businessProfile.defaultTaxRate,
          taxLabel: businessProfile.defaultTaxLabel || 'Sales Tax',
        },
      ],
      documentDiscountType: 'percent',
      documentDiscountValue: 0,
      taxMode: businessProfile.defaultTaxMode,
      taxScope: 'line_item',
      documentTaxLabel: businessProfile.defaultTaxLabel || 'Sales Tax',
      documentTaxRate: businessProfile.defaultTaxRate,
      roundingMode: businessProfile.roundingMode,
      notes: '',
      paymentInstructions: businessProfile.paymentInstructions,
      createdAt: today,
      updatedAt: today,
    };
  };

  React.useEffect(() => {
    if (initialNewForClientId !== undefined && initialNewForClientId !== null) {
      const blank = createBlankInvoice(initialNewForClientId || undefined);
      setDraftInvoice(blank);
      setIsNewInvoice(true);
      onClearInitialNew?.();
    }
  }, [initialNewForClientId]);

  React.useEffect(() => {
    if (activeInvoiceId) {
      const found = invoices.find((i) => i.id === activeInvoiceId);
      if (found) {
        setDraftInvoice(JSON.parse(JSON.stringify(found)) as Invoice);
        setIsNewInvoice(false);
        setShowPaymentBox(false);
      }
    }
  }, [activeInvoiceId, invoices]);

  const enrichedInvoices = useMemo(() => {
    return invoices
      .map((inv) => ({
        inv,
        client: clientMap.get(inv.clientId),
        fin: getInvoiceFinancials(inv, payments, templateSettings.currency.decimals),
      }))
      .sort((a, b) => b.inv.issueDate.localeCompare(a.inv.issueDate));
  }, [invoices, clientMap, payments, templateSettings.currency.decimals]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedInvoices.filter(({ inv, client, fin }) => {
      if (filter !== 'all' && fin.computedStatus !== filter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        (client?.company || '').toLowerCase().includes(q) ||
        (client?.name || '').toLowerCase().includes(q)
      );
    });
  }, [enrichedInvoices, filter, search]);

  const handleStartNew = () => {
    setDraftInvoice(createBlankInvoice());
    setIsNewInvoice(true);
    onSelectInvoice(null);
    setShowPaymentBox(false);
  };

  const handleDuplicate = (inv: Invoice) => {
    const today = getTodayISO();
    const copy: Invoice = {
      ...JSON.parse(JSON.stringify(inv)),
      id: `inv-${Date.now()}`,
      invoiceNumber: formatDocumentNumber(
        templateSettings.invoicePrefix,
        templateSettings.nextInvoiceNumber
      ),
      issueDate: today,
      dueDate: addDaysISO(today, 30),
      status: 'draft',
      sourceQuotationId: undefined,
      createdAt: today,
      updatedAt: today,
    };
    setDraftInvoice(copy);
    setIsNewInvoice(true);
    onSelectInvoice(null);
  };

  const handleSave = (overrideStatus?: StoredInvoiceStatus) => {
    if (!draftInvoice) return;
    const toSave: Invoice = {
      ...draftInvoice,
      status: overrideStatus ?? draftInvoice.status,
      updatedAt: getTodayISO(),
    };
    onSaveInvoice(toSave, isNewInvoice);
    setDraftInvoice(toSave);
    setIsNewInvoice(false);
    onSelectInvoice(toSave.id);
    setSaveToast(
      overrideStatus === 'sent'
        ? `Invoice ${toSave.invoiceNumber} issued`
        : `Invoice ${toSave.invoiceNumber} saved`
    );
    setTimeout(() => setSaveToast(null), 2600);
  };

  const handleQuickAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickClientCompany.trim() || !draftInvoice) return;
    const newClient: Client = {
      id: `cli-${Date.now()}`,
      name: '',
      company: quickClientCompany.trim(),
      email: quickClientEmail.trim(),
      phone: '',
      taxId: '',
      billingAddress: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      defaultTermsDays: 30,
      notes: '',
      createdAt: getTodayISO(),
    };
    onSaveClient(newClient);
    setDraftInvoice({ ...draftInvoice, clientId: newClient.id });
    setQuickClientCompany('');
    setQuickClientEmail('');
    setShowQuickClient(false);
  };

  const handleInlinePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftInvoice) return;
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) return;
    const ensuredInvoice: Invoice = {
      ...draftInvoice,
      status: draftInvoice.status === 'draft' ? 'sent' : draftInvoice.status,
      updatedAt: getTodayISO(),
    };
    onSaveInvoice(ensuredInvoice, isNewInvoice);
    setDraftInvoice(ensuredInvoice);
    setIsNewInvoice(false);
    onSelectInvoice(ensuredInvoice.id);

    onRecordPayment({
      id: `pay-${Date.now()}`,
      invoiceId: ensuredInvoice.id,
      date: paymentDate,
      amount: amt,
      method: paymentMethod,
      reference: paymentRef.trim(),
      notes: paymentNotes.trim(),
      createdAt: getTodayISO(),
    });
    setShowPaymentBox(false);
    setPaymentAmount('');
    setPaymentRef('');
    setPaymentNotes('');
    setSaveToast('Manual payment recorded');
    setTimeout(() => setSaveToast(null), 2600);
  };

  if (draftInvoice) {
    const activeClient = clientMap.get(draftInvoice.clientId);
    const invPayments = payments.filter((p) => p.invoiceId === draftInvoice.id);
    const financials = getInvoiceFinancials(
      draftInvoice,
      payments,
      templateSettings.currency.decimals
    );

    return (
      <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
        <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-[#FCFBF8] px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDraftInvoice(null);
                setIsNewInvoice(false);
                onSelectInvoice(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All invoices
            </button>
            <span className="text-[#CFC9BC]" aria-hidden="true">
              /
            </span>
            <span className="font-mono text-xs font-semibold text-[#1E201E]">
              {draftInvoice.invoiceNumber}
            </span>
            <InvoiceStatusText
              status={financials.computedStatus}
              daysOverdue={financials.daysOverdue}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {saveToast && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6044] mr-1">
                <Check className="w-3.5 h-3.5" />
                {saveToast}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setPaymentAmount(financials.balanceDue.toFixed(templateSettings.currency.decimals));
                setShowPaymentBox((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Record payment
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              type="button"
              onClick={() =>
                exportInvoiceToPdf(
                  draftInvoice,
                  activeClient,
                  businessProfile,
                  templateSettings,
                  payments
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => handleSave()}
              className="px-3.5 py-1.5 text-xs font-medium text-[#1E201E] bg-white hover:bg-[#F6F4EE] border border-[#1E201E] rounded-sm whitespace-nowrap"
            >
              Save
            </button>
            {draftInvoice.status === 'draft' && (
              <button
                type="button"
                onClick={() => handleSave('sent')}
                className="px-4 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap"
              >
                Issue invoice
              </button>
            )}
          </div>
        </div>

        {showPaymentBox && (
          <form
            onSubmit={handleInlinePayment}
            className="no-print bg-[#F6F4EE]/75 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#1E201E]">
                  Record manual payment for {draftInvoice.invoiceNumber}
                </h3>
                <p className="text-[11px] text-[#767A74]">
                  Current balance due: {fmt(financials.balanceDue)} · Manual bookkeeping entry only
                  (no live payment processing)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentBox(false)}
                className="text-xs text-[#767A74] hover:text-[#1E201E]"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] text-[#4E524D] mb-1">Amount *</label>
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#4E524D] mb-1">Payment date *</label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#4E524D] mb-1">Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                >
                  {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#4E524D] mb-1">Reference / Check #</label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="ACH-4012"
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
            </div>
            <div className="flex items-center justify-between gap-4">
              <input
                type="text"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                placeholder="Optional payment note (e.g. 50% milestone deposit)"
                className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap"
              >
                Save payment
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
          <div className="no-print xl:col-span-6 bg-[#FCFBF8] p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Invoice number
                </label>
                <input
                  type="text"
                  value={draftInvoice.invoiceNumber}
                  onChange={(e) =>
                    setDraftInvoice({ ...draftInvoice, invoiceNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Document status
                </label>
                <select
                  value={draftInvoice.status}
                  onChange={(e) =>
                    setDraftInvoice({
                      ...draftInvoice,
                      status: e.target.value as StoredInvoiceStatus,
                    })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="sent">Issued / Active</option>
                  <option value="void">Void</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-[#4E524D]">Client</label>
                <button
                  type="button"
                  onClick={() => setShowQuickClient((v) => !v)}
                  className="text-[11px] font-medium text-[#3B5E4B] hover:underline"
                >
                  {showQuickClient ? 'Cancel new client' : '+ Quick add client'}
                </button>
              </div>
              <select
                value={draftInvoice.clientId}
                onChange={(e) => {
                  const chosen = clientMap.get(e.target.value);
                  setDraftInvoice({
                    ...draftInvoice,
                    clientId: e.target.value,
                    dueDate: chosen
                      ? addDaysISO(draftInvoice.issueDate, chosen.defaultTermsDays)
                      : draftInvoice.dueDate,
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                <option value="">Select a client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company} {c.name ? `(${c.name})` : ''}
                  </option>
                ))}
              </select>

              {showQuickClient && (
                <div className="p-3 bg-[#F6F4EE] border border-[#E2DDD2] rounded-sm flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={quickClientCompany}
                    onChange={(e) => setQuickClientCompany(e.target.value)}
                    placeholder="Client company name *"
                    className="flex-1 min-w-[150px] px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                  />
                  <input
                    type="email"
                    value={quickClientEmail}
                    onChange={(e) => setQuickClientEmail(e.target.value)}
                    placeholder="Billing email"
                    className="flex-1 min-w-[150px] px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddClient}
                    className="px-3 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] rounded-sm whitespace-nowrap"
                  >
                    Create &amp; select
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Issue date
                </label>
                <input
                  type="date"
                  value={draftInvoice.issueDate}
                  onChange={(e) =>
                    setDraftInvoice({ ...draftInvoice, issueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#4E524D]">Due date</label>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#3B5E4B]">
                    {[0, 15, 30, 45].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() =>
                          setDraftInvoice({
                            ...draftInvoice,
                            dueDate: addDaysISO(draftInvoice.issueDate, days),
                          })
                        }
                        className="hover:underline"
                      >
                        {days === 0 ? 'Receipt' : `Net ${days}`}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  value={draftInvoice.dueDate}
                  onChange={(e) =>
                    setDraftInvoice({ ...draftInvoice, dueDate: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
            </div>

            <LineItemsEditor
              doc={draftInvoice}
              settings={templateSettings}
              defaultTaxLabel={businessProfile.defaultTaxLabel}
              defaultTaxRate={businessProfile.defaultTaxRate}
              onChange={(patch) => setDraftInvoice({ ...draftInvoice, ...patch })}
            />

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Invoice notes / PO reference
                </label>
                <textarea
                  rows={2}
                  value={draftInvoice.notes}
                  onChange={(e) => setDraftInvoice({ ...draftInvoice, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                  placeholder="Optional project reference, PO number, or thank-you message"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Payment instructions
                </label>
                <textarea
                  rows={2}
                  value={draftInvoice.paymentInstructions}
                  onChange={(e) =>
                    setDraftInvoice({ ...draftInvoice, paymentInstructions: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
            </div>

            {invPayments.length > 0 && (
              <div className="pt-4 border-t border-[#E9E5DC]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-[#1E201E]">
                    Recorded payments ({invPayments.length})
                  </span>
                  <span className="font-mono text-[#2E6044] tabular-nums">
                    Total paid: {fmt(financials.amountPaid)}
                  </span>
                </div>
                <ul className="divide-y divide-[#EFECE4] text-xs">
                  {invPayments.map((p) => (
                    <li key={p.id} className="py-2 flex items-center justify-between gap-3">
                      <span className="text-[#4E524D]">
                        {formatDate(p.date, templateSettings.dateFormat)} ·{' '}
                        {PAYMENT_METHOD_LABELS[p.method]}
                        {p.reference ? ` · ${p.reference}` : ''}
                      </span>
                      <span className="font-mono font-semibold text-[#2E6044] tabular-nums">
                        {fmt(p.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="xl:col-span-6 bg-[#F6F4EE] p-6">
            <div className="xl:sticky xl:top-20">
              <div className="no-print mb-2 flex items-center justify-between text-[11px] text-[#767A74]">
                <span>Live preview · {templateSettings.layout} layout</span>
                <span>Print-ready &amp; PDF synchronized</span>
              </div>
              <DocumentPreview
                kind="invoice"
                document={draftInvoice}
                client={activeClient}
                profile={businessProfile}
                settings={templateSettings}
                payments={payments}
                compact
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'sent', label: 'Pending' },
    { key: 'partial', label: 'Partial' },
    { key: 'overdue', label: 'Overdue' },
    { key: 'paid', label: 'Paid' },
    { key: 'draft', label: 'Drafts' },
  ];

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EDEAE1] rounded-sm overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.key
                  ? 'bg-[#FCFBF8] text-[#1E201E] shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-[#4E524D] hover:text-[#1E201E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 flex-1 sm:flex-initial justify-end">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-[#767A74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search invoice # or client"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New invoice
          </button>
        </div>
      </div>

      <section className="bg-[#FCFBF8] overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[#4E524D]">
              {invoices.length === 0
                ? 'No invoices created yet.'
                : 'No invoices match the selected filter.'}
            </p>
            <button
              type="button"
              onClick={handleStartNew}
              className="mt-3 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] rounded-sm"
            >
              Create invoice
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                  <th className="py-3 px-5">Invoice</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Issued / Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Balance</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {filteredInvoices.map(({ inv, client, fin }) => (
                  <tr
                    key={inv.id}
                    onClick={() => onSelectInvoice(inv.id)}
                    className="cursor-pointer hover:bg-[#F6F4EE]/70 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#1E201E] whitespace-nowrap">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-xs font-medium text-[#1E201E]">
                        {client?.company || 'Unassigned'}
                      </div>
                      {client?.name && (
                        <div className="text-[11px] text-[#767A74]">{client.name}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-[#4E524D] whitespace-nowrap tabular-nums">
                      <div>{formatDate(inv.issueDate, templateSettings.dateFormat)}</div>
                      <div className="text-[#767A74]">
                        Due {formatDate(inv.dueDate, templateSettings.dateFormat)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <InvoiceStatusText
                        status={fin.computedStatus}
                        daysOverdue={fin.daysOverdue}
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-[#1E201E] tabular-nums whitespace-nowrap">
                      {fmt(fin.calc.grandTotal)}
                    </td>
                    <td
                      className={`py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                        fin.balanceDue > 0 && fin.computedStatus !== 'draft'
                          ? fin.computedStatus === 'overdue'
                            ? 'text-[#A6342A]'
                            : 'text-[#9A6316]'
                          : 'text-[#767A74]'
                      }`}
                    >
                      {fmt(fin.balanceDue)}
                    </td>
                    <td
                      className="py-3.5 px-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            exportInvoiceToPdf(
                              inv,
                              client,
                              businessProfile,
                              templateSettings,
                              payments
                            )
                          }
                          className="p-1.5 text-[#767A74] hover:text-[#3B5E4B]"
                          title="Export PDF"
                          aria-label={`Export ${inv.invoiceNumber} PDF`}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(inv)}
                          className="p-1.5 text-[#767A74] hover:text-[#1E201E]"
                          title="Duplicate invoice"
                          aria-label={`Duplicate ${inv.invoiceNumber}`}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteInvoice(inv.id)}
                          className="p-1.5 text-[#767A74] hover:text-[#A6342A]"
                          title="Delete invoice"
                          aria-label={`Delete ${inv.invoiceNumber}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
// PR #069: feat(workspace): add core definitions & types in InvoicesView.tsx [part 1/6]
// PR #070: feat(workspace): add primary logic & state handlers in InvoicesView.tsx [part 2/6]
// PR #071: feat(workspace): add edge cases, helpers & integration in InvoicesView.tsx [part 3/6]
// PR #072: feat(workspace): add UI bindings & interactions in InvoicesView.tsx [part 4/6]
// PR #073: feat(workspace): add advanced features & exports in InvoicesView.tsx [part 5/6]
// PR #074: feat(workspace): add final layout & polish in InvoicesView.tsx [part 6/6]
