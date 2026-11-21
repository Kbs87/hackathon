'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Lock, LogIn, Minus, Plus, ShoppingCart, Trash2, UserPlus, X } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { getMaterial } from '@/lib/mock-data';
import { bestPrice } from '@/lib/quotes';
import { stepFor } from '@/lib/market';
import { formatETB } from '@/lib/utils';

interface CartDrawerApi {
  open: (opts?: { checkout?: boolean }) => void;
  close: () => void;
}

const CartDrawerContext = createContext<CartDrawerApi>({ open: () => {}, close: () => {} });

export function useCartDrawer() {
  return useContext(CartDrawerContext);
}

const CHECKOUT = '/buyer/checkout';

export function CartDrawerProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false);
  const [askAuth, setAskAuth] = useState(false);
  const api = useMemo<CartDrawerApi>(
    () => ({
      open: (opts) => {
        setAskAuth(!!opts?.checkout);
        setOpen(true);
      },
      close: () => setOpen(false),
    }),
    []
  );
  return (
    <CartDrawerContext.Provider value={api}>
      {children}
      {isOpen && <CartDrawer askAuth={askAuth} onAskAuth={() => setAskAuth(true)} onClose={() => setOpen(false)} />}
    </CartDrawerContext.Provider>
  );
}

function CartDrawer({ askAuth, onAskAuth, onClose }: { askAuth: boolean; onAskAuth: () => void; onClose: () => void }) {
  const { cart, users, listings, currentUser, setCartQty, removeFromCart } = useBuildLinkStore();
  const isBuyer = currentUser?.role === 'BUYER';
  const isOtherRole = !!currentUser && !isBuyer;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const lines = cart.map((c) => {
    const m = getMaterial(c.materialKey);
    const offer = bestPrice(c.materialKey, users, listings);
    return { c, m, unitPrice: offer?.price || 0 };
  });
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.c.quantity, 0);
  const next = encodeURIComponent(CHECKOUT);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Your cart">
      <button aria-label="Close cart" className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex h-full w-full max-w-md animate-[fadeUp_.25s_ease] flex-col border-l border-slate-800 bg-charcoal-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 p-5">
          <div className="flex items-center gap-2 text-lg font-black text-white">
            <ShoppingCart className="h-5 w-5 text-safety-400" /> Your cart
            <span className="text-xs font-bold text-slate-500">({cart.length})</span>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {!lines.length && (
            <div className="py-16 text-center">
              <div className="font-bold text-white">Your cart is empty</div>
              <p className="mt-1 text-xs text-slate-400">Add materials from the product list.</p>
            </div>
          )}
          {lines.map(({ c, m, unitPrice }) => {
            const step = stepFor(c.materialKey);
            return (
              <div key={c.materialKey} className="rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-white">{m.name}</div>
                    <div className="text-[11px] text-slate-500">
                      from {formatETB(unitPrice)} / {m.unit}
                    </div>
                  </div>
                  <button onClick={() => removeFromCart(c.materialKey)} aria-label={`Remove ${m.name}`} className="p-1 text-slate-500 hover:text-red-400">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <div className="flex items-center rounded-xl border border-slate-700">
                    <button onClick={() => setCartQty(c.materialKey, c.quantity - step)} aria-label="Less" className="p-1.5 text-slate-300 hover:text-white">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-16 text-center font-mono text-xs font-bold text-white">{c.quantity.toLocaleString()}</span>
                    <button onClick={() => setCartQty(c.materialKey, c.quantity + step)} aria-label="More" className="p-1.5 text-slate-300 hover:text-white">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-black text-white">{formatETB(unitPrice * c.quantity)}</div>
                </div>
              </div>
            );
          })}
        </div>

        {lines.length > 0 && (
          <div className="space-y-3 border-t border-slate-800 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Materials (lowest verified prices)</span>
              <span className="font-black text-white">{formatETB(subtotal)}</span>
            </div>
            <p className="text-[11px] text-slate-500">Delivery is priced at checkout from the supplier&apos;s yard to your site by the shortest route.</p>

            {isBuyer && (
              <Link
                href={CHECKOUT}
                onClick={onClose}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-safety-500 py-3.5 text-sm font-black text-charcoal-950 hover:bg-safety-400"
              >
                Proceed to checkout <ArrowRight className="h-4 w-4" />
              </Link>
            )}

            {isOtherRole && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                You are logged in as a {currentUser!.role.toLowerCase()}. Log out and sign in with a buyer account to purchase.
              </div>
            )}

            {!currentUser &&
              (askAuth ? (
                <div className="space-y-3 rounded-2xl border border-safety-500/40 bg-safety-500/10 p-4">
                  <div className="flex items-center gap-2 text-sm font-black text-white">
                    <Lock className="h-4 w-4 text-safety-400" /> Sign in to complete your purchase
                  </div>
                  <p className="text-xs text-slate-300">Your cart is saved. Log in, or create a free buyer account in under a minute, and we&apos;ll bring you straight back to checkout.</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      href={`/login?next=${next}`}
                      onClick={onClose}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-safety-500 py-3 text-sm font-black text-charcoal-950 hover:bg-safety-400"
                    >
                      <LogIn className="h-4 w-4" /> Log in
                    </Link>
                    <Link
                      href={`/register?next=${next}`}
                      onClick={onClose}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 py-3 text-sm font-bold text-white hover:bg-slate-700"
                    >
                      <UserPlus className="h-4 w-4" /> Register
                    </Link>
                  </div>
                </div>
              ) : (
                <button
                  onClick={onAskAuth}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-safety-500 py-3.5 text-sm font-black text-charcoal-950 hover:bg-safety-400"
                >
                  Purchase <ArrowRight className="h-4 w-4" />
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
