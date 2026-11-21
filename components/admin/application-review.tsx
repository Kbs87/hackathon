'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { getLocation } from '@/lib/mock-data';
import { daysUntil, isValidFin, isValidTin, namesMatch } from '@/lib/verification';
import { ROLE_LABEL } from '@/lib/auth';
import { UserAccount } from '@/lib/types';
import { DocumentPreview } from '@/components/document-upload';
import { Button, Card, VerificationBadge } from '@/components/ui';
const QUICK_REASONS = [
  'Bank account holder does not match the business',
  'Trade license photo is unreadable',
  'Fayda name does not match the owner',
  'Trade license expires too soon, renew first',
];

function Check({ ok, label, warn }: { ok: boolean; label: string; warn?: boolean }) {
  return (
    <div className="flex items-start gap-2 text-xs">
      {ok ? <CheckCircle2 className="w-4 h-4 text-escrow-400 shrink-0" /> : warn ? <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" /> : <XCircle className="w-4 h-4 text-red-400 shrink-0" />}
      <span className={ok ? 'text-slate-200' : warn ? 'text-amber-200' : 'text-red-200'}>{label}</span>
    </div>
  );
}

export function ApplicationReview({ user, users, onApprove, onReject }: { user: UserAccount; users: UserAccount[]; onApprove: () => void; onReject: (reason: string) => void }) {
  const [reason, setReason] = useState('');
  const s = user.supplier;
  const a = user.agent;
  const fin = s?.faydaFin || a?.faydaFin || '';
  const faydaName = s?.faydaName || a?.faydaName || '';
  const finDup = users.some((u) => u.id !== user.id && (u.supplier?.faydaFin === fin || u.agent?.faydaFin === fin));
  const tinDup = s ? users.some((u) => u.id !== user.id && u.supplier?.tin === s.tin) : false;
  const days = s ? daysUntil(s.tradeLicenseExpiry) : 0;
  const bankOk = s ? namesMatch(s.bankAccountHolder, s.businessName) || namesMatch(s.bankAccountHolder, user.name) : true;
  const flags = s?.riskFlags || a?.riskFlags || [];
  const docsMissing = s
    ? [
        !s.documents.tradeLicense && 'trade license',
        !s.documents.tinCertificate && 'TIN certificate',
        !s.documents.faydaSelfie && 'Fayda selfie',
      ].filter(Boolean)
    : [];
  const approve = () => {
    if (docsMissing.length && !window.confirm(`Documents missing (${docsMissing.join(', ')}). Approve anyway?`)) return;
    onApprove();
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-lg font-black text-white">{user.companyName || user.name}</div>
          <div className="text-xs text-slate-400">
            {ROLE_LABEL[user.role]} &bull; owner {user.name} &bull; {user.phone} &bull; submitted {user.submittedAt ? new Date(user.submittedAt).toLocaleString() : ''}
          </div>
        </div>
        <VerificationBadge status={user.verificationStatus} />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-300">Automatic checks</div>
          <Check ok label="Phone verified by SMS OTP" />
          {s && <Check ok={isValidTin(s.tin) && !tinDup} label={`TIN ${s.tin}: ${!isValidTin(s.tin) ? 'invalid format' : tinDup ? 'already used by another supplier' : 'valid, unique'} (MoR lookup simulated)`} />}
          {s && <Check ok={days >= 30} warn={days >= 0 && days < 30} label={`Trade license ${s.tradeLicenseNumber}: expires ${s.tradeLicenseExpiry} (${days < 0 ? 'EXPIRED' : `${days} days left`})`} />}
          <Check ok={isValidFin(fin) && !finDup && !!(s?.faydaVerified || a?.faydaVerified)} label={`Fayda FIN ${fin}: ${finDup ? 'used by another account' : 'eKYC OTP passed'}`} />
          <Check ok={namesMatch(faydaName, user.name)} warn label={`Fayda name "${faydaName}" vs owner "${user.name}"`} />
          {s && <Check ok={bankOk} warn label={`Payout: ${s.bankName} ${s.bankAccountNumber}, holder "${s.bankAccountHolder}"`} />}
          {s && <Check ok={s.consentAccepted} label="Accepted terms and OTP release rule" />}
          {s && <Check ok={docsMissing.length === 0} label={docsMissing.length ? `Missing documents: ${docsMissing.join(', ')}` : 'All 3 documents uploaded'} />}
        </div>
        <div className="space-y-2 text-xs">
          <div className="font-bold text-slate-300">Business details</div>
          {s && (
            <>
              <div className="text-slate-300">{s.businessType === 'PLC' ? 'PLC' : 'Sole proprietor'} &bull; sells {s.categories.join(', ').toLowerCase()}</div>
              <div className="text-slate-300">Yard {getLocation(s.yardLocationId).name} &bull; {s.truck.model} {s.truck.plateNumber} ({s.truck.capacityTons} t)</div>
              <div className="text-slate-300">Delivery {s.baseDeliveryFee} ETB + {s.ratePerKm} ETB/km</div>
            </>
          )}
          {a && (
            <>
              <div className="text-slate-300">Area {getLocation(a.areaLocationId).name}</div>
              <div className="text-slate-300">{a.dailyRatePerWorker} ETB per worker per day</div>
            </>
          )}
          {flags.length > 0 && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2.5 text-amber-200 space-y-0.5 mt-2">
              <div className="font-bold flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" /> Risk flags</div>
              {flags.map((f) => <div key={f}>• {f}</div>)}
            </div>
          )}
        </div>
      </div>

      {s && (
        <div>
          <div className="text-xs font-bold text-slate-300 mb-2">Documents</div>
          <div className="flex flex-wrap gap-4">
            <div className="space-y-1"><div className="text-[10px] text-slate-500">Trade license</div><DocumentPreview value={s.documents.tradeLicense} label="Trade license" /></div>
            <div className="space-y-1"><div className="text-[10px] text-slate-500">TIN certificate</div><DocumentPreview value={s.documents.tinCertificate} label="TIN certificate" /></div>
            <div className="space-y-1"><div className="text-[10px] text-slate-500">Selfie with Fayda</div><DocumentPreview value={s.documents.faydaSelfie} label="Fayda selfie" /></div>
          </div>
        </div>
      )}

      {user.verificationStatus === 'PENDING_VERIFICATION' && (
        <div className="space-y-2 pt-3 border-t border-slate-800">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => (
              <button key={r} onClick={() => setReason(r)} className="text-[10px] px-2 py-1 rounded-full bg-slate-800 text-slate-300 hover:text-white">{r}</button>
            ))}
          </div>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} placeholder="Reason if rejecting" className="w-full rounded-xl border border-slate-700 bg-charcoal-950 p-2.5 text-sm text-white outline-none" />
          <div className="flex gap-2">
            <Button variant="success" onClick={approve}>Approve</Button>
            <Button variant="danger" disabled={reason.trim().length < 5} onClick={() => onReject(reason.trim())}>Reject with reason</Button>
          </div>
        </div>
      )}
      {user.verificationStatus === 'REJECTED' && <div className="text-xs text-red-300">Rejected by {user.reviewedBy}: {user.rejectReason}</div>}
      {user.verificationStatus === 'VERIFIED' && <div className="text-xs text-escrow-300">Approved by {user.reviewedBy}</div>}
    </Card>
  );
}

