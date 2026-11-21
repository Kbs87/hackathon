'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Truck, 
  Users, 
  ShieldCheck, 
  MapPin, 
  Navigation, 
  CheckCircle2, 
  Lock, 
  Coins, 
  ArrowLeft, 
  CreditCard, 
  Fuel, 
  KeyRound, 
  Sparkles,
  Info,
  Trash2
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS } from '@/lib/mock-data';
import { matchNearestIsuzuTrucks } from '@/lib/virtual-tara';
import { calculateEscrowBreakdown } from '@/lib/escrow-engine';
import { calculateDistanceKm, formatETB } from '@/lib/utils';
import { AddisMapTracker } from '@/components/addis-map-tracker';
import { PaymentModal } from '@/components/payment-modal';
import { EscrowProgressStepper } from '@/components/escrow-progress-stepper';
import { OtpVerificationModal } from '@/components/otp-verification-modal';

export default function UnifiedCheckoutPage() {
  const {
    cart,
    removeFromCart,
    updateCartQuantity,
    selectedLocation,
    deliverySiteAddress,
    setDeliveryDestination,
    selectedTruck,
    selectedLaborCrew,
    setSelectedTruck,
    setSelectedLaborCrew,
    trucks,
    laborCrews,
    activeOrder,
    currentUser
  } = useBuildLinkStore();

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'ORDER_FORM' | 'ACTIVE_TRACKER'>('ORDER_FORM');

  // Calculate Materials Subtotal
  const materialCost = cart.reduce((sum, item) => sum + item.product.pricePerUnit * item.quantity, 0);
  
  // Calculate Freight from Gotera Depot to Selected Site
  const distanceKm = calculateDistanceKm(8.9892, 38.7521, selectedLocation.lat, selectedLocation.lng);
  
  // Virtual Tara Matched Trucks
  const matchedTrucks = matchNearestIsuzuTrucks(selectedLocation.lat, selectedLocation.lng);
  const activeMatchedTruck = matchedTrucks.find((m) => m.truck.id === selectedTruck?.id) || matchedTrucks[0];
  const freightCost = activeMatchedTruck ? activeMatchedTruck.totalFreightFee : 2976;

  // Labor Crew Cost
  const laborCost = selectedLaborCrew
    ? selectedLaborCrew.teamSize * selectedLaborCrew.dailyRatePerPerson
    : 2000;

  // Escrow Calculations
  const breakdown = calculateEscrowBreakdown(materialCost, freightCost, laborCost);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/buyer"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-safety-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Material Marketplace</span>
        </Link>

        {/* View Mode Toggle */}
        <div className="flex items-center rounded-xl bg-slate-900 border border-slate-800 p-1">
          <button
            onClick={() => setActiveTab('ORDER_FORM')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'ORDER_FORM'
                ? 'bg-safety-500 text-charcoal-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Unified Checkout Config
          </button>
          <button
            onClick={() => setActiveTab('ACTIVE_TRACKER')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'ACTIVE_TRACKER'
                ? 'bg-safety-500 text-charcoal-950 shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Live Escrow & Radar ({activeOrder.orderNumber})
          </button>
        </div>
      </div>

      {activeTab === 'ACTIVE_TRACKER' ? (
        /* Live Tracking & Escrow State Pipeline View */
        <div className="space-y-8">
          <EscrowProgressStepper 
            order={activeOrder} 
            onOpenOtpModal={() => setIsOtpModalOpen(true)} 
          />
          <AddisMapTracker order={activeOrder} />
        </div>
      ) : (
        /* Main Unified 3-Pillar Checkout Configuration */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: 3 Unified Bundles (Materials + Freight + Labor) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* PILLAR 1: Materials Sourced */}
            <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-white">1. Construction Materials Cart</h2>
                    <p className="text-xs text-slate-400">Direct supplier depot pricing</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-extrabold text-white">
                  Subtotal: {formatETB(materialCost)}
                </span>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs">
                  Your cart is empty. Please select materials from the marketplace.
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-3.5 rounded-2xl bg-charcoal-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white text-sm">{item.product.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {item.product.gradeOrSpec} &bull; {formatETB(item.product.pricePerUnit)} / {item.product.unitOfMeasure}
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="font-mono font-bold text-white text-sm">
                          {formatETB(item.product.pricePerUnit * item.quantity)}
                        </div>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-slate-500 hover:text-rose-400 transition-colors p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* PILLAR 2: Addis Ababa Site Location & Virtual Tara Isuzu Matching */}
            <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-safety-500/10 text-safety-400">
                    <Truck className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-white">2. Virtual Tara Isuzu Freight</h2>
                    <p className="text-xs text-slate-400">Addis Ababa distance & tonnage tariff matching</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-extrabold text-safety-400">
                  Freight: {formatETB(freightCost)}
                </span>
              </div>

              {/* Site Sub-city Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">
                  Select Delivery Site in Addis Ababa:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ADDIS_LOCATIONS.map((loc) => {
                    const isSelected = selectedLocation.id === loc.id;
                    return (
                      <button
                        key={loc.id}
                        onClick={() => setDeliveryDestination(loc)}
                        className={`p-2.5 rounded-xl text-left border text-xs transition-all ${
                          isSelected
                            ? 'bg-safety-500/10 border-safety-500 text-white font-bold'
                            : 'bg-charcoal-950 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                        }`}
                      >
                        <div className="font-bold truncate">{loc.name.split(' ')[0]}</div>
                        <div className="text-[10px] text-slate-500">{loc.amharicName}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Specific Site Gate Address */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300">Site Gate & Project Name:</label>
                <input
                  type="text"
                  value={deliverySiteAddress}
                  onChange={(e) => setDeliveryDestination(selectedLocation, e.target.value)}
                  placeholder="e.g. Bole Bulbula Site 4 Commercial Tower G+7"
                  className="w-full px-3.5 py-2 rounded-xl bg-charcoal-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-safety-500"
                />
              </div>

              {/* Nearest Matched Isuzu Trucks in Virtual Tara */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-slate-300 flex items-center justify-between">
                  <span>Matched Isuzu Freight Trucks (Nearest Tara):</span>
                  <span className="text-[11px] text-slate-500 font-mono">{distanceKm} km from Gotera Depot</span>
                </label>

                <div className="space-y-2">
                  {matchedTrucks.slice(0, 3).map((match) => {
                    const isSelected = selectedTruck?.id === match.truck.id;
                    return (
                      <div
                        key={match.truck.id}
                        onClick={() => setSelectedTruck(match.truck)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                          isSelected
                            ? 'bg-safety-500/10 border-safety-500 shadow-md ring-1 ring-safety-500/30'
                            : 'bg-charcoal-950 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-xl bg-slate-800 text-safety-400">
                            <Truck className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-white flex items-center gap-2">
                              <span>{match.truck.model}</span>
                              <span className="text-[10px] font-mono bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded">
                                {match.truck.plateNumber}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Base: {match.truck.baseTaraLocation} &bull; Driver: {match.truck.driverName} (★ {match.truck.driverRating})
                            </div>
                          </div>
                        </div>

                        <div className="text-right font-mono">
                          <div className="font-bold text-white">{formatETB(match.totalFreightFee)}</div>
                          <div className="text-[10px] text-emerald-400 font-sans">
                            {match.estimatedMinutes} mins ETA
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* PILLAR 3: Daily Offloading Labor Crew */}
            <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-white">3. Daily Offloading Labor Crew</h2>
                    <p className="text-xs text-slate-400">Pre-vetted site offloaders & material stacking team</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-extrabold text-emerald-400">
                  Labor: {formatETB(laborCost)}
                </span>
              </div>

              <div className="space-y-2">
                {laborCrews.map((crew) => {
                  const isSelected = selectedLaborCrew?.id === crew.id;
                  const crewTotal = crew.teamSize * crew.dailyRatePerPerson;

                  return (
                    <div
                      key={crew.id}
                      onClick={() => setSelectedLaborCrew(crew)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-3 text-xs ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 shadow-md ring-1 ring-emerald-500/30'
                          : 'bg-charcoal-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-slate-800 text-emerald-400">
                          <Users className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-white">{crew.crewName}</div>
                          <div className="text-[11px] text-slate-400">
                            {crew.teamSize} Workers &bull; {crew.dailyRatePerPerson} ETB/person/day &bull; Lead: {crew.leaderName}
                          </div>
                        </div>
                      </div>

                      <div className="text-right font-mono">
                        <div className="font-bold text-white">{formatETB(crewTotal)}</div>
                        <div className="text-[10px] text-emerald-400">Guaranteed 100%</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Right Column: Unified Financial Summary & Escrow Deposit Lock Trigger */}
          <div className="lg:col-span-5 space-y-6">
            
            <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 sticky top-24">
              <div className="flex items-center gap-2 text-safety-400 text-xs font-mono font-bold uppercase tracking-wider">
                <Lock className="w-4 h-4" />
                Unified Escrow Bill of Quantities
              </div>

              <h3 className="text-xl font-extrabold text-white">
                Consolidated Checkout Total
              </h3>

              {/* Breakdown Ledger Table */}
              <div className="space-y-3 pt-2 text-xs border-b border-slate-800 pb-5">
                <div className="flex items-center justify-between text-slate-300">
                  <span>1. Materials ({cart.length} item types):</span>
                  <span className="font-mono font-bold text-white">{formatETB(materialCost)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>2. Virtual Tara Freight ({distanceKm} km):</span>
                  <span className="font-mono font-bold text-white">{formatETB(freightCost)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span>3. Daily Offloading Crew ({selectedLaborCrew?.teamSize || 4} men):</span>
                  <span className="font-mono font-bold text-white">{formatETB(laborCost)}</span>
                </div>

                <div className="pt-3 border-t border-slate-800/80 flex items-baseline justify-between">
                  <span className="font-bold text-slate-200 text-sm">Grand Order Total:</span>
                  <span className="text-xl font-black text-white font-mono">
                    {formatETB(breakdown.totalOrderAmount)}
                  </span>
                </div>
              </div>

              {/* The 20% vs 80% Escrow Milestone Highlight */}
              <div className="p-4 rounded-2xl bg-charcoal-950 border border-safety-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-safety-400 font-bold block">
                      Payable Now (20% Escrow Deposit)
                    </span>
                    <span className="text-2xl font-black text-safety-400 font-mono">
                      {formatETB(breakdown.deposit20Amount)}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-safety-500/20 text-safety-300 border border-safety-500/40">
                    ESCROW LOCKED
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed border-t border-slate-800/80 pt-2.5">
                  Remaining 80% (<span className="text-slate-200 font-mono">{formatETB(breakdown.remaining80Amount)}</span>) stays in your account until you enter the 4-digit site OTP after truck arrives and materials are inspected.
                </p>
              </div>

              {/* Checkout Action Button */}
              <button
                onClick={() => setIsPaymentModalOpen(true)}
                disabled={cart.length === 0}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-safety-500 to-amber-600 hover:from-safety-600 hover:to-amber-700 text-charcoal-950 font-black text-sm flex items-center justify-center gap-2 shadow-2xl shadow-safety-500/30 transition-all hover:scale-[1.02] disabled:opacity-50"
              >
                <ShieldCheck className="w-5 h-5" />
                <span>Pay 20% Deposit ({formatETB(breakdown.deposit20Amount)}) via Telebirr / Chapa</span>
              </button>

              <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500">
                <span className="flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Telebirr
                </span>
                <span>&bull;</span>
                <span className="flex items-center gap-1 text-blue-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Chapa
                </span>
                <span>&bull;</span>
                <span className="flex items-center gap-1 text-purple-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  CBE Birr
                </span>
              </div>

            </div>

          </div>

        </div>
      )}

      {/* Payment Gateway Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setActiveTab('ACTIVE_TRACKER');
        }}
        depositAmount={breakdown.deposit20Amount}
        totalAmount={breakdown.totalOrderAmount}
        orderNumber="BL-AA-2026-104"
      />

      {/* OTP Verification Modal */}
      <OtpVerificationModal
        isOpen={isOtpModalOpen}
        onClose={() => setIsOtpModalOpen(false)}
        order={activeOrder}
      />

    </div>
  );
}
