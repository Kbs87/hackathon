'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Store,
  Users,
  UserCircle2,
  BadgeCheck,
  Clock,
} from 'lucide-react';
import { notificationsFor, useBuildLinkStore } from '@/lib/store';
import { ROLE_LABEL } from '@/lib/auth';
import { useCartDrawer } from '@/components/cart-drawer';
import { Role } from '@/lib/types';

const ROLE_ICON: Record<Role, any> = { BUYER: Building2, SUPPLIER: Store, AGENT: Users, ADMIN: ShieldCheck };

const DEMO_ACCOUNT_IDS = [
  'user-buyer-1',
  'user-supplier-1',
  'user-supplier-2',
  'user-supplier-3',
  'user-agent-1',
  'user-agent-2',
  'user-admin-1',
  'user-supplier-4',
];

export function Navbar() {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const { ready, currentUser, users, cart, notifications, logout, loginAs, resetDemoData, dismissNotification } = useBuildLinkStore();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const cartDrawer = useCartDrawer();

  const role = currentUser?.role || null;
  const myNotifs = notificationsFor(notifications, role);

  const links: { href: string; label: string }[] = !currentUser
    ? [
        { href: '/', label: 'Shop' },
        { href: '/store', label: '3D Showroom' },
      ]
    : role === 'BUYER'
    ? [
        { href: '/', label: 'Shop' },
        { href: '/store', label: '3D Showroom' },
        { href: '/buyer', label: 'Dashboard' },
        { href: '/buyer/orders', label: 'My orders' },
      ]
    : role === 'SUPPLIER'
    ? currentUser.verificationStatus === 'VERIFIED'
      ? [{ href: '/supplier', label: 'Supplier dashboard' }]
      : [{ href: '/pending-verification', label: 'Verification status' }]
    : role === 'AGENT'
    ? currentUser.verificationStatus === 'VERIFIED'
      ? [{ href: '/agent', label: 'Agent dashboard' }]
      : [{ href: '/pending-verification', label: 'Verification status' }]
    : [{ href: '/admin', label: 'Admin console' }];

  const demoUsers = DEMO_ACCOUNT_IDS.map((id) => users.find((u) => u.id === id)).filter(Boolean) as typeof users;
  const RoleIcon = role ? ROLE_ICON[role] : UserCircle2;

  return (
    <header className="sticky top-0 z-50 bg-charcoal-900/95 backdrop-blur border-b border-slate-800 shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-safety-500 to-amber-600 flex items-center justify-center border border-amber-400/40">
            <Building2 className="w-6 h-6 text-charcoal-950" />
          </div>
          <div className="hidden sm:block">
            <div className="font-extrabold tracking-tight text-xl text-white">
              BUILD<span className="text-safety-500">LINK</span>
            </div>
            <p className="hidden xl:block text-[10px] text-slate-400">Verified materials &bull; Delivery &bull; Held payments</p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                pathname === l.href ? 'bg-safety-500 text-charcoal-950 font-bold' : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
              }`}
            >
              {l.label}
            </Link>
          ))}
          {!currentUser && ready && (
            <>
              <Link href="/login" className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${pathname === '/login' ? 'bg-safety-500 text-charcoal-950' : 'text-slate-300 hover:text-white'}`}>
                Login
              </Link>
              <Link href="/register" className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${pathname.startsWith('/register') ? 'bg-safety-500 text-charcoal-950' : 'text-slate-300 hover:text-white'}`}>
                Register
              </Link>
            </>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <div className="relative">
            <button
              onClick={() => {
                setShowDemo(!showDemo);
                setShowNotifs(false);
              }}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 whitespace-nowrap"
            >
              Demo accounts <ChevronDown className="w-3 h-3" />
            </button>
            {showDemo && (
              <div className="absolute right-0 mt-2 w-72 bg-charcoal-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50">
                <div className="px-2 py-1.5 text-[11px] text-slate-400">One-click login for the pitch (password demo1234)</div>
                {demoUsers.map((u) => {
                  const Icon = ROLE_ICON[u.role];
                  return (
                    <button
                      key={u.id}
                      onClick={() => {
                        setShowDemo(false);
                        router.push(loginAs(u.id));
                      }}
                      className={`w-full text-left p-2 rounded-xl flex items-center gap-2.5 hover:bg-slate-800 ${currentUser?.id === u.id ? 'bg-slate-800' : ''}`}
                    >
                      <div className="p-1.5 rounded-lg bg-slate-800 text-safety-400">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{u.companyName ? `${u.companyName} (${u.name})` : u.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {ROLE_LABEL[u.role]} &bull; {u.verificationStatus === 'PENDING_VERIFICATION' ? 'pending verification' : u.phone}
                        </div>
                      </div>
                    </button>
                  );
                })}
                <button
                  onClick={async () => {
                    setShowDemo(false);
                    await resetDemoData();
                  }}
                  className="w-full mt-1 p-2 rounded-xl text-[11px] text-slate-400 hover:text-safety-400 hover:bg-slate-800 flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3 h-3" /> Reset demo data
                </button>
              </div>
            )}
          </div>

          {ready && (!currentUser || role === 'BUYER') && (
            <button
              onClick={() => cartDrawer.open()}
              className="relative p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 hover:text-safety-400"
              title="Cart"
              aria-label="Open cart"
            >
              <ShoppingCart className="w-4 h-4" />
              {cart.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-safety-500 text-charcoal-950 font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-charcoal-900">
                  {cart.length}
                </span>
              )}
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => {
                setShowNotifs(!showNotifs);
                setShowDemo(false);
              }}
              className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white relative"
              title="Notifications and SMS"
            >
              <Bell className="w-4 h-4" />
              {myNotifs.length > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-safety-500 rounded-full" />}
            </button>
            {showNotifs && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-charcoal-900 border border-slate-700 rounded-2xl shadow-2xl p-3 z-50 max-h-[440px] overflow-y-auto">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2 text-xs font-bold text-slate-200">
                  <span>SMS and notifications {role ? `for ${ROLE_LABEL[role]}` : ''}</span>
                  <span className="text-[10px] text-slate-500">{myNotifs.length}</span>
                </div>
                {myNotifs.length === 0 ? (
                  <div className="text-center py-6 text-slate-500 text-xs">No notifications</div>
                ) : (
                  <div className="space-y-2">
                    {myNotifs.map((n) => (
                      <div key={n.id} className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/70 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`font-bold text-[11px] ${n.type === 'SMS_OTP' ? 'text-amber-400' : n.type === 'PAYOUT' ? 'text-escrow-400' : 'text-safety-400'}`}>{n.title}</span>
                          <button onClick={() => dismissNotification(n.id)} className="text-[10px] text-slate-500 hover:text-slate-300">
                            {n.timestamp} &times;
                          </button>
                        </div>
                        <p className="text-slate-300 text-[11px] leading-relaxed mt-1">{n.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {currentUser && (
            <div className="flex items-center gap-2 pl-1">
              <div className="hidden lg:flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-700 bg-slate-800/60">
                <RoleIcon className="w-4 h-4 text-safety-400" />
                <div className="leading-tight">
                  <div className="text-[11px] font-bold text-white max-w-[140px] truncate">{currentUser.companyName || currentUser.name}</div>
                  <div className="text-[10px] text-slate-400 flex items-center gap-1">
                    {ROLE_LABEL[currentUser.role]}
                    {currentUser.verificationStatus === 'VERIFIED' && <BadgeCheck className="w-3 h-3 text-escrow-400" />}
                    {currentUser.verificationStatus === 'PENDING_VERIFICATION' && <Clock className="w-3 h-3 text-amber-400" />}
                  </div>
                </div>
              </div>
              <button
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
                className="p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-red-400"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      {links.length > 0 && (
        <div className="md:hidden flex gap-1 px-4 pb-2 overflow-x-auto">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`px-3 py-1 rounded-lg text-xs whitespace-nowrap ${pathname === l.href ? 'bg-safety-500 text-charcoal-950 font-bold' : 'bg-slate-800 text-slate-300'}`}>
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
