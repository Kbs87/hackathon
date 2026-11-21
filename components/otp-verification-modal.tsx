'use client';

import React, { useEffect, useState } from 'react';
import { X, KeyRound, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Order } from '@/lib/types';
import { useBuildLinkStore } from '@/lib/store';
import { formatETB } from '@/lib/utils';
import { Button } from './ui';

export function OtpVerificationModal({ isOpen, onClose, order }: { isOpen: boolean; onClose: () => void; order: Order }) {
  const { verifyOtp } = useBuildLinkStore();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setOtp('');
      setError('');
      setDone(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const submit = () => {
    const res = verifyOtp(order.id, otp);
    if (!res.success) {
      setError(res.message);
      return;
    }
    setDone(true);
    confetti({ particleCount: 160, spread: 80, origin: { y: 0.6 } });
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-3xl border border-slate-700 bg-charcoal-900 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-extrabold text-white">
            <KeyRound className="w-5 h-5 text-amber-400" /> Confirm delivery
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        {!done ? (
          <>
            <p className="text-xs text-slate-400">
              Inspect the goods first. Enter the 4-digit OTP from your SMS only if everything is correct. This releases the held money.
            </p>
            <input
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value.replace(/\D/g, '').slice(0, 4));
                setError('');
              }}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              autoFocus
              placeholder="0000"
              className="w-full text-center tracking-[0.6em] text-3xl font-black rounded-2xl border border-slate-700 bg-charcoal-950 py-3 text-white outline-none focus:border-amber-500"
            />
            {error && <div className="text-xs text-red-400">{error}</div>}
            <Button variant="success" className="w-full" onClick={submit} disabled={otp.length !== 4}>
              Verify and release funds
            </Button>
          </>
        ) : (
          <div className="text-center space-y-3 py-2">
            <CheckCircle2 className="w-12 h-12 text-escrow-400 mx-auto" />
            <div className="text-lg font-extrabold text-white">Funds released</div>
            <div className="text-xs text-slate-300 space-y-1">
              <div>Supplier: {formatETB(order.breakdown.supplierPayout)}</div>
              {order.labor && <div>Agent ({order.labor.workersRequested} workers): {formatETB(order.breakdown.agentPayout)}</div>}
              <div>BuildLink fee: {formatETB(order.breakdown.platformFee)}</div>
            </div>
            <Button className="w-full" onClick={onClose}>Done</Button>
          </div>
        )}
      </div>
    </div>
  );
}
