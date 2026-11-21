'use client';

import React, { useEffect, useState } from 'react';
import { X, Lock, CheckCircle2, Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import { ChapaChannel } from '@/lib/types';
import { CHAPA_CHANNELS } from '@/lib/payment-gateways';
import { formatETB } from '@/lib/utils';
import { normalizePhone } from '@/lib/verification';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  defaultPhone: string;
  purpose: string;
  onPay: (channel: ChapaChannel, phone: string) => Promise<{ txRef: string }>;
  onDone?: () => void;
}

export function PaymentModal({ isOpen, onClose, amount, defaultPhone, purpose, onPay, onDone }: PaymentModalProps) {
  const [channel, setChannel] = useState<ChapaChannel>('TELEBIRR');
  const [phone, setPhone] = useState(defaultPhone);
  const [step, setStep] = useState<'FORM' | 'PROCESSING' | 'SUCCESS'>('FORM');
  const [txRef, setTxRef] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('FORM');
      setError('');
      setPhone(defaultPhone);
    }
  }, [isOpen, defaultPhone]);

  if (!isOpen) return null;

  const pay = async () => {
    const normalized = normalizePhone(phone);
    if (!normalized) {
      setError('Enter a valid Ethiopian phone number, for example 0911482910.');
      return;
    }
    setError('');
    setStep('PROCESSING');
    try {
      const result = await onPay(channel, normalized);
      setTxRef(result.txRef);
      setStep('SUCCESS');
    } catch (e: any) {
      setError(e?.message || 'Payment failed. Try again.');
      setStep('FORM');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl overflow-hidden border border-slate-700 bg-charcoal-900 shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 bg-[#7dc400]/10 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#7dc400] text-charcoal-950 font-black flex items-center justify-center">C</div>
            <div>
              <div className="font-extrabold text-white">Chapa Checkout</div>
              <div className="text-[11px] text-slate-400">Test mode (simulated)</div>
            </div>
          </div>
          {step !== 'PROCESSING' && (
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400" aria-label="Close">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-charcoal-950 border border-slate-800 p-4">
            <div className="text-xs text-slate-400">{purpose}</div>
            <div className="text-3xl font-black text-white mt-1">{formatETB(amount)}</div>
            <div className="mt-2 flex items-start gap-2 text-[11px] text-escrow-400">
              <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>BuildLink holds this money. It goes to the supplier only after you enter the delivery OTP.</span>
            </div>
          </div>

          {step === 'FORM' && (
            <>
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-300">Pay with</div>
                <div className="grid grid-cols-3 gap-2">
                  {CHAPA_CHANNELS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setChannel(c.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        channel === c.id ? 'border-[#7dc400] bg-[#7dc400]/10 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-sm font-bold">{c.label}</div>
                      <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{c.hint}</div>
                    </button>
                  ))}
                </div>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-bold text-slate-300">Phone number</span>
                <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-charcoal-950 px-3">
                  <Smartphone className="w-4 h-4 text-slate-500" />
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-transparent py-2.5 text-sm text-white outline-none"
                  />
                </div>
              </label>
              {error && <div className="text-xs text-red-400">{error}</div>}
              <button
                onClick={pay}
                className="w-full py-3 rounded-2xl bg-[#7dc400] hover:bg-[#6bab00] text-charcoal-950 font-black text-sm"
              >
                Pay {formatETB(amount)}
              </button>
            </>
          )}

          {step === 'PROCESSING' && (
            <div className="py-8 flex flex-col items-center gap-3 text-slate-300">
              <Loader2 className="w-8 h-8 animate-spin text-[#7dc400]" />
              <div className="text-sm font-semibold">Waiting for confirmation from {CHAPA_CHANNELS.find((c) => c.id === channel)?.label}...</div>
            </div>
          )}

          {step === 'SUCCESS' && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <CheckCircle2 className="w-12 h-12 text-escrow-400" />
                <div className="text-lg font-extrabold text-white">Payment held by BuildLink</div>
                <div className="text-xs text-slate-400">Chapa reference <span className="font-mono text-slate-200">{txRef}</span></div>
              </div>
              <div className="rounded-xl bg-escrow-500/10 border border-escrow-500/30 p-3 text-xs text-escrow-300 flex gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Status: HELD. Nothing has been paid out yet.
              </div>
              <button
                onClick={() => {
                  onClose();
                  onDone?.();
                }}
                className="w-full py-3 rounded-2xl bg-safety-500 hover:bg-safety-600 text-charcoal-950 font-black text-sm"
              >
                Track my order
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
