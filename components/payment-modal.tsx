'use client';

import React, { useState } from 'react';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  CheckCircle2, 
  Smartphone, 
  CreditCard, 
  QrCode, 
  Building2, 
  ArrowRight,
  Loader2,
  Sparkles
} from 'lucide-react';
import { PaymentMethod } from '@/lib/types';
import { formatETB } from '@/lib/utils';
import { useBuildLinkStore } from '@/lib/store';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  depositAmount: number;
  totalAmount: number;
  orderNumber?: string;
  onSuccess?: () => void;
}

export function PaymentModal({
  isOpen,
  onClose,
  depositAmount,
  totalAmount,
  orderNumber = 'BL-AA-2026-104',
  onSuccess,
}: PaymentModalProps) {
  const { placeOrderAndPayDeposit } = useBuildLinkStore();
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('TELEBIRR');
  const [isProcessing, setIsProcessing] = useState(false);
  const [ussdPin, setUssdPin] = useState('****');
  const [step, setStep] = useState<'SELECT' | 'AUTHENTICATE' | 'SUCCESS'>('SELECT');
  const [txRef, setTxRef] = useState('');

  if (!isOpen) return null;

  const paymentMethods: {
    id: PaymentMethod;
    name: string;
    amharicName: string;
    icon: string;
    desc: string;
    badge: string;
    color: string;
  }[] = [
    {
      id: 'TELEBIRR',
      name: 'Telebirr SuperApp & USSD',
      amharicName: 'ቴሌብር',
      icon: '📱',
      desc: 'Instant mobile wallet payment & automated USSD push (*127#)',
      badge: 'Most Popular in Ethiopia',
      color: 'border-emerald-500/50 bg-emerald-500/5',
    },
    {
      id: 'CHAPA',
      name: 'Chapa Payment Gateway',
      amharicName: 'ቻፓ',
      icon: '⚡',
      desc: 'Direct card checkout & multi-bank escrow clearing API',
      badge: 'Fintech Standard',
      color: 'border-blue-500/50 bg-blue-500/5',
    },
    {
      id: 'CBE_BIRR',
      name: 'CBE Birr (Commercial Bank of Ethiopia)',
      amharicName: 'የኢትዮጵያ ንግድ ባንክ (ሲቢኢ ብር)',
      icon: '🏦',
      desc: 'Direct CBE account debit with institutional escrow guarantee',
      badge: 'State Bank',
      color: 'border-purple-500/50 bg-purple-500/5',
    },
  ];

  const handlePayDeposit = async () => {
    setIsProcessing(true);
    setStep('AUTHENTICATE');

    try {
      const result = await placeOrderAndPayDeposit(selectedMethod);
      setTxRef(result.txRef);
      setIsProcessing(false);
      setStep('SUCCESS');
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error(err);
      setIsProcessing(false);
      setStep('SELECT');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
      <div className="bg-charcoal-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl relative text-slate-100 overflow-hidden">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'SELECT' && (
          <div className="space-y-6">
            
            {/* Header */}
            <div>
              <div className="flex items-center gap-2 text-safety-400 text-xs font-mono font-bold uppercase tracking-wider">
                <Lock className="w-3.5 h-3.5" />
                BuildLink Gated Escrow Vault
              </div>
              <h3 className="text-2xl font-extrabold text-white mt-1">
                Lock 20% Escrow Down-Payment
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Your deposit is locked securely in escrow. 50% fuel advance will be sent to the Isuzu driver, and remaining funds stay protected until you enter the site OTP.
              </p>
            </div>

            {/* Price Summary Pill */}
            <div className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-slate-400 block">Required 20% Escrow Deposit:</span>
                <span className="text-2xl font-black text-safety-400 font-mono">
                  {formatETB(depositAmount)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Total Order Value:</span>
                <span className="text-xs font-mono text-slate-300 font-bold">
                  {formatETB(totalAmount)}
                </span>
                <span className="text-[10px] text-emerald-400 block mt-0.5">80% remaining on OTP</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-300">
                Select Ethiopian Payment Gateway:
              </label>

              {paymentMethods.map((method) => {
                const isSelected = selectedMethod === method.id;
                return (
                  <div
                    key={method.id}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? `${method.color} border-safety-500 shadow-md ring-1 ring-safety-500/40`
                        : 'border-slate-800 bg-slate-800/40 hover:bg-slate-800/80'
                    }`}
                  >
                    <span className="text-2xl">{method.icon}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <div className="font-bold text-sm text-white">
                          {method.name}{' '}
                          <span className="text-xs text-slate-400 font-normal">({method.amharicName})</span>
                        </div>
                        <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
                          {method.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{method.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pay Button */}
            <button
              onClick={handlePayDeposit}
              disabled={isProcessing}
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-safety-500 to-amber-600 hover:from-safety-600 hover:to-amber-700 text-charcoal-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-safety-500/20 transition-all hover:scale-[1.02] disabled:opacity-50"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Lock {formatETB(depositAmount)} with {selectedMethod}</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-slate-500">
              <Lock className="w-3 h-3 text-emerald-400" />
              <span>NBE Licensed Escrow Protocol &bull; 100% Refundable on Non-Delivery</span>
            </div>

          </div>
        )}

        {step === 'AUTHENTICATE' && (
          <div className="py-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-safety-500/10 border border-safety-500/30 text-safety-400 flex items-center justify-center mx-auto animate-pulse">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>

            <div>
              <h3 className="text-xl font-bold text-white">
                Simulating {selectedMethod} Gateway Prompt
              </h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                {selectedMethod === 'TELEBIRR' && 'Sending USSD push (*127#) to buyer mobile (+251 911 482 910)...'}
                {selectedMethod === 'CHAPA' && 'Securing bank authorization token and escrow lock confirmation...'}
                {selectedMethod === 'CBE_BIRR' && 'Commercial Bank of Ethiopia debiting account and issuing reference...'}
              </p>
            </div>

            {/* USSD simulation box */}
            <div className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 max-w-xs mx-auto text-left font-mono text-xs text-emerald-400 space-y-1">
              <div className="text-[10px] text-slate-500 uppercase">{selectedMethod} SECURE PUSH</div>
              <div>Transfer: {formatETB(depositAmount)}</div>
              <div>Recipient: BuildLink Escrow</div>
              <div className="text-slate-400">PIN: **** (Auto-Authorized)</div>
            </div>
          </div>
        )}

        {step === 'SUCCESS' && (
          <div className="py-6 text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-escrow-500/20 border border-escrow-500/40 text-escrow-400 flex items-center justify-center mx-auto animate-bounce">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <div className="text-xs font-mono text-escrow-400 font-bold uppercase tracking-wider">
                DEPOSIT LOCKED IN ESCROW
              </div>
              <h3 className="text-2xl font-black text-white mt-1">
                Order Locked & Truck Dispatched!
              </h3>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                Reference Code: <span className="font-mono text-safety-400 font-bold">{txRef || 'TXN-TLB-892104'}</span>
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700 text-left text-xs space-y-2">
              <div className="flex items-center justify-between text-slate-300">
                <span>50% Fuel Advance Auto-Disbursed:</span>
                <span className="font-mono font-bold text-safety-400">PAID TO DRIVER</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Site Manager Verification OTP:</span>
                <span className="font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                  SENT VIA SMS
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full py-3 rounded-xl bg-escrow-500 hover:bg-escrow-600 text-charcoal-950 font-black text-xs uppercase tracking-wider transition-all"
            >
              Continue to Live Tracking
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
