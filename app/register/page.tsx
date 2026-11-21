'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Store, Users, CheckCircle2, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS } from '@/lib/mock-data';
import { normalizePhone, validateBase } from '@/lib/verification';
import { serverValidateRegistration } from '@/lib/register-client';
import { buyerNextPath } from '@/lib/auth';
import { Button, Card, Field, Select } from '@/components/ui';

type RegRole = 'BUYER' | 'SUPPLIER' | 'AGENT';

const ROLE_OPTIONS: { role: RegRole; title: string; amharic: string; icon: any; desc: string; checks: string }[] = [
  {
    role: 'BUYER',
    title: 'Buyer / Contractor',
    amharic: 'ገዢ / ኮንትራክተር',
    icon: Building2,
    desc: 'Buy materials, book workers, pay once and release with an OTP.',
    checks: 'Phone OTP only. Active right away.',
  },
  {
    role: 'SUPPLIER',
    title: 'Supplier',
    amharic: 'አቅራቢ',
    icon: Store,
    desc: 'Sell cement, steel, blocks and sand, and deliver with your own truck.',
    checks: 'TIN, trade license, Fayda ID, bank account, documents. Admin approves.',
  },
  {
    role: 'AGENT',
    title: 'Agent (ሰራተኛ እና አሰሪ አገናኝ)',
    amharic: 'የቀን ሰራተኛ አገናኝ',
    icon: Users,
    desc: 'Connect day workers to sites that need offloading.',
    checks: 'Fayda ID and work area. Admin approves.',
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { isPhoneTaken, setRegistrationDraft, registerBuyer, addNotification } = useBuildLinkStore();
  const [role, setRole] = useState<RegRole | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [subCity, setSubCity] = useState('Bole');
  const [sentOtp, setSentOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const sendOtp = () => {
    const p = normalizePhone(phone);
    if (!p) return setErrors({ ...errors, phone: 'Enter a valid Ethiopian mobile number first.' });
    if (isPhoneTaken(p)) return setErrors({ ...errors, phone: 'This phone is already registered. Log in instead.' });
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setSentOtp(code);
    setPhoneVerified(false);
    setErrors({ ...errors, phone: '' });
    addNotification({ title: 'SMS: BuildLink verification code', body: `Your BuildLink code is ${code}. It expires in 5 minutes.`, type: 'SMS_OTP', audience: 'ALL' });
  };

  const checkOtp = () => {
    if (otpInput.trim() === sentOtp) {
      setPhoneVerified(true);
      setErrors({ ...errors, otp: '' });
    } else {
      setErrors({ ...errors, otp: 'Wrong code.' });
    }
  };

  const submit = async () => {
    if (!role) return;
    const base = { name, phone, password, confirmPassword };
    const e = validateBase(base);
    const normalized = normalizePhone(phone);
    if (normalized && isPhoneTaken(normalized)) e.phone = 'This phone is already registered. Log in instead.';
    if (!phoneVerified) e.otp = 'Verify your phone with the SMS code.';
    setErrors(e);
    if (Object.keys(e).length) return;

    const draft = { role, name: name.trim(), phone: normalized!, password, phoneVerified: true };
    if (role === 'BUYER') {
      setSubmitting(true);
      const server = await serverValidateRegistration({ role, base: draft });
      if (!server.success) {
        setErrors(server.errors);
        setSubmitting(false);
        return;
      }
      await registerBuyer(draft, { companyName, subCity });
      router.push(buyerNextPath('/buyer'));
      return;
    }
    setRegistrationDraft(draft);
    router.push(role === 'SUPPLIER' ? '/register/supplier' : '/register/agent');
  };

  if (!role) {
    return (
      <div className="max-w-5xl mx-auto w-full px-4 py-12 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-black text-white">Create your BuildLink account</h1>
          <p className="text-sm text-slate-400">Choose how you will use BuildLink. Suppliers and agents are verified before they can trade.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {ROLE_OPTIONS.map((o) => {
            const Icon = o.icon;
            return (
              <button key={o.role} onClick={() => setRole(o.role)} className="text-left p-6 rounded-3xl border border-slate-800 bg-charcoal-900 hover:border-safety-500/60 transition-all group">
                <div className="p-3 rounded-2xl bg-charcoal-950 border border-slate-800 w-fit text-safety-400">
                  <Icon className="w-6 h-6" />
                </div>
                <div className="mt-4 font-extrabold text-lg text-white group-hover:text-safety-400">Register as {o.title}</div>
                <div className="text-xs text-slate-500">{o.amharic}</div>
                <p className="text-xs text-slate-400 mt-2">{o.desc}</p>
                <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400 flex gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-escrow-400 shrink-0" />
                  {o.checks}
                </div>
              </button>
            );
          })}
        </div>
        <p className="text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link href="/login" className="text-safety-400 font-bold hover:underline">Log in</Link>
        </p>
      </div>
    );
  }

  const option = ROLE_OPTIONS.find((o) => o.role === role)!;

  return (
    <div className="max-w-xl mx-auto w-full px-4 py-10">
      <button onClick={() => setRole(null)} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mb-4">
        <ArrowLeft className="w-3.5 h-3.5" /> Change account type
      </button>
      <Card className="p-7 space-y-5">
        <div>
          <div className="text-xs font-bold text-safety-400 uppercase tracking-wider">Step 1 &bull; Your account</div>
          <h1 className="text-2xl font-black text-white mt-1">Register as {option.title}</h1>
          {role !== 'BUYER' && <p className="text-xs text-slate-400 mt-1">Next you will add business and identity details for verification.</p>}
        </div>

        <Field label="Full name (name and father name)" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} placeholder="Abebe Kebede" />

        <div className="space-y-2">
          <div className="flex gap-2 items-end">
            <Field
              className="flex-1"
              label="Phone number"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setPhoneVerified(false);
                setSentOtp('');
              }}
              error={errors.phone}
              placeholder="0911 000 000"
            />
            <Button variant="secondary" type="button" onClick={sendOtp} className="mb-[1px]">
              {sentOtp ? 'Resend' : 'Send code'}
            </Button>
          </div>
          {sentOtp && !phoneVerified && (
            <div className="flex gap-2 items-end">
              <Field className="flex-1" label="SMS code" value={otpInput} onChange={(e) => setOtpInput(e.target.value)} error={errors.otp} hint={`Demo: the code ${sentOtp} is also in the notification bell.`} />
              <Button type="button" onClick={checkOtp} className="mb-[1px]">Verify</Button>
            </div>
          )}
          {phoneVerified && (
            <div className="text-xs text-escrow-400 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> Phone verified
            </div>
          )}
          {!sentOtp && errors.otp && <div className="text-[11px] text-red-400">{errors.otp}</div>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters" />
          <Field label="Confirm password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={errors.confirmPassword} />
        </div>

        {role === 'BUYER' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Company (optional)" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Abyssinia Contractors" />
            <Select label="Sub-city" value={subCity} onChange={(e) => setSubCity(e.target.value)} options={ADDIS_LOCATIONS.map((l) => ({ value: l.name, label: `${l.name} ${l.amharicName}` }))} />
          </div>
        )}

        <Button className="w-full" onClick={submit} disabled={submitting}>
          {role === 'BUYER' ? (submitting ? 'Creating account...' : 'Create buyer account') : `Continue to ${role === 'SUPPLIER' ? 'supplier' : 'agent'} verification`}
        </Button>
      </Card>
    </div>
  );
}
