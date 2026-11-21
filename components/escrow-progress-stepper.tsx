'use client';

import React from 'react';
import { Check, Lock, AlertTriangle, RotateCcw } from 'lucide-react';
import { Order } from '@/lib/types';
import { ORDER_STEPS, stepIndex } from '@/lib/escrow-engine';
import { formatETB } from '@/lib/utils';

export function EscrowProgressStepper({ order }: { order: Order }) {
  const current = stepIndex(order.status);
  const finished = order.status === 'RELEASED';

  return (
    <div className="rounded-3xl border border-slate-800 bg-charcoal-900 p-5 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-sm font-bold text-white">Order {order.orderNumber}</div>
        <div className="flex items-center gap-1.5 text-xs">
          {order.status === 'RELEASED' ? (
            <span className="text-emerald-300">Released {formatETB(order.breakdown.totalHeld)}</span>
          ) : order.status === 'REFUNDED' ? (
            <span className="text-slate-300 flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Refunded to buyer</span>
          ) : (
            <span className="text-escrow-300 flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> {formatETB(order.breakdown.totalHeld)} held by BuildLink</span>
          )}
        </div>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {ORDER_STEPS.map((s, i) => {
          const done = i < current || (finished && i === current);
          const active = i === current && !finished;
          const disputedHere = order.status === 'DISPUTED' && i === 3;
          return (
            <div key={s.status} className="flex flex-col items-center text-center gap-1.5">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center border-2 text-xs font-black ${
                  disputedHere
                    ? 'border-red-500 bg-red-500/20 text-red-300'
                    : done
                    ? 'border-escrow-500 bg-escrow-500 text-charcoal-950'
                    : active
                    ? 'border-safety-500 bg-safety-500/20 text-safety-300 animate-pulse'
                    : 'border-slate-700 text-slate-500'
                }`}
              >
                {disputedHere ? <AlertTriangle className="w-4 h-4" /> : done ? <Check className="w-4 h-4" /> : i + 1}
              </div>
              <div className={`text-[11px] font-semibold leading-tight ${active ? 'text-white' : done ? 'text-slate-300' : 'text-slate-500'}`}>
                {disputedHere ? 'Disputed' : s.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
