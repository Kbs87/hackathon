'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Building, Fingerprint, Truck, Landmark, ClipboardCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, BANKS, getLocation } from '@/lib/mock-data';
import { ProductCategory, SupplierProfile } from '@/lib/types';
import { ALL_CATEGORIES, CATEGORY_LABEL } from '@/lib/market';
import {
  digitsOnly,
  normalizePlate,
  supplierRiskFlags,
  validateFayda,
  validateSupplierBusiness,
  validateSupplierDelivery,
  validateSupplierPayout,
} from '@/lib/verification';
import { serverValidateRegistration } from '@/lib/register-client';
import { Button, Card, Field, Select } from '@/components/ui';
import { FaydaVerify } from '@/components/fayda-verify';
import { DocumentUpload, DocumentPreview } from '@/components/document-upload';
import { AddisMapTracker } from '@/components/addis-map-tracker';

const STEPS = [
  { title: 'Business identity', icon: Building },
  { title: 'Owner Fayda ID', icon: Fingerprint },
  { title: 'Yard and delivery', icon: Truck },
  { title: 'Payout and documents', icon: Landmark },
  { title: 'Review and submit', icon: ClipboardCheck },
];

const CATEGORIES: { id: ProductCategory; label: string }[] = ALL_CATEGORIES.map((id) => ({ id, label: CATEGORY_LABEL[id].label }));

function emptyProfile(): SupplierProfile {
  return {
    businessName: '',
    businessType: 'SOLE_TRADER',
    tin: '',
    tradeLicenseNumber: '',
    tradeLicenseExpiry: '',
    faydaFin: '',
    faydaVerified: false,
    faydaName: '',
    yardLocationId: 'loc-gotera',
    truck: { plateNumber: '', model: 'Isuzu FSR', capacityTons: 7 },
    categories: ['CEMENT'],
    baseDeliveryFee: 1200,
    ratePerKm: 120,
    bankName: BANKS[0],
    bankAccountNumber: '',
    bankAccountHolder: '',
    documents: {},
    consentAccepted: false,
    riskFlags: [],
  };
}

export default function SupplierRegistrationPage() {
  const router = useRouter();
  const { registrationDraft, currentUser, registerSupplier, resubmitSupplier, isTinTaken, isFinTaken } = useBuildLinkStore();
  const resubmitting = !!currentUser && currentUser.role === 'SUPPLIER' && currentUser.verificationStatus === 'REJECTED';
  const applicantName = resubmitting ? currentUser!.name : registrationDraft?.name || '';
  const applicantPhone = resubmitting ? currentUser!.phone : registrationDraft?.phone || '';
  const excludeId = resubmitting ? currentUser!.id : undefined;

  const [p, setP] = useState<SupplierProfile>(() => (resubmitting && currentUser!.supplier ? { ...currentUser!.supplier } : emptyProfile()));
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (patch: Partial<SupplierProfile>) => setP((prev) => ({ ...prev, ...patch }));

  const validateStep = (i: number): Record<string, string> => {
    if (i === 0) {
      const e = validateSupplierBusiness(p);
      if (!e.tin && isTinTaken(p.tin, excludeId)) e.tin = 'This TIN is already registered to another supplier.';
      return e;
    }
    if (i === 1) return validateFayda(p.faydaFin, p.faydaVerified);
    if (i === 2) return validateSupplierDelivery(p);
    if (i === 3) return validateSupplierPayout(p);
    return {};
  };

  const next = () => {
    const e = validateStep(step);
    setErrors(e);
    if (!Object.keys(e).length) setStep(step + 1);
  };

  const submit = async () => {
    setSubmitError('');
    for (let i = 0; i < 4; i++) {
      const e = validateStep(i);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(i);
        return;
      }
    }
    setSubmitting(true);
    const profile: SupplierProfile = {
      ...p,
      tin: digitsOnly(p.tin),
      faydaFin: digitsOnly(p.faydaFin),
      bankAccountNumber: digitsOnly(p.bankAccountNumber),
      truck: { ...p.truck, plateNumber: normalizePlate(p.truck.plateNumber), capacityTons: Number(p.truck.capacityTons) },
      baseDeliveryFee: Number(p.baseDeliveryFee),
      ratePerKm: Number(p.ratePerKm),
    };
    const server = await serverValidateRegistration({
      role: 'SUPPLIER',
      base: { name: applicantName, phone: applicantPhone, password: resubmitting ? 'existing-pass' : registrationDraft!.password },
      supplier: profile,
    });
    if (!server.success) {
      setSubmitting(false);
      setSubmitError(Object.values(server.errors).join(' '));
      return;
    }
    try {
      if (resubmitting) resubmitSupplier(profile);
      else await registerSupplier(registrationDraft!, profile);
      router.push('/pending-verification');
    } catch (e: any) {
      setSubmitError(e?.message || 'Could not submit.');
      setSubmitting(false);
    }
  };

  const flags = step === 4 ? supplierRiskFlags({ ...p, truck: { ...p.truck, capacityTons: Number(p.truck.capacityTons) } }, applicantName) : [];

  return (
    <div className="max-w-4xl mx-auto w-full px-4 py-10 space-y-6">
      <div>
        <div className="text-xs font-bold text-safety-400 uppercase tracking-wider">{resubmitting ? 'Fix and resubmit' : 'Step 2 • Supplier verification'}</div>
        <h1 className="text-2xl font-black text-white mt-1">Verify your business, {applicantName.split(' ')[0]}</h1>
        <p className="text-xs text-slate-400 mt-1">An admin checks these details before you can list products or receive Chapa payouts.</p>
        {resubmitting && currentUser!.rejectReason && (
          <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">Rejected because: {currentUser!.rejectReason}</div>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <button
              key={s.title}
              onClick={() => i < step && setStep(i)}
              className={`rounded-2xl border p-2.5 text-left ${i === step ? 'border-safety-500 bg-safety-500/10' : i < step ? 'border-escrow-500/40 bg-escrow-500/5' : 'border-slate-800 bg-charcoal-900'}`}
            >
              <Icon className={`w-4 h-4 ${i === step ? 'text-safety-400' : i < step ? 'text-escrow-400' : 'text-slate-500'}`} />
              <div className="text-[11px] font-bold text-slate-200 mt-1 hidden sm:block">{s.title}</div>
            </button>
          );
        })}
      </div>

      <Card className="p-6 space-y-4">
        {step === 0 && (
          <>
            <Field label="Registered business name" value={p.businessName} onChange={(e) => set({ businessName: e.target.value })} error={errors.businessName} placeholder="Gotera Cement & Steel Depot" />
            <div className="grid sm:grid-cols-2 gap-3">
              <Select
                label="Business type"
                value={p.businessType}
                onChange={(e) => set({ businessType: e.target.value as SupplierProfile['businessType'] })}
                options={[
                  { value: 'SOLE_TRADER', label: 'Sole proprietor' },
                  { value: 'PLC', label: 'PLC / Share company' },
                ]}
              />
              <Field label="TIN (Ministry of Revenue)" value={p.tin} onChange={(e) => set({ tin: digitsOnly(e.target.value).slice(0, 10) })} error={errors.tin} placeholder="10 digits" hint="Checked for format and duplicates" />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Trade license number" value={p.tradeLicenseNumber} onChange={(e) => set({ tradeLicenseNumber: e.target.value })} error={errors.tradeLicenseNumber} placeholder="AA/GT/14/2019" />
              <Field label="Trade license expiry" type="date" value={p.tradeLicenseExpiry} onChange={(e) => set({ tradeLicenseExpiry: e.target.value })} error={errors.tradeLicenseExpiry} />
            </div>
          </>
        )}

        {step === 1 && (
          <FaydaVerify
            fin={p.faydaFin}
            onFinChange={(fin) => set({ faydaFin: fin, faydaVerified: false, faydaName: '' })}
            applicantName={applicantName}
            applicantPhone={applicantPhone}
            verified={p.faydaVerified}
            faydaName={p.faydaName}
            onVerified={(name) => set({ faydaVerified: true, faydaName: name })}
            onReset={() => set({ faydaVerified: false, faydaName: '', faydaFin: '' })}
            isFinTaken={(fin) => isFinTaken(fin, excludeId)}
            error={errors.faydaFin}
          />
        )}

        {step === 2 && (
          <>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <Select
                  label="Yard location"
                  value={p.yardLocationId}
                  onChange={(e) => set({ yardLocationId: e.target.value })}
                  error={errors.yardLocationId}
                  options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: `${l.name} ${l.amharicName}` }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Truck plate" value={p.truck.plateNumber} onChange={(e) => set({ truck: { ...p.truck, plateNumber: e.target.value.toUpperCase() } })} error={errors.plateNumber} placeholder="3-AA-12345" />
                  <Field label="Capacity (tons)" type="number" value={p.truck.capacityTons} onChange={(e) => set({ truck: { ...p.truck, capacityTons: Number(e.target.value) } })} error={errors.capacityTons} />
                </div>
                <Select
                  label="Truck model"
                  value={p.truck.model}
                  onChange={(e) => set({ truck: { ...p.truck, model: e.target.value } })}
                  options={['Isuzu NPR', 'Isuzu FSR', 'Isuzu FVR', 'Sino Tipper'].map((m) => ({ value: m, label: m }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Base delivery fee (ETB)" type="number" value={p.baseDeliveryFee} onChange={(e) => set({ baseDeliveryFee: Number(e.target.value) })} error={errors.baseDeliveryFee} />
                  <Field label="Rate per km (ETB)" type="number" value={p.ratePerKm} onChange={(e) => set({ ratePerKm: Number(e.target.value) })} error={errors.ratePerKm} />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-300 mb-1.5">Materials you sell</div>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((c) => {
                      const on = p.categories.indexOf(c.id) !== -1;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => set({ categories: on ? p.categories.filter((x) => x !== c.id) : [...p.categories, c.id] })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${on ? 'bg-safety-500 text-charcoal-950 border-safety-500' : 'border-slate-700 text-slate-300'}`}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                  {errors.categories && <div className="text-[11px] text-red-400 mt-1">{errors.categories}</div>}
                </div>
              </div>
              <AddisMapTracker title="Tap your yard on the map" siteLocationId={p.yardLocationId} pinLabel="YOUR YARD" onSelectLocation={(id) => set({ yardLocationId: id })} height={340} />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid sm:grid-cols-3 gap-3">
              <Select label="Bank" value={p.bankName} onChange={(e) => set({ bankName: e.target.value })} error={errors.bankName} options={BANKS.map((b) => ({ value: b, label: b }))} />
              <Field label="Account number" value={p.bankAccountNumber} onChange={(e) => set({ bankAccountNumber: digitsOnly(e.target.value).slice(0, 16) })} error={errors.bankAccountNumber} />
              <Field label="Account holder name" value={p.bankAccountHolder} onChange={(e) => set({ bankAccountHolder: e.target.value })} error={errors.bankAccountHolder} hint="Must match the business or owner" />
            </div>
            <div className="text-[11px] text-slate-400">Chapa transfers your payout to this account after each delivery OTP.</div>
            <div className="grid sm:grid-cols-3 gap-3">
              <DocumentUpload label="Trade license" value={p.documents.tradeLicense} ownerName={p.businessName} onChange={(v) => set({ documents: { ...p.documents, tradeLicense: v } })} error={errors.tradeLicense} />
              <DocumentUpload label="TIN certificate" value={p.documents.tinCertificate} ownerName={p.businessName} onChange={(v) => set({ documents: { ...p.documents, tinCertificate: v } })} error={errors.tinCertificate} />
              <DocumentUpload label="Selfie with Fayda card" value={p.documents.faydaSelfie} ownerName={applicantName} onChange={(v) => set({ documents: { ...p.documents, faydaSelfie: v } })} error={errors.faydaSelfie} />
            </div>
            <label className="flex items-start gap-2 text-xs text-slate-300">
              <input type="checkbox" checked={p.consentAccepted} onChange={(e) => set({ consentAccepted: e.target.checked })} className="mt-0.5" />
              <span>
                I confirm these details are true. I agree that BuildLink holds the buyer&apos;s payment and releases it to me only after the buyer inspects the delivery and enters the OTP, and that
                disputed payments stay held until an admin decides.
              </span>
            </label>
            {errors.consent && <div className="text-[11px] text-red-400">{errors.consent}</div>}
          </>
        )}

        {step === 4 && (
          <div className="space-y-4 text-sm">
            <div className="grid sm:grid-cols-2 gap-3">
              <Review label="Business" value={`${p.businessName} (${p.businessType === 'PLC' ? 'PLC' : 'Sole proprietor'})`} />
              <Review label="TIN" value={p.tin} ok />
              <Review label="Trade license" value={`${p.tradeLicenseNumber}, expires ${p.tradeLicenseExpiry}`} ok />
              <Review label="Fayda" value={`${p.faydaFin} → ${p.faydaName}`} ok={p.faydaVerified} />
              <Review label="Yard and truck" value={`${getLocation(p.yardLocationId).name} • ${normalizePlate(p.truck.plateNumber)} ${p.truck.model} ${p.truck.capacityTons}t`} />
              <Review label="Delivery pricing" value={`${p.baseDeliveryFee} ETB + ${p.ratePerKm} ETB/km`} />
              <Review label="Payout account" value={`${p.bankName} ${p.bankAccountNumber} (${p.bankAccountHolder})`} />
              <Review label="Owner" value={`${applicantName} • ${applicantPhone}`} ok />
            </div>
            <div className="flex gap-3 flex-wrap">
              <DocumentPreview value={p.documents.tradeLicense} label="Trade license" />
              <DocumentPreview value={p.documents.tinCertificate} label="TIN certificate" />
              <DocumentPreview value={p.documents.faydaSelfie} label="Fayda selfie" />
            </div>
            {flags.length > 0 ? (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> The admin will see these flags</div>
                {flags.map((f) => <div key={f}>• {f}</div>)}
              </div>
            ) : (
              <div className="rounded-xl border border-escrow-500/40 bg-escrow-500/10 p-3 text-xs text-escrow-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> All automatic checks passed.
              </div>
            )}
            {submitError && <div className="text-xs text-red-400">{submitError}</div>}
          </div>
        )}

        <div className="flex justify-between pt-2">
          <Button variant="secondary" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0}>
            <span className="flex items-center gap-1"><ArrowLeft className="w-4 h-4" /> Back</span>
          </Button>
          {step < 4 ? (
            <Button onClick={next}>
              <span className="flex items-center gap-1">Next <ArrowRight className="w-4 h-4" /></span>
            </Button>
          ) : (
            <Button variant="success" onClick={submit} disabled={submitting}>
              {submitting ? 'Submitting...' : resubmitting ? 'Resubmit for verification' : 'Submit for verification'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function Review({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <div className="rounded-xl bg-charcoal-950 border border-slate-800 p-3">
      <div className="text-[11px] text-slate-500 flex items-center gap-1">
        {label} {ok && <CheckCircle2 className="w-3 h-3 text-escrow-400" />}
      </div>
      <div className="text-slate-100 text-xs font-semibold mt-0.5 break-words">{value}</div>
    </div>
  );
}
