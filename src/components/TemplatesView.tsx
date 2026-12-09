import React, { useState } from 'react';
import { Check } from 'lucide-react';
import type {
  AppData,
  DateFormatOption,
  NumberFormatOption,
  TemplateLayout,
  TemplateSettings,
} from '../types';
import { CURRENCIES } from '../lib/calculations';
import { DocumentPreview } from './DocumentPreview';

interface TemplatesViewProps {
  data: AppData;
  onSaveSettings: (settings: TemplateSettings) => void;
}

const ACCENT_SWATCHES = [
  { name: 'Muted Sage', hex: '#3B5E4B' },
  { name: 'Deep Charcoal', hex: '#1E201E' },
  { name: 'Slate Navy', hex: '#2B4257' },
  { name: 'Warm Umber', hex: '#6B4E3D' },
  { name: 'Olive Moss', hex: '#4D5D3B' },
];

const LAYOUT_OPTIONS: Array<{ id: TemplateLayout; title: string; subtitle: string }> = [
  {
    id: 'classic',
    title: 'Editorial Classic',
    subtitle: 'Serif stationery heading with double accounting rules',
  },
  {
    id: 'modern',
    title: 'Modern Minimal',
    subtitle: 'Clean geometric header with sharp accent bar',
  },
  {
    id: 'executive',
    title: 'Executive Ledger',
    subtitle: 'High-contrast charcoal header band with formal grid',
  },
];

export const TemplatesView: React.FC<TemplatesViewProps> = ({ data, onSaveSettings }) => {
  const [form, setForm] = useState<TemplateSettings>(data.templateSettings);
  const [savedNotice, setSavedNotice] = useState(false);

  const sampleInvoice = data.invoices[0] || {
    id: 'preview-inv',
    invoiceNumber: `${form.invoicePrefix}-2026-001`,
    clientId: data.clients[0]?.id || '',
    issueDate: '2026-12-01',
    dueDate: '2026-12-31',
    status: 'sent' as const,
    lineItems: [
      {
        id: 'p-1',
        description: 'Advisory Strategy & Brand Architecture',
        quantity: 20,
        unit: 'hrs',
        unitPrice: 175,
        discountType: 'percent' as const,
        discountValue: 0,
        taxRate: data.businessProfile.defaultTaxRate,
        taxLabel: data.businessProfile.defaultTaxLabel || 'Sales Tax',
      },
    ],
    documentDiscountType: 'percent' as const,
    documentDiscountValue: 0,
    taxMode: data.businessProfile.defaultTaxMode,
    taxScope: 'line_item' as const,
    documentTaxLabel: data.businessProfile.defaultTaxLabel || 'Sales Tax',
    documentTaxRate: data.businessProfile.defaultTaxRate,
    roundingMode: data.businessProfile.roundingMode,
    notes: 'Sample invoice preview reflecting your active layout and formatting rules.',
    paymentInstructions: data.businessProfile.paymentInstructions,
    createdAt: '2026-12-01',
    updatedAt: '2026-12-01',
  };

  const sampleClient = data.clients.find((c) => c.id === sampleInvoice.clientId);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch min-h-[calc(100vh-4rem)]">
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 bg-[#FCFBF8] p-6 space-y-6"
      >
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            Document layout &amp; branding
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Changes preview immediately and apply across invoices, quotations, and PDF exports
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-medium text-[#4E524D]">Invoice layout</div>
          <div className="grid grid-cols-1 gap-2">
            {LAYOUT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm({ ...form, layout: opt.id })}
                className={`text-left px-4 py-3 rounded-sm border transition-colors ${
                  form.layout === opt.id
                    ? 'border-[#3B5E4B] bg-[#EAF0EC]/65'
                    : 'border-[#E2DDD2] bg-white hover:bg-[#F6F4EE]'
                }`}
              >
                <div className="text-xs font-semibold text-[#1E201E]">{opt.title}</div>
                <div className="text-[11px] text-[#767A74] mt-0.5">{opt.subtitle}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#4E524D]">Brand accent color</div>
          <div className="flex flex-wrap items-center gap-2.5">
            {ACCENT_SWATCHES.map((sw) => (
              <button
                key={sw.hex}
                type="button"
                onClick={() => setForm({ ...form, accentColor: sw.hex })}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-sm border transition-colors ${
                  form.accentColor.toLowerCase() === sw.hex.toLowerCase()
                    ? 'border-[#1E201E] bg-[#F6F4EE] font-medium'
                    : 'border-[#E2DDD2] bg-white hover:bg-[#F6F4EE]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-xs inline-block shrink-0"
                  style={{ backgroundColor: sw.hex }}
                />
                {sw.name}
              </button>
            ))}
            <label className="inline-flex items-center gap-1.5 text-xs text-[#4E524D]">
              Custom
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                className="w-7 h-7 p-0.5 bg-white border border-[#E2DDD2] rounded-sm cursor-pointer"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E9E5DC]">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Currency</label>
            <select
              value={form.currency.code}
              onChange={(e) => {
                const chosen = CURRENCIES.find((c) => c.code === e.target.value);
                if (chosen) setForm({ ...form, currency: chosen });
              }}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol.trim()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Number format
            </label>
            <select
              value={form.numberFormat}
              onChange={(e) =>
                setForm({ ...form, numberFormat: e.target.value as NumberFormatOption })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="en-US">1,234.56 (US / UK)</option>
              <option value="de-DE">1.234,56 (European)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Date format</label>
            <select
              value={form.dateFormat}
              onChange={(e) =>
                setForm({ ...form, dateFormat: e.target.value as DateFormatOption })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="MMM D, YYYY">Dec 7, 2026</option>
              <option value="YYYY-MM-DD">2026-12-07 (ISO)</option>
              <option value="MM/DD/YYYY">12/07/2026</option>
              <option value="DD/MM/YYYY">07/12/2026</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Symbol placement
            </label>
            <select
              value={form.currency.position}
              onChange={(e) =>
                setForm({
                  ...form,
                  currency: {
                    ...form.currency,
                    position: e.target.value as 'prefix' | 'suffix',
                  },
                })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="prefix">Before amount ($100.00)</option>
              <option value="suffix">After amount (100.00 $)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#E9E5DC]">
          <div>
            <label className="block text-[11px] font-medium text-[#4E524D] mb-1">
              Invoice prefix
            </label>
            <input
              type="text"
              value={form.invoicePrefix}
              onChange={(e) => setForm({ ...form, invoicePrefix: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#4E524D] mb-1">
              Next Inv #
            </label>
            <input
              type="number"
              min={1}
              value={form.nextInvoiceNumber}
              onChange={(e) =>
                setForm({ ...form, nextInvoiceNumber: Math.max(1, Number(e.target.value) || 1) })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#4E524D] mb-1">
              Quote prefix
            </label>
            <input
              type="text"
              value={form.quotationPrefix}
              onChange={(e) => setForm({ ...form, quotationPrefix: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#4E524D] mb-1">
              Next Quo #
            </label>
            <input
              type="number"
              min={1}
              value={form.nextQuotationNumber}
              onChange={(e) =>
                setForm({
                  ...form,
                  nextQuotationNumber: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#E9E5DC]">
          <div className="flex flex-wrap gap-5 text-xs text-[#4E524D]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showLogo}
                onChange={(e) => setForm({ ...form, showLogo: e.target.checked })}
                className="accent-[#3B5E4B]"
              />
              Show logo / monogram
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showTaxId}
                onChange={(e) => setForm({ ...form, showTaxId: e.target.checked })}
                className="accent-[#3B5E4B]"
              />
              Show tax registration ID
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showPaymentInstructions}
                onChange={(e) =>
                  setForm({ ...form, showPaymentInstructions: e.target.checked })
                }
                className="accent-[#3B5E4B]"
              />
              Show payment instructions
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Custom document footer
            </label>
            <textarea
              rows={2}
              value={form.footerText}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-4 pt-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2E6044]">
              <Check className="w-3.5 h-3.5" />
              Template settings saved
            </span>
          )}
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm"
          >
            Save template settings
          </button>
        </div>
      </form>

      <div className="xl:col-span-7 bg-[#F6F4EE] p-6">
        <div className="xl:sticky xl:top-20">
          <div className="mb-2 flex items-center justify-between text-[11px] text-[#767A74]">
            <span>Live template preview ({form.layout})</span>
            <span>Currency: {form.currency.code}</span>
          </div>
          <DocumentPreview
            kind="invoice"
            document={sampleInvoice}
            client={sampleClient}
            profile={data.businessProfile}
            settings={form}
            payments={data.payments}
            compact
          />
        </div>
      </div>
    </div>
  );
};
// PR #092: feat(workspace): add core definitions & types in TemplatesView.tsx [part 1/3]
// PR #093: feat(workspace): add primary logic & state handlers in TemplatesView.tsx [part 2/3]
// PR #094: feat(workspace): add edge cases, helpers & integration in TemplatesView.tsx [part 3/3]
