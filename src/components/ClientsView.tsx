import React, { useMemo, useState } from 'react';
import {
  FilePlus2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { AppData, Client } from '../types';
import {
  formatDate,
  formatMoneyFromSettings,
  getInvoiceFinancials,
  getTodayISO,
} from '../lib/calculations';
import { InvoiceStatusText } from './StatusText';

interface ClientsViewProps {
  data: AppData;
  onSaveClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
  onCreateInvoiceForClient: (clientId: string) => void;
  onOpenInvoice: (invoiceId: string) => void;
}

const emptyClient = (): Client => ({
  id: `cli-${Date.now()}`,
  name: '',
  company: '',
  email: '',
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
});

export const ClientsView: React.FC<ClientsViewProps> = ({
  data,
  onSaveClient,
  onDeleteClient,
  onCreateInvoiceForClient,
  onOpenInvoice,
}) => {
  const { clients, invoices, payments, templateSettings } = data;
  const fmt = (n: number) => formatMoneyFromSettings(n, templateSettings);

  const [search, setSearch] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    clients[0]?.id ?? null
  );
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const clientMetrics = useMemo(() => {
    const map = new Map<
      string,
      { count: number; billed: number; paid: number; balance: number }
    >();
    clients.forEach((c) => map.set(c.id, { count: 0, billed: 0, paid: 0, balance: 0 }));

    invoices.forEach((inv) => {
      if (inv.status === 'void') return;
      const fin = getInvoiceFinancials(inv, payments, templateSettings.currency.decimals);
      const curr = map.get(inv.clientId);
      if (curr) {
        curr.count += 1;
        if (fin.computedStatus !== 'draft') {
          curr.billed += fin.calc.grandTotal;
          curr.balance += fin.balanceDue;
        }
        curr.paid += fin.amountPaid;
      }
    });
    return map;
  }, [clients, invoices, payments, templateSettings.currency.decimals]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.company.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const selectedClient =
    clients.find((c) => c.id === selectedClientId) || filteredClients[0] || null;

  const selectedInvoices = useMemo(() => {
    if (!selectedClient) return [];
    return invoices
      .filter((i) => i.clientId === selectedClient.id)
      .sort((a, b) => b.issueDate.localeCompare(a.issueDate))
      .map((inv) => ({
        inv,
        fin: getInvoiceFinancials(inv, payments, templateSettings.currency.decimals),
      }));
  }, [selectedClient, invoices, payments, templateSettings.currency.decimals]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    if (!editingClient.company.trim() && !editingClient.name.trim()) return;
    onSaveClient({
      ...editingClient,
      company: editingClient.company.trim() || editingClient.name.trim(),
      name: editingClient.name.trim(),
    });
    setSelectedClientId(editingClient.id);
    setEditingClient(null);
  };

  const handleAttemptDelete = (client: Client) => {
    const linkedCount = invoices.filter((i) => i.clientId === client.id).length;
    if (linkedCount > 0) {
      setDeleteError(
        `${client.company} has ${linkedCount} linked ${
          linkedCount === 1 ? 'invoice' : 'invoices'
        }. Reassign or delete those invoices before removing the client.`
      );
      return;
    }
    setDeleteError(null);
    onDeleteClient(client.id);
    if (selectedClientId === client.id) {
      setSelectedClientId(null);
    }
  };

  return (
    <div className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      {/* Toolbar */}
      <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#767A74] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clients by company, contact, or email"
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm text-[#1E201E] placeholder:text-[#767A74]"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            setDeleteError(null);
            setEditingClient(emptyClient());
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add client
        </button>
      </div>

      {deleteError && (
        <div className="bg-[#FDF4F3] px-6 py-3 text-xs text-[#A6342A] flex items-center justify-between gap-4">
          <span>{deleteError}</span>
          <button
            type="button"
            onClick={() => setDeleteError(null)}
            className="text-[#767A74] hover:text-[#1E201E]"
            aria-label="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Client Editor Form Panel */}
      {editingClient && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#F6F4EE]/55 p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-[#E9E5DC] pb-4">
            <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
              {clients.some((c) => c.id === editingClient.id)
                ? 'Edit client details'
                : 'New client'}
            </h2>
            <button
              type="button"
              onClick={() => setEditingClient(null)}
              className="text-[#767A74] hover:text-[#1E201E]"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Company / Organization *
              </label>
              <input
                type="text"
                required
                value={editingClient.company}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, company: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                placeholder="Northwind Botanicals Co."
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Primary Contact Name
              </label>
              <input
                type="text"
                value={editingClient.name}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, name: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                placeholder="Clara Hendrickson"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={editingClient.email}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, email: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                placeholder="billing@company.com"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">Phone</label>
              <input
                type="text"
                value={editingClient.phone}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, phone: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Tax / VAT Registration ID
              </label>
              <input
                type="text"
                value={editingClient.taxId}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, taxId: e.target.value })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Default Payment Terms (Days)
              </label>
              <input
                type="number"
                min={0}
                max={180}
                value={editingClient.defaultTermsDays}
                onChange={(e) =>
                  setEditingClient({
                    ...editingClient,
                    defaultTermsDays: Number(e.target.value) || 0,
                  })
                }
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Billing Street Address
              </label>
              <input
                type="text"
                value={editingClient.billingAddress}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, billingAddress: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">City</label>
              <input
                type="text"
                value={editingClient.city}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, city: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                State / Region
              </label>
              <input
                type="text"
                value={editingClient.state}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, state: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Postal Code
              </label>
              <input
                type="text"
                value={editingClient.postalCode}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, postalCode: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4E524D] mb-1">Country</label>
              <input
                type="text"
                value={editingClient.country}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, country: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4E524D] mb-1">
                Internal Notes
              </label>
              <input
                type="text"
                value={editingClient.notes}
                onChange={(e) =>
                  setEditingClient({ ...editingClient, notes: e.target.value })
                }
                className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
                placeholder="Billing preferences, PO requirements, etc."
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditingClient(null)}
              className="px-4 py-2 text-xs font-medium text-[#4E524D] hover:text-[#1E201E] bg-[#F6F4EE] border border-[#E2DDD2] rounded-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm"
            >
              Save client
            </button>
          </div>
        </form>
      )}

      {/* Directory + Client Detail Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-0 xl:divide-x divide-y xl:divide-y-0 divide-[#E2DDD2] items-stretch">
        <section className="xl:col-span-7 bg-[#FCFBF8] overflow-hidden">
          {filteredClients.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#4E524D]">
                {clients.length === 0
                  ? 'No clients added yet.'
                  : 'No clients match your search query.'}
              </p>
              {clients.length === 0 && (
                <button
                  type="button"
                  onClick={() => setEditingClient(emptyClient())}
                  className="mt-3 px-4 py-2 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] rounded-sm"
                >
                  Add first client
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E9E5DC] text-[11px] font-semibold text-[#767A74]">
                    <th className="py-3 px-5">Client</th>
                    <th className="py-3 px-4 text-right">Billed</th>
                    <th className="py-3 px-4 text-right">Outstanding</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4]">
                  {filteredClients.map((c) => {
                    const stats = clientMetrics.get(c.id) || {
                      count: 0,
                      billed: 0,
                      paid: 0,
                      balance: 0,
                    };
                    const isSelected = selectedClient?.id === c.id;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => setSelectedClientId(c.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#EAF0EC]/65' : 'hover:bg-[#F6F4EE]/60'
                        }`}
                      >
                        <td className="py-3.5 px-5">
                          <div className="text-xs font-semibold text-[#1E201E]">{c.company}</div>
                          <div className="text-[11px] text-[#767A74] mt-0.5">
                            {[c.name, c.email].filter(Boolean).join(' · ')}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-xs text-[#1E201E] tabular-nums whitespace-nowrap">
                          {fmt(stats.billed)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap ${
                            stats.balance > 0 ? 'text-[#9A6316]' : 'text-[#767A74]'
                          }`}
                        >
                          {fmt(stats.balance)}
                        </td>
                        <td
                          className="py-3.5 px-4 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingClient({ ...c })}
                              className="p-1.5 text-[#767A74] hover:text-[#1E201E] rounded-sm"
                              title="Edit client"
                              aria-label={`Edit ${c.company}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAttemptDelete(c)}
                              className="p-1.5 text-[#767A74] hover:text-[#A6342A] rounded-sm"
                              title="Delete client"
                              aria-label={`Delete ${c.company}`}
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

        {/* Client Detail & Invoice History */}
        <section className="xl:col-span-5 bg-[#FCFBF8] p-6">
          {selectedClient ? (
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-4 border-b border-[#E9E5DC] pb-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
                    {selectedClient.company}
                  </h2>
                  <p className="text-xs text-[#767A74] mt-0.5">
                    {selectedClient.name}
                    {selectedClient.email ? ` · ${selectedClient.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateInvoiceForClient(selectedClient.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#FCFBF8] bg-[#1E201E] hover:bg-[#323632] rounded-sm whitespace-nowrap shrink-0"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  New invoice
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="text-[11px] font-medium text-[#767A74]">Billing address</div>
                  <div className="mt-1 text-[#4E524D] leading-relaxed">
                    {selectedClient.billingAddress || 'Not specified'}
                    {(selectedClient.city || selectedClient.state) && (
                      <div>
                        {[selectedClient.city, selectedClient.state, selectedClient.postalCode]
                          .filter(Boolean)
                          .join(', ')}
                      </div>
                    )}
                    {selectedClient.country && <div>{selectedClient.country}</div>}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-medium text-[#767A74]">Contact &amp; terms</div>
                  <div className="mt-1 text-[#4E524D] space-y-0.5">
                    <div>{selectedClient.phone || 'No phone on file'}</div>
                    <div className="font-mono text-[11px]">
                      Tax ID: {selectedClient.taxId || '—'}
                    </div>
                    <div>Default terms: Net {selectedClient.defaultTermsDays}</div>
                  </div>
                </div>
              </div>

              {selectedClient.notes && (
                <div className="pt-3 border-t border-[#E9E5DC] text-xs text-[#4E524D]">
                  <span className="text-[#767A74] font-medium">Notes: </span>
                  {selectedClient.notes}
                </div>
              )}

              {/* Client Invoice History */}
              <div className="pt-4 border-t border-[#E9E5DC]">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-semibold text-[#1E201E]">
                    Invoice history ({selectedInvoices.length})
                  </h3>
                  <span className="font-mono text-xs text-[#767A74] tabular-nums">
                    Paid: {fmt(clientMetrics.get(selectedClient.id)?.paid || 0)}
                  </span>
                </div>

                {selectedInvoices.length === 0 ? (
                  <p className="text-xs text-[#767A74] py-4">
                    No invoices have been issued to this client yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#EFECE4]">
                    {selectedInvoices.map(({ inv, fin }) => (
                      <li key={inv.id} className="py-2.5 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenInvoice(inv.id)}
                          className="text-left group min-w-0"
                        >
                          <div className="font-mono text-xs font-semibold text-[#1E201E] group-hover:text-[#3B5E4B]">
                            {inv.invoiceNumber}
                          </div>
                          <div className="text-[11px] text-[#767A74] mt-0.5">
                            {formatDate(inv.issueDate, templateSettings.dateFormat)} ·{' '}
                            <InvoiceStatusText
                              status={fin.computedStatus}
                              daysOverdue={fin.daysOverdue}
                            />
                          </div>
                        </button>
                        <div className="text-right font-mono text-xs tabular-nums shrink-0">
                          <div className="font-semibold text-[#1E201E]">
                            {fmt(fin.calc.grandTotal)}
                          </div>
                          {fin.balanceDue > 0 && fin.computedStatus !== 'draft' && (
                            <div className="text-[11px] text-[#9A6316]">
                              Due {fmt(fin.balanceDue)}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="py-10 text-center text-xs text-[#767A74]">
              Select a client from the directory to view billing details and invoice history.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
// PR #050: feat(workspace): add core definitions & types in ClientsView.tsx [part 1/5]
// PR #051: feat(workspace): add primary logic & state handlers in ClientsView.tsx [part 2/5]
// PR #052: feat(workspace): add edge cases, helpers & integration in ClientsView.tsx [part 3/5]
// PR #053: feat(workspace): add UI bindings & interactions in ClientsView.tsx [part 4/5]
// PR #054: feat(workspace): add advanced features & exports in ClientsView.tsx [part 5/5]
