import { jsPDF } from 'jspdf';
import type {
  AppData,
  BusinessProfile,
  Client,
  Expense,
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
  PAYMENT_METHOD_LABELS,
} from './calculations';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return [isNaN(r) ? 59 : r, isNaN(g) ? 94 : g, isNaN(b) ? 75 : b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return [isNaN(r) ? 59 : r, isNaN(g) ? 94 : g, isNaN(b) ? 75 : b];
  }
  return [59, 94, 75];
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJsonBackup(data: AppData): void {
  const dateStamp = new Date().toISOString().slice(0, 10);
  const payload = JSON.stringify(data, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  triggerDownload(blob, `invoicecraft-backup-${dateStamp}.json`);
}

function escapeCsvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  // UTF-8 BOM for spreadsheet compatibility
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  triggerDownload(blob, filename);
}

export function exportInvoicesCsv(
  invoices: Invoice[],
  clients: Client[],
  payments: Payment[],
  settings: TemplateSettings
): void {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const headers = [
    'Invoice Number',
    'Client Company',
    'Contact Name',
    'Issue Date',
    'Due Date',
    'Status',
    'Taxable Subtotal',
    'Discount',
    'Tax Total',
    'Grand Total',
    'Amount Paid',
    'Balance Due',
    'Currency',
  ];
  const rows = invoices.map((inv) => {
    const client = clientMap.get(inv.clientId);
    const fin = getInvoiceFinancials(inv, payments, settings.currency.decimals);
    return [
      inv.invoiceNumber,
      client?.company || 'Unassigned',
      client?.name || '',
      inv.issueDate,
      inv.dueDate,
      fin.computedStatus.toUpperCase(),
      fin.calc.taxableSubtotal.toFixed(settings.currency.decimals),
      (fin.calc.lineDiscountsTotal + fin.calc.documentDiscountAmount).toFixed(
        settings.currency.decimals
      ),
      fin.calc.taxTotal.toFixed(settings.currency.decimals),
      fin.calc.grandTotal.toFixed(settings.currency.decimals),
      fin.amountPaid.toFixed(settings.currency.decimals),
      fin.balanceDue.toFixed(settings.currency.decimals),
      settings.currency.code,
    ];
  });
  downloadCsv(`invoicecraft-invoices-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

export function exportQuotationsCsv(
  quotations: Quotation[],
  clients: Client[],
  settings: TemplateSettings
): void {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const headers = [
    'Quotation Number',
    'Client Company',
    'Issue Date',
    'Valid Until',
    'Status',
    'Taxable Subtotal',
    'Tax Total',
    'Grand Total',
    'Currency',
  ];
  const rows = quotations.map((q) => {
    const client = clientMap.get(q.clientId);
    const calc = calculateDocument(q, settings.currency.decimals);
    return [
      q.quotationNumber,
      client?.company || 'Unassigned',
      q.issueDate,
      q.validUntil,
      getEffectiveQuotationStatus(q).toUpperCase(),
      calc.taxableSubtotal.toFixed(settings.currency.decimals),
      calc.taxTotal.toFixed(settings.currency.decimals),
      calc.grandTotal.toFixed(settings.currency.decimals),
      settings.currency.code,
    ];
  });
  downloadCsv(
    `invoicecraft-quotations-${new Date().toISOString().slice(0, 10)}.csv`,
    headers,
    rows
  );
}

export function exportPaymentsCsv(
  payments: Payment[],
  invoices: Invoice[],
  clients: Client[],
  settings: TemplateSettings
): void {
  const invMap = new Map(invoices.map((i) => [i.id, i]));
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const headers = [
    'Date',
    'Invoice Number',
    'Client',
    'Amount',
    'Method',
    'Reference',
    'Notes',
    'Currency',
  ];
  const rows = payments.map((p) => {
    const inv = invMap.get(p.invoiceId);
    const client = inv ? clientMap.get(inv.clientId) : undefined;
    return [
      p.date,
      inv?.invoiceNumber || '—',
      client?.company || '—',
      p.amount.toFixed(settings.currency.decimals),
      PAYMENT_METHOD_LABELS[p.method],
      p.reference,
      p.notes,
      settings.currency.code,
    ];
  });
  downloadCsv(`invoicecraft-payments-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

export function exportExpensesCsv(
  expenses: Expense[],
  clients: Client[],
  settings: TemplateSettings
): void {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const headers = [
    'Date',
    'Vendor',
    'Category',
    'Description',
    'Amount',
    'Tax Amount',
    'Payment Method',
    'Billable',
    'Client',
    'Has Receipt',
    'Currency',
  ];
  const rows = expenses.map((e) => [
    e.date,
    e.vendor,
    e.category,
    e.description,
    e.amount.toFixed(settings.currency.decimals),
    e.taxAmount.toFixed(settings.currency.decimals),
    PAYMENT_METHOD_LABELS[e.paymentMethod],
    e.billable ? 'Yes' : 'No',
    e.clientId ? clientMap.get(e.clientId)?.company || '' : '',
    e.receiptDataUrl ? 'Yes' : 'No',
    settings.currency.code,
  ]);
  downloadCsv(`invoicecraft-expenses-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

export function exportClientsCsv(
  clients: Client[],
  invoices: Invoice[],
  payments: Payment[],
  settings: TemplateSettings
): void {
  const headers = [
    'Company',
    'Contact Name',
    'Email',
    'Phone',
    'Tax ID',
    'Billing Address',
    'City',
    'State',
    'Postal Code',
    'Country',
    'Invoices Count',
    'Total Billed',
    'Total Paid',
    'Outstanding Balance',
  ];
  const rows = clients.map((c) => {
    const clientInvs = invoices.filter((i) => i.clientId === c.id && i.status !== 'void');
    let billed = 0;
    let paid = 0;
    let balance = 0;
    for (const inv of clientInvs) {
      const fin = getInvoiceFinancials(inv, payments, settings.currency.decimals);
      billed += fin.calc.grandTotal;
      paid += fin.amountPaid;
      balance += fin.balanceDue;
    }
    return [
      c.company,
      c.name,
      c.email,
      c.phone,
      c.taxId,
      c.billingAddress,
      c.city,
      c.state,
      c.postalCode,
      c.country,
      clientInvs.length,
      billed.toFixed(settings.currency.decimals),
      paid.toFixed(settings.currency.decimals),
      balance.toFixed(settings.currency.decimals),
    ];
  });
  downloadCsv(`invoicecraft-clients-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

interface PdfRenderArgs {
  kind: 'invoice' | 'quotation';
  docNumber: string;
  issueDate: string;
  secondDateLabel: string;
  secondDateValue: string;
  statusLabel: string;
  client?: Client;
  profile: BusinessProfile;
  settings: TemplateSettings;
  doc: Invoice | Quotation;
  amountPaid?: number;
  balanceDue?: number;
  notes: string;
  extraTerms: string;
  extraTermsTitle: string;
}

function renderFinancialPdf(args: PdfRenderArgs): void {
  const {
    kind,
    docNumber,
    issueDate,
    secondDateLabel,
    secondDateValue,
    statusLabel,
    client,
    profile,
    settings,
    doc,
    amountPaid = 0,
    balanceDue,
    notes,
    extraTerms,
    extraTermsTitle,
  } = args;

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 46;
  const contentWidth = pageWidth - margin * 2;
  const [ar, ag, ab] = hexToRgb(settings.accentColor);
  const calc = calculateDocument(doc, settings.currency.decimals);
  const fmt = (n: number) => formatMoneyFromSettings(n, settings);

  let y = margin;

  // Header treatment per template layout
  if (settings.layout === 'executive') {
    pdf.setFillColor(30, 32, 30);
    pdf.rect(0, 0, pageWidth, 128, 'F');
    pdf.setFillColor(ar, ag, ab);
    pdf.rect(0, 128, pageWidth, 4, 'F');

    let leftOffset = margin;
    if (settings.showLogo && profile.logoDataUrl) {
      try {
        pdf.addImage(profile.logoDataUrl, 'PNG', margin, 26, 44, 44);
        leftOffset = margin + 56;
      } catch {
        // Ignore unsupported image encoding
      }
    }

    pdf.setTextColor(252, 251, 248);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(17);
    pdf.text(profile.name || 'Business Name', leftOffset, 46);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(200, 198, 192);
    if (profile.tagline) {
      pdf.text(profile.tagline, leftOffset, 61);
    }
    const contactLine = [profile.email, profile.phone, profile.website].filter(Boolean).join('  ·  ');
    if (contactLine) {
      pdf.text(contactLine, leftOffset, 76);
    }
    if (settings.showTaxId && profile.taxId) {
      pdf.text(`${profile.taxIdLabel || 'Tax ID'}: ${profile.taxId}`, leftOffset, 91);
    }

    pdf.setTextColor(252, 251, 248);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(22);
    pdf.text(kind === 'invoice' ? 'INVOICE' : 'QUOTATION', pageWidth - margin, 50, {
      align: 'right',
    });

    pdf.setFont('courier', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(215, 224, 218);
    pdf.text(docNumber, pageWidth - margin, 68, { align: 'right' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(200, 198, 192);
    pdf.text(`Status: ${statusLabel}`, pageWidth - margin, 84, { align: 'right' });

    y = 156;
  } else if (settings.layout === 'modern') {
    pdf.setFillColor(ar, ag, ab);
    pdf.rect(margin, y, 42, 4, 'F');
    y += 18;

    let leftOffset = margin;
    if (settings.showLogo && profile.logoDataUrl) {
      try {
        pdf.addImage(profile.logoDataUrl, 'PNG', margin, y - 6, 40, 40);
        leftOffset = margin + 52;
      } catch {
        // Ignore
      }
    }

    pdf.setTextColor(30, 32, 30);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text(profile.name || 'Business Name', leftOffset, y + 10);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(105, 110, 104);
    if (profile.tagline) {
      pdf.text(profile.tagline, leftOffset, y + 24);
    }

    pdf.setTextColor(ar, ag, ab);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(20);
    pdf.text(kind === 'invoice' ? 'Invoice' : 'Quotation', pageWidth - margin, y + 10, {
      align: 'right',
    });
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(10.5);
    pdf.setTextColor(30, 32, 30);
    pdf.text(docNumber, pageWidth - margin, y + 26, { align: 'right' });

    y += 50;
    pdf.setDrawColor(226, 221, 210);
    pdf.setLineWidth(0.8);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 22;
  } else {
    // Editorial Classic
    let leftOffset = margin;
    if (settings.showLogo && profile.logoDataUrl) {
      try {
        pdf.addImage(profile.logoDataUrl, 'PNG', margin, y, 42, 42);
        leftOffset = margin + 54;
      } catch {
        // Ignore
      }
    }

    pdf.setTextColor(30, 32, 30);
    pdf.setFont('times', 'bold');
    pdf.setFontSize(20);
    pdf.text(profile.name || 'Business Name', leftOffset, y + 16);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(95, 99, 94);
    if (profile.tagline) {
      pdf.text(profile.tagline, leftOffset, y + 30);
    }

    pdf.setFont('times', 'bold');
    pdf.setFontSize(22);
    pdf.setTextColor(ar, ag, ab);
    pdf.text(kind === 'invoice' ? 'INVOICE' : 'QUOTATION', pageWidth - margin, y + 16, {
      align: 'right',
    });
    pdf.setFont('courier', 'normal');
    pdf.setFontSize(10.5);
    pdf.setTextColor(30, 32, 30);
    pdf.text(docNumber, pageWidth - margin, y + 32, { align: 'right' });

    y += 50;
    // Double editorial rule
    pdf.setDrawColor(30, 32, 30);
    pdf.setLineWidth(1.2);
    pdf.line(margin, y, pageWidth - margin, y);
    pdf.setDrawColor(ar, ag, ab);
    pdf.setLineWidth(0.5);
    pdf.line(margin, y + 3.5, pageWidth - margin, y + 3.5);
    y += 22;
  }

  // From / Bill To / Document Metadata Row
  const col1X = margin;
  const col2X = margin + 195;
  const col3X = pageWidth - margin;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(118, 122, 116);
  pdf.text('FROM', col1X, y);
  pdf.text(kind === 'invoice' ? 'BILL TO' : 'PREPARED FOR', col2X, y);
  pdf.text('DETAILS', col3X, y, { align: 'right' });

  y += 14;
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(30, 32, 30);

  const fromLines = [
    profile.name,
    profile.addressLine1,
    profile.addressLine2,
    [profile.city, profile.state, profile.postalCode].filter(Boolean).join(', '),
    profile.country,
    profile.email,
    profile.phone,
    settings.showTaxId && profile.taxId ? `${profile.taxIdLabel || 'Tax ID'}: ${profile.taxId}` : '',
  ].filter(Boolean);

  const clientLines = client
    ? [
        client.company || client.name,
        client.company && client.name ? `Attn: ${client.name}` : '',
        client.billingAddress,
        [client.city, client.state, client.postalCode].filter(Boolean).join(', '),
        client.country,
        client.email,
        client.taxId ? `Tax ID: ${client.taxId}` : '',
      ].filter(Boolean)
    : ['Unassigned Client'];

  let leftY = y;
  fromLines.forEach((line, idx) => {
    pdf.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    pdf.setTextColor(idx === 0 ? 30 : 78, idx === 0 ? 32 : 82, idx === 0 ? 30 : 77);
    pdf.text(line, col1X, leftY);
    leftY += 13;
  });

  let midY = y;
  clientLines.forEach((line, idx) => {
    pdf.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    pdf.setTextColor(idx === 0 ? 30 : 78, idx === 0 ? 32 : 82, idx === 0 ? 30 : 77);
    pdf.text(line, col2X, midY);
    midY += 13;
  });

  let rightY = y;
  const metaRows = [
    ['Issue Date', formatDate(issueDate, settings.dateFormat)],
    [secondDateLabel, formatDate(secondDateValue, settings.dateFormat)],
    ['Status', statusLabel],
    ['Tax Mode', doc.taxMode === 'inclusive' ? 'Tax Inclusive' : 'Tax Exclusive'],
  ];
  metaRows.forEach(([label, val]) => {
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(118, 122, 116);
    pdf.text(`${label}: `, col3X - 88, rightY, { align: 'right' });
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(30, 32, 30);
    pdf.text(val, col3X, rightY, { align: 'right' });
    rightY += 14;
  });

  y = Math.max(leftY, midY, rightY) + 18;

  // Line Items Table Header
  pdf.setFillColor(246, 244, 238);
  pdf.rect(margin, y, contentWidth, 24, 'F');
  pdf.setDrawColor(210, 204, 192);
  pdf.setLineWidth(0.6);
  pdf.line(margin, y, pageWidth - margin, y);
  pdf.line(margin, y + 24, pageWidth - margin, y + 24);

  const colDesc = margin + 8;
  const colQty = margin + contentWidth * 0.52;
  const colPrice = margin + contentWidth * 0.66;
  const colTax = margin + contentWidth * 0.79;
  const colAmt = pageWidth - margin - 8;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(8.5);
  pdf.setTextColor(78, 82, 77);
  pdf.text('DESCRIPTION', colDesc, y + 15);
  pdf.text('QTY', colQty, y + 15, { align: 'right' });
  pdf.text('UNIT PRICE', colPrice, y + 15, { align: 'right' });
  pdf.text('TAX', colTax, y + 15, { align: 'right' });
  pdf.text('AMOUNT', colAmt, y + 15, { align: 'right' });

  y += 24;

  // Line Items Rows
  doc.lineItems.forEach((item, idx) => {
    const computed = calc.lines[idx];
    const descMaxW = contentWidth * 0.44;
    const descLines = pdf.splitTextToSize(item.description || 'Line item', descMaxW);
    const hasLineDiscount = computed && computed.discountAmount > 0;
    const rowHeight = Math.max(26, descLines.length * 12 + (hasLineDiscount ? 22 : 12));

    if (y + rowHeight > pageHeight - 140) {
      pdf.addPage();
      y = margin;
    }

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(30, 32, 30);
    pdf.text(descLines, colDesc, y + 15);

    if (hasLineDiscount && computed) {
      pdf.setFontSize(8);
      pdf.setTextColor(118, 122, 116);
      const discText =
        item.discountType === 'percent'
          ? `Discount: ${item.discountValue}% (-${fmt(computed.discountAmount)})`
          : `Discount: -${fmt(computed.discountAmount)}`;
      pdf.text(discText, colDesc, y + 15 + descLines.length * 12);
    }

    pdf.setFont('courier', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(30, 32, 30);
    pdf.text(`${item.quantity} ${item.unit || ''}`.trim(), colQty, y + 15, { align: 'right' });
    pdf.text(fmt(item.unitPrice), colPrice, y + 15, { align: 'right' });
    pdf.text(
      computed ? `${computed.effectiveTaxRate}%` : '0%',
      colTax,
      y + 15,
      { align: 'right' }
    );
    pdf.setFont('courier', 'bold');
    pdf.text(fmt(computed ? computed.afterLineDiscount : 0), colAmt, y + 15, {
      align: 'right',
    });

    y += rowHeight;
    pdf.setDrawColor(232, 228, 220);
    pdf.setLineWidth(0.4);
    pdf.line(margin, y, pageWidth - margin, y);
  });

  y += 18;

  // Totals Box (right-aligned)
  if (y + 140 > pageHeight - 60) {
    pdf.addPage();
    y = margin;
  }

  const totalsLabelX = pageWidth - margin - 130;
  const totalsValX = pageWidth - margin - 4;

  const drawTotalRow = (
    label: string,
    value: string,
    opts?: { bold?: boolean; accent?: boolean; muted?: boolean }
  ) => {
    pdf.setFont('helvetica', opts?.bold ? 'bold' : 'normal');
    pdf.setFontSize(opts?.bold ? 10.5 : 9.5);
    if (opts?.accent) {
      pdf.setTextColor(ar, ag, ab);
    } else if (opts?.muted) {
      pdf.setTextColor(118, 122, 116);
    } else {
      pdf.setTextColor(30, 32, 30);
    }
    pdf.text(label, totalsLabelX, y, { align: 'right' });
    pdf.setFont('courier', opts?.bold ? 'bold' : 'normal');
    pdf.text(value, totalsValX, y, { align: 'right' });
    y += opts?.bold ? 18 : 15;
  };

  drawTotalRow('Subtotal', fmt(calc.subtotalAfterLineDiscounts));

  if (calc.documentDiscountAmount > 0) {
    const discSuffix =
      doc.documentDiscountType === 'percent' ? ` (${doc.documentDiscountValue}%)` : '';
    drawTotalRow(`Discount${discSuffix}`, `-${fmt(calc.documentDiscountAmount)}`, { muted: true });
  }

  if (calc.taxBreakdown.length > 0) {
    calc.taxBreakdown.forEach((tb) => {
      drawTotalRow(
        `${tb.label} (${tb.rate}%${doc.taxMode === 'inclusive' ? ' incl.' : ''})`,
        fmt(tb.taxAmount),
        { muted: true }
      );
    });
  } else {
    drawTotalRow('Tax (0%)', fmt(0), { muted: true });
  }

  pdf.setDrawColor(30, 32, 30);
  pdf.setLineWidth(0.8);
  pdf.line(totalsLabelX - 65, y - 6, pageWidth - margin, y - 6);
  y += 6;

  drawTotalRow('Total', fmt(calc.grandTotal), { bold: true });

  if (kind === 'invoice' && amountPaid > 0) {
    drawTotalRow('Payments Recorded', `-${fmt(amountPaid)}`, { muted: true });
    drawTotalRow('Balance Due', fmt(balanceDue ?? Math.max(0, calc.grandTotal - amountPaid)), {
      bold: true,
      accent: true,
    });
  } else if (kind === 'invoice') {
    drawTotalRow('Balance Due', fmt(balanceDue ?? calc.grandTotal), {
      bold: true,
      accent: true,
    });
  }

  y += 14;

  // Notes & Payment Instructions / Terms
  if (notes.trim()) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(118, 122, 116);
    pdf.text('NOTES', margin, y);
    y += 13;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(78, 82, 77);
    const wrapped = pdf.splitTextToSize(notes, contentWidth);
    pdf.text(wrapped, margin, y);
    y += wrapped.length * 12 + 12;
  }

  if (extraTerms.trim() && (kind === 'quotation' || settings.showPaymentInstructions)) {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(118, 122, 116);
    pdf.text(extraTermsTitle.toUpperCase(), margin, y);
    y += 13;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(78, 82, 77);
    const wrapped = pdf.splitTextToSize(extraTerms, contentWidth);
    pdf.text(wrapped, margin, y);
    y += wrapped.length * 12 + 8;

    if (kind === 'invoice' && (profile.bankName || profile.accountNumber || profile.routingCode)) {
      const bankSummary = [
        profile.bankName ? `Bank: ${profile.bankName}` : '',
        profile.accountName ? `Account: ${profile.accountName}` : '',
        profile.accountNumber ? `Acct #: ${profile.accountNumber}` : '',
        profile.routingCode ? `Routing/SWIFT: ${profile.routingCode}` : '',
      ]
        .filter(Boolean)
        .join('  ·  ');
      pdf.setFont('courier', 'normal');
      pdf.setFontSize(8.5);
      pdf.text(bankSummary, margin, y);
      y += 14;
    }
  }

  // Footer
  if (settings.footerText) {
    pdf.setDrawColor(226, 221, 210);
    pdf.setLineWidth(0.5);
    pdf.line(margin, pageHeight - 48, pageWidth - margin, pageHeight - 48);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(118, 122, 116);
    pdf.text(settings.footerText, pageWidth / 2, pageHeight - 32, { align: 'center' });
  }

  pdf.save(`${docNumber}.pdf`);
}

export function exportInvoiceToPdf(
  invoice: Invoice,
  client: Client | undefined,
  profile: BusinessProfile,
  settings: TemplateSettings,
  payments: Payment[]
): void {
  const fin = getInvoiceFinancials(invoice, payments, settings.currency.decimals);
  const statusMap: Record<string, string> = {
    draft: 'Draft',
    sent: 'Issued / Pending',
    partial: 'Partially Paid',
    paid: 'Paid in Full',
    overdue: `Overdue (${fin.daysOverdue}d)`,
    void: 'Void',
  };
  renderFinancialPdf({
    kind: 'invoice',
    docNumber: invoice.invoiceNumber,
    issueDate: invoice.issueDate,
    secondDateLabel: 'Due Date',
    secondDateValue: invoice.dueDate,
    statusLabel: statusMap[fin.computedStatus] || fin.computedStatus,
    client,
    profile,
    settings,
    doc: invoice,
    amountPaid: fin.amountPaid,
    balanceDue: fin.balanceDue,
    notes: invoice.notes,
    extraTerms: invoice.paymentInstructions || profile.paymentInstructions,
    extraTermsTitle: 'Payment Instructions',
  });
}

export function exportQuotationToPdf(
  quotation: Quotation,
  client: Client | undefined,
  profile: BusinessProfile,
  settings: TemplateSettings
): void {
  const status = getEffectiveQuotationStatus(quotation);
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  renderFinancialPdf({
    kind: 'quotation',
    docNumber: quotation.quotationNumber,
    issueDate: quotation.issueDate,
    secondDateLabel: 'Valid Until',
    secondDateValue: quotation.validUntil,
    statusLabel,
    client,
    profile,
    settings,
    doc: quotation,
    notes: quotation.notes,
    extraTerms: quotation.terms,
    extraTermsTitle: 'Terms & Validity',
  });
}
// PR #023: feat(engine): add core definitions & types in exporters.ts [part 1/6]
// PR #024: feat(engine): add primary logic & state handlers in exporters.ts [part 2/6]
// PR #025: feat(engine): add edge cases, helpers & integration in exporters.ts [part 3/6]
// PR #026: feat(engine): add UI bindings & interactions in exporters.ts [part 4/6]
// PR #027: feat(engine): add advanced features & exports in exporters.ts [part 5/6]
// PR #028: feat(engine): add final layout & polish in exporters.ts [part 6/6]
