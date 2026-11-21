'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, KeyRound, LayoutDashboard, MapPin, Repeat, ShoppingCart, Sparkles, Store, UserCog } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, getLocation, getMaterial } from '@/lib/mock-data';
import { CATEGORY_LABEL } from '@/lib/market';
import { offerFor } from '@/lib/storefront';
import { formatETB } from '@/lib/utils';
import { Order, OrderStatus } from '@/lib/types';
import { AiEstimator } from '@/components/ai-estimator';
import { useCartDrawer } from '@/components/cart-drawer';
import { AccountSettings, SavedFlash, SearchBox, Tabs, useFlash } from '@/components/dashboard-kit';
import { Button, Card, Field, Select, Stat, StatusBadge } from '@/components/ui';

type Section = 'OVERVIEW' | 'ORDERS' | 'SITES' | 'ACCOUNT';
type OrderFilter = 'ACTIVE' | 'DONE' | 'ISSUES' | 'ALL';

const ACTIVE: OrderStatus[] = ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED'];
const STEPS: OrderStatus[] = ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED', 'RELEASED'];
const STEP_LABEL = ['Paid', 'Accepted', 'On the way', 'At site', 'Released'];

function bucket(o: Order): OrderFilter {
  if (ACTIVE.includes(o.status)) return 'ACTIVE';
  if (o.status === 'RELEASED') return 'DONE';
  return 'ISSUES';
}

function savedVsBroker(o: Order) {
  return o.items.reduce((s, i) => s + Math.max(0, getMaterial(i.materialKey).delalaAvgPrice - i.unitPrice) * i.quantity, 0);
}

export default function BuyerDashboardPage() {
  const { currentUser, orders, cart, siteLocationId, siteAddress } = useBuildLinkStore();
  const drawer = useCartDrawer();
  const [section, setSection] = useState<Section>('OVERVIEW');

  const mine = useMemo(() => orders.filter((o) => o.buyerId === currentUser?.id), [orders, currentUser?.id]);
  if (!currentUser) return null;

  const active = mine.filter((o) => bucket(o) === 'ACTIVE');
  const atGate = mine.filter((o) => o.status === 'ARRIVED');
  const disputed = mine.filter((o) => o.status === 'DISPUTED');
  const heldNow = mine.filter((o) => ACTIVE.includes(o.status) || o.status === 'DISPUTED').reduce((s, o) => s + o.breakdown.totalHeld, 0);
  const spent = mine.filter((o) => o.status === 'RELEASED').reduce((s, o) => s + o.breakdown.totalHeld, 0);
  const saved = mine.filter((o) => o.status !== 'REFUNDED').reduce((s, o) => s + savedVsBroker(o), 0);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-safety-400">Buyer dashboard</div>
          <h1 className="text-3xl font-black text-white">Selam, {currentUser.name.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="h-3.5 w-3.5" /> Delivering to {getLocation(siteLocationId).name}
            {siteAddress ? `, ${siteAddress}` : ''}
            <button onClick={() => setSection('SITES')} className="ml-1 font-bold text-safety-400 hover:underline">
              Change
            </button>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-700">
            <Store className="h-4 w-4" /> Shop materials
          </Link>
          <button
            onClick={() => drawer.open()}
            className="flex items-center gap-2 rounded-xl bg-safety-500 px-4 py-2.5 text-sm font-black text-charcoal-950 hover:bg-safety-600"
          >
            <ShoppingCart className="h-4 w-4" /> Cart ({cart.length})
          </button>
        </div>
      </div>

      {atGate.map((o) => (
        <Link
          key={o.id}
          href={`/buyer/orders/${o.id}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/50 bg-amber-500/10 p-4 hover:bg-amber-500/15"
        >
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-amber-300" />
            <div>
              <div className="text-sm font-bold text-white">The truck for {o.orderNumber} is at your site</div>
              <div className="text-xs text-amber-100/80">Inspect the goods, then enter your OTP to release payment. Reject if anything is wrong.</div>
            </div>
          </div>
          <span className="flex items-center gap-1 text-sm font-black text-amber-300">
            Inspect and confirm <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      ))}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active orders" value={String(active.length)} tone={active.length ? 'text-safety-400' : 'text-white'} />
        <Stat label="Your money held in escrow" value={formatETB(heldNow)} tone="text-escrow-300" />
        <Stat label="Paid out on delivered orders" value={formatETB(spent)} />
        <Stat label="Saved vs broker prices" value={formatETB(saved)} tone="text-emerald-300" />
      </div>

      <Tabs<Section>
        value={section}
        onChange={setSection}
        tabs={[
          { id: 'OVERVIEW', label: 'Overview', icon: LayoutDashboard },
          { id: 'ORDERS', label: 'Orders', icon: ClipboardList, count: mine.length },
          { id: 'SITES', label: 'Delivery sites', icon: MapPin },
          { id: 'ACCOUNT', label: 'Account', icon: UserCog },
        ]}
      />

      {section === 'OVERVIEW' && (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-5">
            <Card className="space-y-3 lg:col-span-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-white">Deliveries in progress</div>
                {mine.length > 0 && (
                  <button onClick={() => setSection('ORDERS')} className="text-[11px] font-bold text-safety-400 hover:underline">
                    All orders
                  </button>
                )}
              </div>
              {active.length === 0 && disputed.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-700 p-6 text-center text-xs text-slate-400">
                  Nothing on the way.{' '}
                  <Link href="/" className="font-bold text-safety-400 hover:underline">
                    Browse materials
                  </Link>{' '}
                  or use the estimator below.
                </div>
              )}
              {[...active, ...disputed].map((o) => (
                <ProgressRow key={o.id} order={o} />
              ))}
            </Card>
            <Card className="space-y-3 lg:col-span-2">
              <div className="text-sm font-bold text-white">Spending by category</div>
              <CategorySpend orders={mine} />
            </Card>
          </div>
          <BuyAgain orders={mine} />
          <AiEstimator />
        </div>
      )}

      {section === 'ORDERS' && <OrdersList orders={mine} />}
      {section === 'SITES' && <SitesManager orders={mine} />}
      {section === 'ACCOUNT' && (
        <div className="max-w-2xl">
          <AccountSettings />
        </div>
      )}
    </div>
  );
}

function ProgressRow({ order: o }: { order: Order }) {
  const step = STEPS.indexOf(o.status);
  return (
    <Link href={`/buyer/orders/${o.id}`} className="block rounded-2xl border border-slate-800 bg-charcoal-950 p-3 hover:border-safety-500/50">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-semibold text-white">
          {o.orderNumber} <span className="text-xs font-normal text-slate-400">from {o.supplierName}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-white">{formatETB(o.breakdown.totalHeld)}</span>
          <StatusBadge status={o.status} />
        </div>
      </div>
      {o.status === 'DISPUTED' ? (
        <div className="mt-2 text-[11px] text-red-300">Disputed: {o.dispute?.reason}. Your money stays held until an admin decides.</div>
      ) : (
        <div className="mt-3 grid grid-cols-5 gap-1">
          {STEP_LABEL.map((label, i) => (
            <div key={label}>
              <div className={`h-1.5 rounded-full ${i <= step ? 'bg-safety-500' : 'bg-slate-800'}`} />
              <div className={`mt-1 text-[10px] ${i === step ? 'font-bold text-white' : 'text-slate-500'}`}>{label}</div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-1 text-[11px] text-slate-500">
        {o.items.map((i) => `${i.quantity.toLocaleString()} ${i.unit} ${i.name}`).join(', ')} &bull; {o.route.distanceKm} km, about {o.route.etaMinutes} min
      </div>
    </Link>
  );
}

function CategorySpend({ orders }: { orders: Order[] }) {
  const totals: Record<string, number> = {};
  orders
    .filter((o) => o.status !== 'REFUNDED')
    .forEach((o) => o.items.forEach((i) => (totals[getMaterial(i.materialKey).category] = (totals[getMaterial(i.materialKey).category] || 0) + i.subtotal)));
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] || 1;
  if (!rows.length) return <div className="text-xs text-slate-500">Your spending breakdown appears after your first order.</div>;
  return (
    <div className="space-y-2.5">
      {rows.map(([c, v]) => (
        <div key={c} className="text-xs">
          <div className="flex justify-between text-slate-300">
            <span>{CATEGORY_LABEL[c]?.label || c}</span>
            <span className="font-bold text-white">{formatETB(v)}</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-safety-500" style={{ width: `${(v / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function useReorder() {
  const { addManyToCart, listings, users } = useBuildLinkStore();
  const drawer = useCartDrawer();
  return (o: Order) => {
    const lines = o.items.filter((i) => offerFor(i.materialKey, listings, users)).map((i) => ({ materialKey: i.materialKey, quantity: i.quantity }));
    addManyToCart(lines);
    drawer.open();
    return o.items.length - lines.length;
  };
}

function BuyAgain({ orders }: { orders: Order[] }) {
  const { listings, users } = useBuildLinkStore();
  const reorder = useReorder();
  const recent = orders.filter((o) => o.status !== 'REFUNDED').slice(0, 3);
  if (!recent.length) return null;
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Repeat className="h-4 w-4 text-safety-400" /> Buy again
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {recent.map((o) => {
          const now = o.items.reduce((s, i) => {
            const offer = offerFor(i.materialKey, listings, users);
            return s + (offer ? offer.bestPrice * i.quantity : 0);
          }, 0);
          const then = o.items.reduce((s, i) => s + i.subtotal, 0);
          const diff = then ? Math.round(((now - then) / then) * 100) : 0;
          return (
            <div key={o.id} className="flex flex-col gap-2 rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
              <div className="text-xs font-bold text-white">{o.orderNumber}</div>
              <div className="flex-1 text-[11px] text-slate-400">{o.items.map((i) => `${i.quantity.toLocaleString()} ${i.name}`).join(', ')}</div>
              <div className="text-[11px] text-slate-400">
                Today from <span className="font-bold text-white">{formatETB(now)}</span>{' '}
                {diff !== 0 && <span className={diff < 0 ? 'text-escrow-400' : 'text-amber-300'}>({diff > 0 ? '+' : ''}{diff}% vs last time)</span>}
              </div>
              <Button variant="secondary" className="!py-2 text-xs" onClick={() => reorder(o)}>
                <span className="flex items-center justify-center gap-1.5">
                  <Repeat className="h-3.5 w-3.5" /> Add all to cart
                </span>
              </Button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function OrdersList({ orders }: { orders: Order[] }) {
  const [filter, setFilter] = useState<OrderFilter>('ALL');
  const [query, setQuery] = useState('');
  const reorder = useReorder();
  const [note, setNote] = useState('');
  const q = query.trim().toLowerCase();
  const shown = orders.filter(
    (o) =>
      (filter === 'ALL' || bucket(o) === filter) &&
      (!q || o.orderNumber.toLowerCase().includes(q) || o.supplierName.toLowerCase().includes(q) || o.items.some((i) => i.name.toLowerCase().includes(q)))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs<OrderFilter>
          size="sm"
          value={filter}
          onChange={setFilter}
          tabs={[
            { id: 'ALL', label: 'All', count: orders.length },
            { id: 'ACTIVE', label: 'In progress', count: orders.filter((o) => bucket(o) === 'ACTIVE').length },
            { id: 'DONE', label: 'Delivered', count: orders.filter((o) => bucket(o) === 'DONE').length },
            { id: 'ISSUES', label: 'Disputed / refunded', count: orders.filter((o) => bucket(o) === 'ISSUES').length },
          ]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Order number, supplier or material" className="min-w-[220px] flex-1" />
      </div>
      {note && <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">{note}</div>}
      {shown.length === 0 && (
        <Card className="text-center text-sm text-slate-400">
          {orders.length ? 'No orders match.' : 'No orders yet.'}{' '}
          <Link href="/" className="font-bold text-safety-400 hover:underline">
            Start shopping
          </Link>
        </Card>
      )}
      {shown.map((o) => (
        <div key={o.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-charcoal-900 p-4">
          <div className="min-w-[220px] flex-1">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">{o.orderNumber}</span>
              <StatusBadge status={o.status} />
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {o.supplierName} &bull; {new Date(o.createdAt).toLocaleDateString()} &bull; {getLocation(o.siteLocationId).name}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500">{o.items.map((i) => `${i.quantity.toLocaleString()} ${i.unit} ${i.name}`).join(', ')}</div>
            {o.labor && (
              <div className="text-[11px] text-slate-500">
                + {o.labor.workersRequested} workers from {o.labor.agentName}
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="font-black text-white">{formatETB(o.breakdown.totalHeld)}</div>
            {savedVsBroker(o) > 0 && <div className="text-[10px] text-escrow-400">saved {formatETB(savedVsBroker(o))}</div>}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const missing = reorder(o);
                setNote(missing ? `${missing} item(s) from ${o.orderNumber} are out of stock right now and were skipped.` : '');
              }}
              className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
            >
              <Repeat className="h-3.5 w-3.5" /> Reorder
            </button>
            <Link href={`/buyer/orders/${o.id}`} className="flex items-center gap-1 rounded-xl bg-safety-500 px-3 py-2 text-xs font-black text-charcoal-950 hover:bg-safety-600">
              {o.status === 'ARRIVED' ? 'Enter OTP' : 'Details'} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}

function SitesManager({ orders }: { orders: Order[] }) {
  const { siteLocationId, siteAddress, setSite } = useBuildLinkStore();
  const [loc, setLoc] = useState(siteLocationId);
  const [addr, setAddr] = useState(siteAddress);
  const [saved, flash] = useFlash();

  const past = useMemo(() => {
    const seen = new Map<string, { locationId: string; address: string; count: number; last: string }>();
    orders.forEach((o) => {
      const k = `${o.siteLocationId}|${o.siteAddress}`;
      const cur = seen.get(k);
      if (cur) cur.count++;
      else seen.set(k, { locationId: o.siteLocationId, address: o.siteAddress, count: 1, last: o.createdAt });
    });
    return Array.from(seen.values());
  }, [orders]);

  const dirty = loc !== siteLocationId || addr !== siteAddress;

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <MapPin className="h-4 w-4 text-safety-400" /> Current delivery site
        </div>
        <Select label="Area" value={loc} onChange={(e) => setLoc(e.target.value)} options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: `${l.name} ${l.amharicName}` }))} />
        <Field label="Site address" value={addr} onChange={(e) => setAddr(e.target.value)} placeholder="e.g. Bole Bulbula, Site 4 (G+7 tower)" hint="Shown to the driver and the labor agent" />
        <div className="flex items-center gap-3">
          <Button
            disabled={!dirty || addr.trim().length < 3}
            onClick={() => {
              setSite(loc, addr.trim());
              flash();
            }}
          >
            Save site
          </Button>
          <SavedFlash show={saved} />
        </div>
        <div className="flex items-start gap-1.5 text-[11px] text-slate-500">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 text-safety-400" /> Prices, delivery fees and the AI market analysis in the shop are recalculated for this site.
        </div>
      </Card>
      <Card className="space-y-3">
        <div className="text-sm font-bold text-white">Sites you ordered to</div>
        {past.length === 0 && <div className="text-xs text-slate-500">Past delivery sites appear here so you can switch with one click.</div>}
        {past.map((p) => {
          const current = p.locationId === siteLocationId && p.address === siteAddress;
          return (
            <div key={`${p.locationId}|${p.address}`} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
              <div>
                <div className="text-sm font-semibold text-white">{p.address}</div>
                <div className="text-[11px] text-slate-500">
                  {getLocation(p.locationId).name} &bull; {p.count} order{p.count > 1 ? 's' : ''}
                </div>
              </div>
              {current ? (
                <span className="text-[11px] font-bold text-escrow-400">Current</span>
              ) : (
                <Button
                  variant="secondary"
                  className="!px-3 !py-1.5 text-xs"
                  onClick={() => {
                    setSite(p.locationId, p.address);
                    setLoc(p.locationId);
                    setAddr(p.address);
                    flash();
                  }}
                >
                  Use
                </Button>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}
