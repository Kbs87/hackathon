'use client';

import React from 'react';
import { BadgeCheck, Clock, XCircle } from 'lucide-react';
import { OrderStatus, VerificationStatus } from '@/lib/types';
import { STATUS_LABEL } from '@/lib/escrow-engine';

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-charcoal-900 border border-slate-800 rounded-3xl p-5 ${className}`}>{children}</div>;
}

interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function Field({ label, error, hint, className = '', ...props }: FieldProps) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-xs font-bold text-slate-300">{label}</span>
      <input
        {...props}
        className={`w-full rounded-xl border bg-charcoal-950 px-3 py-2.5 text-sm text-white outline-none focus:border-safety-500 ${
          error ? 'border-red-500/70' : 'border-slate-700'
        }`}
      />
      {error ? <span className="text-[11px] text-red-400">{error}</span> : hint ? <span className="text-[11px] text-slate-500">{hint}</span> : null}
    </label>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function Select({ label, error, options, className = '', ...props }: SelectProps) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-xs font-bold text-slate-300">{label}</span>
      <select
        {...props}
        className={`w-full rounded-xl border bg-charcoal-950 px-3 py-2.5 text-sm text-white outline-none focus:border-safety-500 ${
          error ? 'border-red-500/70' : 'border-slate-700'
        }`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && <span className="text-[11px] text-red-400">{error}</span>}
    </label>
  );
}

export function Button({
  children,
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'success' | 'danger' }) {
  const styles = {
    primary: 'bg-safety-500 hover:bg-safety-600 text-charcoal-950',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700',
    success: 'bg-escrow-500 hover:bg-escrow-600 text-charcoal-950',
    danger: 'bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/40',
  }[variant];
  return (
    <button
      {...props}
      className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

const STATUS_STYLE: Record<OrderStatus, string> = {
  PAID_HELD: 'bg-escrow-500/10 text-escrow-300 border-escrow-500/30',
  ACCEPTED: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  IN_TRANSIT: 'bg-safety-500/10 text-safety-300 border-safety-500/30',
  ARRIVED: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  RELEASED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  DISPUTED: 'bg-red-500/10 text-red-300 border-red-500/30',
  REFUNDED: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === 'VERIFIED')
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-escrow-500/10 text-escrow-300 border border-escrow-500/30">
        <BadgeCheck className="w-3 h-3" /> Verified
      </span>
    );
  if (status === 'PENDING_VERIFICATION')
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
        <Clock className="w-3 h-3" /> Pending
      </span>
    );
  if (status === 'REJECTED')
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/10 text-red-300 border border-red-500/30">
        <XCircle className="w-3 h-3" /> Rejected
      </span>
    );
  return null;
}

export function Stat({ label, value, tone = 'text-white' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-2xl bg-charcoal-900 border border-slate-800 p-4">
      <div className="text-[11px] text-slate-400 uppercase tracking-wide">{label}</div>
      <div className={`text-xl font-black mt-1 ${tone}`}>{value}</div>
    </div>
  );
}
