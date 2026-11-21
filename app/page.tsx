'use client';

import React, { useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BadgeCheck,
  Box,
  BrainCircuit,
  Check,
  Crosshair,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Minus,
  Plus,
  Route,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Star,
  TrendingDown,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, getLocation } from '@/lib/mock-data';
import { homePathFor, ROLE_LABEL } from '@/lib/auth';
import { CATEGORY_LABEL, ProductMarket, SupplierOffer, buildMarket, modelKindFor, nearestHub, stepFor } from '@/lib/market';
import { formatETB } from '@/lib/utils';
import { useCartDrawer } from '@/components/cart-drawer';
import { AiMarketPanel } from '@/components/market/ai-market-panel';

const PreviewCanvas = dynamic(() => import('@/components/market/product-previews'), { ssr: false });
const ProductPreview = dynamic(() => import('@/components/market/product-previews').then((m) => m.ProductPreview), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin text-safety-500/60" />
    </div>
  ),
});

type SortKey = 'recommended' | 'price-asc' | 'price-desc' | 'nearest' | 'savings';
const SORTS: { id: SortKey; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'nearest', label: 'Nearest supplier' },
  { id: 'savings', label: 'Biggest saving' },
];
const DISTANCES = [
  { id: 0, label: 'Any distance' },
  { id: 5, label: 'Within 5 km' },
  { id: 10, label: 'Within 10 km' },
  { id: 15, label: 'Within 15 km' },
];

const STEPS = [
  { icon: Sparkles, title: 'Choose', desc: 'Compare verified prices and nearest yards.' },
  { icon: Lock, title: 'Pay once', desc: 'Chapa collects it. BuildLink holds it.' },
  { icon: Truck, title: 'Delivered', desc: 'Supplier truck takes the shortest route.' },
  { icon: KeyRound, title: 'Release', desc: 'Inspect at the gate, enter the OTP.' },
];

interface Row {
  m: ProductMarket;
  offer: SupplierOffer;
  nearest: SupplierOffer;
  eligible: SupplierOffer[];
}

export default function ShopHomePage() {
  const router = useRouter();
  const cartDrawer = useCartDrawer();
  const { ready, currentUser, users, listings, cart, addToCart, siteLocationId, setSite } = useBuildLinkStore();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxKm, setMaxKm] = useState(0);
  const [supplierId, setSupplierId] = useState('ALL');
  const [dealsOnly, setDealsOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('recommended');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const market = useMemo(() => buildMarket(users, listings, siteLocationId), [users, listings, siteLocationId]);
  const suppliers = useMemo(
    () => users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.supplier),
    [users]
  );
  const site = getLocation(siteLocationId);
  const isBuyer = currentUser?.role === 'BUYER';
  const canShop = !currentUser || isBuyer;

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const lo = Number(minPrice) || 0;
    const hi = Number(maxPrice) || Infinity;
    const out: Row[] = [];
    market.forEach((m) => {
      const mat = m.material;
      if (category !== 'ALL' && mat.category !== category) return;
      if (q && !`${mat.name} ${mat.spec} ${mat.category}`.toLowerCase().includes(q) && !mat.amharicName.includes(query.trim())) return;
      const eligible = m.offers.filter((o) => (supplierId === 'ALL' || o.supplierId === supplierId) && (!maxKm || o.distanceKm <= maxKm));
      if (!eligible.length) return;
      const offer = eligible[0];
      if (offer.pricePerUnit < lo || offer.pricePerUnit > hi) return;
      const savings = (mat.delalaAvgPrice - offer.pricePerUnit) / mat.delalaAvgPrice;
      if (dealsOnly && savings < 0.1) return;
      const nearest = eligible.reduce((n, o) => (o.distanceKm < n.distanceKm ? o : n), eligible[0]);
      out.push({ m, offer, nearest, eligible });
    });
    const saving = (r: Row) => (r.m.material.delalaAvgPrice - r.offer.pricePerUnit) / r.m.material.delalaAvgPrice;
    out.sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return a.offer.pricePerUnit - b.offer.pricePerUnit;
        case 'price-desc':
          return b.offer.pricePerUnit - a.offer.pricePerUnit;
        case 'nearest':
          return a.nearest.distanceKm - b.nearest.distanceKm;
        case 'savings':
          return saving(b) - saving(a);
        default:
          return saving(b) * 2 - saving(a) * 2 + (a.nearest.distanceKm - b.nearest.distanceKm) / 20;
      }
    });
    return out;
  }, [market, query, category, minPrice, maxPrice, maxKm, supplierId, dealsOnly, sort]);

  const activeFilters =
    (category !== 'ALL' ? 1 : 0) + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0) + (maxKm ? 1 : 0) + (supplierId !== 'ALL' ? 1 : 0) + (dealsOnly ? 1 : 0);
  const clearFilters = () => {
    setCategory('ALL');
    setMinPrice('');
    setMaxPrice('');
    setMaxKm(0);
    setSupplierId('ALL');
    setDealsOnly(false);
    setQuery('');
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const add = (materialKey: string, qty: number) => {
    if (!canShop) return;
    addToCart(materialKey, qty);
    const m = market.find((x) => x.material.key === materialKey)!.material;
    setToast(`${qty.toLocaleString()} ${m.unit} of ${m.name} added to cart`);
  };

  const buyNow = (materialKey: string, qty: number) => {
    if (!canShop) return;
    addToCart(materialKey, qty);
    if (isBuyer) router.push('/buyer/checkout');
    else cartDrawer.open({ checkout: true });
  };

  const locateMe = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const id = nearestHub(pos.coords.latitude, pos.coords.longitude);
        setSite(id);
        setLocating(false);
        setToast(`Delivery location set to ${getLocation(id).name}`);
      },
      () => {
        setLocating(false);
        setToast('Location permission denied. Pick your area from the list.');
      },
      { timeout: 8000 }
    );
  };

  const avgSaving = market.filter((m) => m.cheapest).reduce((s, m, _, a) => s + m.savingsPct / a.length, 0);

  const filters = (
    <div className="space-y-5">
      <div>
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Item type</div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', ...Object.keys(CATEGORY_LABEL)].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              title={c === 'ALL' ? undefined : CATEGORY_LABEL[c].amharic}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                category === c ? 'border-safety-500 bg-safety-500 text-charcoal-950' : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {c === 'ALL' ? 'All' : CATEGORY_LABEL[c].label}
              <span className="ml-1 opacity-60">{market.filter((m) => m.cheapest && (c === 'ALL' || m.material.category === c)).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Price per unit (ETB)</div>
        <div className="flex items-center gap-2">
          <input
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value.replace(/\D/g, ''))}
            placeholder="Min"
            inputMode="numeric"
            aria-label="Minimum price"
            className="w-full rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-sm text-white outline-none focus:border-safety-500"
          />
          <span className="text-slate-600">to</span>
          <input
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value.replace(/\D/g, ''))}
            placeholder="Max"
            inputMode="numeric"
            aria-label="Maximum price"
            className="w-full rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-sm text-white outline-none focus:border-safety-500"
          />
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {[
            ['Under 100', '', '100'],
            ['100 to 1,500', '100', '1500'],
            ['Over 1,500', '1500', ''],
          ].map(([label, lo, hi]) => (
            <button
              key={label}
              onClick={() => {
                setMinPrice(lo);
                setMaxPrice(hi);
              }}
              className={`rounded-lg border px-2 py-1 text-[11px] ${
                minPrice === lo && maxPrice === hi ? 'border-safety-500 text-safety-300' : 'border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">Supplier distance from {site.name}</div>
        <div className="grid grid-cols-2 gap-1.5">
          {DISTANCES.map((d) => (
            <button
              key={d.id}
              onClick={() => setMaxKm(d.id)}
              className={`rounded-lg border px-2 py-1.5 text-xs font-semibold ${
                maxKm === d.id ? 'border-safety-500 bg-safety-500/15 text-white' : 'border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>

      <label className="block space-y-1">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Supplier</span>
        <select
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          className="w-full rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-sm text-white outline-none focus:border-safety-500"
        >
          <option value="ALL">All verified suppliers</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.supplier!.businessName}
            </option>
          ))}
        </select>
      </label>

      <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-800 bg-charcoal-950 p-3">
        <span>
          <span className="block text-sm font-bold text-white">Deals only</span>
          <span className="block text-[11px] text-slate-500">10% or more below broker price</span>
        </span>
        <input type="checkbox" checked={dealsOnly} onChange={(e) => setDealsOnly(e.target.checked)} className="h-4 w-4 accent-orange-500" />
      </label>

      {activeFilters > 0 && (
        <button onClick={clearFilters} className="text-xs font-bold text-safety-400 hover:underline">
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="pb-16">
      <PreviewCanvas />

      {/* ---------------------------------- Hero --------------------------------- */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-gradient-to-b from-charcoal-950 to-[#0a0f1d] px-4 py-8 sm:py-10">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[260px] w-[700px] -translate-x-1/2 rounded-full bg-safety-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl">
          {ready && currentUser && !isBuyer && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
              <span>
                You are browsing as a {ROLE_LABEL[currentUser.role].toLowerCase()}. Only buyer accounts can purchase.
              </span>
              <Link href={homePathFor(currentUser)} className="font-bold text-white hover:underline">
                Go to my dashboard
              </Link>
            </div>
          )}
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-safety-500/30 bg-safety-500/10 px-3 py-1 text-[11px] font-bold text-safety-400">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified suppliers &bull; Payment held until delivery
              </div>
              <h1 className="mt-3 text-3xl font-black leading-tight tracking-tight text-white sm:text-5xl">
                Construction materials,{' '}
                <span className="bg-gradient-to-r from-safety-500 via-amber-400 to-emerald-400 bg-clip-text text-transparent">without the delala markup.</span>
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                {suppliers.length} verified suppliers in Addis Ababa. Prices about {Math.round(avgSaving)}% below broker averages. Add to cart freely; sign in only when you buy.
              </p>
            </div>
            <div className="flex gap-6 text-center">
              {[
                [String(market.filter((m) => m.cheapest).length), 'products'],
                [String(suppliers.length), 'verified sellers'],
                [`${Math.round(avgSaving)}%`, 'avg. saving'],
              ].map(([v, l]) => (
                <div key={l}>
                  <div className="text-2xl font-black text-white">{v}</div>
                  <div className="text-[11px] text-slate-500">{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 grid gap-2 md:grid-cols-[1fr_auto]">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-charcoal-950 px-4 focus-within:border-safety-500">
              <Search className="h-5 w-5 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cement, rebar, ብሎኬት..."
                className="w-full bg-transparent py-3.5 text-sm text-white outline-none"
                aria-label="Search products"
              />
              {query && (
                <button onClick={() => setQuery('')} aria-label="Clear search" className="text-slate-500 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-slate-700 bg-charcoal-950 px-3">
              <MapPin className="h-4 w-4 shrink-0 text-safety-400" />
              <span className="whitespace-nowrap text-xs text-slate-400">Deliver to</span>
              <select
                value={siteLocationId}
                onChange={(e) => setSite(e.target.value)}
                className="min-w-0 flex-1 bg-transparent py-3.5 text-sm font-bold text-white outline-none"
                aria-label="Delivery location"
              >
                {ADDIS_LOCATIONS.map((l) => (
                  <option key={l.id} value={l.id} className="bg-charcoal-950">
                    {l.name} ({l.amharicName})
                  </option>
                ))}
              </select>
              <button
                onClick={locateMe}
                title="Use my location"
                aria-label="Use my location"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto mt-8 max-w-7xl space-y-8 px-4">
        <a
          href="#ai-analysis"
          className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-violet-500/30 bg-violet-500/10 px-4 py-3 text-xs text-violet-100 hover:border-violet-400/60"
        >
          <BrainCircuit className="h-4 w-4 text-violet-300" />
          <span className="font-black">AI market analysis</span>
          <span className="text-violet-200/80">
            Verified prices are {Math.round(avgSaving)}% below broker averages today. See deals, nearest-yard savings and buying suggestions for {site.name}.
          </span>
          <span className="ml-auto font-bold text-white">View analysis &darr;</span>
        </a>

        {/* ------------------------------ Product list ----------------------------- */}
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-24 rounded-3xl border border-slate-800 bg-charcoal-900 p-5">
              <div className="mb-4 flex items-center gap-2 text-sm font-black text-white">
                <SlidersHorizontal className="h-4 w-4 text-safety-400" /> Filters
              </div>
              {filters}
            </div>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-white">All products</h2>
                <p className="text-xs text-slate-400">
                  {rows.length} result{rows.length === 1 ? '' : 's'} &bull; prices and distances for delivery to {site.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setFiltersOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-charcoal-900 px-3 py-2 text-xs font-bold text-white lg:hidden"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filters{activeFilters ? ` (${activeFilters})` : ''}
                </button>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                  aria-label="Sort products"
                  className="rounded-xl border border-slate-700 bg-charcoal-900 px-3 py-2 text-xs font-bold text-white outline-none"
                >
                  {SORTS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {rows.length ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {rows.map((r) => (
                  <ProductCard
                    key={r.m.material.key}
                    row={r}
                    inCart={cart.find((c) => c.materialKey === r.m.material.key)?.quantity || 0}
                    canShop={canShop}
                    onAdd={add}
                    onBuy={buyNow}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-slate-700 p-10 text-center">
                <div className="font-bold text-white">No products match these filters</div>
                <p className="mt-1 text-xs text-slate-400">Try a wider distance or price range.</p>
                <button onClick={clearFilters} className="mt-3 text-xs font-bold text-safety-400 hover:underline">
                  Clear all filters
                </button>
              </div>
            )}
          </div>
        </div>

        {/* --------------------------- AI market analysis -------------------------- */}
        <div id="ai-analysis" className="scroll-mt-24">
          {ready && <AiMarketPanel market={market} cart={cart} users={users} listings={listings} siteLocationId={siteLocationId} onAdd={add} />}
        </div>

        {/* ------------------------------ How it works ----------------------------- */}
        <section className="rounded-[2rem] border border-slate-800 bg-charcoal-900/60 p-6">
          <h2 className="text-center text-lg font-extrabold text-white">How buying on BuildLink works</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              return (
                <div key={s.title} className="flex gap-3 rounded-2xl border border-slate-800 bg-charcoal-950 p-4">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-safety-500 text-xs font-black text-charcoal-950">{i + 1}</span>
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                      <Icon className="h-4 w-4 text-safety-400" /> {s.title}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-400">{s.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
          {!currentUser && (
            <div className="mt-5 flex flex-wrap justify-center gap-2 text-xs">
              <span className="text-slate-400">Selling materials or supplying workers?</span>
              <Link href="/register" className="font-bold text-safety-400 hover:underline">
                Register as a supplier or agent
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* ---------------------------- Mobile filter sheet ------------------------- */}
      {filtersOpen && (
        <div className="fixed inset-0 z-[60] flex items-end lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button aria-label="Close filters" className="absolute inset-0 bg-black/60" onClick={() => setFiltersOpen(false)} />
          <div className="relative max-h-[85vh] w-full overflow-y-auto rounded-t-3xl border-t border-slate-700 bg-charcoal-900 p-5">
            <div className="mb-4 flex items-center justify-between">
              <div className="text-base font-black text-white">Filters</div>
              <button onClick={() => setFiltersOpen(false)} aria-label="Close" className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            {filters}
            <button onClick={() => setFiltersOpen(false)} className="mt-5 w-full rounded-2xl bg-safety-500 py-3 text-sm font-black text-charcoal-950">
              Show {rows.length} result{rows.length === 1 ? '' : 's'}
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[55] flex -translate-x-1/2 animate-[fadeUp_.3s_ease] items-center gap-3 rounded-2xl border border-escrow-500/40 bg-charcoal-900 px-4 py-3 text-sm text-white shadow-2xl">
          <Check className="h-4 w-4 shrink-0 text-escrow-400" />
          <span>{toast}</span>
          <button onClick={() => cartDrawer.open()} className="whitespace-nowrap font-bold text-safety-400 hover:underline">
            View cart
          </button>
        </div>
      )}
    </div>
  );
}

function ProductCard({
  row,
  inCart,
  canShop,
  onAdd,
  onBuy,
}: {
  row: Row;
  inCart: number;
  canShop: boolean;
  onAdd: (key: string, qty: number) => void;
  onBuy: (key: string, qty: number) => void;
}) {
  const { m, offer, nearest, eligible } = row;
  const mat = m.material;
  const step = stepFor(mat.key);
  const minQty = Math.max(offer.minOrderQty, step);
  const [qty, setQty] = useState(minQty);
  const [hover, setHover] = useState(false);
  const savings = Math.round(((mat.delalaAvgPrice - offer.pricePerUnit) / mat.delalaAvgPrice) * 100);

  useEffect(() => setQty((q) => Math.max(q, minQty)), [minQty]);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className={`group flex flex-col overflow-hidden rounded-3xl border bg-charcoal-900 transition-all ${
        hover ? 'border-safety-500/50 shadow-[0_20px_60px_-25px_rgba(249,115,22,0.45)]' : 'border-slate-800'
      }`}
    >
      <div className="relative h-48 bg-gradient-to-b from-[#141d33] to-[#0b1222]">
        <div className="pointer-events-none absolute bottom-3 left-1/2 h-6 w-2/3 -translate-x-1/2 rounded-[50%] bg-black/50 blur-md" />
        <ProductPreview kind={modelKindFor(mat.key)} materialKey={mat.key} active={hover} />
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          {savings > 0 && (
            <span className="flex w-fit items-center gap-1 rounded-full bg-escrow-500 px-2 py-0.5 text-[10px] font-black text-charcoal-950">
              <TrendingDown className="h-3 w-3" /> {savings}% below delala
            </span>
          )}
          {nearest.distanceKm <= 5 && (
            <span className="flex w-fit items-center gap-1 rounded-full bg-sky-500/90 px-2 py-0.5 text-[10px] font-black text-charcoal-950">
              <Zap className="h-3 w-3" /> Fast delivery
            </span>
          )}
        </div>
        <Link
          href={`/store?item=${mat.key}`}
          className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-white/10 bg-black/40 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur hover:bg-black/60"
        >
          <Box className="h-3 w-3" /> View in 3D
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            {CATEGORY_LABEL[mat.category]?.label} &bull; {mat.amharicName}
          </div>
          <div className="text-base font-extrabold text-white">{mat.name}</div>
          <div className="text-[11px] text-slate-500">{mat.spec}</div>
        </div>

        <div className="flex items-end gap-2">
          <div className="text-xl font-black text-safety-400">{formatETB(offer.pricePerUnit)}</div>
          <div className="pb-0.5 text-[11px] text-slate-400">/ {mat.unit}</div>
          {savings > 0 && <div className="pb-0.5 text-[11px] text-slate-600 line-through">{formatETB(mat.delalaAvgPrice)}</div>}
        </div>

        <div className="space-y-1 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-escrow-400" />
            <span className="truncate">
              Best price at <span className="text-slate-200">{offer.supplierName}</span>
            </span>
            <span className="ml-auto flex items-center gap-0.5 text-amber-300">
              <Star className="h-3 w-3 fill-current" /> {offer.rating}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Route className="h-3.5 w-3.5 shrink-0 text-safety-400" />
            <span className="truncate">
              Nearest: {nearest.yardName} &bull; {nearest.distanceKm} km &bull; ~{nearest.etaMinutes} min
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            {eligible.length} supplier{eligible.length > 1 ? 's' : ''} &bull; {m.totalStock.toLocaleString()} {mat.unit} in stock
          </div>
        </div>

        <div className="mt-auto space-y-2 pt-1">
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-700 bg-charcoal-950">
              <button
                onClick={() => setQty((q) => Math.max(minQty, q - step))}
                disabled={qty <= minQty}
                aria-label={`Fewer ${mat.name}`}
                className="p-2 text-slate-300 hover:text-white disabled:opacity-30"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                value={qty}
                onChange={(e) => setQty(Number(e.target.value.replace(/\D/g, '')) || 0)}
                onBlur={() => setQty((q) => Math.max(minQty, q))}
                inputMode="numeric"
                aria-label={`${mat.name} quantity`}
                className="w-14 bg-transparent text-center font-mono text-xs font-bold text-white outline-none"
              />
              <button onClick={() => setQty((q) => q + step)} aria-label={`More ${mat.name}`} className="p-2 text-slate-300 hover:text-white">
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="min-w-0 text-right text-xs leading-tight">
              <div className="text-[10px] text-slate-500">{mat.unit}</div>
              <div className="font-black text-white">{formatETB(qty * offer.pricePerUnit)}</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onAdd(mat.key, qty)}
              disabled={!canShop || qty < minQty}
              title={canShop ? undefined : 'Log in with a buyer account to purchase'}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-white hover:bg-slate-700 disabled:opacity-40"
            >
              <ShoppingCart className="h-3.5 w-3.5" /> Add to cart
            </button>
            <button
              onClick={() => onBuy(mat.key, qty)}
              disabled={!canShop || qty < minQty}
              className="flex items-center justify-center gap-1 rounded-xl bg-safety-500 py-2.5 text-xs font-black text-charcoal-950 hover:bg-safety-400 disabled:opacity-40"
            >
              Buy now <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {inCart > 0 && (
            <div className="flex items-center gap-1 text-[11px] text-escrow-400">
              <Check className="h-3.5 w-3.5" /> {inCart.toLocaleString()} {mat.unit} in your cart
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
