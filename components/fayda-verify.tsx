'use client';

import React, { useState } from 'react';
import { CheckCircle2, Fingerprint, AlertTriangle } from 'lucide-react';
import { faydaSend, faydaVerify } from '@/lib/register-client';
import { digitsOnly, isValidFin, namesMatch } from '@/lib/verification';
import { Button, Field } from './ui';

interface FaydaVerifyProps {
  fin: string;
  onFinChange: (fin: string) => void;
  applicantName: string;
  applicantPhone: string;
  verified: boolean;
  faydaName: string;
  onVerified: (faydaName: string) => void;
  onReset: () => void;
  isFinTaken: (fin: string) => boolean;
  error?: string;
}

export function FaydaVerify({ fin, onFinChange, applicantName, applicantPhone, verified, faydaName, onVerified, onReset, isFinTaken, error }: FaydaVerifyProps) {
  const [sent, setSent] = useState<{ maskedPhone: string; demoOtp: string } | null>(null);
  const [otp, setOtp] = useState('');
  const [localError, setLocalError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setLocalError('');
    if (!isValidFin(fin)) return setLocalError('Fayda FIN must be exactly 12 digits.');
    if (isFinTaken(fin)) return setLocalError('This Fayda FIN is already used by another BuildLink account.');
    setBusy(true);
    try {
      const r = await faydaSend(digitsOnly(fin), applicantName, applicantPhone);
      setSent({ maskedPhone: r.maskedPhone, demoOtp: r.demoOtp });
    } catch (e: any) {
      setLocalError(e?.message || 'Could not reach Fayda.');
    }
    setBusy(false);
  };

  const verify = async () => {
    if (!sent) return;
    setBusy(true);
    try {
      const r = await faydaVerify(digitsOnly(fin), otp.trim(), sent.demoOtp, applicantName, applicantPhone);
      onVerified(r.faydaName);
      setSent(null);
      setOtp('');
    } catch (e: any) {
      setLocalError(e?.message || 'Verification failed.');
    }
    setBusy(false);
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-charcoal-950 p-4 space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Fingerprint className="w-4 h-4 text-safety-400" /> Fayda digital ID (eKYC)
      </div>
      <p className="text-[11px] text-slate-400">
        Enter the 12-digit FIN on your Fayda card. We send an OTP to the phone registered with Fayda and compare the returned name with yours.
      </p>

      {verified ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-escrow-400">
            <CheckCircle2 className="w-4 h-4" /> Fayda verified: FIN <span className="font-mono">{fin}</span>, name <b>{faydaName}</b>
          </div>
          {!namesMatch(faydaName, applicantName) && (
            <div className="flex items-start gap-2 text-[11px] text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              The Fayda name does not match &quot;{applicantName}&quot;. You can continue, but the admin will see this flag.
            </div>
          )}
          <button onClick={onReset} className="text-[11px] text-slate-400 hover:text-white underline">Use a different FIN</button>
        </div>
      ) : (
        <>
          <div className="flex gap-2 items-end">
            <Field
              className="flex-1"
              label="Fayda FIN"
              value={fin}
              onChange={(e) => {
                onFinChange(digitsOnly(e.target.value).slice(0, 12));
                setSent(null);
              }}
              placeholder="12 digits"
              error={localError || error}
              hint="Demo: any 12 digits pass. 111122223333 belongs to someone else (mismatch demo)."
            />
            <Button type="button" variant="secondary" onClick={send} disabled={busy} className="mb-6">
              {sent ? 'Resend' : 'Send Fayda OTP'}
            </Button>
          </div>
          {sent && (
            <div className="flex gap-2 items-end">
              <Field className="flex-1" label={`OTP sent to ${sent.maskedPhone}`} value={otp} onChange={(e) => setOtp(e.target.value)} hint={`Demo code: ${sent.demoOtp}`} />
              <Button type="button" onClick={verify} disabled={busy} className="mb-6">Verify</Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
