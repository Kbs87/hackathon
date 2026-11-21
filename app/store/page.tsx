'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Gem,
  KeyRound,
  Loader2,
  Lock,
  Minus,
  Mountain,
  Move3d,
  Package,
  Pause,
  Play,
  Plus,
  Route,
  ScanEye,
  ShoppingCart,
  Sparkles,
  Truck,
  Home,
  TreePine,
  Layers,
  Droplets,
  Zap,
  PaintBucket,
  Grid3x3,
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { getMaterial } from '@/lib/mock-data';
import { COLLECTIONS, ModelKind, cartQty, hotspotsOf, kindOf, offerFor, savingsPct } from '@/lib/storefront';
import { formatETB } from '@/lib/utils';

const ShowcaseScene = dynamic(() => import('@/components/store/showcase-scene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-400">
      <Loader2 className="h-5 w-5 animate-spin text-safety-500" /> Loading 3D showroom...
    </div>
  ),
});

const KIND_ICON: Record<ModelKind, React.ComponentType<{ className?: string }>> = {
  CEMENT_BAG: Package,
  SAND_PILE: Mountain,
  AGGREGATE_PILE: Gem,
  REBAR_BUNDLE: Columns3,
  BLOCK_STACK: Boxes,
  ROOF_SHEETS: Home,
  TIMBER_PLANKS: TreePine,
  PLYWOOD_STACK: Layers,
  POLE_BUNDLE: TreePine,
  PIPE_BUNDLE: Droplets,
  CABLE_COIL: Zap,
  PAINT_BUCKET: PaintBucket,
  TILE_STACK: Grid3x3,
};

const TRUST = [
  { icon: Lock, title: 'Payment held', desc: 'Chapa money waits with BuildLink until delivery.' },
  { icon: BadgeCheck, title: 'Verified sellers', desc: 'TIN, trade license and Fayda ID checked.' },
  { icon: Route, title: 'Shortest route', desc: 'Delivery fee priced on real road distance.' },
  { icon: KeyRound, title: 'Release by OTP', desc: 'You inspect at the gate, then enter the code.' },
];

export default function StorePage() {
  const { listings, users, cart, currentUser, addToCart } = useBuildLinkStore();
  const [collectionIdx, setCollectionIdx] = useState(0);
  const collection = COLLECTIONS[collectionIdx];
  const [variantKey, setVariantKey] = useState(collection.materialKeys[0]);
  const [qty, setQty] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const material = getMaterial(variantKey);
  const offer = useMemo(() => offerFor(variantKey, listings, users), [variantKey, listings, users]);
  const savings = savingsPct(material, offer);
  const inCart = cartQty(cart, variantKey);
  const cartLines = cart.length;

  const canBuy = !currentUser || currentUser.role === 'BUYER';
  const minQty = offer?.minOrderQty || collection.step;

  useEffect(() => {
    setQty(Math.max(minQty, collection.step));
  }, [variantKey, minQty, collection.step]);

  const selectCollection = useCallback((idx: number) => {
    const next = (idx + COLLECTIONS.length) % COLLECTIONS.length;
    setCollectionIdx(next);
    setVariantKey(COLLECTIONS[next].materialKeys[0]);
  }, []);

  useEffect(() => {
    const item = new URLSearchParams(window.location.search).get('item');
    const idx = COLLECTIONS.findIndex((c) => item && c.materialKeys.includes(item));
    if (idx >= 0) {
      setCollectionIdx(idx);
      setVariantKey(item!);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') selectCollection(collectionIdx + 1);
      if (e.key === 'ArrowLeft') selectCollection(collectionIdx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [collectionIdx, selectCollection]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const total = offer ? qty * offer.bestPrice : 0;
  const delalaTotal = qty * material.delalaAvgPrice;

  const handleAdd = () => {
    if (!offer || !canBuy) return;
    addToCart(variantKey, qty);
    setToast(`${qty.toLocaleString()} ${material.unit} of ${material.name} added`);
  };

  const snapshot = () => {
    const canvas = document.querySelector<HTMLCanvasElement>('#showcase-stage canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.download = `buildlink-${material.key.toLowerCase()}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  };

  const checkoutHref = currentUser?.role === 'BUYER' ? '/buyer/checkout' : '/login?next=%2Fbuyer%2Fcheckout';

  return (
    <div className="pb-28 lg:pb-16">
      {/* -------------------------------- Showroom ------------------------------- */}
      <section className="relative overflow-hidden border-b border-slate-800">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(249,115,22,0.16),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(16,185,129,0.08),transparent_50%)]" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 lg:grid-cols-12 lg:py-12">
          {/* Product panel */}
          <div className="order-2 flex min-w-0 flex-col lg:order-1 lg:col-span-5">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-safety-400">
              <Sparkles className="h-3.5 w-3.5" /> 3D Showroom
              <span className="text-slate-600">/</span>
              <span className="text-slate-400">{collection.title}</span>
            </div>

            <h1 key={variantKey} className="mt-3 animate-[fadeUp_.5s_ease] text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-5xl">
              {material.name}
            </h1>
            <div className="mt-1 text-sm text-slate-500">{material.amharicName}</div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">{collection.tagline}</p>
            <div className="mt-2 text-xs text-slate-500">{material.spec}</div>

            {collection.materialKeys.length > 1 && (
              <div className="mt-6">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Choose variant</div>
                <div className="flex flex-wrap gap-2">
                  {collection.materialKeys.map((k) => (
                    <button
                      key={k}
                      onClick={() => setVariantKey(k)}
                      className={`rounded-xl border px-4 py-2 text-sm font-bold transition-all ${
                        k === variantKey
                          ? 'border-safety-500 bg-safety-500/15 text-white shadow-[0_0_0_3px_rgba(249,115,22,0.15)]'
                          : 'border-slate-700 bg-charcoal-900 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {collection.variantLabel[k]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 rounded-3xl border border-slate-800 bg-charcoal-900/80 p-5 backdrop-blur">
              {offer ? (
                <>
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                    <div className="text-3xl font-black text-white">{formatETB(offer.bestPrice)}</div>
                    <div className="pb-1 text-xs text-slate-400">per {material.unit}</div>
                    {savings > 0 && (
                      <span className="mb-1 rounded-full border border-escrow-500/40 bg-escrow-500/15 px-2.5 py-0.5 text-[11px] font-black text-escrow-300">
                        Save {savings}%
                      </span>
                    )}
                  </div>
                  {savings > 0 && (
                    <div className="mt-1 text-xs text-slate-500">
                      Broker (delala) average <span className="line-through">{formatETB(material.delalaAvgPrice)}</span>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <BadgeCheck className="h-3.5 w-3.5 text-escrow-400" /> {offer.supplierCount} verified supplier{offer.supplierCount > 1 ? 's' : ''}
                    </span>
                    <span className="flex items-center gap-1">
                      <Truck className="h-3.5 w-3.5 text-safety-400" /> {offer.totalStock.toLocaleString()} {material.unit} in stock
                    </span>
                    <span>Min order {offer.minOrderQty.toLocaleString()}</span>
                  </div>

                  <div className="mt-5 flex items-center gap-3">
                    <div className="flex items-center rounded-2xl border border-slate-700 bg-charcoal-950">
                      <button
                        aria-label="Decrease quantity"
                        onClick={() => setQty((q) => Math.max(minQty, q - collection.step))}
                        className="p-3 text-slate-300 hover:text-white disabled:opacity-30"
                        disabled={qty <= minQty}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <input
                        value={qty}
                        onChange={(e) => {
                          const n = parseInt(e.target.value.replace(/\D/g, ''), 10);
                          setQty(Number.isFinite(n) ? n : 0);
                        }}
                        onBlur={() => setQty((q) => Math.min(offer.totalStock, Math.max(minQty, q)))}
                        className="w-20 bg-transparent text-center font-mono text-sm font-bold text-white outline-none"
                        inputMode="numeric"
                        aria-label="Quantity"
                      />
                      <button
                        aria-label="Increase quantity"
                        onClick={() => setQty((q) => Math.min(offer.totalStock, q + collection.step))}
                        className="p-3 text-slate-300 hover:text-white"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="leading-tight">
                      <div className="text-[11px] text-slate-400">Total for {material.unit}</div>
                      <div className="text-lg font-black text-white">{formatETB(total)}</div>
                      {delalaTotal > total && <div className="text-[11px] font-bold text-escrow-400">You keep {formatETB(delalaTotal - total)}</div>}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                    <button
                      onClick={handleAdd}
                      disabled={!canBuy || qty < minQty}
                      className="group flex flex-1 items-center justify-center gap-2 rounded-2xl bg-safety-500 px-5 py-3.5 text-sm font-black text-charcoal-950 shadow-[0_10px_40px_-10px_rgba(249,115,22,0.7)] transition-all hover:-translate-y-0.5 hover:bg-safety-400 disabled:translate-y-0 disabled:opacity-40"
                    >
                      <ShoppingCart className="h-4 w-4" />
                      {canBuy ? 'Add to cart' : 'Log in as a buyer to order'}
                    </button>
                    <Link
                      href={checkoutHref}
                      className="flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/80 px-5 py-3.5 text-sm font-bold text-white hover:bg-slate-700"
                    >
                      {currentUser?.role === 'BUYER' ? 'Checkout' : 'Log in to checkout'}
                      {cartLines > 0 && <span className="rounded-full bg-safety-500 px-1.5 text-[10px] font-black text-charcoal-950">{cartLines}</span>}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  {inCart > 0 && (
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-escrow-400">
                      <Check className="h-3.5 w-3.5" /> {inCart.toLocaleString()} {material.unit} already in your cart
                    </div>
                  )}
                </>
              ) : (
                <div className="text-sm text-slate-400">No verified supplier has this in stock right now. Check back soon.</div>
              )}
            </div>

            <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500">
              <Lock className="h-3.5 w-3.5 text-escrow-400" />
              You pay once with Chapa. The money is released only after you confirm delivery with an OTP.
            </div>
          </div>

          {/* 3D stage */}
          <div className="order-1 min-w-0 lg:order-2 lg:col-span-7">
            <div
              id="showcase-stage"
              className="relative h-[56vh] min-h-[380px] overflow-hidden rounded-[2rem] border border-slate-800 bg-gradient-to-b from-[#121a2e] via-[#0c1324] to-[#070b16] shadow-2xl lg:h-[640px]"
            >
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-4">
                <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 font-mono text-[11px] text-slate-300 backdrop-blur">
                  {String(collectionIdx + 1).padStart(2, '0')} / {String(COLLECTIONS.length).padStart(2, '0')}
                </div>
                <div className="pointer-events-auto flex gap-1.5">
                  <StageButton label={autoRotate ? 'Pause rotation' : 'Auto rotate'} onClick={() => setAutoRotate((v) => !v)}>
                    {autoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </StageButton>
                  <StageButton label={showHotspots ? 'Hide details' : 'Show details'} active={showHotspots} onClick={() => setShowHotspots((v) => !v)}>
                    <ScanEye className="h-4 w-4" />
                  </StageButton>
                  <StageButton label="Save image" onClick={snapshot}>
                    <Camera className="h-4 w-4" />
                  </StageButton>
                </div>
              </div>

              <ShowcaseScene
                kind={kindOf(collection, variantKey)}
                materialKey={variantKey}
                hotspots={hotspotsOf(collection, variantKey)}
                showHotspots={showHotspots}
                autoRotate={autoRotate}
                glow={collection.glow}
                onInteract={() => setAutoRotate(false)}
              />

              <button
                aria-label="Previous product"
                onClick={() => selectCollection(collectionIdx - 1)}
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/10 bg-black/30 p-2.5 text-white backdrop-blur hover:bg-black/50"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                aria-label="Next product"
                onClick={() => selectCollection(collectionIdx + 1)}
                className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full border border-white/10 bg-black/30 p-2.5 text-white backdrop-blur hover:bg-black/50"
              >
                <ChevronRight className="h-5 w-5" />
              </button>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-4">
                <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
                  <Move3d className="h-3.5 w-3.5 text-safety-400" /> Drag to rotate &bull; Scroll to zoom &bull; Arrow keys to browse
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------ Collections ------------------------------ */}
      <section className="mx-auto mt-10 max-w-7xl px-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Shop by material</h2>
            <p className="text-xs text-slate-400">Lowest verified price across all suppliers, updated live.</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {COLLECTIONS.map((c, i) => {
            const Icon = KIND_ICON[c.kind];
            const prices = c.materialKeys.map((k) => offerFor(k, listings, users)?.bestPrice).filter((p): p is number => p != null);
            const from = prices.length ? Math.min(...prices) : null;
            const unit = getMaterial(c.materialKeys[0]).unit;
            const active = i === collectionIdx;
            return (
              <button
                key={c.id}
                onClick={() => {
                  selectCollection(i);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group relative overflow-hidden rounded-3xl border p-5 text-left transition-all hover:-translate-y-1 ${
                  active ? 'border-safety-500/70 bg-charcoal-900' : 'border-slate-800 bg-charcoal-900/60 hover:border-slate-600'
                }`}
              >
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-25 blur-2xl transition-opacity group-hover:opacity-50"
                  style={{ background: c.glow }}
                />
                <div className="relative w-fit rounded-2xl border border-slate-800 bg-charcoal-950 p-3" style={{ color: c.glow }}>
                  <Icon className="h-6 w-6" />
                </div>
                <div className="relative mt-4 font-extrabold text-white">{c.title}</div>
                <div className="relative text-[11px] text-slate-500">{c.amharic}</div>
                <div className="relative mt-3 text-xs text-slate-300">
                  {from != null ? (
                    <>
                      from <span className="font-black text-white">{formatETB(from)}</span>
                      <span className="text-slate-500"> / {unit}</span>
                    </>
                  ) : (
                    <span className="text-slate-500">Out of stock</span>
                  )}
                </div>
                {c.materialKeys.length > 1 && <div className="relative mt-1 text-[10px] text-slate-500">{c.materialKeys.length} variants</div>}
              </button>
            );
          })}
        </div>
      </section>

      {/* --------------------------------- Trust --------------------------------- */}
      <section className="mx-auto mt-10 max-w-7xl px-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.title} className="flex gap-3 rounded-3xl border border-slate-800 bg-charcoal-900/60 p-5">
                <div className="h-fit rounded-xl bg-escrow-500/10 p-2.5 text-escrow-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">{t.title}</div>
                  <p className="mt-0.5 text-xs text-slate-400">{t.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ------------------------------ Estimator CTA ---------------------------- */}
      <section className="mx-auto mt-10 max-w-7xl px-4">
        <div className="relative overflow-hidden rounded-[2rem] border border-safety-500/30 bg-gradient-to-r from-safety-500/15 via-charcoal-900 to-charcoal-900 p-8 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-safety-500/20 blur-3xl" />
          <div className="relative flex flex-col items-start justify-between gap-5 md:flex-row md:items-center">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-safety-400">
                <Sparkles className="h-4 w-4" /> Not sure how much to buy?
              </div>
              <h3 className="mt-2 text-2xl font-black text-white sm:text-3xl">Describe the room. We calculate the materials.</h3>
              <p className="mt-1 max-w-xl text-sm text-slate-300">
                The AI estimator turns &quot;a 4 m by 5 m room&quot; into blocks, cement and sand, then fills your cart from the cheapest verified suppliers.
              </p>
            </div>
            <Link
              href={currentUser?.role === 'BUYER' ? '/buyer' : '/login'}
              className="flex shrink-0 items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm font-black text-charcoal-950 hover:bg-slate-200"
            >
              Try the estimator <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------------------- Mobile sticky CTA -------------------------- */}
      {offer && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-charcoal-950/95 p-3 backdrop-blur lg:hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-3">
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-xs font-bold text-white">{material.name}</div>
              <div className="text-sm font-black text-safety-400">{formatETB(total)}</div>
            </div>
            <button
              onClick={handleAdd}
              disabled={!canBuy || qty < minQty}
              className="flex items-center gap-2 rounded-xl bg-safety-500 px-5 py-3 text-sm font-black text-charcoal-950 disabled:opacity-40"
            >
              <ShoppingCart className="h-4 w-4" /> Add {qty.toLocaleString()}
            </button>
          </div>
        </div>
      )}

      {/* --------------------------------- Toast --------------------------------- */}
      {toast && (
        <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 animate-[fadeUp_.3s_ease] items-center gap-3 rounded-2xl border border-escrow-500/40 bg-charcoal-900 px-4 py-3 text-sm text-white shadow-2xl lg:bottom-8">
          <Check className="h-4 w-4 text-escrow-400" />
          <span>{toast}</span>
          <Link href={checkoutHref} className="font-bold text-safety-400 hover:underline">
            {currentUser?.role === 'BUYER' ? 'Checkout' : 'Log in to checkout'}
          </Link>
        </div>
      )}
    </div>
  );
}

function StageButton({ children, label, onClick, active }: { children: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`rounded-full border p-2 backdrop-blur transition-colors ${
        active ? 'border-safety-500/50 bg-safety-500/20 text-safety-300' : 'border-white/10 bg-black/30 text-slate-200 hover:bg-black/50'
      }`}
    >
      {children}
    </button>
  );
}
