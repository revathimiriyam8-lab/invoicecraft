import type { AppData } from '../types';
import { addDaysISO, getTodayISO } from './calculations';

export const STORAGE_KEY = 'invoicecraft_local_data_v1';

export function createSeedData(): AppData {
  const today = getTodayISO();
  const d = (offsetDays: number) => addDaysISO(today, offsetDays);

  return {
    version: '1.0.0',
    updatedAt: new Date().toISOString(),
    businessProfile: {
      name: 'Alder & Finch Advisory',
      tagline: 'Product Strategy & Independent Design Consultancy',
      logoDataUrl: null,
      addressLine1: '420 Mercer Row, Suite 310',
      addressLine2: '',
      city: 'Portland',
      state: 'OR',
      postalCode: '97209',
      country: 'United States',
      email: 'billing@alderfinch.co',
      phone: '+1 (503) 555-0194',
      website: 'alderfinch.co',
      taxIdLabel: 'EIN / Tax ID',
      taxId: '84-2910482',
      defaultTaxLabel: 'Sales Tax',
      defaultTaxRate: 8.5,
      defaultTaxMode: 'exclusive',
      roundingMode: 'half_up',
      bankName: 'First Pacific Commercial Bank',
      accountName: 'Alder & Finch Advisory LLC',
      accountNumber: '•••• 4821',
      routingCode: '121000358',
      paymentInstructions:
        'Please remit via ACH or Wire Transfer referencing the invoice number. Checks payable to Alder & Finch Advisory LLC. Net 30 terms apply unless otherwise stated.',
    },
    clients: [
      {
        id: 'cli-1',
        name: 'Clara Hendrickson',
        company: 'Northwind Botanicals Co.',
        email: 'ap@northwindbotanicals.com',
        phone: '+1 (206) 555-0142',
        taxId: 'WA-604-882-190',
        billingAddress: '1180 Western Ave, Floor 4',
        city: 'Seattle',
        state: 'WA',
        postalCode: '98101',
        country: 'United States',
        defaultTermsDays: 30,
        notes: 'Prefers consolidated monthly billing on the 1st. Send PDF copy to AP desk.',
        createdAt: d(-140),
      },
      {
        id: 'cli-2',
        name: 'Marcus Vance',
        company: 'Kestrel Architectural Millwork',
        email: 'finance@kestrelmillwork.com',
        phone: '+1 (415) 555-0188',
        taxId: 'CA-291-004-712',
        billingAddress: '742 Brannan Street',
        city: 'San Francisco',
        state: 'CA',
        postalCode: '94103',
        country: 'United States',
        defaultTermsDays: 15,
        notes: '50% deposit required for custom fabrication specification sprints.',
        createdAt: d(-115),
      },
      {
        id: 'cli-3',
        name: 'Sora Takahashi',
        company: 'Loom & Ledger Publishing',
        email: 'sora@loomandledger.press',
        phone: '+1 (646) 555-0129',
        taxId: 'NY-901-443-820',
        billingAddress: '88 Crosby Street, Unit 5B',
        city: 'New York',
        state: 'NY',
        postalCode: '10012',
        country: 'United States',
        defaultTermsDays: 30,
        notes: 'Retainer client for editorial systems and quarterly web releases.',
        createdAt: d(-95),
      },
      {
        id: 'cli-4',
        name: 'Henrik Lindholm',
        company: 'Fjordline Marine Logistics',
        email: 'accounts@fjordline.io',
        phone: '+1 (312) 555-0176',
        taxId: 'IL-552-119-304',
        billingAddress: '230 W Monroe St, Suite 1400',
        city: 'Chicago',
        state: 'IL',
        postalCode: '60606',
        country: 'United States',
        defaultTermsDays: 30,
        notes: 'Requires PO number in invoice notes when exceeding $5,000.',
        createdAt: d(-68),
      },
    ],
    invoices: [
      {
        id: 'inv-1',
        invoiceNumber: 'INV-2026-001',
        clientId: 'cli-1',
        issueDate: d(-95),
        dueDate: d(-65),
        status: 'sent',
        lineItems: [
          {
            id: 'li-101',
            description: 'Brand Architecture & Retail Packaging Audit',
            quantity: 24,
            unit: 'hrs',
            unitPrice: 165,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
          {
            id: 'li-102',
            description: 'Wholesale Catalog Typography & Print Specs',
            quantity: 1,
            unit: 'project',
            unitPrice: 1850,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 8.5,
        roundingMode: 'half_up',
        notes: 'Phase 1 deliverables approved by Clara Hendrickson.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-001.',
        createdAt: d(-95),
        updatedAt: d(-95),
      },
      {
        id: 'inv-2',
        invoiceNumber: 'INV-2026-002',
        clientId: 'cli-3',
        issueDate: d(-62),
        dueDate: d(-32),
        status: 'sent',
        lineItems: [
          {
            id: 'li-201',
            description: 'Q3 Editorial Design System Retainer',
            quantity: 1,
            unit: 'month',
            unitPrice: 4200,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 0,
            taxLabel: 'Exempt',
          },
          {
            id: 'li-202',
            description: 'Custom Print Layout Consultation',
            quantity: 8,
            unit: 'hrs',
            unitPrice: 150,
            discountType: 'percent',
            discountValue: 10,
            taxRate: 0,
            taxLabel: 'Exempt',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 0,
        roundingMode: 'half_up',
        notes: 'Interstate B2B advisory services — tax exempt under resale certificate.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-002.',
        createdAt: d(-62),
        updatedAt: d(-62),
      },
      {
        id: 'inv-3',
        invoiceNumber: 'INV-2026-003',
        clientId: 'cli-2',
        issueDate: d(-42),
        dueDate: d(-12),
        status: 'sent',
        lineItems: [
          {
            id: 'li-301',
            description: 'Showroom Digital Configurator UX Wireframes',
            quantity: 32,
            unit: 'hrs',
            unitPrice: 175,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
          {
            id: 'li-302',
            description: 'Interactive Material Sample Prototype',
            quantity: 1,
            unit: 'deliverable',
            unitPrice: 2200,
            discountType: 'fixed',
            discountValue: 200,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 8.5,
        roundingMode: 'half_up',
        notes: '50% deposit applied; remaining balance due upon final review.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-003.',
        createdAt: d(-42),
        updatedAt: d(-42),
      },
      {
        id: 'inv-4',
        invoiceNumber: 'INV-2026-004',
        clientId: 'cli-4',
        issueDate: d(-28),
        dueDate: d(-5),
        status: 'sent',
        lineItems: [
          {
            id: 'li-401',
            description: 'Fleet Telemetry Dashboard Information Architecture',
            quantity: 28,
            unit: 'hrs',
            unitPrice: 180,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 7.0,
            taxLabel: 'Service Tax',
          },
          {
            id: 'li-402',
            description: 'Executive Stakeholder Workshop (Chicago)',
            quantity: 2,
            unit: 'days',
            unitPrice: 1400,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 7.0,
            taxLabel: 'Service Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 5,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Service Tax',
        documentTaxRate: 7.0,
        roundingMode: 'half_up',
        notes: 'PO #FL-2026-8814. Includes 5% multi-phase partner discount.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-004.',
        createdAt: d(-28),
        updatedAt: d(-28),
      },
      {
        id: 'inv-5',
        invoiceNumber: 'INV-2026-005',
        clientId: 'cli-1',
        issueDate: d(-10),
        dueDate: d(20),
        status: 'sent',
        lineItems: [
          {
            id: 'li-501',
            description: 'Seasonal E-Commerce Launch Creative Direction',
            quantity: 18,
            unit: 'hrs',
            unitPrice: 165,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
          {
            id: 'li-502',
            description: 'Product Photography Art Direction & Retouching Brief',
            quantity: 1,
            unit: 'flat',
            unitPrice: 1450,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 8.5,
        roundingMode: 'half_up',
        notes: 'Thank you for your continued partnership.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-005.',
        createdAt: d(-10),
        updatedAt: d(-10),
      },
      {
        id: 'inv-6',
        invoiceNumber: 'INV-2026-006',
        clientId: 'cli-3',
        issueDate: d(-3),
        dueDate: d(27),
        status: 'draft',
        lineItems: [
          {
            id: 'li-601',
            description: 'Q4 Editorial Design System Retainer',
            quantity: 1,
            unit: 'month',
            unitPrice: 4400,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 0,
            taxLabel: 'Exempt',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 0,
        roundingMode: 'half_up',
        notes: 'Draft prepared for next billing cycle review.',
        paymentInstructions:
          'Please remit via ACH or Wire Transfer referencing INV-2026-006.',
        createdAt: d(-3),
        updatedAt: d(-3),
      },
    ],
    quotations: [
      {
        id: 'quo-1',
        quotationNumber: 'QUO-2026-001',
        clientId: 'cli-2',
        issueDate: d(-12),
        validUntil: d(18),
        status: 'sent',
        lineItems: [
          {
            id: 'qli-101',
            description: 'Trade Portal Account Management Interface',
            quantity: 40,
            unit: 'hrs',
            unitPrice: 175,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
          {
            id: 'qli-102',
            description: 'Component Library Documentation & Handoff',
            quantity: 1,
            unit: 'project',
            unitPrice: 2400,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 8.5,
            taxLabel: 'Sales Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 5,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Sales Tax',
        documentTaxRate: 8.5,
        roundingMode: 'half_up',
        notes: 'Scope covers trade dealer ordering flows and sample requests.',
        terms: 'Valid for 30 days. 50% deposit upon acceptance, 50% upon final delivery.',
        createdAt: d(-12),
        updatedAt: d(-12),
      },
      {
        id: 'quo-2',
        quotationNumber: 'QUO-2026-002',
        clientId: 'cli-4',
        issueDate: d(-4),
        validUntil: d(26),
        status: 'accepted',
        lineItems: [
          {
            id: 'qli-201',
            description: 'Vessel Maintenance Log Mobile Prototype',
            quantity: 26,
            unit: 'hrs',
            unitPrice: 180,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 7.0,
            taxLabel: 'Service Tax',
          },
          {
            id: 'qli-202',
            description: 'Field Usability Testing (6 Captains)',
            quantity: 1,
            unit: 'study',
            unitPrice: 1950,
            discountType: 'percent',
            discountValue: 0,
            taxRate: 7.0,
            taxLabel: 'Service Tax',
          },
        ],
        documentDiscountType: 'percent',
        documentDiscountValue: 0,
        taxMode: 'exclusive',
        taxScope: 'line_item',
        documentTaxLabel: 'Service Tax',
        documentTaxRate: 7.0,
        roundingMode: 'half_up',
        notes: 'Approved verbally on Thursday kickoff call — ready to convert to invoice.',
        terms: 'Net 30 upon conversion to invoice.',
        createdAt: d(-4),
        updatedAt: d(-2),
      },
    ],
    payments: [
      {
        id: 'pay-1',
        invoiceId: 'inv-1',
        date: d(-74),
        amount: 6303.85,
        method: 'ach',
        reference: 'ACH-9920418',
        notes: 'Full settlement received from Northwind AP.',
        createdAt: d(-74),
      },
      {
        id: 'pay-2',
        invoiceId: 'inv-2',
        date: d(-40),
        amount: 5280.0,
        method: 'wire',
        reference: 'WIRE-LLP-4410',
        notes: 'Full payment for Q3 retainer and consultation.',
        createdAt: d(-40),
      },
      {
        id: 'pay-3',
        invoiceId: 'inv-3',
        date: d(-35),
        amount: 4123.0,
        method: 'bank_transfer',
        reference: 'BT-KESTREL-050',
        notes: '50% initial milestone deposit recorded manually.',
        createdAt: d(-35),
      },
      {
        id: 'pay-4',
        invoiceId: 'inv-5',
        date: d(-2),
        amount: 1500.0,
        method: 'check',
        reference: 'CHK-4108',
        notes: 'Partial advance payment deposited at First Pacific.',
        createdAt: d(-2),
      },
    ],
    expenses: [
      {
        id: 'exp-1',
        date: d(-55),
        vendor: 'Figma Organization',
        category: 'Software',
        description: 'Annual design seat & prototyping license renewal',
        amount: 540.0,
        taxAmount: 0,
        paymentMethod: 'card_manual',
        billable: false,
        createdAt: d(-55),
      },
      {
        id: 'exp-2',
        date: d(-31),
        vendor: 'Alaska Airlines',
        category: 'Travel',
        description: 'Roundtrip flight PDX to ORD for Fjordline workshop',
        amount: 486.5,
        taxAmount: 38.9,
        paymentMethod: 'card_manual',
        clientId: 'cli-4',
        billable: true,
        createdAt: d(-31),
      },
      {
        id: 'exp-3',
        date: d(-19),
        vendor: 'Mercer Studio Workspace',
        category: 'Office',
        description: 'Monthly studio desk & conference room lease',
        amount: 1150.0,
        taxAmount: 0,
        paymentMethod: 'ach',
        billable: false,
        createdAt: d(-19),
      },
      {
        id: 'exp-4',
        date: d(-9),
        vendor: 'Claire Wu Editorial Copy',
        category: 'Contractors',
        description: 'Freelance copywriting support for Northwind launch',
        amount: 820.0,
        taxAmount: 0,
        paymentMethod: 'bank_transfer',
        clientId: 'cli-1',
        billable: true,
        createdAt: d(-9),
      },
      {
        id: 'exp-5',
        date: d(-4),
        vendor: 'Linear & Notion Workspace',
        category: 'Software',
        description: 'Project tracking and client documentation subscriptions',
        amount: 96.0,
        taxAmount: 7.68,
        paymentMethod: 'card_manual',
        billable: false,
        createdAt: d(-4),
      },
    ],
    templateSettings: {
      layout: 'classic',
      accentColor: '#3B5E4B',
      currency: { code: 'USD', symbol: '$', position: 'prefix', decimals: 2 },
      dateFormat: 'MMM D, YYYY',
      numberFormat: 'en-US',
      invoicePrefix: 'INV',
      nextInvoiceNumber: 7,
      quotationPrefix: 'QUO',
      nextQuotationNumber: 3,
      footerText:
        'Thank you for your business. Please retain this document for your accounting and tax records.',
      showLogo: true,
      showTaxId: true,
      showPaymentInstructions: true,
    },
  };
}

export function createEmptyData(): AppData {
  const seed = createSeedData();
  return {
    ...seed,
    updatedAt: new Date().toISOString(),
    businessProfile: {
      ...seed.businessProfile,
      name: 'Your Business Name',
      tagline: 'Consulting & Professional Services',
      logoDataUrl: null,
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
      email: '',
      phone: '',
      website: '',
      taxId: '',
      bankName: '',
      accountName: '',
      accountNumber: '',
      routingCode: '',
      paymentInstructions: 'Please remit payment by the due date shown on this invoice.',
    },
    clients: [],
    invoices: [],
    quotations: [],
    payments: [],
    expenses: [],
    templateSettings: {
      ...seed.templateSettings,
      nextInvoiceNumber: 1,
      nextQuotationNumber: 1,
    },
  };
}

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.businessProfile ||
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.invoices)
    ) {
      const seed = createSeedData();
      saveAppData(seed);
      return seed;
    }
    const defaults = createSeedData();
    return {
      version: parsed.version || defaults.version,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      businessProfile: { ...defaults.businessProfile, ...parsed.businessProfile },
      clients: parsed.clients,
      invoices: parsed.invoices,
      quotations: Array.isArray(parsed.quotations) ? parsed.quotations : [],
      payments: Array.isArray(parsed.payments) ? parsed.payments : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      templateSettings: { ...defaults.templateSettings, ...(parsed.templateSettings || {}) },
    };
  } catch {
    return createSeedData();
  }
}

export function saveAppData(data: AppData): { ok: boolean; error?: string } {
  try {
    const payload: AppData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Browser storage quota exceeded. Consider exporting a JSON backup and removing large receipt attachments.',
    };
  }
}

export function validateBackupJson(rawText: string): {
  valid: boolean;
  data?: AppData;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'File does not contain a valid JSON object.' };
    }
    if (!parsed.businessProfile || typeof parsed.businessProfile.name !== 'string') {
      return { valid: false, error: 'Missing required businessProfile section.' };
    }
    if (
      !Array.isArray(parsed.clients) ||
      !Array.isArray(parsed.invoices) ||
      !Array.isArray(parsed.quotations) ||
      !Array.isArray(parsed.payments) ||
      !Array.isArray(parsed.expenses)
    ) {
      return {
        valid: false,
        error: 'Backup must include clients, invoices, quotations, payments, and expenses arrays.',
      };
    }
    const defaults = createSeedData();
    const hydrated: AppData = {
      version: parsed.version || '1.0.0',
      updatedAt: new Date().toISOString(),
      businessProfile: { ...defaults.businessProfile, ...parsed.businessProfile },
      clients: parsed.clients,
      invoices: parsed.invoices,
      quotations: parsed.quotations,
      payments: parsed.payments,
      expenses: parsed.expenses,
      templateSettings: {
        ...defaults.templateSettings,
        ...(parsed.templateSettings || {}),
        currency: {
          ...defaults.templateSettings.currency,
          ...(parsed.templateSettings?.currency || {}),
        },
      },
    };
    return { valid: true, data: hydrated };
  } catch {
    return { valid: false, error: 'Unable to parse JSON. Please select a valid InvoiceCraft backup file.' };
  }
}
// PR #029: feat(state): add core definitions & types in storage.ts [part 1/6]
// PR #030: feat(state): add primary logic & state handlers in storage.ts [part 2/6]
// PR #031: feat(state): add edge cases, helpers & integration in storage.ts [part 3/6]
// PR #032: feat(state): add UI bindings & interactions in storage.ts [part 4/6]
// PR #033: feat(state): add advanced features & exports in storage.ts [part 5/6]
// PR #034: feat(state): add final layout & polish in storage.ts [part 6/6]
