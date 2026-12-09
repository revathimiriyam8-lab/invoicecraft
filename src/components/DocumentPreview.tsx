import React from 'react';
import type {
  BusinessProfile,
  Client,
  Invoice,
  Payment,
  Quotation,
  TemplateSettings,
} from '../types';
import {
  calculateDocument,
  formatDate,
  formatMoneyFromSettings,
  getEffectiveQuotationStatus,
  getInvoiceFinancials,
  ROUNDING_MODE_LABELS,
} from '../lib/calculations';

interface DocumentPreviewProps {
  kind: 'invoice' | 'quotation';
  document: Invoice | Quotation;
  client?: Client;
  profile: BusinessProfile;
  settings: TemplateSettings;
  payments?: Payment[];
  compact?: boolean;
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({
  kind,
  document: doc,
  client,
  profile,
  settings,
  payments = [],
  compact = false,
}) => {
  const isInvoice = kind === 'invoice';
  const invoice = isInvoice ? (doc as Invoice) : null;
  const quotation = !isInvoice ? (doc as Quotation) : null;

  const financials = invoice
    ? getInvoiceFinancials(invoice, payments, settings.currency.decimals)
    : null;
  const calc = financials
    ? financials.calc
    : calculateDocument(doc, settings.currency.decimals);

  const fmt = (n: number) => formatMoneyFromSettings(n, settings);
  const accent = settings.accentColor || '#3B5E4B';
  const layout = settings.layout || 'classic';

  const docNumber = invoice ? invoice.invoiceNumber : quotation!.quotationNumber;
  const secondDateLabel = isInvoice ? 'Due date' : 'Valid until';
  const secondDateValue = invoice ? invoice.dueDate : quotation!.validUntil;

  const statusText = invoice
    ? financials!.computedStatus === 'paid'
      ? 'Paid in Full'
      : financials!.computedStatus === 'partial'
        ? 'Partially Paid'
        : financials!.computedStatus === 'overdue'
          ? `Overdue (${financials!.daysOverdue}d)`
          : financials!.computedStatus === 'void'
            ? 'Void'
            : financials!.computedStatus === 'draft'
              ? 'Draft'
              : 'Issued'
    : (() => {
        const st = getEffectiveQuotationStatus(quotation!);
        return st.charAt(0).toUpperCase() + st.slice(1);
      })();

  const initials = (profile.name || 'IC')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  const padClass = compact ? 'p-6 sm:p-7' : 'p-8 sm:p-10';

  return (
    <article
      className={`print-only-container bg-[#FCFBF8] text-[#1E201E] border border-[#E2DDD2] rounded-sm overflow-hidden shadow-[0_1px_3px_rgba(30,32,30,0.04)] ${
        compact ? 'text-[12px]' : 'text-[13px]'
      }`}
    >
      {/* HEADER BY TEMPLATE */}
      {layout === 'executive' ? (
        <header className="bg-[#1E201E] text-[#FCFBF8]">
          <div className={`${padClass} pb-6 flex flex-wrap items-start justify-between gap-6`}>
            <div className="flex items-start gap-4 min-w-0">
              {settings.showLogo &&
                (profile.logoDataUrl ? (
                  <img
                    src={profile.logoDataUrl}
                    alt={`${profile.name} logo`}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-contain rounded-sm bg-[#FCFBF8] p-1 shrink-0"
                  />
                ) : (
                  <div
                    className="w-11 h-11 rounded-sm flex items-center justify-center font-serif text-base font-semibold text-[#FCFBF8] shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {initials}
                  </div>
                ))}
              <div className="min-w-0">
                <h2 className="font-serif text-xl font-semibold tracking-tight text-[#FCFBF8]">
                  {profile.name || 'Your Business Name'}
                </h2>
                {profile.tagline && (
                  <p className="text-[#C7C4BC] text-xs mt-0.5">{profile.tagline}</p>
                )}
                <p className="text-[#A8A59D] text-[11px] mt-1.5">
                  {[profile.email, profile.phone, profile.website].filter(Boolean).join(' · ')}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[11px] tracking-[0.14em] uppercase text-[#B5B2A9]">
                {isInvoice ? 'Commercial Invoice' : 'Project Quotation'}
              </div>
              <div className="font-mono text-lg font-semibold text-[#FCFBF8] mt-1 tabular-nums">
                {docNumber}
              </div>
              <div className="text-xs text-[#C7C4BC] mt-0.5">{statusText}</div>
            </div>
          </div>
          <div className="h-1 w-full" style={{ backgroundColor: accent }} />
        </header>
      ) : layout === 'modern' ? (
        <header className={`${padClass} pb-6 border-b border-[#E2DDD2]`}>
          <div className="w-10 h-1 mb-5" style={{ backgroundColor: accent }} />
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-center gap-3.5 min-w-0">
              {settings.showLogo &&
                (profile.logoDataUrl ? (
                  <img
                    src={profile.logoDataUrl}
                    alt={`${profile.name} logo`}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 object-contain shrink-0"
                  />
                ) : (
                  <div
                    className="w-10 h-10 rounded-sm flex items-center justify-center font-sans text-sm font-semibold text-[#FCFBF8] shrink-0"
                    style={{ backgroundColor: accent }}
                  >
                    {initials}
                  </div>
                ))}
              <div className="min-w-0">
                <h2 className="font-sans text-lg font-bold tracking-tight text-[#1E201E]">
                  {profile.name || 'Your Business Name'}
                </h2>
                {profile.tagline && (
                  <p className="text-xs text-[#767A74] mt-0.5">{profile.tagline}</p>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                className="font-sans text-2xl font-bold tracking-tight"
                style={{ color: accent }}
              >
                {isInvoice ? 'Invoice' : 'Quotation'}
              </div>
              <div className="font-mono text-xs text-[#4E524D] mt-1 tabular-nums">
                {docNumber} · {statusText}
              </div>
            </div>
          </div>
        </header>
      ) : (
        /* Editorial Classic */
        <header className={`${padClass} pb-5`}>
          <div className="flex flex-wrap items-start justify-between gap-6 pb-5">
            <div className="flex items-start gap-4 min-w-0">
              {settings.showLogo &&
                (profile.logoDataUrl ? (
                  <img
                    src={profile.logoDataUrl}
                    alt={`${profile.name} logo`}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 object-contain shrink-0"
                  />
                ) : (
                  <div
                    className="w-11 h-11 border border-[#CFC9BC] bg-[#F6F4EE] flex items-center justify-center font-serif text-base font-semibold shrink-0"
                    style={{ color: accent }}
                  >
                    {initials}
                  </div>
                ))}
              <div className="min-w-0">
                <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#1E201E]">
                  {profile.name || 'Your Business Name'}
                </h2>
                {profile.tagline && (
                  <p className="text-xs text-[#767A74] mt-0.5">{profile.tagline}</p>
                )}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div
                className="font-serif text-2xl font-semibold tracking-wide"
                style={{ color: accent }}
              >
                {isInvoice ? 'Invoice' : 'Quotation'}
              </div>
              <div className="font-mono text-xs font-medium text-[#1E201E] mt-1 tabular-nums">
                {docNumber}
              </div>
              <div className="text-[11px] text-[#767A74] mt-0.5">{statusText}</div>
            </div>
          </div>
          {/* Double editorial hairline */}
          <div className="border-t-[1.5px] border-[#1E201E] pt-[3px]">
            <div className="border-t" style={{ borderColor: accent }} />
          </div>
        </header>
      )}

      {/* BODY */}
      <div className={`${padClass} pt-5 space-y-6`}>
        {/* Parties & Document Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <div className="text-[11px] font-medium text-[#767A74] mb-1.5">From</div>
            <div className="font-semibold text-[#1E201E]">{profile.name}</div>
            <div className="text-xs text-[#4E524D] leading-relaxed mt-0.5 space-y-0.5">
              {profile.addressLine1 && <div>{profile.addressLine1}</div>}
              {profile.addressLine2 && <div>{profile.addressLine2}</div>}
              {(profile.city || profile.state || profile.postalCode) && (
                <div>
                  {[profile.city, profile.state, profile.postalCode].filter(Boolean).join(', ')}
                </div>
              )}
              {profile.country && <div>{profile.country}</div>}
              {profile.email && <div>{profile.email}</div>}
              {settings.showTaxId && profile.taxId && (
                <div className="font-mono text-[11px] text-[#767A74] pt-1">
                  {profile.taxIdLabel || 'Tax ID'}: {profile.taxId}
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-[#767A74] mb-1.5">
              {isInvoice ? 'Bill to' : 'Prepared for'}
            </div>
            {client ? (
              <>
                <div className="font-semibold text-[#1E201E]">
                  {client.company || client.name}
                </div>
                <div className="text-xs text-[#4E524D] leading-relaxed mt-0.5 space-y-0.5">
                  {client.company && client.name && <div>Attn: {client.name}</div>}
                  {client.billingAddress && <div>{client.billingAddress}</div>}
                  {(client.city || client.state || client.postalCode) && (
                    <div>
                      {[client.city, client.state, client.postalCode].filter(Boolean).join(', ')}
                    </div>
                  )}
                  {client.country && <div>{client.country}</div>}
                  {client.email && <div>{client.email}</div>}
                  {client.taxId && (
                    <div className="font-mono text-[11px] text-[#767A74] pt-1">
                      Tax ID: {client.taxId}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-xs text-[#767A74] italic">Select a client to populate billing details</div>
            )}
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="text-[11px] font-medium text-[#767A74] mb-1.5">Document details</div>
            <div className="flex sm:justify-end justify-between gap-4 text-xs">
              <span className="text-[#767A74]">Issue date</span>
              <span className="font-mono text-[#1E201E] tabular-nums">
                {formatDate(doc.issueDate, settings.dateFormat)}
              </span>
            </div>
            <div className="flex sm:justify-end justify-between gap-4 text-xs">
              <span className="text-[#767A74]">{secondDateLabel}</span>
              <span className="font-mono text-[#1E201E] tabular-nums">
                {formatDate(secondDateValue, settings.dateFormat)}
              </span>
            </div>
            <div className="flex sm:justify-end justify-between gap-4 text-xs">
              <span className="text-[#767A74]">Tax calculation</span>
              <span className="text-[#1E201E]">
                {doc.taxMode === 'inclusive' ? 'Tax inclusive' : 'Tax exclusive'}
              </span>
            </div>
            <div className="flex sm:justify-end justify-between gap-4 text-xs">
              <span className="text-[#767A74]">Currency</span>
              <span className="font-mono text-[#1E201E]">{settings.currency.code}</span>
            </div>
          </div>
        </div>

        {/* Line Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-y border-[#CFC9BC] bg-[#F6F4EE]/70 text-[11px] font-semibold text-[#4E524D]">
                <th className="py-2.5 px-2 text-left">Description</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Qty</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Rate</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Tax</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E5DC]">
              {doc.lineItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-xs text-[#767A74]">
                    No line items added yet.
                  </td>
                </tr>
              ) : (
                doc.lineItems.map((item, idx) => {
                  const computed = calc.lines[idx];
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="py-2.5 px-2 text-[#1E201E]">
                        <div className="font-medium leading-snug">
                          {item.description || 'Untitled line item'}
                        </div>
                        {computed && computed.discountAmount > 0 && (
                          <div className="text-[11px] text-[#767A74] mt-0.5 font-mono tabular-nums">
                            Line discount:{' '}
                            {item.discountType === 'percent'
                              ? `${item.discountValue}% (-${fmt(computed.discountAmount)})`
                              : `-${fmt(computed.discountAmount)}`}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs text-[#4E524D] whitespace-nowrap tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs text-[#4E524D] whitespace-nowrap tabular-nums">
                        {fmt(item.unitPrice)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs text-[#767A74] whitespace-nowrap tabular-nums">
                        {computed ? `${computed.effectiveTaxRate}%` : '0%'}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs font-medium text-[#1E201E] whitespace-nowrap tabular-nums">
                        {fmt(computed ? computed.afterLineDiscount : 0)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Totals Section */}
        <div className="flex flex-col sm:flex-row justify-between gap-6 pt-2">
          <div className="sm:max-w-[52%] space-y-3 text-xs text-[#4E524D]">
            {doc.notes && (
              <div>
                <div className="text-[11px] font-semibold text-[#767A74] mb-1">Notes</div>
                <p className="leading-relaxed whitespace-pre-line">{doc.notes}</p>
              </div>
            )}

            {isInvoice && settings.showPaymentInstructions && (invoice?.paymentInstructions || profile.paymentInstructions) && (
              <div>
                <div className="text-[11px] font-semibold text-[#767A74] mb-1">
                  Payment instructions
                </div>
                <p className="leading-relaxed whitespace-pre-line">
                  {invoice?.paymentInstructions || profile.paymentInstructions}
                </p>
                {(profile.bankName || profile.accountNumber || profile.routingCode) && (
                  <div className="mt-1.5 font-mono text-[11px] text-[#767A74] space-y-0.5">
                    {profile.bankName && <div>Bank: {profile.bankName}</div>}
                    {profile.accountName && <div>Beneficiary: {profile.accountName}</div>}
                    {profile.accountNumber && <div>Account: {profile.accountNumber}</div>}
                    {profile.routingCode && <div>Routing / SWIFT: {profile.routingCode}</div>}
                  </div>
                )}
              </div>
            )}

            {!isInvoice && quotation?.terms && (
              <div>
                <div className="text-[11px] font-semibold text-[#767A74] mb-1">
                  Terms &amp; validity
                </div>
                <p className="leading-relaxed whitespace-pre-line">{quotation.terms}</p>
              </div>
            )}
          </div>

          <div className="sm:w-64 shrink-0 space-y-1.5 text-xs">
            <div className="flex justify-between text-[#4E524D]">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{fmt(calc.subtotalAfterLineDiscounts)}</span>
            </div>

            {calc.documentDiscountAmount > 0 && (
              <div className="flex justify-between text-[#767A74]">
                <span>
                  Discount
                  {doc.documentDiscountType === 'percent'
                    ? ` (${doc.documentDiscountValue}%)`
                    : ''}
                </span>
                <span className="font-mono tabular-nums">
                  -{fmt(calc.documentDiscountAmount)}
                </span>
              </div>
            )}

            {calc.taxBreakdown.length > 0 ? (
              calc.taxBreakdown.map((tb) => (
                <div key={`${tb.label}-${tb.rate}`} className="flex justify-between text-[#767A74]">
                  <span>
                    {tb.label} ({tb.rate}%{doc.taxMode === 'inclusive' ? ' incl.' : ''})
                  </span>
                  <span className="font-mono tabular-nums">{fmt(tb.taxAmount)}</span>
                </div>
              ))
            ) : (
              <div className="flex justify-between text-[#767A74]">
                <span>Tax (0%)</span>
                <span className="font-mono tabular-nums">{fmt(0)}</span>
              </div>
            )}

            <div className="border-t border-[#1E201E] pt-2 mt-2 flex justify-between text-sm font-semibold text-[#1E201E]">
              <span>Total</span>
              <span className="font-mono tabular-nums">{fmt(calc.grandTotal)}</span>
            </div>

            {isInvoice && financials && (
              <>
                {financials.amountPaid > 0 && (
                  <div className="flex justify-between text-[#2E6044]">
                    <span>Payments recorded</span>
                    <span className="font-mono tabular-nums">
                      -{fmt(financials.amountPaid)}
                    </span>
                  </div>
                )}
                <div
                  className="pt-1.5 mt-1 border-t border-[#E2DDD2] flex justify-between text-sm font-semibold"
                  style={{ color: accent }}
                >
                  <span>Balance due</span>
                  <span className="font-mono tabular-nums">{fmt(financials.balanceDue)}</span>
                </div>
              </>
            )}

            <div className="pt-2 text-[10px] text-[#767A74] text-right">
              Rounding: {ROUNDING_MODE_LABELS[doc.roundingMode]}
            </div>
          </div>
        </div>

        {/* Footer */}
        {settings.footerText && (
          <footer className="pt-5 border-t border-[#E9E5DC] text-center text-[11px] text-[#767A74]">
            {settings.footerText}
          </footer>
        )}
      </div>
    </article>
  );
};
// PR #060: feat(workspace): add core definitions & types in DocumentPreview.tsx [part 1/4]
// PR #061: feat(workspace): add primary logic & state handlers in DocumentPreview.tsx [part 2/4]
// PR #062: feat(workspace): add edge cases, helpers & integration in DocumentPreview.tsx [part 3/4]
// PR #063: feat(workspace): add UI bindings & interactions in DocumentPreview.tsx [part 4/4]
