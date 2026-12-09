import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRightCircle,
  Check,
  Download,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import type { AppData, Quotation, QuotationStatus } from '../types';
import {
  addDaysISO,
  calculateDocument,
  formatDate,
  formatDocumentNumber,
  formatMoneyFromSettings,
  getEffectiveQuotationStatus,
  getTodayISO,
} from '../lib/calculations';
import { exportQuotationToPdf } from '../lib/exporters';
import { DocumentPreview } from './DocumentPreview';
import { LineItemsEditor } from './LineItemsEditor';
import { QuotationStatusText } from './StatusText';

interface QuotationsViewProps {
  data: AppData;
  onSaveQuotation: (quotation: Quotation, incrementSequence?: boolean) => void;
  onDeleteQuotation: (quotationId: string) => void;
  onConvertToInvoice: (quotation: Quotation) => void;
  onOpenInvoice: (invoiceId: string) => void;
  startNewSignal?: number;
}

export const QuotationsView: React.FC<QuotationsViewProps> = ({
  data,
  onSaveQuotation,
  onDeleteQuotation,
  onConvertToInvoice,
  onOpenInvoice,
  startNewSignal,
}) => {
  const { quotations, clients, businessProfile, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [filter, setFilter] = useState<'all' | QuotationStatus>('all');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<Quotation | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  const createBlankQuotation = (): Quotation => {
    const today = getTodayISO();
    const num = formatDocumentNumber(
      templateSettings.quotationPrefix,
      templateSettings.nextQuotationNumber
    );
    return {
      id: `quo-${Date.now()}`,
      quotationNumber: num,
      clientId: clients[0]?.id || '',
      issueDate: today,
      validUntil: addDaysISO(today, 30),
      status: 'draft',
      lineItems: [
        {
          id: `qli-${Date.now()}`,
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
      terms: 'Valid for 30 days from issue date. Pricing subject to mutually agreed scope.',
      createdAt: today,
      updatedAt: today,
    };
  };

  React.useEffect(() => {
    if (startNewSignal && startNewSignal > 0) {
      setDraft(createBlankQuotation());
      setIsNew(true);
    }
  }, [startNewSignal]);

  const enriched = useMemo(() => {
    return quotations
      .map((q) => ({
        q,
        client: clientMap.get(q.clientId),
        calc: calculateDocument(q, templateSettings.currency.decimals),
        effectiveStatus: getEffectiveQuotationStatus(q),
      }))
      .sort((a, b) => b.q.issueDate.localeCompare(a.q.issueDate));
  }, [quotations, clientMap, templateSettings.currency.decimals]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return enriched.filter(({ q, client, effectiveStatus }) => {
      if (filter !== 'all' && effectiveStatus !== filter) return false;
      if (!query) return true;
      return (
        q.quotationNumber.toLowerCase().includes(query) ||
        (client?.company || '').toLowerCase().includes(query)
      );
    });
  }, [enriched, filter, search]);

  const handleSave = (overrideStatus?: QuotationStatus) => {
    if (!draft) return;
    const toSave: Quotation = {
      ...draft,
      status: overrideStatus ?? draft.status,
      updatedAt: getTodayISO(),
    };
    onSaveQuotation(toSave, isNew);
    setDraft(toSave);
    setIsNew(false);
    setSaveToast(`Quotation ${toSave.quotationNumber} saved`);
    setTimeout(() => setSaveToast(null), 2600);
  };

  const handleConvert = (q: Quotation) => {
    const saved: Quotation = { ...q, updatedAt: getTodayISO() };
    onSaveQuotation(saved, isNew && draft?.id === q.id);
    setDraft(null);
    setIsNew(false);
    onConvertToInvoice(saved);
  };

  if (draft) {
    const activeClient = clientMap.get(draft.clientId);
    const effectiveStatus = getEffectiveQuotationStatus(draft);

    return (
      <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
        <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-[#FCFBF8] px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setIsNew(false);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All quotations
            </button>
            <span className="text-[#CFC9BC]">/</span>
            <span className="font-mono text-xs font-semibold text-[#1E201E]">
              {draft.quotationNumber}
            </span>
            <QuotationStatusText status={effectiveStatus} />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {saveToast && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6044]">
                <Check className="w-3.5 h-3.5" />
                {saveToast}
              </span>
            )}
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
                exportQuotationToPdf(draft, activeClient, businessProfile, templateSettings)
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
            {draft.convertedInvoiceId ? (
              <button
                type="button"
                onClick={() => onOpenInvoice(draft.convertedInvoiceId!)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#1E201E] hover:bg-[#323632] rounded-sm whitespace-nowrap"
              >
                Open linked invoice
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleConvert(draft)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap"
              >
                <ArrowRightCircle className="w-3.5 h-3.5" />
                Convert to invoice
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
          <div className="no-print xl:col-span-6 bg-[#FCFBF8] p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Quotation number
                </label>
                <input
                  type="text"
                  value={draft.quotationNumber}
                  onChange={(e) => setDraft({ ...draft, quotationNumber: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">Status</label>
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({ ...draft, status: e.target.value as QuotationStatus })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="accepted">Accepted</option>
                  <option value="declined">Declined</option>
                  {draft.status === 'converted' && <option value="converted">Converted</option>}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">Client</label>
              <select
                value={draft.clientId}
                onChange={(e) => setDraft({ ...draft, clientId: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              >
                <option value="">Select a client…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company} {c.name ? `(${c.name})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">Issue date</label>
                <input
                  type="date"
                  value={draft.issueDate}
                  onChange={(e) => setDraft({ ...draft, issueDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#4E524D]">Valid until</label>
                  <div className="flex items-center gap-1.5 text-[10px] text-[#3B5E4B]">
                    {[14, 30, 60].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, validUntil: addDaysISO(draft.issueDate, d) })
                        }
                        className="hover:underline"
                      >
                        +{d}d
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="date"
                  value={draft.validUntil}
                  onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
            </div>

            <LineItemsEditor
              doc={draft}
              settings={templateSettings}
              defaultTaxLabel={businessProfile.defaultTaxLabel}
              defaultTaxRate={businessProfile.defaultTaxRate}
              onChange={(patch) => setDraft({ ...draft, ...patch })}
            />

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Scope notes
                </label>
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4E524D] mb-1">
                  Terms &amp; validity
                </label>
                <textarea
                  rows={2}
                  value={draft.terms}
                  onChange={(e) => setDraft({ ...draft, terms: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-6 bg-[#F6F4EE] p-6">
            <div className="xl:sticky xl:top-20">
              <div className="no-print mb-2 flex items-center justify-between text-[11px] text-[#767A74]">
                <span>Live quotation preview</span>
                <span>Ready to export or convert</span>
              </div>
              <DocumentPreview
                kind="quotation"
                document={draft}
                client={activeClient}
                profile={businessProfile}
                settings={templateSettings}
                compact
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: 'all' | QuotationStatus; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'draft', label: 'Draft' },
    { key: 'sent', label: 'Sent' },
    { key: 'accepted', label: 'Accepted' },
    { key: 'converted', label: 'Converted' },
    { key: 'expired', label: 'Expired' },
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
              placeholder="Search quotation # or client"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setDraft(createBlankQuotation());
              setIsNew(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New quotation
          </button>
        </div>
      </div>

      <section className="bg-[#FCFBF8] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[#4E524D]">
              {quotations.length === 0
                ? 'No quotations created yet.'
                : 'No quotations match the selected filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setDraft(createBlankQuotation());
                setIsNew(true);
              }}
              className="mt-3 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] rounded-sm"
            >
              Create quotation
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                  <th className="py-3 px-5">Quotation</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Issued / Valid until</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Estimate total</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {filtered.map(({ q, client, calc, effectiveStatus }) => (
                  <tr
                    key={q.id}
                    onClick={() => {
                      setDraft(JSON.parse(JSON.stringify(q)) as Quotation);
                      setIsNew(false);
                    }}
                    className="cursor-pointer hover:bg-[#F6F4EE]/70 transition-colors"
                  >
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-[#1E201E] whitespace-nowrap">
                      {q.quotationNumber}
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
                      <div>{formatDate(q.issueDate, templateSettings.dateFormat)}</div>
                      <div className="text-[#767A74]">
                        Valid until {formatDate(q.validUntil, templateSettings.dateFormat)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <QuotationStatusText status={effectiveStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-[#1E201E] tabular-nums whitespace-nowrap">
                      {fmt(calc.grandTotal)}
                    </td>
                    <td
                      className="py-3.5 px-5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {!q.convertedInvoiceId && (
                          <button
                            type="button"
                            onClick={() => handleConvert(q)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#3B5E4B] hover:bg-[#EAF0EC] border border-[#CFC9BC] rounded-sm"
                          >
                            <ArrowRightCircle className="w-3 h-3" />
                            Convert
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            exportQuotationToPdf(q, client, businessProfile, templateSettings)
                          }
                          className="p-1.5 text-[#767A74] hover:text-[#3B5E4B]"
                          title="Export PDF"
                          aria-label={`Export ${q.quotationNumber} PDF`}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteQuotation(q.id)}
                          className="p-1.5 text-[#767A74] hover:text-[#A6342A]"
                          title="Delete quotation"
                          aria-label={`Delete ${q.quotationNumber}`}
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
// PR #082: feat(workspace): add core definitions & types in QuotationsView.tsx [part 1/4]
// PR #083: feat(workspace): add primary logic & state handlers in QuotationsView.tsx [part 2/4]
// PR #084: feat(workspace): add edge cases, helpers & integration in QuotationsView.tsx [part 3/4]
// PR #085: feat(workspace): add UI bindings & interactions in QuotationsView.tsx [part 4/4]
