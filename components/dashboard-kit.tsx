'use client';

import React, { useEffect, useState } from 'react';
import { Check, KeyRound, Search, UserCog } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS } from '@/lib/mock-data';
import { Button, Card, Field, Select } from '@/components/ui';

export interface TabDef<T extends string> {
  id: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  count?: number;
  alert?: boolean;
}

export function Tabs<T extends string>({ tabs, value, onChange, size = 'md' }: { tabs: TabDef<T>[]; value: T; onChange: (t: T) => void; size?: 'sm' | 'md' }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {tabs.map((t) => {
        const Icon = t.icon;
        const on = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl border font-bold ${size === 'sm' ? 'px-2.5 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'} ${
              on ? 'border-safety-500 bg-safety-500 text-charcoal-950' : 'border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {Icon && <Icon className="h-4 w-4" />} {t.label}
            {t.count !== undefined && (
              <span
                className={`rounded-full px-1.5 text-[10px] ${
                  on ? 'bg-charcoal-950 text-safety-400' : t.alert && t.count > 0 ? 'bg-red-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, className = '' }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={`flex items-center gap-2 rounded-xl border border-slate-700 bg-charcoal-950 px-3 focus-within:border-safety-500 ${className}`}>
      <Search className="h-4 w-4 shrink-0 text-slate-500" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full min-w-0 bg-transparent py-2 text-sm text-white outline-none" />
    </label>
  );
}

/** Two-step button: first click arms it, second click within 4 s runs the action */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = 'Confirm?',
  className = '',
  title,
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  confirmLabel?: string;
  className?: string;
  title?: string;
}) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      title={title}
      aria-label={title}
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else setArmed(true);
      }}
      className={`rounded-lg p-2 text-xs font-bold transition-colors ${armed ? 'bg-red-500 px-2.5 text-white' : 'bg-slate-800 text-slate-400 hover:text-red-400'} ${className}`}
    >
      {armed ? confirmLabel : children}
    </button>
  );
}

export function SavedFlash({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="flex animate-[fadeUp_.3s_ease] items-center gap-1 text-[11px] font-bold text-escrow-400">
      <Check className="h-3.5 w-3.5" /> Saved
    </span>
  );
}

export function useFlash(ms = 2200): [boolean, () => void] {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => setOn(false), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return [on, () => setOn(true)];
}

export function AccountSettings({ showCompany = true }: { showCompany?: boolean }) {
  const { currentUser, updateProfile, changePassword } = useBuildLinkStore();
  const [name, setName] = useState(currentUser?.name || '');
  const [company, setCompany] = useState(currentUser?.companyName || '');
  const [subCity, setSubCity] = useState(currentUser?.subCity || '');
  const [saved, flashSaved] = useFlash();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!currentUser) return null;
  const dirty = name.trim() !== currentUser.name || (company || '') !== (currentUser.companyName || '') || (subCity || '') !== (currentUser.subCity || '');

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <UserCog className="h-4 w-4 text-safety-400" /> Account
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={name.trim().length < 3 ? 'At least 3 characters' : undefined} />
        <Field label="Phone (login)" value={currentUser.phone} disabled hint="Contact support to change your phone number" />
        {showCompany && <Field label="Company (optional)" value={company} onChange={(e) => setCompany(e.target.value)} />}
        <Select
          label="Sub-city"
          value={subCity}
          onChange={(e) => setSubCity(e.target.value)}
          options={[{ value: '', label: 'Not set' }, ...ADDIS_LOCATIONS.map((l) => ({ value: l.name, label: l.name }))]}
        />
      </div>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          disabled={!dirty || name.trim().length < 3}
          onClick={() => {
            updateProfile({ name, companyName: showCompany ? company : undefined, subCity });
            flashSaved();
          }}
        >
          Save profile
        </Button>
        <SavedFlash show={saved} />
      </div>

      <div className="space-y-3 border-t border-slate-800 pt-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
          <KeyRound className="h-3.5 w-3.5" /> Change password
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Current password" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
          <Field label="New password" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" hint="At least 6 characters" />
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            disabled={!cur || next.length < 6}
            onClick={async () => {
              const r = await changePassword(cur, next);
              setPwMsg(r.ok ? { ok: true, text: 'Password changed.' } : { ok: false, text: r.error || 'Could not change password.' });
              if (r.ok) {
                setCur('');
                setNext('');
              }
            }}
          >
            Update password
          </Button>
          {pwMsg && <span className={`text-[11px] font-bold ${pwMsg.ok ? 'text-escrow-400' : 'text-red-400'}`}>{pwMsg.text}</span>}
        </div>
      </div>
    </Card>
  );
}
