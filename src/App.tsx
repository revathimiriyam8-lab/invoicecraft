import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  DatabaseBackup,
  FileCheck2,
  FilePlus2,
  FileText,
  LayoutDashboard,
  Menu,
  Palette,
  Receipt,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AppData,
  BusinessProfile,
  Client,
  Expense,
  Invoice,
  NavSection,
  Payment,
  Quotation,
  TemplateSettings,
} from './types';
import {
  addDaysISO,
  formatDocumentNumber,
  getTodayISO,
} from './lib/calculations';
import {
  createEmptyData,
  createSeedData,
  loadAppData,
  saveAppData,
} from './lib/storage';
import { DashboardView } from './components/DashboardView';
import { InvoicesView } from './components/InvoicesView';
import { QuotationsView } from './components/QuotationsView';
import { ClientsView } from './components/ClientsView';
import { PaymentsView } from './components/PaymentsView';
import { ExpensesView } from './components/ExpensesView';
import { ReportsView } from './components/ReportsView';
import { TemplatesView } from './components/TemplatesView';
import { BusinessProfileView } from './components/BusinessProfileView';
import { BackupExportView } from './components/BackupExportView';
import { LandingPage } from './components/LandingPage';

interface NavGroup {
  label: string;
  items: Array<{
    id: NavSection;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Billing & Operations',
    items: [
      { id: 'dashboard', title: 'Dashboard', icon: LayoutDashboard },
      { id: 'invoices', title: 'Invoices', icon: FileText },
      { id: 'quotations', title: 'Quotations', icon: FileCheck2 },
      { id: 'clients', title: 'Clients', icon: Users },
      { id: 'payments', title: 'Payments', icon: Wallet },
      { id: 'expenses', title: 'Expenses', icon: Receipt },
    ],
  },
  {
    label: 'Insights & Stationery',
    items: [
      { id: 'reports', title: 'Reports', icon: BarChart3 },
      { id: 'templates', title: 'Document Templates', icon: Palette },
    ],
  },
  {
    label: 'Organization',
    items: [
      { id: 'business', title: 'Business Profile', icon: Building2 },
      { id: 'backup', title: 'Export & Backup', icon: DatabaseBackup },
    ],
  },
];

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  invoices: 'Invoices',
  quotations: 'Quotations',
  clients: 'Clients',
  payments: 'Payment Tracking',
  expenses: 'Expense Manager',
  reports: 'Financial Reports',
  templates: 'Document Templates',
  business: 'Business Profile',
  backup: 'Export & Backup',
};

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [showLanding, setShowLanding] = useState(true);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string | null>(null);
  const [newInvoiceClientId, setNewInvoiceClientId] = useState<string | null>(null);
  const [newQuotationSignal, setNewQuotationSignal] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  useEffect(() => {
    const res = saveAppData(data);
    if (!res.ok) {
      setStorageWarning(res.error || 'Unable to save to browser storage.');
    } else {
      setStorageWarning(null);
    }
  }, [data]);

  const navigate = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'invoices') {
      setActiveInvoiceId(null);
    }
    setMobileMenuOpen(false);
  };

  const handleOpenInvoice = (invoiceId: string) => {
    setActiveInvoiceId(invoiceId);
    setActiveSection('invoices');
    setMobileMenuOpen(false);
  };

  const handleCreateInvoice = (clientId = '') => {
    setActiveInvoiceId(null);
    setNewInvoiceClientId(clientId);
    setActiveSection('invoices');
    setMobileMenuOpen(false);
  };

  const handleCreateQuotation = () => {
    setNewQuotationSignal((n) => n + 1);
    setActiveSection('quotations');
    setMobileMenuOpen(false);
  };

  const handleOpenWorkspaceFromLanding = (section: NavSection = 'dashboard') => {
    setShowLanding(false);
    navigate(section);
    window.scrollTo({ top: 0 });
  };

  const handleCreateInvoiceFromLanding = () => {
    setShowLanding(false);
    handleCreateInvoice('');
    window.scrollTo({ top: 0 });
  };

  const handleStartFreshFromLanding = () => {
    setData(createEmptyData());
    setActiveInvoiceId(null);
    setShowLanding(false);
    navigate('dashboard');
    window.scrollTo({ top: 0 });
  };

  const handleReturnToLanding = () => {
    setMobileMenuOpen(false);
    setShowLanding(true);
    window.scrollTo({ top: 0 });
  };

  // CRUD Handlers
  const handleSaveBusinessProfile = (businessProfile: BusinessProfile) => {
    setData((prev) => ({ ...prev, businessProfile }));
  };

  const handleSaveTemplateSettings = (templateSettings: TemplateSettings) => {
    setData((prev) => ({ ...prev, templateSettings }));
  };

  const handleSaveClient = (client: Client) => {
    setData((prev) => {
      const exists = prev.clients.some((c) => c.id === client.id);
      return {
        ...prev,
        clients: exists
          ? prev.clients.map((c) => (c.id === client.id ? client : c))
          : [client, ...prev.clients],
      };
    });
  };

  const handleDeleteClient = (clientId: string) => {
    setData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== clientId),
    }));
  };

  const handleSaveInvoice = (invoice: Invoice, incrementSequence = false) => {
    setData((prev) => {
      const exists = prev.invoices.some((i) => i.id === invoice.id);
      return {
        ...prev,
        invoices: exists
          ? prev.invoices.map((i) => (i.id === invoice.id ? invoice : i))
          : [invoice, ...prev.invoices],
        templateSettings: incrementSequence
          ? {
              ...prev.templateSettings,
              nextInvoiceNumber: prev.templateSettings.nextInvoiceNumber + 1,
            }
          : prev.templateSettings,
      };
    });
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setData((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== invoiceId),
      payments: prev.payments.filter((p) => p.invoiceId !== invoiceId),
    }));
    if (activeInvoiceId === invoiceId) {
      setActiveInvoiceId(null);
    }
  };

  const handleSaveQuotation = (quotation: Quotation, incrementSequence = false) => {
    setData((prev) => {
      const exists = prev.quotations.some((q) => q.id === quotation.id);
      return {
        ...prev,
        quotations: exists
          ? prev.quotations.map((q) => (q.id === quotation.id ? quotation : q))
          : [quotation, ...prev.quotations],
        templateSettings: incrementSequence
          ? {
              ...prev.templateSettings,
              nextQuotationNumber: prev.templateSettings.nextQuotationNumber + 1,
            }
          : prev.templateSettings,
      };
    });
  };

  const handleDeleteQuotation = (quotationId: string) => {
    setData((prev) => ({
      ...prev,
      quotations: prev.quotations.filter((q) => q.id !== quotationId),
    }));
  };

  const handleConvertQuotationToInvoice = (quotation: Quotation) => {
    const today = getTodayISO();
    const client = data.clients.find((c) => c.id === quotation.clientId);
    const terms = client?.defaultTermsDays ?? 30;
    const newInvoiceId = `inv-${Date.now()}`;
    const invNumber = formatDocumentNumber(
      data.templateSettings.invoicePrefix,
      data.templateSettings.nextInvoiceNumber
    );

    const convertedInvoice: Invoice = {
      id: newInvoiceId,
      invoiceNumber: invNumber,
      clientId: quotation.clientId,
      issueDate: today,
      dueDate: addDaysISO(today, terms),
      status: 'draft',
      lineItems: quotation.lineItems.map((li, i) => ({
        ...li,
        id: `li-${Date.now()}-${i}`,
      })),
      documentDiscountType: quotation.documentDiscountType,
      documentDiscountValue: quotation.documentDiscountValue,
      taxMode: quotation.taxMode,
      taxScope: quotation.taxScope,
      documentTaxLabel: quotation.documentTaxLabel,
      documentTaxRate: quotation.documentTaxRate,
      roundingMode: quotation.roundingMode,
      notes: quotation.notes
        ? `${quotation.notes}\nConverted from ${quotation.quotationNumber}.`
        : `Converted from quotation ${quotation.quotationNumber}.`,
      paymentInstructions: data.businessProfile.paymentInstructions,
      sourceQuotationId: quotation.id,
      createdAt: today,
      updatedAt: today,
    };

    setData((prev) => ({
      ...prev,
      invoices: [convertedInvoice, ...prev.invoices],
      quotations: prev.quotations.map((q) =>
        q.id === quotation.id
          ? { ...q, status: 'converted', convertedInvoiceId: newInvoiceId, updatedAt: today }
          : q
      ),
      templateSettings: {
        ...prev.templateSettings,
        nextInvoiceNumber: prev.templateSettings.nextInvoiceNumber + 1,
      },
    }));

    setActiveInvoiceId(newInvoiceId);
    setActiveSection('invoices');
  };

  const handleRecordPayment = (payment: Payment) => {
    setData((prev) => ({
      ...prev,
      payments: [payment, ...prev.payments],
      invoices: prev.invoices.map((inv) =>
        inv.id === payment.invoiceId && inv.status === 'draft'
          ? { ...inv, status: 'sent', updatedAt: getTodayISO() }
          : inv
      ),
    }));
  };

  const handleDeletePayment = (paymentId: string) => {
    setData((prev) => ({
      ...prev,
      payments: prev.payments.filter((p) => p.id !== paymentId),
    }));
  };

  const handleSaveExpense = (expense: Expense) => {
    setData((prev) => {
      const exists = prev.expenses.some((e) => e.id === expense.id);
      return {
        ...prev,
        expenses: exists
          ? prev.expenses.map((e) => (e.id === expense.id ? expense : e))
          : [expense, ...prev.expenses],
      };
    });
  };

  const handleDeleteExpense = (expenseId: string) => {
    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#FCFBF8] border-r border-[#E2DDD2]">
      {/* Brand Wordmark */}
      <div className="px-6 py-5 border-b border-[#E9E5DC] flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="font-serif text-xl font-semibold tracking-tight text-[#1E201E] whitespace-nowrap shrink-0"
        >
          InvoiceCraft
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1 text-[#767A74] hover:text-[#1E201E]"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#767A74]">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigate(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs rounded-sm transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#EAF0EC] text-[#2E4B3B] font-semibold'
                          : 'text-[#4E524D] hover:bg-[#F6F4EE] hover:text-[#1E201E] font-medium'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-[#3B5E4B]' : 'text-[#767A74]'
                        }`}
                      />
                      <span className="truncate">{item.title}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Organization Footer */}
      <div className="px-5 py-4 border-t border-[#E9E5DC] text-[11px] text-[#767A74] space-y-2.5">
        <div>
          <div className="font-medium text-[#1E201E] truncate">
            {data.businessProfile.name || 'Your Business'}
          </div>
          <div className="mt-0.5 truncate">
            {data.templateSettings.currency.code} · Local browser ledger
          </div>
        </div>
        <button
          type="button"
          onClick={handleReturnToLanding}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3B5E4B] hover:text-[#2E4B3B] transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3 h-3" />
          Landing page
        </button>
      </div>
    </div>
  );

  if (showLanding) {
    return (
      <LandingPage
        data={data}
        onOpenWorkspace={handleOpenWorkspaceFromLanding}
        onCreateInvoice={handleCreateInvoiceFromLanding}
        onStartFresh={handleStartFreshFromLanding}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F6F4EE] text-[#1E201E]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[248px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-40 lg:hidden flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="fixed inset-0 bg-[#1E201E]/40" />
          <div
            className="relative w-64 max-w-[82vw] h-full z-50"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Workspace Header */}
        <header className="no-print sticky top-0 z-20 bg-[#FCFBF8] border-b border-[#E2DDD2] px-6 h-16 flex items-center justify-between gap-6 w-full">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 -ml-1.5 text-[#4E524D] hover:text-[#1E201E]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#767A74] hidden sm:inline whitespace-nowrap">
                {data.businessProfile.name}
              </span>
              <span className="text-[#CFC9BC] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-serif text-lg font-semibold text-[#1E201E] truncate">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCreateQuotation}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm transition-colors whitespace-nowrap shrink-0"
            >
              New quotation
            </button>
            <button
              type="button"
              onClick={() => handleCreateInvoice('')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              New invoice
            </button>
          </div>
        </header>

        {/* Storage Quota Alert if ever hit */}
        {storageWarning && (
          <div className="no-print w-full px-6 py-2.5 bg-[#FDF4F3] border-b border-[#A6342A]/35 text-xs text-[#A6342A]">
            {storageWarning}
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 w-full max-w-none p-0 bg-[#FCFBF8]">
          {activeSection === 'dashboard' && (
            <DashboardView
              data={data}
              onNavigate={navigate}
              onOpenInvoice={handleOpenInvoice}
              onCreateInvoice={() => handleCreateInvoice('')}
              onCreateQuotation={handleCreateQuotation}
            />
          )}

          {activeSection === 'invoices' && (
            <InvoicesView
              data={data}
              activeInvoiceId={activeInvoiceId}
              onSelectInvoice={setActiveInvoiceId}
              onSaveInvoice={handleSaveInvoice}
              onDeleteInvoice={handleDeleteInvoice}
              onSaveClient={handleSaveClient}
              onRecordPayment={handleRecordPayment}
              initialNewForClientId={newInvoiceClientId}
              onClearInitialNew={() => setNewInvoiceClientId(null)}
            />
          )}

          {activeSection === 'quotations' && (
            <QuotationsView
              data={data}
              onSaveQuotation={handleSaveQuotation}
              onDeleteQuotation={handleDeleteQuotation}
              onConvertToInvoice={handleConvertQuotationToInvoice}
              onOpenInvoice={handleOpenInvoice}
              startNewSignal={newQuotationSignal}
            />
          )}

          {activeSection === 'clients' && (
            <ClientsView
              data={data}
              onSaveClient={handleSaveClient}
              onDeleteClient={handleDeleteClient}
              onCreateInvoiceForClient={(clientId) => handleCreateInvoice(clientId)}
              onOpenInvoice={handleOpenInvoice}
            />
          )}

          {activeSection === 'payments' && (
            <PaymentsView
              data={data}
              onRecordPayment={handleRecordPayment}
              onDeletePayment={handleDeletePayment}
              onOpenInvoice={handleOpenInvoice}
            />
          )}

          {activeSection === 'expenses' && (
            <ExpensesView
              data={data}
              onSaveExpense={handleSaveExpense}
              onDeleteExpense={handleDeleteExpense}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView data={data} onOpenInvoice={handleOpenInvoice} />
          )}

          {activeSection === 'templates' && (
            <TemplatesView
              data={data}
              onSaveSettings={handleSaveTemplateSettings}
            />
          )}

          {activeSection === 'business' && (
            <BusinessProfileView
              profile={data.businessProfile}
              onSave={handleSaveBusinessProfile}
            />
          )}

          {activeSection === 'backup' && (
            <BackupExportView
              data={data}
              onRestoreData={(restored) => {
                setData(restored);
                setActiveInvoiceId(null);
              }}
              onResetSampleData={() => {
                setData(createSeedData());
                setActiveInvoiceId(null);
              }}
              onClearAllData={() => {
                setData(createEmptyData());
                setActiveInvoiceId(null);
              }}
              onOpenInvoice={handleOpenInvoice}
            />
          )}
        </main>
      </div>
    </div>
  );
}
// PR #095: feat(app): add core definitions & types in App.tsx [part 1/5]
// PR #096: feat(app): add primary logic & state handlers in App.tsx [part 2/5]
// PR #097: feat(app): add edge cases, helpers & integration in App.tsx [part 3/5]
// PR #098: feat(app): add UI bindings & interactions in App.tsx [part 4/5]
// PR #099: feat(app): add advanced features & exports in App.tsx [part 5/5]
