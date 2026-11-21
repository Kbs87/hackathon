'use client';

import React, { useState } from 'react';
import { 
  Truck, 
  Fuel, 
  Navigation, 
  CheckCircle2, 
  MapPin, 
  Coins, 
  ShieldCheck, 
  Radio, 
  KeyRound, 
  Gauge, 
  Clock, 
  PhoneCall,
  Lock,
  ArrowRight
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { formatETB } from '@/lib/utils';
import { AddisMapTracker } from '@/components/addis-map-tracker';

export default function DriverDashboardPage() {
  const { 
    currentUser, 
    activeOrder, 
    trucks, 
    dispatchActiveOrder, 
    markTruckArrived, 
    updateTruckStatus 
  } = useBuildLinkStore();

  const [fuelAdvanceClaimed, setFuelAdvanceClaimed] = useState(true);

  // Driver's assigned truck (e.g. Isuzu FSR 7T)
  const myTruck = trucks.find((t) => t.driverId === currentUser.id) || trucks[0];

  const totalFuelAdvances = activeOrder.breakdown.driverFuelAdvance50Amount;
  const totalSettledEarnings = activeOrder.breakdown.driverTotalEarnings;
  const finalBalancePending = activeOrder.breakdown.driverFinalPayoutAmount;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Driver Profile & Vehicle Header */}
      <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-safety-500/10 border border-safety-500/30 flex items-center justify-center text-safety-400 font-extrabold text-2xl shadow-lg">
            <Truck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">
                {currentUser.name}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-safety-500/20 text-safety-400 border border-safety-500/40">
                ISUZU OWNER-OPERATOR
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Truck Plate: <span className="font-mono text-safety-400 font-bold">{myTruck.plateNumber}</span> &bull; Model: {myTruck.model} &bull; Base: {myTruck.baseTaraLocation}
            </p>
          </div>
        </div>

        {/* Status Toggle */}
        <div className="flex items-center gap-2 bg-charcoal-950 p-1.5 rounded-2xl border border-slate-800 text-xs">
          <span className="text-slate-400 text-[11px] px-2 font-mono">Tara Status:</span>
          {(['IDLE', 'ASSIGNED', 'IN_TRANSIT'] as const).map((st) => (
            <button
              key={st}
              onClick={() => updateTruckStatus(myTruck.id, st)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                myTruck.status === st
                  ? 'bg-safety-500 text-charcoal-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Driver Financial & Fuel Advance Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 50% Fuel Advance Disbursed Card */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-safety-500/30 space-y-2 relative overflow-hidden">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold text-safety-400 flex items-center gap-1.5">
              <Fuel className="w-4 h-4" />
              50% Fuel Advance (Pre-Paid)
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-safety-500/20 text-safety-300">
              DISBURSED
            </span>
          </div>
          <div className="text-2xl font-black text-safety-400 font-mono">
            {formatETB(totalFuelAdvances)}
          </div>
          <p className="text-[11px] text-slate-400">
            Transferred immediately to Telebirr wallet upon buyer order lock.
          </p>
        </div>

        {/* Final Remaining Balance Card */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Remaining 40% Freight Balance</span>
            <Lock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {formatETB(finalBalancePending)}
          </div>
          <p className="text-[11px] text-slate-500">Unlocks when Site Manager inputs 4-digit OTP</p>
        </div>

        {/* Total Net Trip Earnings */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Net Job Earnings (90%)</span>
            <Coins className="w-4 h-4 text-escrow-400" />
          </div>
          <div className="text-2xl font-black text-escrow-400 font-mono">
            {formatETB(totalSettledEarnings)}
          </div>
          <p className="text-[11px] text-slate-500">Freight tariff minus 10% BuildLink commission</p>
        </div>

        {/* Driver Rating & Verification */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Verified Driver Score</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            ★ {myTruck.driverRating} / 5.0
          </div>
          <p className="text-[11px] text-slate-500">240+ completed trips in Addis Ababa</p>
        </div>

      </div>

      {/* Active Dispatch Radar & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left: Active Trip Telemetry & Quick Action Controls */}
        <div className="lg:col-span-6 space-y-6">
          
          <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Radio className="w-4 h-4 text-safety-400 animate-pulse" />
                <span>Active Virtual Tara Dispatch: #{activeOrder.orderNumber}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-800 text-safety-400">
                {activeOrder.status}
              </span>
            </div>

            {/* Trip Details */}
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-charcoal-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Cargo Payload:</span>
                  <span className="font-bold text-white">
                    {activeOrder.items[0]?.quantity} {activeOrder.items[0]?.product.unitOfMeasure} ({activeOrder.items[0]?.product.name})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Pick-up Origin:</span>
                  <span className="font-bold text-slate-300">Gotera Central Cement Depot</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Delivery Destination:</span>
                  <span className="font-bold text-safety-400">{activeOrder.deliverySiteAddress}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Site Contact:</span>
                  <span className="font-mono text-slate-300">{activeOrder.buyer.name} ({activeOrder.buyer.phone})</span>
                </div>
              </div>

              {/* Action Buttons for Driver State Machine Progression */}
              <div className="space-y-2 pt-2">
                {activeOrder.currentStep === 2 && (
                  <button
                    onClick={dispatchActiveOrder}
                    className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-safety-500 to-amber-600 hover:from-safety-600 hover:to-amber-700 text-charcoal-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-safety-500/20 transition-all hover:scale-[1.02]"
                  >
                    <Truck className="w-5 h-5" />
                    <span>Confirm Loading & Start Transit (Live GPS)</span>
                  </button>
                )}

                {activeOrder.currentStep === 3 && (
                  <button
                    onClick={markTruckArrived}
                    className="w-full py-3.5 px-6 rounded-2xl bg-amber-500 hover:bg-amber-600 text-charcoal-950 font-black text-sm flex items-center justify-center gap-2 shadow-xl shadow-amber-500/20 transition-all hover:scale-[1.02] animate-pulse"
                  >
                    <KeyRound className="w-5 h-5" />
                    <span>Confirm Arrival at Site Gate & Request OTP</span>
                  </button>
                )}

                {activeOrder.currentStep === 4 && (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 space-y-2 text-center">
                    <div className="font-bold text-sm flex items-center justify-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-amber-400" />
                      Awaiting 4-Digit OTP from Site Manager
                    </div>
                    <p className="text-[11px] text-amber-200/80">
                      Ask {activeOrder.buyer.name} ({activeOrder.buyer.phone}) to enter the OTP in the BuildLink App to release the remaining {formatETB(finalBalancePending)} to your wallet.
                    </p>
                  </div>
                )}

                {activeOrder.currentStep === 5 && (
                  <div className="p-4 rounded-2xl bg-escrow-500/10 border border-escrow-500/30 text-escrow-400 space-y-1 text-center">
                    <div className="font-bold text-sm flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Trip Completed & Paid in Full!
                    </div>
                    <p className="text-[11px] text-slate-300">
                      All funds settled to your account. Your truck is now available for new Virtual Tara jobs.
                    </p>
                  </div>
                )}
              </div>

            </div>
          </div>

        </div>

        {/* Right: Live Map Radar */}
        <div className="lg:col-span-6 space-y-6">
          <AddisMapTracker order={activeOrder} />
        </div>

      </div>

    </div>
  );
}
