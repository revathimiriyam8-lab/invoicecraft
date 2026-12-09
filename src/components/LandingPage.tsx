import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  DatabaseBackup,
  FileCheck2,
  FileText,
  Palette,
  Receipt,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import type {
  AppData,
  FinancialDocumentBase,
  Invoice,
  NavSection,
  RoundingMode,
  TaxMode,
  TemplateLayout,
  TemplateSettings,
} from '../types';
import {
  calculateDocument,
  formatMoneyFromSettings,
  ROUNDING_MODE_LABELS,
} from '../lib/calculations';
import { createSeedData } from '../lib/storage';
import { DocumentPreview } from './DocumentPreview';

interface LandingPageProps {
  data: AppData;
  onOpenWorkspace: (section?: NavSection) => void;
  onCreateInvoice: () => void;
  onStartFresh: () => void;
}

const LAYOUT_OPTIONS: Array<{ id: TemplateLayout; label: string }> = [
  { id: 'classic', label: 'Editorial Classic' },
  { id: 'modern', label: 'Modern Minimal' },
  { id: 'executive', label: 'Executive Ledger' },
];

const ACCENT_SWATCHES: Array<{ hex: string; label: string; bgClass: string }> = [
  { hex: '#3B5E4B', label: 'Muted Sage', bgClass: 'bg-[#3B5E4B]' },
  { hex: '#1E201E', label: 'Charcoal Ink', bgClass: 'bg-[#1E201E]' },
  { hex: '#2E4A5C', label: 'Ledger Slate', bgClass: 'bg-[#2E4A5C]' },
];

const PRECISION_SAMPLE_BASE: Omit<FinancialDocumentBase, 'taxMode' | 'roundingMode'> = {
  lineItems: [
    {
      id: 'spec-1',
      description: 'Quarterly Financial Architecture & Reporting',
      quantity: 12.5,
      unit: 'hrs',
      unitPrice: 215,
      discountType: 'percent',
      discountValue: 5,
      taxRate: 8.25,
      taxLabel: 'Sales Tax',
    },
    {
      id: 'spec-2',
      description: 'Stakeholder Deck & Audit Schedule Preparation',
      quantity: 4,
      unit: 'hrs',
      unitPrice: 185,
      discountType: 'fixed',
      discountValue: 0,
      taxRate: 8.25,
      taxLabel: 'Sales Tax',
    },
  ],
  documentDiscountType: 'fixed',
  documentDiscountValue: 75,
  taxScope: 'line_item',
  documentTaxLabel: 'Sales Tax',
  documentTaxRate: 8.25,
};

export const LandingPage: React.FC<LandingPageProps> = ({
  data,
  onOpenWorkspace,
  onCreateInvoice,
  onStartFresh,
}) => {
  const [previewLayout, setPreviewLayout] = useState<TemplateLayout>(
    data.templateSettings.layout || 'classic'
  );
  const [previewAccent, setPreviewAccent] = useState<string>(
    data.templateSettings.accentColor || '#3B5E4B'
  );
  const [demoTaxMode, setDemoTaxMode] = useState<TaxMode>('exclusive');
  const [demoRounding, setDemoRounding] = useState<RoundingMode>('half_up');

  // Ensure the hero stationery specimen always renders a rich invoice even if user cleared their ledger
  const specimenSource = useMemo(() => {
    if (data.invoices.length > 0 && data.clients.length > 0) {
      const inv: Invoice =
        data.invoices.find((i) => i.status !== 'void') || data.invoices[0];
      const client = data.clients.find((c) => c.id === inv.clientId);
      const payments = data.payments.filter((p) => p.invoiceId === inv.id);
      return {
        invoice: inv,
        client,
        profile: data.businessProfile,
        settings: data.templateSettings,
        payments,
      };
    }
    const seed = createSeedData();
    const inv = seed.invoices[0];
    return {
      invoice: inv,
      client: seed.clients.find((c) => c.id === inv.clientId),
      profile: seed.businessProfile,
      settings: seed.templateSettings,
      payments: seed.payments.filter((p) => p.invoiceId === inv.id),
    };
  }, [data]);

  const previewSettings: TemplateSettings = useMemo(
    () => ({
      ...specimenSource.settings,
      layout: previewLayout,
      accentColor: previewAccent,
    }),
    [specimenSource.settings, previewLayout, previewAccent]
  );

  const demoCalculation = useMemo(() => {
    const doc: FinancialDocumentBase = {
      ...PRECISION_SAMPLE_BASE,
      taxMode: demoTaxMode,
      roundingMode: demoRounding,
    };
    return calculateDocument(doc, data.templateSettings.currency.decimals);
  }, [demoTaxMode, demoRounding, data.templateSettings.currency.decimals]);

  const fmt = (n: number) => formatMoneyFromSettings(n, data.templateSettings);

  return (
    <div id="top" className="min-h-screen w-full max-w-none bg-[#FCFBF8] text-[#1E201E]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-[#FCFBF8]/95 backdrop-blur-sm border-b border-[#E2DDD2]">
        <div className="w-full px-6 sm:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-xl font-semibold tracking-tight text-[#1E201E] whitespace-nowrap shrink-0"
          >
            InvoiceCraft
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-8 text-xs font-medium text-[#4E524D]"
          >
            <a
              href="#capabilities"
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
            <a
              href="#precision"
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap shrink-0"
            >
              Precision
            </a>
            <a
              href="#storage"
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap shrink-0"
            >
              Local Storage
            </a>
          </nav>

          <button
            type="button"
            onClick={() => onOpenWorkspace('dashboard')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors whitespace-nowrap shrink-0"
          >
            Open Workspace
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <main className="w-full max-w-none">
        {/* HERO: Edge-to-Edge 2-Column Split with Zero Gap */}
        <section className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DDD2] border-b border-[#E2DDD2]">
          {/* Left Editorial Column */}
          <div className="lg:col-span-5 bg-[#FCFBF8] px-6 sm:px-10 lg:px-12 py-12 lg:py-16 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#3B5E4B] mb-5">
                Invoicing, Quotations &amp; Financial Ledgers
              </p>

              <h1 className="font-serif text-[clamp(2.25rem,3.6vw,3.45rem)] font-semibold tracking-tight leading-[1.06] text-[#1E201E] text-balance">
                Structured billing documents, kept entirely on your desk.
              </h1>

              <p className="mt-6 text-sm sm:text-[15px] leading-relaxed text-[#4E524D]">
                Draft itemized invoices and quotations, reconcile partial payments manually,
                attach expense receipts, and export print-ready vector PDFs. Built for
                freelancers, consultants, and independent practices who prefer calm precision
                over bloated cloud subscriptions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('dashboard')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors whitespace-nowrap shrink-0"
                >
                  Launch Workspace
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={onCreateInvoice}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E201E] hover:text-[#3B5E4B] border-b border-[#CFC9BC] hover:border-[#3B5E4B] pb-0.5 transition-colors whitespace-nowrap shrink-0"
                >
                  Draft an invoice directly
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-[#E9E5DC] grid grid-cols-1 sm:grid-cols-2 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[#E9E5DC]">
              <div className="pb-4 sm:pb-0 sm:pr-5">
                <div className="text-xs font-semibold text-[#1E201E]">
                  Local JSON persistence
                </div>
                <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
                  All records remain in browser storage with instant backup and restore.
                </p>
              </div>
              <div className="pt-4 sm:pt-0 sm:pl-5">
                <div className="text-xs font-semibold text-[#1E201E]">
                  Explicit manual payments
                </div>
                <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
                  Log wire, ACH, check, and partial installments with zero gateway fees.
                </p>
              </div>
            </div>
          </div>

          {/* Right Live Stationery Preview Column */}
          <div className="lg:col-span-7 bg-[#F6F4EE] flex flex-col">
            <div className="px-6 sm:px-8 py-3.5 border-b border-[#E2DDD2] bg-[#F6F4EE] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xs font-medium text-[#1E201E] whitespace-nowrap">
                  Live Document Specimen
                </span>
                <span className="font-mono text-[11px] text-[#767A74] tabular-nums whitespace-nowrap">
                  {specimenSource.invoice.invoiceNumber}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div
                  role="group"
                  aria-label="Switch stationery layout"
                  className="inline-flex border border-[#CFC9BC] rounded-sm overflow-hidden bg-[#FCFBF8]"
                >
                  {LAYOUT_OPTIONS.map((opt) => {
                    const active = previewLayout === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreviewLayout(opt.id)}
                        className={`px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 border-r last:border-r-0 border-[#E2DDD2] ${
                          active
                            ? 'bg-[#1E201E] text-[#FCFBF8]'
                            : 'text-[#4E524D] hover:bg-[#F6F4EE] hover:text-[#1E201E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5" aria-label="Switch accent tone">
                  {ACCENT_SWATCHES.map((swatch) => {
                    const selected = previewAccent === swatch.hex;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        onClick={() => setPreviewAccent(swatch.hex)}
                        title={swatch.label}
                        aria-label={`Select ${swatch.label} accent`}
                        className={`w-5 h-5 rounded-sm flex items-center justify-center border transition-transform ${swatch.bgClass} ${
                          selected
                            ? 'border-[#1E201E] ring-1 ring-[#1E201E] ring-offset-1 ring-offset-[#F6F4EE]'
                            : 'border-[#CFC9BC]'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 text-[#FCFBF8]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 lg:p-10 flex-1">
              <DocumentPreview
                kind="invoice"
                document={specimenSource.invoice}
                client={specimenSource.client}
                profile={specimenSource.profile}
                settings={previewSettings}
                payments={specimenSource.payments}
                compact
              />
            </div>
          </div>
        </section>

        {/* QUANTITATIVE SPECIFICATION STRIP: 4 Flush Edge-to-Edge Columns */}
        <section
          aria-label="System specifications"
          className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2] border-b border-[#E2DDD2] bg-[#FCFBF8]"
        >
          <div className="px-6 sm:px-8 lg:px-10 py-8">
            <div className="font-mono text-3xl font-medium text-[#1E201E] tabular-nums">
              10
            </div>
            <div className="text-xs font-semibold text-[#1E201E] mt-2">
              Integrated billing modules
            </div>
            <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
              Invoices, quotations, clients, payments, expenses, templates, and reports.
            </p>
          </div>

          <div className="px-6 sm:px-8 lg:px-10 py-8">
            <div className="font-mono text-3xl font-medium text-[#1E201E] tabular-nums">
              03
            </div>
            <div className="text-xs font-semibold text-[#1E201E] mt-2">
              Stationery layouts
            </div>
            <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
              Editorial Classic, Modern Minimal, and Executive Ledger rendered to PDF.
            </p>
          </div>

          <div className="px-6 sm:px-8 lg:px-10 py-8">
            <div className="font-mono text-3xl font-medium text-[#1E201E] tabular-nums">
              04
            </div>
            <div className="text-xs font-semibold text-[#1E201E] mt-2">
              Configurable rounding rules
            </div>
            <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
              Half-up, Banker&apos;s half-even, ceiling, and floor with explicit tax scopes.
            </p>
          </div>

          <div className="px-6 sm:px-8 lg:px-10 py-8">
            <div className="font-mono text-3xl font-medium text-[#3B5E4B] tabular-nums">
              100%
            </div>
            <div className="text-xs font-semibold text-[#1E201E] mt-2">
              Client-side ledger ownership
            </div>
            <p className="text-xs text-[#767A74] mt-1 leading-relaxed">
              Zero accounts, servers, or lock-in. Export JSON backups and CSV tables anytime.
            </p>
          </div>
        </section>

        {/* SECTION 01: ASYMMETRIC CAPABILITIES GRID */}
        <section id="capabilities" className="w-full border-b border-[#E2DDD2]">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DDD2] bg-[#F6F4EE] border-b border-[#E2DDD2]">
            <div className="lg:col-span-7 px-6 sm:px-10 lg:px-12 py-10">
              <div className="font-mono text-xs text-[#767A74] mb-2">01 · CAPABILITIES</div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E201E]">
                Every billing record unified in one disciplined ledger.
              </h2>
            </div>
            <div className="lg:col-span-5 px-6 sm:px-10 lg:px-12 py-10 flex items-end">
              <p className="text-xs sm:text-sm text-[#4E524D] leading-relaxed">
                Clients, tax defaults, sequential numbering, and payment history connect
                automatically across every document you issue or export.
              </p>
            </div>
          </div>

          {/* Asymmetric Row 1: 7 / 5 Split */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DDD2] border-b border-[#E2DDD2]">
            <article className="lg:col-span-7 bg-[#FCFBF8] px-6 sm:px-10 lg:px-12 py-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-mono text-xs text-[#767A74]">01.1</span>
                  <FileText className="w-4 h-4 text-[#3B5E4B]" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1E201E]">
                  Invoice &amp; Quotation Builders
                </h3>
                <p className="text-xs sm:text-sm text-[#4E524D] leading-relaxed mt-2.5">
                  Prepare itemized estimates with validity dates and convert approved
                  quotations into numbered invoices in one action. Configure line-item
                  quantities, units, fixed or percentage discounts, and payment instructions
                  alongside a live print-ready preview.
                </p>

                <div className="mt-6 border border-[#E2DDD2] bg-[#F6F4EE]/60">
                  <div className="grid grid-cols-4 gap-0 divide-x divide-[#E2DDD2] border-b border-[#E2DDD2] text-[11px] font-medium text-[#767A74]">
                    <div className="px-3 py-2 col-span-2">Line Item</div>
                    <div className="px-3 py-2 text-right">Tax</div>
                    <div className="px-3 py-2 text-right">Subtotal</div>
                  </div>
                  <div className="grid grid-cols-4 gap-0 divide-x divide-[#E2DDD2] border-b border-[#E9E5DC] text-xs">
                    <div className="px-3 py-2.5 col-span-2 text-[#1E201E]">
                      Advisory Retainer · 16 hrs
                    </div>
                    <div className="px-3 py-2.5 text-right font-mono text-[#767A74] tabular-nums">
                      8.25%
                    </div>
                    <div className="px-3 py-2.5 text-right font-mono font-medium text-[#1E201E] tabular-nums">
                      $3,440.00
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-0 divide-x divide-[#E2DDD2] text-xs">
                    <div className="px-3 py-2.5 col-span-2 text-[#1E201E]">
                      Financial Model Audit · Fixed
                    </div>
                    <div className="px-3 py-2.5 text-right font-mono text-[#767A74] tabular-nums">
                      0.00%
                    </div>
                    <div className="px-3 py-2.5 text-right font-mono font-medium text-[#1E201E] tabular-nums">
                      $1,200.00
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('invoices')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B5E4B] hover:text-[#2E4B3B] whitespace-nowrap"
                >
                  Open Invoice Builder
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('quotations')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] whitespace-nowrap"
                >
                  Open Quotations
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            <article className="lg:col-span-5 bg-[#F6F4EE] px-6 sm:px-10 lg:px-12 py-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-mono text-xs text-[#767A74]">01.2</span>
                  <Wallet className="w-4 h-4 text-[#3B5E4B]" />
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1E201E]">
                  Manual Payment Tracking
                </h3>
                <p className="text-xs sm:text-sm text-[#4E524D] leading-relaxed mt-2.5">
                  Record full or partial installments as funds settle by wire, ACH, check, or
                  cash. Invoice statuses transition automatically between issued, partially
                  paid, overdue, and settled—with exact remaining balances displayed on the
                  invoice preview.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E2DDD2] flex items-center justify-between gap-4">
                <span className="text-[11px] text-[#767A74]">
                  No payment processing fees or card gateways
                </span>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('payments')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B5E4B] hover:text-[#2E4B3B] whitespace-nowrap shrink-0"
                >
                  Open Payments
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>

          {/* Asymmetric Row 2: 5 / 7 Split */}
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DDD2]">
            <article className="lg:col-span-5 bg-[#F6F4EE] px-6 sm:px-10 lg:px-12 py-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-mono text-xs text-[#767A74]">01.3</span>
                  <div className="flex items-center gap-3 text-[#3B5E4B]">
                    <Users className="w-4 h-4" />
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1E201E]">
                  Client Directory &amp; Expense Receipts
                </h3>
                <p className="text-xs sm:text-sm text-[#4E524D] leading-relaxed mt-2.5">
                  Maintain billing addresses, tax registration IDs, default net terms, and
                  complete invoice histories per client. Alongside receivables, categorize
                  operating expenses and attach image or PDF receipts directly in your local
                  book.
                </p>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E2DDD2] flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('clients')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B5E4B] hover:text-[#2E4B3B] whitespace-nowrap"
                >
                  Open Clients
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('expenses')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] whitespace-nowrap"
                >
                  Open Expenses
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>

            <article className="lg:col-span-7 bg-[#FCFBF8] px-6 sm:px-10 lg:px-12 py-10 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-4 mb-5">
                  <span className="font-mono text-xs text-[#767A74]">01.4</span>
                  <div className="flex items-center gap-3 text-[#3B5E4B]">
                    <Palette className="w-4 h-4" />
                    <DatabaseBackup className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#1E201E]">
                  Reports, Vector PDFs &amp; Portable Archives
                </h3>
                <p className="text-xs sm:text-sm text-[#4E524D] leading-relaxed mt-2.5">
                  Review revenue timelines, aged receivables, collected tax schedules, and
                  client billing summaries at a glance. Export clean vector PDF invoices and
                  quotations, download CSV ledgers for your accountant, or save a verified
                  JSON backup of your entire workspace.
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2] border border-[#E2DDD2]">
                  <div className="p-3.5 bg-[#F6F4EE]/50">
                    <div className="font-mono text-xs font-medium text-[#1E201E]">
                      Vector PDF
                    </div>
                    <p className="text-[11px] text-[#767A74] mt-1">
                      Generated client-side with matching typography and layout rules.
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#F6F4EE]/50">
                    <div className="font-mono text-xs font-medium text-[#1E201E]">
                      RFC-4180 CSV
                    </div>
                    <p className="text-[11px] text-[#767A74] mt-1">
                      Invoices, payments, expenses, and tax tables ready for spreadsheets.
                    </p>
                  </div>
                  <div className="p-3.5 bg-[#F6F4EE]/50">
                    <div className="font-mono text-xs font-medium text-[#1E201E]">
                      JSON Restore
                    </div>
                    <p className="text-[11px] text-[#767A74] mt-1">
                      Schema-checked backup archives to move smoothly across browsers.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('reports')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3B5E4B] hover:text-[#2E4B3B] whitespace-nowrap"
                >
                  View Financial Reports
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWorkspace('templates')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] whitespace-nowrap"
                >
                  Customize Stationery
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* SECTION 02 & 03: WORKFLOW PIPELINE + LIVE CALCULATION PRECISION */}
        <section
          id="workflow"
          className="w-full grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#E2DDD2] border-b border-[#E2DDD2]"
        >
          {/* Left: Document Lifecycle */}
          <div className="lg:col-span-6 bg-[#FCFBF8] px-6 sm:px-10 lg:px-12 py-12">
            <div className="font-mono text-xs text-[#767A74] mb-2">02 · WORKFLOW</div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E201E]">
              From initial proposal to reconciled ledger.
            </h2>
            <p className="text-xs sm:text-sm text-[#4E524D] mt-2.5 leading-relaxed">
              Jump directly into any stage of your billing cycle. Every module reflects
              changes across your dashboard and reports immediately.
            </p>

            <ol className="mt-8 border-t border-[#E2DDD2] divide-y divide-[#E2DDD2]">
              {[
                {
                  step: '01',
                  title: 'Configure Business Identity & Stationery',
                  desc: 'Upload a logo, register tax IDs, choose currency and date formats, and add bank remittance details.',
                  section: 'business' as NavSection,
                  action: 'Business Profile',
                },
                {
                  step: '02',
                  title: 'Prepare Quotation & Convert to Invoice',
                  desc: 'Send itemized proposals with validity windows and convert accepted estimates into numbered invoices.',
                  section: 'quotations' as NavSection,
                  action: 'Quotations',
                },
                {
                  step: '03',
                  title: 'Record Manual & Partial Payments',
                  desc: 'Apply bank transfers, ACH receipts, or check payments to track exact outstanding balances.',
                  section: 'payments' as NavSection,
                  action: 'Payments',
                },
                {
                  step: '04',
                  title: 'Inspect Reports & Archive Locally',
                  desc: 'Review monthly revenue, aged receivables, and tax summaries, then export PDF, CSV, or JSON.',
                  section: 'backup' as NavSection,
                  action: 'Export & Backup',
                },
              ].map((item) => (
                <li key={item.step} className="py-5 flex items-start justify-between gap-6">
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono text-xs text-[#767A74] pt-0.5 shrink-0">
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1E201E]">{item.title}</div>
                      <p className="text-xs text-[#4E524D] mt-1 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace(item.section)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#3B5E4B] hover:text-[#2E4B3B] whitespace-nowrap shrink-0 pt-0.5"
                  >
                    {item.action}
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ol>
          </div>

          {/* Right: Live Explicit Calculation Transparency */}
          <div id="precision" className="lg:col-span-6 bg-[#F6F4EE] px-6 sm:px-10 lg:px-12 py-12">
            <div className="font-mono text-xs text-[#767A74] mb-2">
              03 · CALCULATION ENGINE
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#1E201E]">
              Explicit tax and rounding rules, never hidden.
            </h2>
            <p className="text-xs sm:text-sm text-[#4E524D] mt-2.5 leading-relaxed">
              Toggle tax mode and rounding below to verify how InvoiceCraft computes line
              discounts, document discounts, tax bases, and final totals in real time.
            </p>

            {/* Live interactive switches */}
            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-0 divide-y sm:divide-y-0 sm:divide-x divide-[#E2DDD2] border border-[#E2DDD2] bg-[#FCFBF8]">
              <div className="p-4">
                <div className="text-[11px] font-medium text-[#767A74] mb-2">Tax Mode</div>
                <div className="inline-flex w-full border border-[#CFC9BC] rounded-sm overflow-hidden">
                  {(['exclusive', 'inclusive'] as TaxMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDemoTaxMode(mode)}
                      className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors border-r last:border-r-0 border-[#E2DDD2] whitespace-nowrap ${
                        demoTaxMode === mode
                          ? 'bg-[#3B5E4B] text-[#FCFBF8]'
                          : 'bg-[#FCFBF8] text-[#4E524D] hover:bg-[#F6F4EE]'
                      }`}
                    >
                      {mode === 'exclusive' ? 'Tax Exclusive' : 'Tax Inclusive'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4">
                <div className="text-[11px] font-medium text-[#767A74] mb-2">
                  Rounding Rule
                </div>
                <div className="inline-flex w-full border border-[#CFC9BC] rounded-sm overflow-hidden">
                  {(['half_up', 'half_even'] as RoundingMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDemoRounding(mode)}
                      className={`flex-1 px-3 py-1.5 text-xs font-medium transition-colors border-r last:border-r-0 border-[#E2DDD2] whitespace-nowrap ${
                        demoRounding === mode
                          ? 'bg-[#1E201E] text-[#FCFBF8]'
                          : 'bg-[#FCFBF8] text-[#4E524D] hover:bg-[#F6F4EE]'
                      }`}
                    >
                      {mode === 'half_up' ? 'Half Up' : 'Half Even'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Computed Breakdown Table */}
            <div className="mt-0 border-x border-b border-[#E2DDD2] bg-[#FCFBF8]">
              <div className="px-5 py-3 border-b border-[#E9E5DC] bg-[#F6F4EE]/60 flex items-center justify-between text-[11px] text-[#767A74]">
                <span>Sample: 12.5 hrs × $215 (-5%) + 4 hrs × $185 · -$75 doc discount</span>
                <span className="font-mono text-[#1E201E]">8.25% Sales Tax</span>
              </div>

              <div className="px-5 py-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-[#4E524D]">
                  <span>Gross line items</span>
                  <span className="font-mono tabular-nums">{fmt(demoCalculation.grossSubtotal)}</span>
                </div>
                <div className="flex justify-between text-[#767A74]">
                  <span>Line-item discounts (5% on item 1)</span>
                  <span className="font-mono tabular-nums">
                    -{fmt(demoCalculation.lineDiscountsTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#767A74]">
                  <span>Document discount (fixed)</span>
                  <span className="font-mono tabular-nums">
                    -{fmt(demoCalculation.documentDiscountAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-[#4E524D] pt-2 border-t border-[#E9E5DC]">
                  <span>Taxable net base</span>
                  <span className="font-mono tabular-nums">
                    {fmt(demoCalculation.taxableSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[#4E524D]">
                  <span>
                    Sales Tax (8.25%{demoTaxMode === 'inclusive' ? ', extracted' : ', added'})
                  </span>
                  <span className="font-mono tabular-nums">{fmt(demoCalculation.taxTotal)}</span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-[#1E201E] pt-3 border-t border-[#1E201E]">
                  <span>Computed document total</span>
                  <span className="font-mono tabular-nums text-[#3B5E4B]">
                    {fmt(demoCalculation.grandTotal)}
                  </span>
                </div>
                <div className="pt-1 flex items-center justify-between text-[11px] text-[#767A74]">
                  <span>Active rule: {ROUNDING_MODE_LABELS[demoRounding]}</span>
                  <button
                    type="button"
                    onClick={onCreateInvoice}
                    className="text-[#3B5E4B] hover:text-[#2E4B3B] font-medium inline-flex items-center gap-1"
                  >
                    Try in Invoice Builder
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 04: FULL-BLEED CHARCOAL LOCAL-FIRST CONVERSION BAND */}
        <section
          id="storage"
          className="w-full bg-[#1E201E] text-[#FCFBF8] grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-[#323532]"
        >
          <div className="lg:col-span-8 px-6 sm:px-10 lg:px-12 py-14 lg:py-16">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-[#B5B2A9] mb-3">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8AB09A]" />
              04 · LOCAL-FIRST PRIVACY
            </div>
            <h2 className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-[#FCFBF8] text-balance">
              Open the preloaded sample ledger or begin with a clean book.
            </h2>
            <p className="mt-4 text-xs sm:text-sm text-[#C7C4BC] leading-relaxed">
              Your business profile, client addresses, invoices, payment logs, and receipt
              files stay exclusively in browser storage on this device. Nothing is uploaded
              to an external server, and you can export or restore a full JSON archive at
              any point.
            </p>
          </div>

          <div className="lg:col-span-4 px-6 sm:px-10 lg:px-12 py-12 lg:py-16 flex flex-col justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenWorkspace('dashboard')}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#49735C] rounded-sm transition-colors whitespace-nowrap"
            >
              Open Workspace
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={onStartFresh}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-medium text-[#FCFBF8] bg-transparent hover:bg-[#2A2D2A] border border-[#4E524D] rounded-sm transition-colors whitespace-nowrap"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              Start With Clean Ledger
            </button>

            <p className="text-[11px] text-[#A8A59D] mt-2 leading-relaxed">
              Sample data can always be reloaded or cleared later inside Export &amp; Backup.
            </p>
          </div>
        </section>
      </main>

      {/* QUIET FULL-WIDTH FOOTER */}
      <footer className="w-full bg-[#FCFBF8] border-t border-[#E2DDD2] px-6 sm:px-10 lg:px-12 py-8">
        <div className="w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <div className="font-serif text-base font-semibold text-[#1E201E]">
              InvoiceCraft
            </div>
            <p className="text-xs text-[#767A74] mt-1">
              Offline-first invoicing and financial document workspace. Payments are recorded
              manually for accounting reconciliation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#4E524D]">
            <button
              type="button"
              onClick={() => onOpenWorkspace('dashboard')}
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('invoices')}
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap"
            >
              Invoices
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('quotations')}
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap"
            >
              Quotations
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('templates')}
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap"
            >
              Templates
            </button>
            <button
              type="button"
              onClick={() => onOpenWorkspace('backup')}
              className="hover:text-[#1E201E] transition-colors whitespace-nowrap"
            >
              Backup
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
// PR #035: feat(ui): add core definitions & types in LandingPage.tsx [part 1/6]
// PR #036: feat(ui): add primary logic & state handlers in LandingPage.tsx [part 2/6]
// PR #037: feat(ui): add edge cases, helpers & integration in LandingPage.tsx [part 3/6]
// PR #038: feat(ui): add UI bindings & interactions in LandingPage.tsx [part 4/6]
// PR #039: feat(ui): add advanced features & exports in LandingPage.tsx [part 5/6]
// PR #040: feat(ui): add final layout & polish in LandingPage.tsx [part 6/6]
