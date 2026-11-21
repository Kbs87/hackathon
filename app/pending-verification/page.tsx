'use client';

import React from 'react';
import Link from 'next/link';
import { Clock, XCircle, CheckCircle2, Circle, AlertTriangle } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { getLocation } from '@/lib/mock-data';
import { Card } from '@/components/ui';

export default function PendingVerificationPage() {
  const { currentUser } = useBuildLinkStore();
  if (!currentUser) return null;
  const rejected = currentUser.verificationStatus === 'REJECTED';
  const s = currentUser.supplier;
  const a = currentUser.agent;
  const flags = s?.riskFlags || a?.riskFlags || [];

  const checks: { label: string; done: boolean }[] = s
    ? [
        { label: 'Phone verified by SMS', done: true },
        { label: `TIN ${s.tin} format and duplicate check`, done: true },
        { label: `Trade license ${s.tradeLicenseNumber} valid until ${s.tradeLicenseExpiry}`, done: true },
        { label: `Fayda eKYC (${s.faydaName})`, done: s.faydaVerified },
        { label: `Payout account at ${s.bankName}`, done: true },
        { label: 'Documents uploaded', done: !!(s.documents.tradeLicense && s.documents.tinCertificate && s.documents.faydaSelfie) },
        { label: 'Admin review', done: false },
      ]
    : [
        { label: 'Phone verified by SMS', done: true },
        { label: `Fayda eKYC (${a?.faydaName})`, done: !!a?.faydaVerified },
        { label: `Work area ${a ? getLocation(a.areaLocationId).name : ''}`, done: true },
        { label: 'Admin review', done: false },
      ];

  return (
    <div className="max-w-2xl mx-auto w-full px-4 py-12">
      <Card className="p-7 space-y-5">
        <div className="flex items-start gap-3">
          {rejected ? <XCircle className="w-10 h-10 text-red-400 shrink-0" /> : <Clock className="w-10 h-10 text-amber-400 shrink-0" />}
          <div>
            <h1 className="text-2xl font-black text-white">{rejected ? 'Verification rejected' : 'Waiting for verification'}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {rejected
                ? 'An admin reviewed your application and could not approve it yet. Fix the issue below and resubmit.'
                : `Thanks, ${currentUser.name.split(' ')[0]}. A BuildLink admin is checking your details. You can list products and receive payouts once approved.`}
            </p>
          </div>
        </div>

        {rejected && currentUser.rejectReason && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">Reason: {currentUser.rejectReason}</div>
        )}

        <div className="space-y-2">
          {checks.map((c) => (
            <div key={c.label} className="flex items-center gap-2 text-sm">
              {c.done ? <CheckCircle2 className="w-4 h-4 text-escrow-400" /> : <Circle className="w-4 h-4 text-slate-600" />}
              <span className={c.done ? 'text-slate-200' : 'text-slate-400'}>{c.label}</span>
            </div>
          ))}
        </div>

        {flags.length > 0 && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
            <div className="font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Flags the admin will review</div>
            {flags.map((f) => <div key={f}>• {f}</div>)}
          </div>
        )}

        {rejected ? (
          <Link
            href={currentUser.role === 'SUPPLIER' ? '/register/supplier' : '/register/agent'}
            className="block text-center py-3 rounded-xl bg-safety-500 hover:bg-safety-600 text-charcoal-950 font-bold text-sm"
          >
            Fix details and resubmit
          </Link>
        ) : (
          <p className="text-[11px] text-slate-500">
            Demo tip: open Demo accounts, log in as the admin, and approve this account in the Verification queue.
          </p>
        )}
      </Card>
    </div>
  );
}
