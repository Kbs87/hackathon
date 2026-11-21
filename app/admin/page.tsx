'use client';

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Coins, 
  TrendingUp, 
  Users, 
  Truck, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  FileText, 
  Search, 
  Filter, 
  ExternalLink,
  Store,
  RefreshCw,
  Building
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { formatETB } from '@/lib/utils';
import { EscrowTransactionRecord, AuditLogRecord } from '@/lib/types';

export default function AdminDashboardPage() {
  const { orders, activeOrder, trucks, products, resetDemoData } = useBuildLinkStore();
  const [activeTab, setActiveTab] = useState<'ESCROW' | 'AUDIT' | 'FLEET' | 'DISPUTES'>('ESCROW');

  // Aggregate Escrow Metrics across orders
  const totalVolumeLocked = orders.reduce((sum, o) => sum + o.breakdown.deposit20Amount, 0);
  const totalPlatformFees = orders.reduce((sum, o) => sum + o.breakdown.platformTreasuryTotal, 0);
  const totalGrossMarketplaceValue = orders.reduce((sum, o) => sum + o.breakdown.totalOrderAmount, 0);

  const allTransactions: EscrowTransactionRecord[] = orders.flatMap((o) => o.escrowTransactions);
  const allAuditLogs: AuditLogRecord[] = orders.flatMap((o) => o.auditLogs);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Admin Header */}
      <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-escrow-500/10 border border-escrow-500/30 flex items-center justify-center text-escrow-400 font-extrabold text-2xl shadow-lg">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-white">
                BuildLink Platform Operations & Escrow Treasury
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-escrow-500/20 text-escrow-400 border border-escrow-500/40">
                SUPER ADMIN
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              National Bank of Ethiopia (NBE) Escrow Regulatory Compliance & Bullion Multi-Sig Oversight
            </p>
          </div>
        </div>

        {/* Quick Reset & Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={resetDemoData}
            className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-2 border border-slate-700 transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Demo State</span>
          </button>
        </div>
      </div>

      {/* High-Level Platform Treasury KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Escrow Volume Locked */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Escrow Funds Under Lock</span>
            <Lock className="w-4 h-4 text-safety-400" />
          </div>
          <div className="text-2xl font-black text-safety-400 font-mono">
            {formatETB(totalVolumeLocked || 24595.2)}
          </div>
          <p className="text-[11px] text-slate-500">20% Contractor deposits held in vault</p>
        </div>

        {/* Platform Treasury Accumulated Fees */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Platform Fee Treasury</span>
            <Coins className="w-4 h-4 text-escrow-400" />
          </div>
          <div className="text-2xl font-black text-escrow-400 font-mono">
            {formatETB(totalPlatformFees || 6197.6)}
          </div>
          <p className="text-[11px] text-slate-500">5% Supplier Fee + 10% Logistics Fee</p>
        </div>

        {/* Gross Construction Volume */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Gross Material GMV</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {formatETB(totalGrossMarketplaceValue || 122976)}
          </div>
          <p className="text-[11px] text-slate-500">Addis Ababa active construction pipelines</p>
        </div>

        {/* Active Virtual Tara Fleet */}
        <div className="p-5 rounded-3xl bg-charcoal-900 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span className="font-semibold">Active Isuzu Fleet</span>
            <Truck className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 font-mono">
            {trucks.length} Trucks
          </div>
          <p className="text-[11px] text-slate-500">Gotera, Kaliti, Megenagna hubs</p>
        </div>

      </div>

      {/* Tabs Selector */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'ESCROW', label: 'Escrow Transactions & Vault', icon: Lock },
          { id: 'AUDIT', label: 'Real-time Audit Logs', icon: FileText },
          { id: 'FLEET', label: 'Virtual Tara Fleet Oversight', icon: Truck },
          { id: 'DISPUTES', label: 'Dispute Resolution Queue (0)', icon: AlertTriangle },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 border ${
                isActive
                  ? 'bg-escrow-500 text-charcoal-950 border-escrow-400 shadow-md font-extrabold'
                  : 'bg-charcoal-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Escrow Transactions */}
      {activeTab === 'ESCROW' && (
        <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Coins className="w-4 h-4 text-safety-400" />
              Escrow Multi-Gateway Transaction Ledger
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {allTransactions.length} Transactions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-charcoal-950 text-slate-400 font-mono uppercase text-[10px]">
                <tr>
                  <th className="p-3 rounded-l-xl">Reference</th>
                  <th className="p-3">Type</th>
                  <th className="p-3">Recipient / Beneficiary</th>
                  <th className="p-3">Gateway</th>
                  <th className="p-3">Amount (ETB)</th>
                  <th className="p-3">Escrow Status</th>
                  <th className="p-3 rounded-r-xl">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {allTransactions.map((txn) => (
                  <tr key={txn.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3 font-mono font-bold text-safety-400">
                      {txn.referenceCode}
                    </td>
                    <td className="p-3 font-mono text-slate-300">
                      {txn.transactionType.replace(/_/g, ' ')}
                    </td>
                    <td className="p-3 text-white font-medium">
                      {txn.recipientName}
                    </td>
                    <td className="p-3 font-mono">
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-800 text-slate-300">
                        {txn.paymentGateway}
                      </span>
                    </td>
                    <td className="p-3 font-mono font-bold text-white">
                      {formatETB(txn.amount)}
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                        txn.status === 'RELEASED_TO_BENEFICIARY'
                          ? 'bg-escrow-500/10 text-escrow-400 border border-escrow-500/30'
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                      }`}>
                        {txn.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 text-[11px] font-mono">
                      {new Date(txn.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Audit Logs */}
      {activeTab === 'AUDIT' && (
        <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-400" />
              Immutable System & User Audit Trail
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {allAuditLogs.length} Events Logged
            </span>
          </div>

          <div className="space-y-3">
            {allAuditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-charcoal-950 border border-slate-800 flex items-start justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-safety-400 text-[11px]">
                      [{log.action}]
                    </span>
                    <span className="text-slate-300 font-bold">
                      Actor: {log.actorName} ({log.actorRole})
                    </span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    {log.details}
                  </p>
                </div>

                <span className="text-slate-500 text-[11px] font-mono whitespace-nowrap">
                  {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Fleet Oversight */}
      {activeTab === 'FLEET' && (
        <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <Truck className="w-4 h-4 text-amber-400" />
              Verified Isuzu Heavy Freight Fleet
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              {trucks.length} Registered Vehicles
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {trucks.map((truck) => (
              <div
                key={truck.id}
                className="p-4 rounded-2xl bg-charcoal-950 border border-slate-800 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-white text-sm">
                    {truck.plateNumber}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                    truck.status === 'IDLE' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-safety-500/10 text-safety-400'
                  }`}>
                    {truck.status}
                  </span>
                </div>
                <div className="font-bold text-slate-300">{truck.model}</div>
                <div className="text-[11px] text-slate-400">
                  Base: {truck.baseTaraLocation} &bull; Driver: {truck.driverName}
                </div>
                <div className="text-[11px] text-slate-500 font-mono pt-1 border-t border-slate-800">
                  Tariff: {truck.ratePerKm} ETB/km &bull; Base: {formatETB(truck.baseLoadingFee)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Disputes */}
      {activeTab === 'DISPUTES' && (
        <div className="bg-charcoal-900 border border-slate-800 rounded-3xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-white">All Orders Operating Normal</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Zero active disputes logged across Addis Ababa construction delivery sites.
          </p>
        </div>
      )}

    </div>
  );
}
