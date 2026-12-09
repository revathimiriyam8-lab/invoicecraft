import React, { useState } from 'react';
import { Check, Trash2, Upload } from 'lucide-react';
import type { BusinessProfile, RoundingMode, TaxMode } from '../types';
import { ROUNDING_MODE_LABELS } from '../lib/calculations';

interface BusinessProfileViewProps {
  profile: BusinessProfile;
  onSave: (profile: BusinessProfile) => void;
}

export const BusinessProfileView: React.FC<BusinessProfileViewProps> = ({
  profile,
  onSave,
}) => {
  const [form, setForm] = useState<BusinessProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setLogoError('Please upload a PNG, JPG, SVG, or WebP image file.');
      return;
    }
    if (file.size > 1024 * 1024) {
      setLogoError('Logo image must be under 1 MB for reliable browser storage.');
      return;
    }
    setLogoError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full divide-y divide-[#E2DDD2] bg-[#FCFBF8]">
      {/* Brand Identity & Logo */}
      <section className="p-6 space-y-5">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            Business identity &amp; logo
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Appears on all invoice previews, quotations, and exported PDF documents
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div className="w-20 h-20 border border-[#CFC9BC] bg-[#F6F4EE] rounded-sm flex items-center justify-center overflow-hidden shrink-0">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Uploaded business logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <span className="font-serif text-xl font-semibold text-[#3B5E4B]">
                {(form.name || 'IC')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() || '')
                  .join('')}
              </span>
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1E201E] bg-[#F6F4EE] hover:bg-[#EDEAE1] border border-[#CFC9BC] rounded-sm cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5 text-[#3B5E4B]" />
                Upload logo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              {form.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logoDataUrl: null })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#A6342A] hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove logo
                </button>
              )}
            </div>
            <p className="text-[11px] text-[#767A74]">
              PNG or SVG with transparent background recommended (max 1 MB).
            </p>
            {logoError && <p className="text-xs text-[#A6342A]">{logoError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Legal / Trading Business Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Tagline / Practice Area
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>
      </section>

      {/* Address & Contact */}
      <section className="p-6 space-y-4">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            Address &amp; contact information
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Address Line 1
            </label>
            <input
              type="text"
              value={form.addressLine1}
              onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Address Line 2
            </label>
            <input
              type="text"
              value={form.addressLine2}
              onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              State / Province
            </label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Postal Code</label>
            <input
              type="text"
              value={form.postalCode}
              onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Country</label>
            <input
              type="text"
              value={form.country}
              onChange={(e) => setForm({ ...form, country: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Billing Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Website</label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>
      </section>

      {/* Tax Registration & Calculation Defaults */}
      <section className="p-6 space-y-4">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            Tax registration &amp; calculation defaults
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Explicit tax rates, inclusive/exclusive handling, and rounding rules for new documents
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Tax Registration Label
            </label>
            <input
              type="text"
              value={form.taxIdLabel}
              onChange={(e) => setForm({ ...form, taxIdLabel: e.target.value })}
              placeholder="EIN / VAT / GST ID"
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Tax Registration Number
            </label>
            <input
              type="text"
              value={form.taxId}
              onChange={(e) => setForm({ ...form, taxId: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Default Tax Name
            </label>
            <input
              type="text"
              value={form.defaultTaxLabel}
              onChange={(e) => setForm({ ...form, defaultTaxLabel: e.target.value })}
              placeholder="Sales Tax, VAT, GST"
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Default Tax Rate (%)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.defaultTaxRate}
              onChange={(e) =>
                setForm({ ...form, defaultTaxRate: Number(e.target.value) || 0 })
              }
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Default Tax Calculation Mode
            </label>
            <select
              value={form.defaultTaxMode}
              onChange={(e) =>
                setForm({ ...form, defaultTaxMode: e.target.value as TaxMode })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              <option value="exclusive">Tax Exclusive (added to line subtotal)</option>
              <option value="inclusive">Tax Inclusive (extracted from line total)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Default Rounding Rule
            </label>
            <select
              value={form.roundingMode}
              onChange={(e) =>
                setForm({ ...form, roundingMode: e.target.value as RoundingMode })
              }
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            >
              {(Object.keys(ROUNDING_MODE_LABELS) as RoundingMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  {ROUNDING_MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Bank & Payment Instructions */}
      <section className="p-6 space-y-4">
        <div className="border-b border-[#E9E5DC] pb-3">
          <h2 className="font-serif text-lg font-semibold text-[#1E201E]">
            Remittance &amp; payment instructions
          </h2>
          <p className="text-xs text-[#767A74] mt-0.5">
            Printed on invoices so clients know how to pay you off-platform
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">Bank Name</label>
            <input
              type="text"
              value={form.bankName}
              onChange={(e) => setForm({ ...form, bankName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Beneficiary / Account Name
            </label>
            <input
              type="text"
              value={form.accountName}
              onChange={(e) => setForm({ ...form, accountName: e.target.value })}
              className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Account Number / IBAN
            </label>
            <input
              type="text"
              value={form.accountNumber}
              onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#4E524D] mb-1">
              Routing / SWIFT / BIC Code
            </label>
            <input
              type="text"
              value={form.routingCode}
              onChange={(e) => setForm({ ...form, routingCode: e.target.value })}
              className="w-full px-3 py-2 text-xs font-mono bg-white border border-[#E2DDD2] rounded-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4E524D] mb-1">
            Default Payment Instructions Note
          </label>
          <textarea
            rows={3}
            value={form.paymentInstructions}
            onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })}
            className="w-full px-3 py-2 text-xs bg-white border border-[#E2DDD2] rounded-sm"
          />
        </div>
      </section>

      <div className="px-6 py-4 bg-[#F6F4EE]/60 flex items-center justify-end gap-4">
        {savedNotice && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2E6044]">
            <Check className="w-3.5 h-3.5" />
            Business profile saved
          </span>
        )}
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-medium text-[#FCFBF8] bg-[#3B5E4B] hover:bg-[#2E4B3B] rounded-sm transition-colors"
        >
          Save business profile
        </button>
      </div>
    </form>
  );
};
// PR #046: feat(workspace): add core definitions & types in BusinessProfileView.tsx [part 1/4]
// PR #047: feat(workspace): add primary logic & state handlers in BusinessProfileView.tsx [part 2/4]
// PR #048: feat(workspace): add edge cases, helpers & integration in BusinessProfileView.tsx [part 3/4]
// PR #049: feat(workspace): add UI bindings & interactions in BusinessProfileView.tsx [part 4/4]
