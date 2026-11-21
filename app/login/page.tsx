'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogIn, Building2, Store, Users, ShieldCheck } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { DEMO_PASSWORD } from '@/lib/mock-data';
import { ROLE_LABEL, buyerNextPath } from '@/lib/auth';
import { Button, Card, Field } from '@/components/ui';

const ICONS = { BUYER: Building2, SUPPLIER: Store, AGENT: Users, ADMIN: ShieldCheck };

export default function LoginPage() {
  const router = useRouter();
  const { login, users } = useBuildLinkStore();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registerHref, setRegisterHref] = useState('/register');

  useEffect(() => {
    if (window.location.search.includes('next=')) setRegisterHref(`/register${window.location.search}`);
  }, []);

  const submit = async (p = phone, pw = password) => {
    setLoading(true);
    setError('');
    const res = await login(p, pw);
    setLoading(false);
    if (!res.ok) setError(res.error || 'Login failed');
    else router.push(res.redirect === '/buyer' ? buyerNextPath('/buyer') : res.redirect!);
  };

  const demo = ['user-buyer-1', 'user-supplier-1', 'user-agent-1', 'user-admin-1', 'user-supplier-4']
    .map((id) => users.find((u) => u.id === id))
    .filter(Boolean);

  return (
    <div className="max-w-5xl mx-auto w-full px-4 py-12 grid md:grid-cols-2 gap-6">
      <Card className="p-7">
        <div className="flex items-center gap-2 text-safety-400 text-xs font-bold uppercase tracking-wider">
          <LogIn className="w-4 h-4" /> One login for every user
        </div>
        <h1 className="text-2xl font-black text-white mt-2">Log in to BuildLink</h1>
        <p className="text-xs text-slate-400 mt-1">Buyers, suppliers, agents and admins all sign in here. We open the dashboard for your account.</p>
        <form
          className="space-y-4 mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Field label="Phone number" placeholder="0911 482 910" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" />
          <Field label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {error && <div className="text-xs text-red-400">{error}</div>}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Checking...' : 'Log in'}
          </Button>
        </form>
        <p className="text-xs text-slate-400 mt-5">
          New to BuildLink?{' '}
          <Link href={registerHref} className="text-safety-400 font-bold hover:underline">
            Register as a buyer or supplier
          </Link>
        </p>
      </Card>

      <Card className="p-7">
        <div className="text-xs font-bold text-slate-300">Demo accounts</div>
        <p className="text-[11px] text-slate-500 mt-1">Every demo account uses the password <span className="font-mono text-slate-300">{DEMO_PASSWORD}</span>. Click one to fill the form and log in.</p>
        <div className="space-y-2 mt-4">
          {demo.map((u) => {
            const Icon = ICONS[u!.role];
            return (
              <button
                key={u!.id}
                onClick={() => {
                  setPhone(u!.phone);
                  setPassword(DEMO_PASSWORD);
                  submit(u!.phone, DEMO_PASSWORD);
                }}
                className="w-full text-left p-3 rounded-2xl border border-slate-800 hover:border-safety-500/50 bg-charcoal-950 flex items-center gap-3"
              >
                <div className="p-2 rounded-xl bg-slate-800 text-safety-400">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-white truncate">{u!.companyName || u!.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {ROLE_LABEL[u!.role]} &bull; <span className="font-mono">{u!.phone}</span>
                    {u!.verificationStatus === 'PENDING_VERIFICATION' && <span className="text-amber-400"> &bull; pending verification</span>}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
