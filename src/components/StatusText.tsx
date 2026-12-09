import React from 'react';
import type { ComputedInvoiceStatus, QuotationStatus } from '../types';

export const InvoiceStatusText: React.FC<{
  status: ComputedInvoiceStatus;
  daysOverdue?: number;
}> = ({ status, daysOverdue }) => {
  switch (status) {
    case 'paid':
      return <span className="text-xs font-semibold text-[#2E6044] whitespace-nowrap">Paid</span>;
    case 'partial':
      return <span className="text-xs font-semibold text-[#9A6316] whitespace-nowrap">Partial</span>;
    case 'overdue':
      return (
        <span className="text-xs font-semibold text-[#A6342A] whitespace-nowrap">
          Overdue{daysOverdue ? ` · ${daysOverdue}d` : ''}
        </span>
      );
    case 'sent':
      return <span className="text-xs font-medium text-[#4E524D] whitespace-nowrap">Pending</span>;
    case 'void':
      return <span className="text-xs font-medium text-[#767A74] line-through whitespace-nowrap">Void</span>;
    case 'draft':
    default:
      return <span className="text-xs font-medium text-[#767A74] whitespace-nowrap">Draft</span>;
  }
};

export const QuotationStatusText: React.FC<{ status: QuotationStatus }> = ({ status }) => {
  switch (status) {
    case 'accepted':
      return <span className="text-xs font-semibold text-[#2E6044] whitespace-nowrap">Accepted</span>;
    case 'converted':
      return <span className="text-xs font-semibold text-[#3B5E4B] whitespace-nowrap">Converted</span>;
    case 'declined':
      return <span className="text-xs font-semibold text-[#A6342A] whitespace-nowrap">Declined</span>;
    case 'expired':
      return <span className="text-xs font-semibold text-[#9A6316] whitespace-nowrap">Expired</span>;
    case 'sent':
      return <span className="text-xs font-medium text-[#4E524D] whitespace-nowrap">Sent</span>;
    case 'draft':
    default:
      return <span className="text-xs font-medium text-[#767A74] whitespace-nowrap">Draft</span>;
  }
};
// PR #041: feat(ui): implement StatusText.tsx (InvoiceStatusText (const), QuotationStatusText (const))
