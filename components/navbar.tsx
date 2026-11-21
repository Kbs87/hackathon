'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Building2, 
  Truck, 
  ShieldCheck, 
  Store, 
  ShoppingCart, 
  Bell, 
  RotateCcw, 
  Sparkles, 
  MapPin, 
  CheckCircle2, 
  Coins,
  ChevronDown,
  PhoneCall,
  Lock
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { Role } from '@/lib/types';
import { formatETB } from '@/lib/utils';

export function Navbar() {
  const pathname = usePathname();
  const { 
    currentRole, 
    setRole, 
    currentUser, 
    cart, 
    activeOrder, 
    notifications, 
    resetDemoData 
  } = useBuildLinkStore();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  const cartTotalCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const roles: { role: Role; label: string; icon: any; color: string; desc: string }[] = [
    { 
      role: 'BUYER', 
      label: 'Contractor / Buyer', 
      icon: Building2, 
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
      desc: 'Source materials, book Isuzu freight & offloaders, OTP confirmation'
    },
    { 
      role: 'SUPPLIER', 
      label: 'Material Supplier', 
      icon: Store, 
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
      desc: 'Manage cement/steel catalog, accept orders, escrow payout ledger'
    },
    { 
      role: 'DRIVER', 
      label: 'Isuzu Truck Driver', 
      icon: Truck, 
      color: 'text-safety-400 bg-safety-500/10 border-safety-500/30',
      desc: 'Virtual Tara dispatch, 50% fuel advance wallet, live GPS status'
    },
    { 
      role: 'ADMIN', 
      label: 'Platform Admin', 
      icon: ShieldCheck, 
      color: 'text-escrow-400 bg-escrow-500/10 border-escrow-500/30',
      desc: 'Escrow oversight, dispute resolution, platform fees & audit log'
    }
  ];

  const currentRoleConfig = roles.find((r) => r.role === currentRole)!;

  return (
    <header className="sticky top-0 z-50 bg-charcoal-900/95 backdrop-blur border-b border-slate-800 text-slate-100 shadow-xl">
      {/* Top Ticker Bar: Addis Ababa Construction Ecosystem Status */}
      <div className="bg-charcoal-950 border-b border-slate-800/80 px-4 py-1.5 text-xs text-slate-400 flex items-center justify-between overflow-x-auto whitespace-nowrap">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 text-safety-400 font-semibold">
            <span className="w-2 h-2 rounded-full bg-safety-500 animate-pulse"></span>
            ADDIS ABABA FREIGHT RADAR: ACTIVE
          </span>
          <span className="text-slate-500">|</span>
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-slate-400" />
            Active Hubs: Gotera Tara, Kaliti Port, Megenagna Station
          </span>
          <span className="text-slate-500">|</span>
          <span className="flex items-center gap-1 text-escrow-400 font-mono">
            <Lock className="w-3 h-3 text-escrow-400" />
            Escrow Protected: Telebirr • Chapa • CBE Birr
          </span>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={resetDemoData} 
            className="flex items-center gap-1 text-slate-400 hover:text-safety-400 transition-colors text-[11px]"
            title="Reset to clean demo state"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-safety-500 to-amber-600 flex items-center justify-center shadow-lg shadow-safety-500/20 group-hover:scale-105 transition-transform border border-amber-400/40">
              <Building2 className="w-6 h-6 text-charcoal-950 font-black" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-xl text-white">
                  BUILD<span className="text-safety-500">LINK</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-safety-500/20 text-safety-400 border border-safety-500/30 px-1.5 py-0.5 rounded">
                  ET
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">B2B Materials • Virtual Tara • Escrow</p>
            </div>
          </Link>

          {/* Navigation Links based on Role */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
            <Link 
              href="/buyer"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                pathname === '/buyer' || (currentRole === 'BUYER' && pathname === '/') 
                  ? 'bg-safety-500 text-charcoal-950 shadow-md font-bold' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              onClick={() => setRole('BUYER')}
            >
              <Building2 className="w-3.5 h-3.5" />
              Contractor Sourcing
            </Link>

            <Link 
              href="/supplier"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                pathname === '/supplier' 
                  ? 'bg-blue-500 text-white shadow-md font-bold' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              onClick={() => setRole('SUPPLIER')}
            >
              <Store className="w-3.5 h-3.5" />
              Supplier Catalog
            </Link>

            <Link 
              href="/driver"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                pathname === '/driver' 
                  ? 'bg-safety-500 text-charcoal-950 shadow-md font-bold' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              onClick={() => setRole('DRIVER')}
            >
              <Truck className="w-3.5 h-3.5" />
              Isuzu Virtual Tara
            </Link>

            <Link 
              href="/admin"
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                pathname === '/admin' 
                  ? 'bg-escrow-500 text-charcoal-950 shadow-md font-bold' 
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
              onClick={() => setRole('ADMIN')}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Escrow Oversight
            </Link>
          </nav>

          {/* User Role Switcher & Actions */}
          <div className="flex items-center gap-3">
            
            {/* Quick Interactive Role Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowRoleDropdown(!showRoleDropdown)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-sm transition-all ${currentRoleConfig.color}`}
              >
                <currentRoleConfig.icon className="w-4 h-4" />
                <div className="text-left hidden sm:block">
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Simulating Role</div>
                  <div className="font-bold">{currentRoleConfig.label}</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 opacity-70 ml-1" />
              </button>

              {showRoleDropdown && (
                <div className="absolute right-0 mt-2 w-72 bg-charcoal-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-2 border-b border-slate-800 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Switch Role Perspective
                    </span>
                    <p className="text-[11px] text-slate-500">Test multi-sided workflow in real time</p>
                  </div>
                  {roles.map((r) => {
                    const Icon = r.icon;
                    return (
                      <button
                        key={r.role}
                        onClick={() => {
                          setRole(r.role);
                          setShowRoleDropdown(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-3 my-0.5 ${
                          currentRole === r.role 
                            ? 'bg-slate-800 text-white border border-slate-700 font-bold' 
                            : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${r.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold">{r.label}</div>
                          <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{r.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Cart Button (For Buyer) */}
            {currentRole === 'BUYER' && (
              <Link
                href="/buyer/checkout"
                className="relative p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:text-safety-400 hover:border-safety-500/50 transition-all flex items-center gap-1.5"
                title="View Construction Cart & Unified Checkout"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="text-xs font-bold hidden sm:inline">Checkout</span>
                {cartTotalCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-safety-500 text-charcoal-950 font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-charcoal-900 shadow-md">
                    {cart.length}
                  </span>
                )}
              </Link>
            )}

            {/* Notification Bell with Simulation Feed */}
            <div className="relative">
              <button
                onClick={() => setShowNotifs(!showNotifs)}
                className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white hover:border-slate-600 transition-all relative"
                title="Simulated SMS & Escrow Gateway Alerts"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-safety-500 rounded-full animate-ping-slow"></span>
                )}
              </button>

              {showNotifs && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-charcoal-900 border border-slate-700 rounded-2xl shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 max-h-[420px] overflow-y-auto">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-safety-400" />
                      Live SMS & Telebirr/Escrow Feed
                    </span>
                    <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
                      {notifications.length} alerts
                    </span>
                  </div>

                  <div className="space-y-2">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-slate-500 text-xs">No new notifications</div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-safety-400 flex items-center gap-1 text-[11px]">
                              {n.type === 'SMS_OTP' && <PhoneCall className="w-3 h-3 text-amber-400" />}
                              {n.type === 'TELEBIRR' && <Coins className="w-3 h-3 text-emerald-400" />}
                              {n.type === 'DISPATCH' && <Truck className="w-3 h-3 text-blue-400" />}
                              {n.title}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">{n.timestamp}</span>
                          </div>
                          <p className="text-slate-300 text-[11px] leading-relaxed">{n.body}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

          </div>

        </div>
      </div>
    </header>
  );
}
