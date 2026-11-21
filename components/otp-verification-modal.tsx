'use client';

import React, { useState, useRef } from 'react';
import { 
  X, 
  KeyRound, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Sparkles, 
  Coins, 
  Truck, 
  Store, 
  Users 
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { formatETB } from '@/lib/utils';
import { ActiveOrder } from '@/lib/types';

interface OtpVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: ActiveOrder;
}

export function OtpVerificationModal({ isOpen, onClose, order }: OtpVerificationModalProps) {
  const { verifySiteOtp } = useBuildLinkStore();
  const [digits, setDigits] = useState<string[]>(['', '', '', '']);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  if (!isOpen) return null;

  const handleDigitChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value.slice(-1);
    }
    const newDigits = [...digits];
    newDigits[index] = value;
    setDigits(newDigits);
    setError(null);

    // Auto-focus next input
    if (value && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '');
    if (pasted.length >= 4) {
      const newDigits = [pasted[0], pasted[1], pasted[2], pasted[3]];
      setDigits(newDigits);
      inputRefs[3].current?.focus();
    }
  };

  const handleAutoFillOtp = () => {
    if (order.otpCode && order.otpCode.length === 4) {
      setDigits(order.otpCode.split(''));
      setError(null);
    }
  };

  const handleSubmit = () => {
    const fullOtp = digits.join('');
    if (fullOtp.length < 4) {
      setError('Please enter all 4 digits of the OTP.');
      return;
    }

    const result = verifySiteOtp(fullOtp);
    if (result.success) {
      setIsSuccess(true);
      setError(null);
    } else {
      setError(result.message);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
      <div className="bg-charcoal-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 shadow-2xl relative text-slate-100 overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {!isSuccess ? (
          <div className="space-y-6">
            
            {/* Modal Header */}
            <div>
              <div className="flex items-center gap-2 text-escrow-400 text-xs font-mono font-bold uppercase tracking-wider">
                <KeyRound className="w-3.5 h-3.5" />
                Physical Delivery Verification
              </div>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                Enter 4-Digit Site OTP
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Confirm that the {order.items[0]?.product.name || 'materials'} have been inspected and offloaded at {order.deliverySiteAddress}.
              </p>
            </div>

            {/* Simulated SMS Alert Preview */}
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-1">
              <div className="flex items-center justify-between font-mono font-bold text-[11px] text-amber-400">
                <span>SIMULATED SITE MANAGER SMS:</span>
                <button
                  type="button"
                  onClick={handleAutoFillOtp}
                  className="underline text-amber-300 hover:text-white font-sans"
                >
                  Click to Auto-fill
                </button>
              </div>
              <p className="text-[11px] leading-relaxed">
                BuildLink: Your release code for Order #{order.orderNumber} is{' '}
                <span className="font-mono font-black text-white bg-amber-500/30 px-1.5 py-0.5 rounded text-sm">
                  {order.otpCode}
                </span>
                . Share with driver only upon successful receipt.
              </p>
            </div>

            {/* 4-Digit Inputs */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 block text-center">
                Input Verification Code:
              </label>

              <div className="flex justify-center gap-3" onPaste={handlePaste}>
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={inputRefs[idx]}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className={`w-14 h-16 text-center text-2xl font-mono font-black rounded-2xl bg-charcoal-950 border focus:outline-none transition-all ${
                      error
                        ? 'border-rose-500 text-rose-400 focus:ring-2 focus:ring-rose-500'
                        : digit
                        ? 'border-escrow-500 text-escrow-400 shadow-md ring-1 ring-escrow-500/30'
                        : 'border-slate-700 text-white focus:border-safety-500 focus:ring-2 focus:ring-safety-500'
                    }`}
                  />
                ))}
              </div>

              {error && (
                <div className="flex items-center justify-center gap-1.5 text-xs text-rose-400 font-medium mt-2">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Payout Trigger Button */}
            <button
              onClick={handleSubmit}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-escrow-500 to-emerald-600 hover:from-escrow-600 hover:to-emerald-700 text-charcoal-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-escrow-500/20 transition-all hover:scale-[1.02]"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Verify & Release Escrow Split Payouts</span>
            </button>

            <div className="text-center text-[11px] text-slate-500">
              Instant disbursement to Supplier, Driver, and Offloading Crew
            </div>

          </div>
        ) : (
          <div className="py-6 text-center space-y-5">
            
            {/* Success Icon */}
            <div className="w-16 h-16 rounded-3xl bg-escrow-500/20 border border-escrow-500/40 text-escrow-400 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <div className="text-xs font-mono text-escrow-400 font-bold uppercase tracking-wider">
                ESCROW RELEASE COMPLETED
              </div>
              <h3 className="text-2xl font-black text-white mt-1">
                3-Way Payout Disbursed!
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Order <span className="font-mono text-safety-400 font-bold">{order.orderNumber}</span> verified on site. Funds released automatically from vault.
              </p>
            </div>

            {/* Payout Split Cards */}
            <div className="space-y-2 text-left text-xs">
              
              {/* Supplier */}
              <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white">{order.supplier.companyName}</div>
                    <div className="text-[10px] text-slate-400">95% Material Net Payout</div>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-white text-sm">
                  {formatETB(order.breakdown.supplierPayout)}
                </span>
              </div>

              {/* Driver */}
              <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-safety-500/10 text-safety-400">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white">{order.driver?.name}</div>
                    <div className="text-[10px] text-slate-400">Remaining Freight Balance (40%)</div>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-safety-400 text-sm">
                  {formatETB(order.breakdown.driverFinalPayoutAmount)}
                </span>
              </div>

              {/* Labor Crew */}
              <div className="p-3 rounded-xl bg-slate-800/90 border border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-white">{order.laborCrew?.crewName}</div>
                    <div className="text-[10px] text-slate-400">100% Guaranteed Wage Payout</div>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-emerald-400 text-sm">
                  {formatETB(order.breakdown.laborCrewPayout)}
                </span>
              </div>

            </div>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-escrow-500 hover:bg-escrow-600 text-charcoal-950 font-black text-xs uppercase tracking-wider transition-all"
            >
              Done & View Summary
            </button>

          </div>
        )}

      </div>
    </div>
  );
}
