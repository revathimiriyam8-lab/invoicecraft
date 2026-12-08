export type RoundingMode = 'half_up' | 'half_even' | 'ceil' | 'floor';
export type TaxMode = 'exclusive' | 'inclusive';
export type TaxScope = 'line_item' | 'document';
export type DiscountType = 'percent' | 'fixed';
export type TemplateLayout = 'classic' | 'modern' | 'executive';
export type DateFormatOption = 'YYYY-MM-DD' | 'MM/DD/YYYY' | 'DD/MM/YYYY' | 'MMM D, YYYY';
export type NumberFormatOption = 'en-US' | 'de-DE';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  position: 'prefix' | 'suffix';
  decimals: number;
}

export interface BusinessProfile {
  name: string;
  tagline: string;
  logoDataUrl: string | null;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  taxIdLabel: string;
  taxId: string;
  defaultTaxLabel: string;
  defaultTaxRate: number;
  defaultTaxMode: TaxMode;
  roundingMode: RoundingMode;
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingCode: string;
  paymentInstructions: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  taxId: string;
  billingAddress: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  defaultTermsDays: number;
  notes: string;
  createdAt: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  discountType: DiscountType;
  discountValue: number;
  taxRate: number;
  taxLabel: string;
}

export type StoredInvoiceStatus = 'draft' | 'sent' | 'void';
export type ComputedInvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'void';

export interface FinancialDocumentBase {
  lineItems: LineItem[];
  documentDiscountType: DiscountType;
  documentDiscountValue: number;
  taxMode: TaxMode;
  taxScope: TaxScope;
  documentTaxLabel: string;
  documentTaxRate: number;
  roundingMode: RoundingMode;
}

export interface Invoice extends FinancialDocumentBase {
  id: string;
  invoiceNumber: string;
  clientId: string;
  issueDate: string;
  dueDate: string;
  status: StoredInvoiceStatus;
  notes: string;
  paymentInstructions: string;
  sourceQuotationId?: string;
  createdAt: string;
  updatedAt: string;
}

export type QuotationStatus = 'draft' | 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';

export interface Quotation extends FinancialDocumentBase {
  id: string;
  quotationNumber: string;
  clientId: string;
  issueDate: string;
  validUntil: string;
  status: QuotationStatus;
  notes: string;
  terms: string;
  convertedInvoiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export type PaymentMethod =
  | 'bank_transfer'
  | 'ach'
  | 'wire'
  | 'check'
  | 'cash'
  | 'card_manual'
  | 'other';

export interface Payment {
  id: string;
  invoiceId: string;
  date: string;
  amount: number;
  method: PaymentMethod;
  reference: string;
  notes: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'Software'
  | 'Travel'
  | 'Office'
  | 'Contractors'
  | 'Marketing'
  | 'Utilities'
  | 'Professional Services'
  | 'Equipment'
  | 'Other';

export interface Expense {
  id: string;
  date: string;
  vendor: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  taxAmount: number;
  paymentMethod: PaymentMethod;
  clientId?: string;
  billable: boolean;
  receiptName?: string;
  receiptDataUrl?: string;
  receiptMimeType?: string;
  createdAt: string;
}

export interface TemplateSettings {
  layout: TemplateLayout;
  accentColor: string;
  currency: CurrencyConfig;
  dateFormat: DateFormatOption;
  numberFormat: NumberFormatOption;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  quotationPrefix: string;
  nextQuotationNumber: number;
  footerText: string;
  showLogo: boolean;
  showTaxId: boolean;
  showPaymentInstructions: boolean;
}

export interface AppData {
  version: string;
  updatedAt: string;
  businessProfile: BusinessProfile;
  clients: Client[];
  invoices: Invoice[];
  quotations: Quotation[];
  payments: Payment[];
  expenses: Expense[];
  templateSettings: TemplateSettings;
}

export type NavSection =
  | 'dashboard'
  | 'invoices'
  | 'quotations'
  | 'clients'
  | 'payments'
  | 'expenses'
  | 'reports'
  | 'templates'
  | 'business'
  | 'backup';

export interface ComputedLineItem {
  id: string;
  gross: number;
  discountAmount: number;
  afterLineDiscount: number;
  netBeforeTax: number;
  taxAmount: number;
  lineTotal: number;
  effectiveTaxRate: number;
  effectiveTaxLabel: string;
}

export interface TaxBreakdownEntry {
  label: string;
  rate: number;
  taxableBase: number;
  taxAmount: number;
}

export interface DocumentCalculation {
  lines: ComputedLineItem[];
  grossSubtotal: number;
  lineDiscountsTotal: number;
  subtotalAfterLineDiscounts: number;
  documentDiscountAmount: number;
  taxableSubtotal: number;
  taxBreakdown: TaxBreakdownEntry[];
  taxTotal: number;
  grandTotal: number;
}

export interface InvoiceFinancials {
  calc: DocumentCalculation;
  amountPaid: number;
  balanceDue: number;
  overpayment: number;
  computedStatus: ComputedInvoiceStatus;
  daysOverdue: number;
}
// PR #017: feat(types): add core definitions & types in types.ts [part 1/2]
// PR #018: feat(types): add primary logic & state handlers in types.ts [part 2/2]
