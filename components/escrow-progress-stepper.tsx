'use client';

import React, { useState } from 'react';
import { 
  Lock, 
  Fuel, 
  Truck, 
  KeyRound, 
  CheckCircle2, 
  Clock, 
  ArrowRight, 
  ShieldCheck, 
  Coins,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Building,
  UserCheck
} from 'lucide-react';
import { ActiveOrder, OrderStatus } from '@/lib/types';
import { formatETB } from '@/lib/utils';
import { useBuildLinkStore } from '@/lib/store';

interface EscrowProgressStepperProps {
  order: ActiveOrder;
  onOpenOtpModal?: () => void;
}

export function EscrowProgressStepper({ order, onOpenOtpModal }: EscrowProgressStepperProps) {
  const { currentRole, setRole, dispatchActiveOrder, markTruckArrived } = useBuildLinkStore();
  const [showFinancialLedger, setShowFinancialLedger] = useState(true);

  const steps = [
    {
      step: 1,
      id: 'DEPOSIT_PENDING',
      title: '20% Escrow Lock',
      shortTitle: '20% Deposit',
      desc: 'Buyer commits 20% down-payment into secure vault',
      icon: Lock,
      status: order.currentStep >= 2 ? 'COMPLETED' : order.currentStep === 1 ? 'ACTIVE' : 'UPCOMING',
      badge: order.currentStep >= 2 ? 'Vault Locked' : 'Pending Payment',
      amount: order.breakdown.deposit20Amount,
      isCompleted: order.currentStep >= 2,
    },
    {
      step: 2,
      id: 'ORDER_LOCKED',
      title: '50% Driver Fuel Advance',
      shortTitle: 'Fuel Advance',
      desc: '50% of freight fee auto-transferred to Isuzu driver',
      icon: Fuel,
      status: order.currentStep >= 3 ? 'COMPLETED' : order.currentStep === 2 ? 'ACTIVE' : 'UPCOMING',
      badge: order.currentStep >= 2 ? 'Disbursed (50%)' : 'Awaiting Lock',
      amount: order.breakdown.driverFuelAdvance50Amount,
      isCompleted: order.currentStep >= 2, // Disbursed as soon as deposit is locked!
    },
    {
      step: 3,
      id: 'IN_TRANSIT',
      title: 'Dispatched & In-Transit',
      shortTitle: 'In Transit',
      desc: 'Truck loaded and en route to site via Addis radar',
      icon: Truck,
      status: order.currentStep >= 4 ? 'COMPLETED' : order.currentStep === 3 ? 'ACTIVE' : 'UPCOMING',
      badge: order.currentStep >= 3 ? 'Live GPS Active' : 'At Depot',
      amount: null,
      isCompleted: order.currentStep >= 4,
    },
    {
      step: 4,
      id: 'ARRIVED_AT_SITE',
      title: '4-Digit Site OTP',
      shortTitle: 'Site OTP Entry',
      desc: 'Site manager verifies materials & enters OTP',
      icon: KeyRound,
      status: order.currentStep >= 5 ? 'COMPLETED' : order.currentStep === 4 ? 'ACTIVE' : 'UPCOMING',
      badge: order.isOtpVerified ? 'OTP Verified' : 'Awaiting Inspection',
      amount: null,
      isCompleted: order.isOtpVerified,
    },
    {
      step: 5,
      id: 'DELIVERED_AND_VERIFIED',
      title: 'Automated 3-Way Split',
      shortTitle: 'Split Settlement',
      desc: 'Instant release: Supplier (95%), Driver (90%), Labor (100%)',
      icon: ShieldCheck,
      status: order.currentStep >= 5 ? 'COMPLETED' : 'UPCOMING',
      badge: order.currentStep >= 5 ? 'Fully Settled' : 'Guaranteed in Escrow',
      amount: order.breakdown.totalOrderAmount,
      isCompleted: order.currentStep >= 5,
    },
  ];

  return (
    <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6">
      
      {/* Header with Order Status Badge */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
              ESCROW STATE MACHINE
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-800 text-safety-400 border border-slate-700">
              {order.orderNumber}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
            OTP-Gated Construction Escrow Pipeline
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Zero-risk milestone transactions connecting {order.buyer.companyName || order.buyer.name} &bull; {order.supplier.companyName} &bull; {order.driver?.name}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            order.status === 'DELIVERED_AND_VERIFIED'
              ? 'bg-escrow-500/20 text-escrow-400 border-escrow-500/40'
              : order.status === 'IN_TRANSIT'
              ? 'bg-blue-500/20 text-blue-400 border-blue-500/40'
              : order.status === 'ARRIVED_AT_SITE'
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              : 'bg-safety-500/20 text-safety-400 border-safety-500/40'
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              order.status === 'DELIVERED_AND_VERIFIED' ? 'bg-escrow-400' : 'bg-safety-400 animate-pulse'
            }`}></span>
            STATE: {order.status.replace(/_/g, ' ')}
          </div>
        </div>
      </div>

      {/* Visual Stepper Nodes */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isDone = s.isCompleted;
          const isActive = order.currentStep === s.step && !isDone;

          return (
            <div
              key={s.id}
              className={`p-4 rounded-2xl border transition-all relative flex flex-col justify-between ${
                isDone
                  ? 'bg-slate-800/90 border-escrow-500/40 text-slate-200'
                  : isActive
                  ? 'bg-slate-800 border-safety-500 shadow-lg shadow-safety-500/10 text-white ring-1 ring-safety-500/50'
                  : 'bg-slate-900/50 border-slate-800/80 text-slate-500'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                      isDone
                        ? 'bg-escrow-500 text-charcoal-950 shadow-md shadow-escrow-500/20'
                        : isActive
                        ? 'bg-safety-500 text-charcoal-950 shadow-md shadow-safety-500/20 animate-pulse-subtle'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </div>
                  
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase ${
                    isDone
                      ? 'bg-escrow-500/10 text-escrow-400 border border-escrow-500/30'
                      : isActive
                      ? 'bg-safety-500/10 text-safety-400 border border-safety-500/30 animate-pulse'
                      : 'bg-slate-800/60 text-slate-500'
                  }`}>
                    {s.badge}
                  </span>
                </div>

                <div className="text-[11px] font-mono text-slate-400 uppercase">Step 0{s.step}</div>
                <h3 className="font-bold text-sm text-slate-100 mt-0.5">{s.shortTitle}</h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-snug">{s.desc}</p>
              </div>

              {s.amount !== null && (
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs font-mono">
                  <div className="text-[10px] text-slate-400">Milestone Volume:</div>
                  <div className="font-bold text-slate-200">{formatETB(s.amount)}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive State Action Bar (Based on Active Step & Persona) */}
      <div className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-slate-800 text-safety-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              Current Action Required:
              <span className="text-safety-400">
                {order.currentStep === 1 && 'Deposit 20% Escrow to lock freight and supplier inventory'}
                {order.currentStep === 2 && 'Supplier/Driver to dispatch Isuzu truck (Fuel Advance 50% already disbursed)'}
                {order.currentStep === 3 && 'Truck is in transit — Click when arrived at site gate'}
                {order.currentStep === 4 && 'Site Manager to inspect goods & enter 4-digit OTP'}
                {order.currentStep === 5 && 'Escrow funds fully settled & disbursed to all 3 parties'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">
              {order.currentStep === 4 && (
                <span className="text-amber-400 font-mono font-bold">
                  Site Manager Phone (+251 911 482 910) received OTP: {order.otpCode}
                </span>
              )}
              {order.currentStep === 5 && (
                <span className="text-escrow-400 font-bold">
                  All parties paid automatically via Telebirr/Chapa API
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Action Trigger Buttons */}
        <div className="flex items-center gap-2">
          {order.currentStep === 2 && (
            <button
              onClick={dispatchActiveOrder}
              className="px-4 py-2 rounded-xl bg-safety-500 hover:bg-safety-600 text-charcoal-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-safety-500/20 transition-all hover:scale-105"
            >
              <Truck className="w-4 h-4" />
              Dispatch Isuzu Truck (Transit)
            </button>
          )}

          {order.currentStep === 3 && (
            <button
              onClick={markTruckArrived}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-charcoal-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-105"
            >
              <KeyRound className="w-4 h-4" />
              Mark Arrived at Site Gate
            </button>
          )}

          {order.currentStep === 4 && onOpenOtpModal && (
            <button
              onClick={onOpenOtpModal}
              className="px-5 py-2.5 rounded-xl bg-escrow-500 hover:bg-escrow-600 text-charcoal-950 font-extrabold text-xs flex items-center gap-2 shadow-lg shadow-escrow-500/30 transition-all hover:scale-105 animate-pulse"
            >
              <KeyRound className="w-4 h-4" />
              Enter 4-Digit Site OTP ({order.otpCode})
            </button>
          )}

          {order.currentStep === 5 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-escrow-500/10 border border-escrow-500/30 text-escrow-400 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4 text-escrow-400" />
              Escrow Payout Complete
            </div>
          )}
        </div>
      </div>

      {/* Financial Split Ledger Toggle */}
      <div className="border-t border-slate-800 pt-4">
        <button
          onClick={() => setShowFinancialLedger(!showFinancialLedger)}
          className="flex items-center justify-between w-full text-left text-xs font-bold text-slate-300 hover:text-white transition-colors"
        >
          <span className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-safety-400" />
            Transparent Escrow Financial Split Ledger (ETB)
          </span>
          <span className="flex items-center gap-1 text-slate-400 font-mono text-[11px]">
            Total: {formatETB(order.breakdown.totalOrderAmount)}
            {showFinancialLedger ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
          </span>
        </button>

        {showFinancialLedger && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4 animate-in fade-in slide-in-from-top-1">
            
            {/* 1. Supplier Payout */}
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold">1. Material Supplier</span>
                <span className="text-[10px] bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded font-mono">95% Net</span>
              </div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatETB(order.breakdown.supplierPayout)}
              </div>
              <div className="text-[11px] text-slate-400">
                Base: {formatETB(order.breakdown.materialCost)} &bull; Fee (5%): {formatETB(order.breakdown.supplierFee)}
              </div>
              <div className="text-[10px] font-mono text-escrow-400">
                Beneficiary: {order.supplier.companyName}
              </div>
            </div>

            {/* 2. Isuzu Driver Payout */}
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold">2. Isuzu Logistics Driver</span>
                <span className="text-[10px] bg-safety-500/10 text-safety-400 px-1.5 py-0.5 rounded font-mono">90% Net</span>
              </div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatETB(order.breakdown.driverTotalEarnings)}
              </div>
              <div className="text-[11px] text-slate-400">
                Fuel Adv (50%): {formatETB(order.breakdown.driverFuelAdvance50Amount)} &bull; Final: {formatETB(order.breakdown.driverFinalPayoutAmount)}
              </div>
              <div className="text-[10px] font-mono text-safety-400">
                Driver: {order.driver?.name} ({order.truck?.plateNumber})
              </div>
            </div>

            {/* 3. Labor Crew Payout */}
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold">3. Daily Offloading Crew</span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded font-mono">100% Full</span>
              </div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatETB(order.breakdown.laborCrewPayout)}
              </div>
              <div className="text-[11px] text-slate-400">
                4-person team &bull; 500 ETB / man-day guaranteed
              </div>
              <div className="text-[10px] font-mono text-emerald-400">
                Lead: {order.laborCrew?.leaderName}
              </div>
            </div>

            {/* 4. Platform Fee & Treasury */}
            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold">4. BuildLink Treasury</span>
                <span className="text-[10px] bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded font-mono">Escrow Fee</span>
              </div>
              <div className="text-base font-extrabold text-white font-mono">
                {formatETB(order.breakdown.platformTreasuryTotal)}
              </div>
              <div className="text-[11px] text-slate-400">
                5% Supplier Fee + 10% Logistics Platform Commission
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                Escrow Guarantee Vault
              </div>
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
