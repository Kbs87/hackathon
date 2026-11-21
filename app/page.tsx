'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Store, 
  Truck, 
  ShieldCheck, 
  Lock, 
  Coins, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  Navigation, 
  KeyRound, 
  Layers, 
  TrendingDown, 
  Fuel, 
  PhoneCall, 
  ChevronRight,
  Radio
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { EscrowProgressStepper } from '@/components/escrow-progress-stepper';
import { AddisMapTracker } from '@/components/addis-map-tracker';
import { OtpVerificationModal } from '@/components/otp-verification-modal';
import { PaymentModal } from '@/components/payment-modal';
import { formatETB } from '@/lib/utils';

export default function HomePage() {
  const { 
    currentRole, 
    setRole, 
    activeOrder, 
    cart, 
    products, 
    trucks 
  } = useBuildLinkStore();

  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  const rolePortals = [
    {
      role: 'BUYER' as const,
      title: 'Contractor / Buyer Portal',
      amharic: 'የኮንትራክተር ግብዓት መግዣ',
      icon: Building2,
      color: 'from-amber-500/20 to-safety-500/10 border-safety-500/30 text-safety-400',
      badge: 'Sourcing & Escrow',
      desc: 'Source certified cement, sand, rebar with no middleman markup. Pay 20% deposit and verify delivery with 4-digit OTP.',
      href: '/buyer'
    },
    {
      role: 'SUPPLIER' as const,
      title: 'Material Supplier Depot',
      amharic: 'የሲሚንቶና ብረት አቅራቢ',
      icon: Store,
      color: 'from-blue-500/20 to-indigo-500/10 border-blue-500/30 text-blue-400',
      badge: 'Inventory & Payouts',
      desc: 'Publish factory-direct inventory, accept high-volume contractor orders, and receive 95% guaranteed escrow payouts.',
      href: '/supplier'
    },
    {
      role: 'DRIVER' as const,
      title: 'Isuzu Logistics "Virtual Tara"',
      amharic: 'የኢሱዙ የጭነት ታራ',
      icon: Truck,
      color: 'from-safety-500/20 to-orange-500/10 border-safety-500/30 text-safety-400',
      badge: 'Freight & Fuel Advance',
      desc: 'Get dispatched based on Addis Ababa distance, receive 50% instant fuel advance on order lock, and track remaining balance.',
      href: '/driver'
    },
    {
      role: 'ADMIN' as const,
      title: 'Platform Admin & Treasury',
      amharic: 'የእስክሮው ቁጥጥር',
      icon: ShieldCheck,
      color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
      badge: 'Multi-Sig Escrow',
      desc: 'Monitor total escrow funds under lock in ETB, audit immutable system logs, and inspect Addis fleet movements.',
      href: '/admin'
    }
  ];

  return (
    <div className="space-y-12 pb-16">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-charcoal-950 via-charcoal-900 to-[#0a0f1d] border-b border-slate-800 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-safety-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-safety-500/10 border border-safety-500/30 text-safety-400 text-xs font-mono font-bold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>ADDIS ABABA B2B CONSTRUCTION OPERATING SYSTEM</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-[1.1]">
            Transparent Materials &bull; Isuzu Tara Matching &bull;{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-safety-500 via-amber-400 to-emerald-400">
              OTP-Gated Escrow
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Eliminating price opacity, delala middlemen markups, and cash risk across the Addis Ababa construction ecosystem. Connect contractors, cement/steel depots, Isuzu freight fleets, and offloading crews in one unified digital workflow.
          </p>

          {/* Quick Action CTA Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/buyer"
              onClick={() => setRole('BUYER')}
              className="py-3.5 px-7 rounded-2xl bg-gradient-to-r from-safety-500 to-amber-600 hover:from-safety-600 hover:to-amber-700 text-charcoal-950 font-black text-sm flex items-center gap-2 shadow-2xl shadow-safety-500/30 transition-all hover:scale-105"
            >
              <Building2 className="w-4 h-4" />
              <span>Enter Contractor Marketplace</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </Link>

            <Link
              href="/driver"
              onClick={() => setRole('DRIVER')}
              className="py-3.5 px-6 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2 border border-slate-700 transition-all hover:scale-105"
            >
              <Truck className="w-4 h-4 text-safety-400" />
              <span>Isuzu "Virtual Tara" Radar</span>
            </Link>
          </div>

          {/* Key Value Props Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8 text-left text-xs">
            <div className="p-3.5 rounded-2xl bg-charcoal-950/80 border border-slate-800/80">
              <div className="font-mono text-safety-400 font-bold">20% ESCROW DEPOSIT</div>
              <div className="text-slate-300 text-[11px] mt-0.5">Locks order & safeguards funds in Telebirr/Chapa vault</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-charcoal-950/80 border border-slate-800/80">
              <div className="font-mono text-blue-400 font-bold">50% FUEL ADVANCE</div>
              <div className="text-slate-300 text-[11px] mt-0.5">Instant mobile disbursement to driver upon dispatch</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-charcoal-950/80 border border-slate-800/80">
              <div className="font-mono text-amber-400 font-bold">4-DIGIT SITE OTP</div>
              <div className="text-slate-300 text-[11px] mt-0.5">Physical delivery verification gated by site manager</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-charcoal-950/80 border border-slate-800/80">
              <div className="font-mono text-emerald-400 font-bold">AUTOMATED SPLIT</div>
              <div className="text-slate-300 text-[11px] mt-0.5">95% Supplier &bull; 90% Driver &bull; 100% Labor</div>
            </div>
          </div>

        </div>
      </section>

      {/* Interactive Escrow State Machine Live Demo */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-mono font-bold text-safety-400 uppercase tracking-wider">
              LIVE ESCROW SIMULATOR & WORKFLOW ENGINE
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              End-to-End Transaction Pipeline
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Interact with the active order below to test state transitions from 20% deposit lock to 4-digit OTP release.
            </p>
          </div>
        </div>

        {/* The Live Interactive Stepper */}
        <EscrowProgressStepper 
          order={activeOrder} 
          onOpenOtpModal={() => setIsOtpModalOpen(true)} 
        />

        {/* Live Addis Map & Route Radar */}
        <AddisMapTracker order={activeOrder} />
      </section>

      {/* 4 Dedicated Persona Role Portals */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">
            DEDICATED INTERFACES
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
            4 Tailored Portals for the Construction Ecosystem
          </h2>
          <p className="text-xs text-slate-400">
            Click any portal below to switch persona and experience the system from their operational perspective.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {rolePortals.map((portal) => {
            const Icon = portal.icon;
            const isCurrent = currentRole === portal.role;

            return (
              <Link
                key={portal.role}
                href={portal.href}
                onClick={() => setRole(portal.role)}
                className={`p-6 rounded-3xl border bg-gradient-to-br transition-all flex flex-col justify-between group hover:scale-[1.02] shadow-xl ${
                  isCurrent
                    ? `${portal.color} ring-2 ring-safety-500/50`
                    : 'from-charcoal-900 to-charcoal-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-2xl bg-charcoal-950 border border-slate-800 text-white group-hover:text-safety-400 transition-colors shadow-md">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {portal.badge}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-lg text-white group-hover:text-safety-400 transition-colors">
                    {portal.title}
                  </h3>
                  <div className="text-xs text-slate-400 font-medium mb-2">{portal.amharic}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{portal.desc}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-bold text-slate-300 group-hover:text-safety-400 transition-colors">
                  <span>Enter Dashboard</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* OTP Verification Modal */}
      <OtpVerificationModal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        order={activeOrder}
      />

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        depositAmount={activeOrder.breakdown.deposit20Amount}
        totalAmount={activeOrder.breakdown.totalOrderAmount}
      />

    </div>
  );
}
