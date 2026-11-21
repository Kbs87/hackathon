'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS } from '@/lib/mock-data';
import { AgentProfile } from '@/lib/types';
import { digitsOnly, validateAgent } from '@/lib/verification';
import { serverValidateRegistration } from '@/lib/register-client';
import { Button, Card, Field, Select } from '@/components/ui';
import { FaydaVerify } from '@/components/fayda-verify';

export default function AgentRegistrationPage() {
  const router = useRouter();
  const { registrationDraft, currentUser, registerAgent, resubmitAgent, isFinTaken } = useBuildLinkStore();
  const resubmitting = !!currentUser && currentUser.role === 'AGENT' && currentUser.verificationStatus === 'REJECTED';
  const name = resubmitting ? currentUser!.name : registrationDraft?.name || '';
  const phone = resubmitting ? currentUser!.phone : registrationDraft?.phone || '';

  const [p, setP] = useState<AgentProfile>(() =>
    resubmitting && currentUser!.agent
      ? { ...currentUser!.agent }
      : { faydaFin: '', faydaVerified: false, faydaName: '', areaLocationId: 'loc-gotera', dailyRatePerWorker: 500, workers: [], riskFlags: [] }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const set = (patch: Partial<AgentProfile>) => setP((prev) => ({ ...prev, ...patch }));

  const submit = async () => {
    const e = validateAgent(p);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSubmitting(true);
    const profile = { ...p, faydaFin: digitsOnly(p.faydaFin), dailyRatePerWorker: Number(p.dailyRatePerWorker) };
    const server = await serverValidateRegistration({
      role: 'AGENT',
      base: { name, phone, password: resubmitting ? 'existing-pass' : registrationDraft!.password },
      agent: profile,
    });
    if (!server.success) {
      setSubmitError(Object.values(server.errors).join(' '));
      setSubmitting(false);
      return;
    }
    try {
      if (resubmitting) resubmitAgent(profile);
      else await registerAgent(registrationDraft!, profile);
      router.push('/pending-verification');
    } catch (err: any) {
      setSubmitError(err?.message || 'Could not submit.');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto w-full px-4 py-10">
      <Card className="p-7 space-y-5">
        <div>
          <div className="text-xs font-bold text-safety-400 uppercase tracking-wider">Step 2 &bull; Agent verification</div>
          <h1 className="text-2xl font-black text-white mt-1">ሰራተኛ እና አሰሪ አገናኝ</h1>
          <p className="text-xs text-slate-400 mt-1">You connect day workers to sites. Verify your identity, then add your workers after approval.</p>
          {resubmitting && currentUser!.rejectReason && (
            <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">Rejected because: {currentUser!.rejectReason}</div>
          )}
        </div>
        <FaydaVerify
          fin={p.faydaFin}
          onFinChange={(fin) => set({ faydaFin: fin, faydaVerified: false, faydaName: '' })}
          applicantName={name}
          applicantPhone={phone}
          verified={p.faydaVerified}
          faydaName={p.faydaName}
          onVerified={(n) => set({ faydaVerified: true, faydaName: n })}
          onReset={() => set({ faydaFin: '', faydaVerified: false, faydaName: '' })}
          isFinTaken={(fin) => isFinTaken(fin, resubmitting ? currentUser!.id : undefined)}
          error={errors.faydaFin}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label="Work area"
            value={p.areaLocationId}
            onChange={(e) => set({ areaLocationId: e.target.value })}
            error={errors.areaLocationId}
            options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: `${l.name} ${l.amharicName}` }))}
          />
          <Field label="Daily rate per worker (ETB)" type="number" value={p.dailyRatePerWorker} onChange={(e) => set({ dailyRatePerWorker: Number(e.target.value) })} error={errors.dailyRatePerWorker} hint="Buyers see this price before they pay" />
        </div>
        {submitError && <div className="text-xs text-red-400">{submitError}</div>}
        <Button variant="success" className="w-full" onClick={submit} disabled={submitting}>
          {submitting ? 'Submitting...' : resubmitting ? 'Resubmit for verification' : 'Submit for verification'}
        </Button>
      </Card>
    </div>
  );
}
