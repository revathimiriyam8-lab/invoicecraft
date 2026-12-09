import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  DiscountType,
  FinancialDocumentBase,
  LineItem,
  RoundingMode,
  TaxMode,
  TaxScope,
  TemplateSettings,
} from '../types';
import {
  calculateDocument,
  formatMoneyFromSettings,
  ROUNDING_MODE_LABELS,
} from '../lib/calculations';

interface LineItemsEditorProps {
  doc: FinancialDocumentBase;
  settings: TemplateSettings;
  defaultTaxLabel: string;
  defaultTaxRate: number;
  onChange: (patch: Partial<FinancialDocumentBase>) => void;
}

export const LineItemsEditor: React.FC<LineItemsEditorProps> = ({
  doc,
  settings,
  defaultTaxLabel,
  defaultTaxRate,
  onChange,
}) => {
  const calc = calculateDocument(doc, settings.currency.decimals);
  const fmt = (n: number) => formatMoneyFromSettings(n, settings);

  const updateLine = (id: string, patch: Partial<LineItem>) => {
    onChange({
      lineItems: doc.lineItems.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const addLine = () => {
    const newItem: LineItem = {
      id: `li-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      description: '',
      quantity: 1,
      unit: 'hrs',
      unitPrice: 0,
      discountType: 'percent',
      discountValue: 0,
      taxRate: defaultTaxRate,
      taxLabel: defaultTaxLabel || 'Tax',
    };
    onChange({ lineItems: [...doc.lineItems, newItem] });
  };

  const removeLine = (id: string) => {
    onChange({ lineItems: doc.lineItems.filter((item) => item.id !== id) });
  };

  return (
    <div className="space-y-5">
      {/* Line items list */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[#1E201E]">Products &amp; services</h3>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#3B5E4B] hover:bg-[#EAF0EC] border border-[#CFC9BC] rounded-sm transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            Add line item
          </button>
        </div>

        <div className="divide-y divide-[#E9E5DC] border border-[#E2DDD2] rounded-sm bg-white">
          {doc.lineItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#767A74]">
              No line items yet. Click “Add line item” to start building this document.
            </div>
          ) : (
            doc.lineItems.map((item, idx) => {
              const computed = calc.lines[idx];
              return (
                <div key={item.id} className="p-3.5 space-y-3">
                  <div className="flex items-start gap-2">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateLine(item.id, { description: e.target.value })}
                      placeholder="Service or product description"
                      className="flex-1 px-2.5 py-1.5 text-xs bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm text-[#1E201E]"
                    />
                    <button
                      type="button"
                      onClick={() => removeLine(item.id)}
                      className="p-1.5 text-[#767A74] hover:text-[#A6342A] rounded-sm shrink-0"
                      title="Remove line item"
                      aria-label="Remove line item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end">
                    <div>
                      <label className="block text-[10px] text-[#767A74] mb-1">Qty</label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={item.quantity}
                        onChange={(e) =>
                          updateLine(item.id, { quantity: Number(e.target.value) || 0 })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#767A74] mb-1">Unit</label>
                      <input
                        type="text"
                        value={item.unit}
                        onChange={(e) => updateLine(item.id, { unit: e.target.value })}
                        placeholder="hrs"
                        className="w-full px-2 py-1.5 text-xs bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#767A74] mb-1">
                        Unit price ({settings.currency.symbol.trim()})
                      </label>
                      <input
                        type="number"
                        step="any"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateLine(item.id, { unitPrice: Number(e.target.value) || 0 })
                        }
                        className="w-full px-2 py-1.5 text-xs font-mono bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-[#767A74] mb-1">
                        Line discount
                      </label>
                      <div className="flex">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={item.discountValue}
                          onChange={(e) =>
                            updateLine(item.id, {
                              discountValue: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full min-w-0 px-2 py-1.5 text-xs font-mono bg-[#FCFBF8] border border-[#E2DDD2] rounded-l-sm tabular-nums"
                        />
                        <select
                          value={item.discountType}
                          onChange={(e) =>
                            updateLine(item.id, {
                              discountType: e.target.value as DiscountType,
                            })
                          }
                          aria-label="Line discount type"
                          className="px-1.5 py-1.5 text-[11px] bg-[#F6F4EE] border border-l-0 border-[#E2DDD2] rounded-r-sm"
                        >
                          <option value="percent">%</option>
                          <option value="fixed">{settings.currency.symbol.trim()}</option>
                        </select>
                      </div>
                    </div>

                    {doc.taxScope === 'line_item' ? (
                      <div>
                        <label className="block text-[10px] text-[#767A74] mb-1">Tax (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={item.taxRate}
                          onChange={(e) =>
                            updateLine(item.id, { taxRate: Number(e.target.value) || 0 })
                          }
                          className="w-full px-2 py-1.5 text-xs font-mono bg-[#FCFBF8] border border-[#E2DDD2] rounded-sm tabular-nums"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[10px] text-[#767A74] mb-1">
                          Doc tax
                        </label>
                        <div className="px-2 py-1.5 text-xs font-mono text-[#767A74] bg-[#F6F4EE] border border-[#E2DDD2] rounded-sm tabular-nums">
                          {doc.documentTaxRate}%
                        </div>
                      </div>
                    )}

                    <div className="text-right">
                      <div className="text-[10px] text-[#767A74] mb-1">Line net</div>
                      <div className="py-1.5 font-mono text-xs font-semibold text-[#1E201E] tabular-nums">
                        {fmt(computed ? computed.afterLineDiscount : 0)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Explicit Tax, Discount & Rounding Configuration */}
      <div className="bg-[#F6F4EE]/70 border border-[#E2DDD2] rounded-sm p-4 space-y-4">
        <div className="text-xs font-semibold text-[#1E201E]">
          Tax, discount &amp; rounding configuration
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] text-[#4E524D] mb-1">Document discount</label>
            <div className="flex">
              <input
                type="number"
                step="any"
                min="0"
                value={doc.documentDiscountValue}
                onChange={(e) =>
                  onChange({ documentDiscountValue: Number(e.target.value) || 0 })
                }
                className="w-full min-w-0 px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-l-sm tabular-nums"
              />
              <select
                value={doc.documentDiscountType}
                onChange={(e) =>
                  onChange({ documentDiscountType: e.target.value as DiscountType })
                }
                aria-label="Document discount type"
                className="px-2 py-1.5 text-xs bg-[#FCFBF8] border border-l-0 border-[#E2DDD2] rounded-r-sm"
              >
                <option value="percent">%</option>
                <option value="fixed">{settings.currency.symbol.trim()}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#4E524D] mb-1">Tax scope</label>
            <select
              value={doc.taxScope}
              onChange={(e) => onChange({ taxScope: e.target.value as TaxScope })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="line_item">Per line item</option>
              <option value="document">Single document tax</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#4E524D] mb-1">Tax mode</label>
            <select
              value={doc.taxMode}
              onChange={(e) => onChange({ taxMode: e.target.value as TaxMode })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="exclusive">Exclusive (add tax)</option>
              <option value="inclusive">Inclusive (tax inside price)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-[#4E524D] mb-1">Rounding rule</label>
            <select
              value={doc.roundingMode}
              onChange={(e) => onChange({ roundingMode: e.target.value as RoundingMode })}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              {(Object.keys(ROUNDING_MODE_LABELS) as RoundingMode[]).map((m) => (
                <option key={m} value={m}>
                  {ROUNDING_MODE_LABELS[m]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {doc.taxScope === 'document' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E2DDD2]">
            <div>
              <label className="block text-[11px] text-[#4E524D] mb-1">Tax label</label>
              <input
                type="text"
                value={doc.documentTaxLabel}
                onChange={(e) => onChange({ documentTaxLabel: e.target.value })}
                placeholder="VAT / Sales Tax / GST"
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#E2DDD2] rounded-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#4E524D] mb-1">
                Document tax rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={doc.documentTaxRate}
                onChange={(e) =>
                  onChange({ documentTaxRate: Number(e.target.value) || 0 })
                }
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm tabular-nums"
              />
            </div>
          </div>
        )}

        {/* Compact Calculation Audit Summary */}
        <div className="pt-3 border-t border-[#E2DDD2] flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-[#4E524D] font-mono tabular-nums">
            <span>Subtotal: {fmt(calc.subtotalAfterLineDiscounts)}</span>
            {calc.documentDiscountAmount > 0 && (
              <span>Discount: -{fmt(calc.documentDiscountAmount)}</span>
            )}
            <span>Tax: {fmt(calc.taxTotal)}</span>
          </div>
          <div className="font-mono text-sm font-semibold text-[#1E201E] tabular-nums">
            Total: {fmt(calc.grandTotal)}
          </div>
        </div>
      </div>
    </div>
  );
};
// PR #075: feat(workspace): add core definitions & types in LineItemsEditor.tsx [part 1/3]
// PR #076: feat(workspace): add primary logic & state handlers in LineItemsEditor.tsx [part 2/3]
// PR #077: feat(workspace): add edge cases, helpers & integration in LineItemsEditor.tsx [part 3/3]
