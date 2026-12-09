import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AppData } from '../types';
import {
  downloadJsonBackup,
  exportClientsCsv,
  exportExpensesCsv,
  exportInvoicesCsv,
  exportInvoiceToPdf,
  exportPaymentsCsv,
  exportQuotationsCsv,
  exportQuotationToPdf,
} from '../lib/exporters';
import { validateBackupJson } from '../lib/storage';
import { formatDate } from '../lib/calculations';

interface BackupExportViewProps {
  data: AppData;
  onRestoreData: (restored: AppData) => void;
  onResetSampleData: () => void;
  onClearAllData: () => void;
  onOpenInvoice: (invoiceId: string) => void;
}

export const BackupExportView: React.FC<BackupExportViewProps> = ({
  data,
  onRestoreData,
  onResetSampleData,
  onClearAllData,
  onOpenInvoice,
}) => {
  const { invoices, quotations, clients, payments, expenses, businessProfile, templateSettings } =
    data;
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [pendingRestore, setPendingRestore] = useState<AppData | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmMode, setConfirmMode] = useState<'none' | 'sample' | 'clear'>('none');

  const approxStorageKb = useMemo(() => {
    try {
      const bytes = new Blob([JSON.stringify(data)]).size;
      return (bytes / 1024).toFixed(1);
    } catch {
      return '—';
    }
  }, [data]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreError(null);
    setStatusMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const result = validateBackupJson(reader.result);
      if (!result.valid || !result.data) {
        setRestoreError(result.error || 'Invalid backup file.');
        setPendingRestore(null);
      } else {
        setPendingRestore(result.data);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const applyRestore = () => {
    if (!pendingRestore) return;
    onRestoreData(pendingRestore);
    setPendingRestore(null);
    setStatusMessage('Backup restored successfully.');
    setTimeout(() => setStatusMessage(null), 3500);
  };

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      {statusMessage && (
        <div className="bg-[#EAF0EC] px-6 py-3 text-xs font-medium text-[#2E6044] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          {statusMessage}
        </div>
      )}

      {/* JSON Backup & Restore */}
      <section className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E9E5DC] pb-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
              Local JSON backup &amp; restore
            </h2>
            <p className="text-xs text-[#767A74] mt-0.5">
              All records are stored locally in your browser ({approxStorageKb} KB). Export a
              complete JSON snapshot anytime to archive or transfer across browsers.
            </p>
          </div>
          <div className="font-mono text-[11px] text-[#767A74] tabular-nums">
            {clients.length} clients · {invoices.length} invoices · {quotations.length} quotations ·{' '}
            {payments.length} payments · {expenses.length} expenses
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E201E]">
              <FileJson className="w-4 h-4 text-[#3B5E4B]" />
              Export complete workspace backup
            </div>
            <p className="text-xs text-[#4E524D] leading-relaxed">
              Includes your business profile, uploaded logo, clients, invoices, quotations, manual
              payments, expenses, receipts, and template settings.
            </p>
            <button
              type="button"
              onClick={() => {
                downloadJsonBackup(data);
                setStatusMessage('JSON backup downloaded.');
                setTimeout(() => setStatusMessage(null), 2600);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Download JSON backup
            </button>
          </div>

          <div className="space-y-3 md:border-l md:border-[#E9E5DC] md:pl-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1E201E]">
              <Upload className="w-4 h-4 text-[#3B5E4B]" />
              Restore from JSON backup
            </div>
            <p className="text-xs text-[#4E524D] leading-relaxed">
              Select a previously exported InvoiceCraft <span className="font-mono">.json</span>{' '}
              file to inspect its contents and restore your ledger.
            </p>
            <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Choose backup JSON file
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
            {restoreError && <p className="text-xs text-[#A6342A]">{restoreError}</p>}
          </div>
        </div>

        {/* Restore Preview & Confirm */}
        {pendingRestore && (
          <div className="bg-[#F6F4EE] border border-[#3B5E4B] rounded-sm p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <div className="font-semibold text-[#1E201E]">
                Ready to restore: {pendingRestore.businessProfile.name}
              </div>
              <div className="font-mono text-[11px] text-[#4E524D] tabular-nums">
                {pendingRestore.clients.length} clients · {pendingRestore.invoices.length} invoices
                · {pendingRestore.quotations.length} quotations · {pendingRestore.payments.length}{' '}
                payments · {pendingRestore.expenses.length} expenses
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="px-3 py-1.5 text-xs font-medium text-[#4E524D] bg-white border border-[#CFC9BC] rounded-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyRestore}
                className="px-4 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm"
              >
                Confirm restore
              </button>
            </div>
          </div>
        )}
      </section>

      {/* CSV Exports */}
      <section className="p-6 space-y-4">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">CSV ledger exports</h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Spreadsheet-ready UTF-8 CSV exports for bookkeeping, accountants, and tax filing
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => exportInvoicesCsv(invoices, clients, payments, templateSettings)}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Invoices CSV
            </span>
            <span className="font-mono text-[11px] text-[#767A74]">{invoices.length}</span>
          </button>

          <button
            type="button"
            onClick={() => exportQuotationsCsv(quotations, clients, templateSettings)}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Quotations CSV
            </span>
            <span className="font-mono text-[11px] text-[#767A74]">{quotations.length}</span>
          </button>

          <button
            type="button"
            onClick={() => exportPaymentsCsv(payments, invoices, clients, templateSettings)}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Payments CSV
            </span>
            <span className="font-mono text-[11px] text-[#767A74]">{payments.length}</span>
          </button>

          <button
            type="button"
            onClick={() => exportExpensesCsv(expenses, clients, templateSettings)}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Expenses CSV
            </span>
            <span className="font-mono text-[11px] text-[#767A74]">{expenses.length}</span>
          </button>

          <button
            type="button"
            onClick={() => exportClientsCsv(clients, invoices, payments, templateSettings)}
            className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#E2DDD2] rounded-sm transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#3B5E4B]" />
              Clients CSV
            </span>
            <span className="font-mono text-[11px] text-[#767A74]">{clients.length}</span>
          </button>
        </div>
      </section>

      {/* PDF Document Archive */}
      <section className="overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2DDD2]">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            PDF invoices &amp; quotations
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Generate print-ready vector PDF documents using your active template ({templateSettings.layout})
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E2DDD2]">
          <div className="p-5">
            <h3 className="text-xs font-semibold text-[#1E201E] mb-3">
              Invoices ({invoices.length})
            </h3>
            {invoices.length === 0 ? (
              <p className="text-xs text-[#767A74]">No invoices available to export.</p>
            ) : (
              <ul className="divide-y divide-[#EFECE4]">
                {invoices.map((inv) => {
                  const client = clientMap.get(inv.clientId);
                  return (
                    <li
                      key={inv.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenInvoice(inv.id)}
                        className="text-left min-w-0 group"
                      >
                        <div className="font-mono font-semibold text-[#1E201E] group-hover:text-[#3B5E4B]">
                          {inv.invoiceNumber}
                        </div>
                        <div className="text-[11px] text-[#767A74] truncate">
                          {client?.company || 'Unassigned'} ·{' '}
                          {formatDate(inv.issueDate, templateSettings.dateFormat)}
                        </div>
                      </button>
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
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3 h-3 text-[#3B5E4B]" />
                        PDF
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="p-5">
            <h3 className="text-xs font-semibold text-[#1E201E] mb-3">
              Quotations ({quotations.length})
            </h3>
            {quotations.length === 0 ? (
              <p className="text-xs text-[#767A74]">No quotations available to export.</p>
            ) : (
              <ul className="divide-y divide-[#EFECE4]">
                {quotations.map((q) => {
                  const client = clientMap.get(q.clientId);
                  return (
                    <li
                      key={q.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono font-semibold text-[#1E201E]">
                          {q.quotationNumber}
                        </div>
                        <div className="text-[11px] text-[#767A74] truncate">
                          {client?.company || 'Unassigned'} ·{' '}
                          {formatDate(q.issueDate, templateSettings.dateFormat)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          exportQuotationToPdf(q, client, businessProfile, templateSettings)
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm whitespace-nowrap shrink-0"
                      >
                        <FileText className="w-3 h-3 text-[#3B5E4B]" />
                        PDF
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Workspace Data Reset */}
      <section className="p-6 space-y-4">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-base font-semibold text-[#1E201E]">
            Workspace data maintenance
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Reload sample data to explore features, or clear all records to start your own ledger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmMode('sample')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Load sample business data
          </button>
          <button
            type="button"
            onClick={() => setConfirmMode('clear')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#A6342A] bg-white hover:bg-[#FDF4F3] border border-[#A6342A]/35 rounded-sm"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear all records (start fresh)
          </button>
        </div>

        {confirmMode !== 'none' && (
          <div className="bg-[#F6F4EE] border border-[#CFC9BC] rounded-sm p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <span className="text-[#1E201E]">
              {confirmMode === 'sample'
                ? 'Replace current browser data with the sample business dataset?'
                : 'Remove all clients, invoices, quotations, payments, and expenses from browser storage?'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmMode('none')}
                className="px-3 py-1.5 bg-white border border-[#CFC9BC] rounded-sm text-[#4E524D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmMode === 'sample') {
                    onResetSampleData();
                    setStatusMessage('Sample business data loaded.');
                  } else {
                    onClearAllData();
                    setStatusMessage('Workspace cleared. Ready for your records.');
                  }
                  setConfirmMode('none');
                  setTimeout(() => setStatusMessage(null), 3000);
                }}
                className={`px-3.5 py-1.5 font-medium text-[#FCFBF8] rounded-sm ${
                  confirmMode === 'clear'
                    ? 'bg-[#A6342A] hover:bg-[#8E2A22]'
                    : 'bg-[#3B5E4B] hover:bg-[#2E4B3B]'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
// PR #042: feat(workspace): add core definitions & types in BackupExportView.tsx [part 1/4]
// PR #043: feat(workspace): add primary logic & state handlers in BackupExportView.tsx [part 2/4]
// PR #044: feat(workspace): add edge cases, helpers & integration in BackupExportView.tsx [part 3/4]
// PR #045: feat(workspace): add UI bindings & interactions in BackupExportView.tsx [part 4/4]
