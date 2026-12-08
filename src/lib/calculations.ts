import type {
  ComputedInvoiceStatus,
  ComputedLineItem,
  CurrencyConfig,
  DateFormatOption,
  DocumentCalculation,
  FinancialDocumentBase,
  Invoice,
  InvoiceFinancials,
  NumberFormatOption,
  Payment,
  PaymentMethod,
  Quotation,
  RoundingMode,
  TaxBreakdownEntry,
  TemplateSettings,
} from '../types';

export const CURRENCIES: CurrencyConfig[] = [
  { code: 'USD', symbol: '$', position: 'prefix', decimals: 2 },
  { code: 'EUR', symbol: '€', position: 'prefix', decimals: 2 },
  { code: 'GBP', symbol: '£', position: 'prefix', decimals: 2 },
  { code: 'CAD', symbol: 'CA$', position: 'prefix', decimals: 2 },
  { code: 'AUD', symbol: 'A$', position: 'prefix', decimals: 2 },
  { code: 'CHF', symbol: 'CHF ', position: 'prefix', decimals: 2 },
  { code: 'INR', symbol: '₹', position: 'prefix', decimals: 2 },
  { code: 'SGD', symbol: 'S$', position: 'prefix', decimals: 2 },
  { code: 'JPY', symbol: '¥', position: 'prefix', decimals: 0 },
];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'Bank Transfer',
  ach: 'ACH Deposit',
  wire: 'Wire Transfer',
  check: 'Check',
  cash: 'Cash',
  card_manual: 'Card (Manual Entry)',
  other: 'Other',
};

export const ROUNDING_MODE_LABELS: Record<RoundingMode, string> = {
  half_up: 'Standard Half-Up (Commercial)',
  half_even: "Banker's Rounding (Half-to-Even)",
  ceil: 'Round Up (Ceiling)',
  floor: 'Round Down (Floor)',
};

/**
 * High-precision rounding obeying the selected accounting rounding rule.
 * Uses small epsilon correction to neutralize IEEE-754 binary float artifacts.
 */
export function roundAmount(
  value: number,
  decimals = 2,
  mode: RoundingMode = 'half_up'
): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const scaled = value * factor;
  const eps = 1e-9;

  let rounded: number;
  switch (mode) {
    case 'half_up': {
      rounded = scaled >= 0 ? Math.floor(scaled + 0.5 + eps) : Math.ceil(scaled - 0.5 - eps);
      break;
    }
    case 'half_even': {
      const floorVal = Math.floor(scaled);
      const diff = Math.abs(scaled - floorVal);
      if (Math.abs(diff - 0.5) < 1e-7) {
        rounded = floorVal % 2 === 0 ? floorVal : floorVal + 1;
      } else {
        rounded = Math.round(scaled);
      }
      break;
    }
    case 'ceil': {
      rounded = Math.ceil(scaled - eps);
      break;
    }
    case 'floor': {
      rounded = Math.floor(scaled + eps);
      break;
    }
    default:
      rounded = Math.round(scaled);
  }

  const result = rounded / factor;
  return Object.is(result, -0) ? 0 : result;
}

/**
 * Computes line-item subtotals, line-item and document-level discounts,
 * explicit tax breakdowns (both tax-exclusive and tax-inclusive), and grand total.
 */
export function calculateDocument(
  doc: FinancialDocumentBase,
  decimals = 2
): DocumentCalculation {
  const mode = doc.roundingMode || 'half_up';
  const rawLines = doc.lineItems.map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    const gross = roundAmount(qty * price, decimals, mode);

    const discVal = Math.max(0, Number(item.discountValue) || 0);
    let discountAmount = 0;
    if (item.discountType === 'percent') {
      const clampedPct = Math.min(100, discVal);
      discountAmount = roundAmount(gross * (clampedPct / 100), decimals, mode);
    } else {
      discountAmount = roundAmount(Math.min(gross, discVal), decimals, mode);
    }

    const afterLineDiscount = roundAmount(Math.max(0, gross - discountAmount), decimals, mode);
    const effectiveTaxRate =
      doc.taxScope === 'document'
        ? Math.max(0, Number(doc.documentTaxRate) || 0)
        : Math.max(0, Number(item.taxRate) || 0);
    const effectiveTaxLabel =
      doc.taxScope === 'document'
        ? doc.documentTaxLabel || 'Tax'
        : item.taxLabel || 'Tax';

    return {
      id: item.id,
      gross,
      discountAmount,
      afterLineDiscount,
      effectiveTaxRate,
      effectiveTaxLabel,
    };
  });

  const grossSubtotal = roundAmount(
    rawLines.reduce((acc, l) => acc + l.gross, 0),
    decimals,
    mode
  );
  const lineDiscountsTotal = roundAmount(
    rawLines.reduce((acc, l) => acc + l.discountAmount, 0),
    decimals,
    mode
  );
  const subtotalAfterLineDiscounts = roundAmount(
    rawLines.reduce((acc, l) => acc + l.afterLineDiscount, 0),
    decimals,
    mode
  );

  // Document-level discount
  const docDiscVal = Math.max(0, Number(doc.documentDiscountValue) || 0);
  let documentDiscountAmount = 0;
  if (doc.documentDiscountType === 'percent') {
    const clampedPct = Math.min(100, docDiscVal);
    documentDiscountAmount = roundAmount(
      subtotalAfterLineDiscounts * (clampedPct / 100),
      decimals,
      mode
    );
  } else {
    documentDiscountAmount = roundAmount(
      Math.min(subtotalAfterLineDiscounts, docDiscVal),
      decimals,
      mode
    );
  }

  // Proportion factor for distributing document discount cleanly across tax buckets
  const discountRatio =
    subtotalAfterLineDiscounts > 0
      ? (subtotalAfterLineDiscounts - documentDiscountAmount) / subtotalAfterLineDiscounts
      : 1;

  const taxMap = new Map<string, TaxBreakdownEntry>();
  const computedLines: ComputedLineItem[] = rawLines.map((line) => {
    const rate = line.effectiveTaxRate;
    const allocatedAfterDocDiscount = line.afterLineDiscount * discountRatio;

    let netBeforeTax: number;
    let taxAmount: number;
    let lineTotal: number;

    if (doc.taxMode === 'inclusive') {
      // Line price includes tax
      const lineNet = rate > 0 ? line.afterLineDiscount / (1 + rate / 100) : line.afterLineDiscount;
      netBeforeTax = roundAmount(lineNet, decimals, mode);
      taxAmount = roundAmount(line.afterLineDiscount - netBeforeTax, decimals, mode);
      lineTotal = line.afterLineDiscount;

      // For tax summary after doc discount
      const allocNet = rate > 0 ? allocatedAfterDocDiscount / (1 + rate / 100) : allocatedAfterDocDiscount;
      const allocTax = allocatedAfterDocDiscount - allocNet;
      if (rate > 0) {
        const key = `${line.effectiveTaxLabel}__${rate}`;
        const existing = taxMap.get(key);
        if (existing) {
          existing.taxableBase += allocNet;
          existing.taxAmount += allocTax;
        } else {
          taxMap.set(key, {
            label: line.effectiveTaxLabel,
            rate,
            taxableBase: allocNet,
            taxAmount: allocTax,
          });
        }
      }
    } else {
      // Tax exclusive
      netBeforeTax = line.afterLineDiscount;
      taxAmount = roundAmount(netBeforeTax * (rate / 100), decimals, mode);
      lineTotal = roundAmount(netBeforeTax + taxAmount, decimals, mode);

      if (rate > 0) {
        const allocTax = allocatedAfterDocDiscount * (rate / 100);
        const key = `${line.effectiveTaxLabel}__${rate}`;
        const existing = taxMap.get(key);
        if (existing) {
          existing.taxableBase += allocatedAfterDocDiscount;
          existing.taxAmount += allocTax;
        } else {
          taxMap.set(key, {
            label: line.effectiveTaxLabel,
            rate,
            taxableBase: allocatedAfterDocDiscount,
            taxAmount: allocTax,
          });
        }
      }
    }

    return {
      id: line.id,
      gross: line.gross,
      discountAmount: line.discountAmount,
      afterLineDiscount: line.afterLineDiscount,
      netBeforeTax,
      taxAmount,
      lineTotal,
      effectiveTaxRate: rate,
      effectiveTaxLabel: line.effectiveTaxLabel,
    };
  });

  const taxBreakdown: TaxBreakdownEntry[] = Array.from(taxMap.values())
    .map((entry) => ({
      ...entry,
      taxableBase: roundAmount(entry.taxableBase, decimals, mode),
      taxAmount: roundAmount(entry.taxAmount, decimals, mode),
    }))
    .sort((a, b) => b.rate - a.rate);

  const taxTotal = roundAmount(
    taxBreakdown.reduce((acc, t) => acc + t.taxAmount, 0),
    decimals,
    mode
  );

  let taxableSubtotal: number;
  let grandTotal: number;

  if (doc.taxMode === 'inclusive') {
    grandTotal = roundAmount(
      Math.max(0, subtotalAfterLineDiscounts - documentDiscountAmount),
      decimals,
      mode
    );
    taxableSubtotal = roundAmount(Math.max(0, grandTotal - taxTotal), decimals, mode);
  } else {
    taxableSubtotal = roundAmount(
      Math.max(0, subtotalAfterLineDiscounts - documentDiscountAmount),
      decimals,
      mode
    );
    grandTotal = roundAmount(taxableSubtotal + taxTotal, decimals, mode);
  }

  return {
    lines: computedLines,
    grossSubtotal,
    lineDiscountsTotal,
    subtotalAfterLineDiscounts,
    documentDiscountAmount,
    taxableSubtotal,
    taxBreakdown,
    taxTotal,
    grandTotal,
  };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.floor((t2 - t1) / (1000 * 60 * 60 * 24));
}

export function getInvoiceFinancials(
  invoice: Invoice,
  payments: Payment[],
  decimals = 2,
  referenceDateISO = getTodayISO()
): InvoiceFinancials {
  const calc = calculateDocument(invoice, decimals);
  const invoicePayments = payments.filter((p) => p.invoiceId === invoice.id);
  const amountPaid = roundAmount(
    invoicePayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    decimals,
    invoice.roundingMode
  );

  const rawBalance = roundAmount(calc.grandTotal - amountPaid, decimals, invoice.roundingMode);
  const balanceDue = Math.max(0, rawBalance);
  const overpayment = rawBalance < 0 ? Math.abs(rawBalance) : 0;

  let computedStatus: ComputedInvoiceStatus = invoice.status;
  let daysOverdue = 0;

  if (invoice.status === 'void') {
    computedStatus = 'void';
  } else if (invoice.status === 'draft') {
    computedStatus = amountPaid >= calc.grandTotal && calc.grandTotal > 0 ? 'paid' : 'draft';
  } else {
    if (calc.grandTotal > 0 && balanceDue <= 0) {
      computedStatus = 'paid';
    } else if (invoice.dueDate && referenceDateISO > invoice.dueDate && balanceDue > 0) {
      computedStatus = 'overdue';
      daysOverdue = Math.max(1, diffDaysISO(invoice.dueDate, referenceDateISO));
    } else if (amountPaid > 0 && balanceDue > 0) {
      computedStatus = 'partial';
    } else {
      computedStatus = 'sent';
    }
  }

  return {
    calc,
    amountPaid,
    balanceDue,
    overpayment,
    computedStatus,
    daysOverdue,
  };
}

export function getEffectiveQuotationStatus(
  quotation: Quotation,
  referenceDateISO = getTodayISO()
): Quotation['status'] {
  if (
    quotation.status === 'converted' ||
    quotation.status === 'accepted' ||
    quotation.status === 'declined'
  ) {
    return quotation.status;
  }
  if (quotation.status === 'sent' && quotation.validUntil && referenceDateISO > quotation.validUntil) {
    return 'expired';
  }
  return quotation.status;
}

export function formatMoney(
  amount: number,
  currency: CurrencyConfig,
  numberFormat: NumberFormatOption = 'en-US'
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const isNegative = safe < 0;
  const abs = Math.abs(safe);
  const formattedNumber = new Intl.NumberFormat(numberFormat, {
    minimumFractionDigits: currency.decimals,
    maximumFractionDigits: currency.decimals,
  }).format(abs);

  const prefix = isNegative ? '-' : '';
  if (currency.position === 'suffix') {
    return `${prefix}${formattedNumber} ${currency.symbol}`;
  }
  return `${prefix}${currency.symbol}${formattedNumber}`;
}

export function formatMoneyFromSettings(amount: number, settings: TemplateSettings): string {
  return formatMoney(amount, settings.currency, settings.numberFormat);
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDate(isoDate: string, format: DateFormatOption = 'MMM D, YYYY'): string {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '—';
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return isoDate;

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  switch (format) {
    case 'YYYY-MM-DD':
      return `${year}-${mm}-${dd}`;
    case 'MM/DD/YYYY':
      return `${mm}/${dd}/${year}`;
    case 'DD/MM/YYYY':
      return `${dd}/${mm}/${year}`;
    case 'MMM D, YYYY':
    default:
      return `${SHORT_MONTHS[month - 1] || mm} ${day}, ${year}`;
  }
}

export function formatDocumentNumber(prefix: string, seq: number, year = new Date().getFullYear()): string {
  const cleanPrefix = (prefix || 'INV').replace(/-+$/, '');
  return `${cleanPrefix}-${year}-${String(seq).padStart(3, '0')}`;
}
// PR #019: feat(engine): add core definitions & types in calculations.ts [part 1/4]
// PR #020: feat(engine): add primary logic & state handlers in calculations.ts [part 2/4]
// PR #021: feat(engine): add edge cases, helpers & integration in calculations.ts [part 3/4]
// PR #022: feat(engine): add UI bindings & interactions in calculations.ts [part 4/4]
