'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Boxes,
  ClipboardList,
  Lock,
  MapPin,
  Navigation,
  PackageCheck,
  Plus,
  Save,
  Settings2,
  Trash2,
  TrendingDown,
  TrendingUp,
  Truck,
  Warehouse,
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, MATERIALS, getLocation, getMaterial } from '@/lib/mock-data';
import { CATEGORY_LABEL, stepFor } from '@/lib/market';
import { deliveryFee } from '@/lib/routing';
import { formatETB } from '@/lib/utils';
import { Order, SupplierListing, UserAccount } from '@/lib/types';
import { AddisMapTracker } from '@/components/addis-map-tracker';
import { EscrowProgressStepper } from '@/components/escrow-progress-stepper';
import { AccountSettings, ConfirmButton, SavedFlash, SearchBox, Tabs, useFlash } from '@/components/dashboard-kit';
import { Button, Card, Field, Select, Stat, StatusBadge, VerificationBadge } from '@/components/ui';

type Section = 'ORDERS' | 'PRODUCTS' | 'SETTINGS';
type OrderFilter = 'ACTION' | 'WAITING' | 'DONE' | 'ALL';

const ORDER_FILTER: Record<OrderFilter, Order['status'][] | null> = {
  ACTION: ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT'],
  WAITING: ['ARRIVED', 'DISPUTED'],
  DONE: ['RELEASED', 'REFUNDED'],
  ALL: null,
};

function lowStock(l: SupplierListing) {
  return l.inStockQty < l.minOrderQty * 10;
}

/** Cheapest live price from other verified suppliers for the same material */
function competitorBest(l: SupplierListing, listings: SupplierListing[], users: UserAccount[]): number | null {
  const ok = new Set(users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.id !== l.supplierId).map((u) => u.id));
  const prices = listings.filter((x) => x.materialKey === l.materialKey && ok.has(x.supplierId) && x.inStockQty > 0).map((x) => x.pricePerUnit);
  return prices.length ? Math.min(...prices) : null;
}

export default function SupplierDashboardPage() {
  const { currentUser, orders, listings, users, acceptOrder, startDelivery, markArrived } = useBuildLinkStore();
  const [section, setSection] = useState<Section>('ORDERS');
  const [filterChoice, setFilter] = useState<OrderFilter | null>(null);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const mine = useMemo(() => orders.filter((o) => o.supplierId === currentUser?.id), [orders, currentUser?.id]);
  const needsAction = mine.filter((o) => ORDER_FILTER.ACTION!.includes(o.status));
  const filter: OrderFilter = filterChoice ?? (needsAction.length ? 'ACTION' : 'ALL');

  if (!currentUser?.supplier) return null;
  const s = currentUser.supplier;
  const active = mine.filter((o) => ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED', 'DISPUTED'].includes(o.status));
  const held = active.reduce((sum, o) => sum + o.breakdown.supplierPayout, 0);
  const released = mine.reduce((sum, o) => sum + o.transactions.filter((t) => t.type === 'TRANSFER_SUPPLIER').reduce((a, t) => a + t.amount, 0), 0);
  const myListings = listings.filter((l) => l.supplierId === currentUser.id);
  const lowCount = myListings.filter(lowStock).length;

  const q = query.trim().toLowerCase();
  const shown = mine.filter((o) => {
    const set = ORDER_FILTER[filter];
    if (set && !set.includes(o.status)) return false;
    if (!q) return true;
    return o.orderNumber.toLowerCase().includes(q) || o.buyerName.toLowerCase().includes(q) || o.siteAddress.toLowerCase().includes(q);
  });
  const selected = shown.find((o) => o.id === selectedId) || shown[0];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-safety-400">Supplier dashboard</div>
          <h1 className="flex items-center gap-2 text-3xl font-black text-white">
            {s.businessName} <VerificationBadge status={currentUser.verificationStatus} />
          </h1>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Warehouse className="h-3.5 w-3.5" /> Yard: {getLocation(s.yardLocationId).name}
            </span>
            <span className="flex items-center gap-1">
              <Truck className="h-3.5 w-3.5" /> {s.truck.model} {s.truck.plateNumber} ({s.truck.capacityTons} t)
            </span>
            <span>
              Delivery: {s.baseDeliveryFee} ETB + {s.ratePerKm} ETB/km
            </span>
            <span>
              Payout: {s.bankName} ****{s.bankAccountNumber.slice(-4)}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Orders needing action" value={String(needsAction.length)} tone={needsAction.length ? 'text-safety-400' : 'text-white'} />
        <Stat label="Held for you (pending OTP)" value={formatETB(held)} tone="text-escrow-300" />
        <Stat label="Released to your bank" value={formatETB(released)} tone="text-emerald-300" />
        <Stat label={lowCount ? `Products (${lowCount} low stock)` : 'Products listed'} value={String(myListings.length)} tone={lowCount ? 'text-amber-300' : 'text-white'} />
      </div>

      <Tabs<Section>
        value={section}
        onChange={setSection}
        tabs={[
          { id: 'ORDERS', label: 'Orders', icon: ClipboardList, count: needsAction.length, alert: true },
          { id: 'PRODUCTS', label: 'Products & prices', icon: Boxes, count: myListings.length },
          { id: 'SETTINGS', label: 'Delivery & account', icon: Settings2 },
        ]}
      />

      {section === 'ORDERS' && (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="h-fit space-y-3 lg:col-span-2">
            <Tabs<OrderFilter>
              size="sm"
              value={filter}
              onChange={setFilter}
              tabs={[
                { id: 'ACTION', label: 'To do', count: needsAction.length, alert: true },
                { id: 'WAITING', label: 'At site / disputed', count: mine.filter((o) => ORDER_FILTER.WAITING!.includes(o.status)).length },
                { id: 'DONE', label: 'Completed', count: mine.filter((o) => ORDER_FILTER.DONE!.includes(o.status)).length },
                { id: 'ALL', label: 'All', count: mine.length },
              ]}
            />
            <SearchBox value={query} onChange={setQuery} placeholder="Order number, buyer or site" />
            <div className="space-y-2">
              {shown.length === 0 && <div className="py-4 text-center text-xs text-slate-500">{mine.length ? 'No orders match.' : 'No orders yet. Buyers see you once your listings are live.'}</div>}
              {shown.map((o) => (
                <button
                  key={o.id}
                  onClick={() => setSelectedId(o.id)}
                  className={`w-full rounded-2xl border p-3 text-left ${selected?.id === o.id ? 'border-safety-500 bg-safety-500/10' : 'border-slate-800 bg-charcoal-950 hover:border-slate-600'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white">{o.orderNumber}</div>
                    <StatusBadge status={o.status} />
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">
                    {o.buyerName} &bull; {getLocation(o.siteLocationId).name} &bull; {o.route.distanceKm} km &bull; {formatETB(o.breakdown.supplierPayout)} to you
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">{new Date(o.createdAt).toLocaleString()}</div>
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-4 lg:col-span-3">
            {selected ? (
              <>
                <EscrowProgressStepper order={selected} />
                <Card className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-white">
                        {selected.orderNumber} for {selected.buyerName}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3 w-3" /> {selected.siteAddress} &bull; {selected.buyerPhone}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {selected.status === 'PAID_HELD' && (
                        <Button onClick={() => acceptOrder(selected.id)}>
                          <span className="flex items-center gap-1.5">
                            <PackageCheck className="h-4 w-4" /> Accept and load
                          </span>
                        </Button>
                      )}
                      {selected.status === 'ACCEPTED' && (
                        <Button onClick={() => startDelivery(selected.id)}>
                          <span className="flex items-center gap-1.5">
                            <Navigation className="h-4 w-4" /> Start delivery
                          </span>
                        </Button>
                      )}
                      {selected.status === 'IN_TRANSIT' && (
                        <Button onClick={() => markArrived(selected.id)}>
                          <span className="flex items-center gap-1.5">
                            <MapPin className="h-4 w-4" /> Arrived at site
                          </span>
                        </Button>
                      )}
                    </div>
                  </div>
                  {selected.status === 'ARRIVED' && <div className="text-xs text-amber-300">Waiting for the buyer to inspect and enter the OTP. Do not ask for cash.</div>}
                  {selected.status === 'DISPUTED' && (
                    <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-200">
                      Buyer rejected the delivery: {selected.dispute?.reason}. An admin will review and either release or refund.
                    </div>
                  )}
                  {selected.status === 'PAID_HELD' && (
                    <div className="flex items-center gap-1.5 text-xs text-escrow-300">
                      <Lock className="h-3.5 w-3.5" /> The buyer has paid {formatETB(selected.breakdown.totalHeld)}. BuildLink holds it until delivery is confirmed.
                    </div>
                  )}
                  <div className="space-y-1">
                    {selected.items.map((i) => (
                      <div key={i.materialKey} className="flex justify-between text-xs text-slate-300">
                        <span>
                          Load: {i.name} &times; {i.quantity.toLocaleString()} {i.unit}
                        </span>
                        <span>{formatETB(i.subtotal)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between text-xs text-slate-300">
                      <span>Delivery fee</span>
                      <span>{formatETB(selected.breakdown.deliveryFee)}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>BuildLink fee (5%)</span>
                      <span>-{formatETB(selected.breakdown.supplierFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-800 pt-1 text-sm font-black text-white">
                      <span>Your payout</span>
                      <span>{formatETB(selected.breakdown.supplierPayout)}</span>
                    </div>
                  </div>
                </Card>
                <AddisMapTracker route={selected.route} status={selected.status} plateNumber={s.truck.plateNumber} title="Navigate: shortest route to the site" />
              </>
            ) : (
              <Card className="text-sm text-slate-400">Select an order.</Card>
            )}
          </div>
        </div>
      )}

      {section === 'PRODUCTS' && <ProductsManager supplier={currentUser} />}

      {section === 'SETTINGS' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <DeliverySettings supplier={currentUser} />
          <AccountSettings showCompany={false} />
        </div>
      )}
    </div>
  );
}

/* --------------------------------- Products -------------------------------- */

function ProductsManager({ supplier }: { supplier: UserAccount }) {
  const { listings, users, upsertListing, removeListing } = useBuildLinkStore();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<string>('ALL');
  const [newKey, setNewKey] = useState('');
  const [newPrice, setNewPrice] = useState(0);
  const [newStock, setNewStock] = useState(0);
  const [newMin, setNewMin] = useState(1);
  const [added, flashAdded] = useFlash();

  const mine = listings.filter((l) => l.supplierId === supplier.id);
  const unlisted = MATERIALS.filter((m) => !mine.some((l) => l.materialKey === m.key));
  const cats = Object.keys(CATEGORY_LABEL).filter((c) => mine.some((l) => getMaterial(l.materialKey).category === c));
  const q = query.trim().toLowerCase();
  const visible = mine.filter((l) => {
    const m = getMaterial(l.materialKey);
    if (cat === 'LOW' ? !lowStock(l) : cat !== 'ALL' && m.category !== cat) return false;
    return !q || m.name.toLowerCase().includes(q) || m.amharicName.includes(query.trim());
  });
  const groups = Object.keys(CATEGORY_LABEL)
    .map((c) => ({ c, rows: visible.filter((l) => getMaterial(l.materialKey).category === c) }))
    .filter((g) => g.rows.length);

  const pickNew = (key: string) => {
    setNewKey(key);
    if (!key) return;
    const m = getMaterial(key);
    const best = competitorBest({ id: '', supplierId: supplier.id, materialKey: key, pricePerUnit: 0, inStockQty: 0, minOrderQty: 0 }, listings, users);
    setNewPrice(Math.round(best ? best * 0.99 : m.delalaAvgPrice * 0.88));
    setNewMin(stepFor(key));
  };

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-white">Your products and prices</div>
            <div className="text-[11px] text-slate-400">Buyers see the lowest verified price. Market position compares you with other verified yards.</div>
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Search your products" className="w-full sm:w-64" />
        </div>
        <Tabs<string>
          size="sm"
          value={cat}
          onChange={setCat}
          tabs={[
            { id: 'ALL', label: 'All', count: mine.length },
            ...cats.map((c) => ({ id: c, label: CATEGORY_LABEL[c].label, count: mine.filter((l) => getMaterial(l.materialKey).category === c).length })),
            { id: 'LOW', label: 'Low stock', count: mine.filter(lowStock).length, alert: true },
          ]}
        />
        {groups.length === 0 && <div className="py-6 text-center text-xs text-slate-500">{mine.length ? 'No products match.' : 'You have no listings yet. Add your first material below.'}</div>}
        {groups.map((g) => (
          <div key={g.c} className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {CATEGORY_LABEL[g.c].label} <span className="text-slate-600">{CATEGORY_LABEL[g.c].amharic}</span>
            </div>
            {g.rows.map((l) => (
              <ListingRow
                key={l.id}
                listing={l}
                best={competitorBest(l, listings, users)}
                onSave={(p, st, mn) => upsertListing(l.materialKey, p, st, mn)}
                onRemove={() => removeListing(l.id)}
              />
            ))}
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Plus className="h-4 w-4 text-safety-400" /> Add a material
        </div>
        {unlisted.length === 0 ? (
          <div className="text-xs text-slate-500">You already list every material in the catalog.</div>
        ) : (
          <div className="flex flex-wrap items-end gap-3">
            <label className="block min-w-[260px] flex-1 space-y-1">
              <span className="text-xs font-bold text-slate-300">Material ({unlisted.length} available)</span>
              <select
                value={newKey}
                onChange={(e) => pickNew(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2.5 text-sm text-white outline-none focus:border-safety-500"
              >
                <option value="">Choose...</option>
                {Object.keys(CATEGORY_LABEL).map((c) => {
                  const opts = unlisted.filter((m) => m.category === c);
                  if (!opts.length) return null;
                  return (
                    <optgroup key={c} label={CATEGORY_LABEL[c].label}>
                      {opts.map((m) => (
                        <option key={m.key} value={m.key}>
                          {m.name} ({m.unit})
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
            </label>
            <Field label="Price (ETB)" type="number" min={1} value={newPrice} onChange={(e) => setNewPrice(Number(e.target.value))} className="w-28" />
            <Field label="Stock" type="number" min={0} value={newStock} onChange={(e) => setNewStock(Number(e.target.value))} className="w-28" />
            <Field label="Min order" type="number" min={1} value={newMin} onChange={(e) => setNewMin(Number(e.target.value))} className="w-24" />
            <Button
              disabled={!newKey || newPrice <= 0 || newStock <= 0 || newMin < 1}
              onClick={() => {
                upsertListing(newKey, newPrice, newStock, newMin);
                setNewKey('');
                setNewStock(0);
                flashAdded();
              }}
            >
              <span className="flex items-center gap-1">
                <Plus className="h-4 w-4" /> List
              </span>
            </Button>
            <SavedFlash show={added} />
          </div>
        )}
        {newKey && (
          <div className="text-[11px] text-slate-400">
            {getMaterial(newKey).spec}. Broker average {formatETB(getMaterial(newKey).delalaAvgPrice)} per {getMaterial(newKey).unit}; the suggested price undercuts the best verified offer.
          </div>
        )}
      </Card>
    </div>
  );
}

function ListingRow({
  listing,
  best,
  onSave,
  onRemove,
}: {
  listing: SupplierListing;
  best: number | null;
  onSave: (price: number, stock: number, min: number) => void;
  onRemove: () => void;
}) {
  const m = getMaterial(listing.materialKey);
  const [price, setPrice] = useState(listing.pricePerUnit);
  const [stock, setStock] = useState(listing.inStockQty);
  const [min, setMin] = useState(listing.minOrderQty);
  const [saved, flash] = useFlash();

  useEffect(() => {
    setPrice(listing.pricePerUnit);
    setStock(listing.inStockQty);
    setMin(listing.minOrderQty);
  }, [listing.pricePerUnit, listing.inStockQty, listing.minOrderQty]);

  const dirty = price !== listing.pricePerUnit || stock !== listing.inStockQty || min !== listing.minOrderQty;
  const valid = price > 0 && stock >= 0 && min >= 1;
  const diffPct = best ? Math.round(((price - best) / best) * 100) : null;
  const overBroker = price > m.delalaAvgPrice;
  const input = 'w-24 rounded-lg border bg-charcoal-900 px-2 py-1 text-white outline-none focus:border-safety-500';

  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-2xl border bg-charcoal-950 p-3 ${dirty ? 'border-safety-500/50' : 'border-slate-800'}`}>
      <div className="min-w-[180px] flex-1">
        <div className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-white">
          {m.name}
          {listing.inStockQty === 0 ? (
            <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-300">Out of stock</span>
          ) : lowStock(listing) ? (
            <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">Low stock</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 text-[10px] text-slate-500">
          <span>per {m.unit}</span>
          <span>&bull; delala {formatETB(m.delalaAvgPrice)}</span>
          {diffPct === null ? (
            <span className="text-escrow-400">&bull; only verified seller</span>
          ) : diffPct <= 0 ? (
            <span className="flex items-center gap-0.5 text-escrow-400">
              <TrendingDown className="h-3 w-3" /> {diffPct === 0 ? 'matches' : `${-diffPct}% below`} best ({formatETB(best!)})
            </span>
          ) : (
            <span className="flex items-center gap-0.5 text-amber-300">
              <TrendingUp className="h-3 w-3" /> {diffPct}% above best ({formatETB(best!)})
            </span>
          )}
        </div>
        {overBroker && (
          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-red-300">
            <AlertTriangle className="h-3 w-3" /> Above the broker average; admins may flag this price
          </div>
        )}
      </div>
      <label className="text-[11px] text-slate-400">
        Price
        <input type="number" min={1} value={price} onChange={(e) => setPrice(Number(e.target.value))} className={`ml-1 ${input} ${price > 0 ? 'border-slate-700' : 'border-red-500'}`} />
      </label>
      <label className="text-[11px] text-slate-400">
        Stock
        <input type="number" min={0} value={stock} onChange={(e) => setStock(Number(e.target.value))} className={`ml-1 ${input} border-slate-700`} />
      </label>
      <label className="text-[11px] text-slate-400">
        Min
        <input type="number" min={1} value={min} onChange={(e) => setMin(Number(e.target.value))} className={`ml-1 w-20 ${input} ${min >= 1 ? 'border-slate-700' : 'border-red-500'}`} />
      </label>
      <div className="flex items-center gap-1.5">
        <button
          disabled={!dirty || !valid}
          onClick={() => {
            onSave(price, stock, min);
            flash();
          }}
          className={`rounded-lg p-2 ${dirty && valid ? 'bg-safety-500 text-charcoal-950 hover:bg-safety-400' : 'bg-slate-800 text-slate-500'}`}
          title="Save changes"
          aria-label={`Save ${m.name}`}
        >
          <Save className="h-4 w-4" />
        </button>
        <ConfirmButton onConfirm={onRemove} title={`Remove ${m.name}`} confirmLabel="Remove?">
          <Trash2 className="h-4 w-4" />
        </ConfirmButton>
        <SavedFlash show={saved} />
      </div>
    </div>
  );
}

/* ---------------------------------- Settings -------------------------------- */

function DeliverySettings({ supplier }: { supplier: UserAccount }) {
  const { updateSupplierSettings } = useBuildLinkStore();
  const s = supplier.supplier!;
  const [base, setBase] = useState(s.baseDeliveryFee);
  const [rate, setRate] = useState(s.ratePerKm);
  const [yard, setYard] = useState(s.yardLocationId);
  const [plate, setPlate] = useState(s.truck.plateNumber);
  const [model, setModel] = useState(s.truck.model);
  const [cap, setCap] = useState(s.truck.capacityTons);
  const [saved, flash] = useFlash();

  const plateOk = /^\d-[A-Z]{2}-\d{4,5}$/.test(plate.trim().toUpperCase());
  const valid = base >= 0 && rate > 0 && cap > 0 && plateOk && model.trim().length > 1;
  const dirty =
    base !== s.baseDeliveryFee || rate !== s.ratePerKm || yard !== s.yardLocationId || plate !== s.truck.plateNumber || model !== s.truck.model || cap !== s.truck.capacityTons;

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <Truck className="h-4 w-4 text-safety-400" /> Delivery and truck
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Base delivery fee (ETB)" type="number" min={0} value={base} onChange={(e) => setBase(Number(e.target.value))} />
        <Field label="Rate per km (ETB)" type="number" min={1} value={rate} onChange={(e) => setRate(Number(e.target.value))} error={rate > 0 ? undefined : 'Must be above 0'} />
        <Select
          label="Yard location"
          value={yard}
          onChange={(e) => setYard(e.target.value)}
          options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: `${l.name} (${l.type === 'DEPOT' ? 'depot' : l.type === 'SUB_CITY' ? 'sub-city' : 'site hub'})` }))}
        />
        <Field label="Truck model" value={model} onChange={(e) => setModel(e.target.value)} />
        <Field label="Plate number" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} error={plateOk ? undefined : 'Format 3-AA-12345'} />
        <Field label="Capacity (tons)" type="number" min={0.5} step={0.5} value={cap} onChange={(e) => setCap(Number(e.target.value))} />
      </div>
      <div className="rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
        <div className="mb-2 text-[11px] font-bold text-slate-400">What buyers will pay for delivery</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[5, 10, 15].map((km) => (
            <div key={km}>
              <div className="text-[10px] text-slate-500">{km} km</div>
              <div className="text-sm font-black text-white">{formatETB(deliveryFee(base, rate, km))}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button
          disabled={!dirty || !valid}
          onClick={() => {
            updateSupplierSettings({ baseDeliveryFee: base, ratePerKm: rate, yardLocationId: yard, truck: { plateNumber: plate.trim().toUpperCase(), model: model.trim(), capacityTons: cap } });
            flash();
          }}
        >
          Save delivery settings
        </Button>
        <SavedFlash show={saved} />
        {yard !== s.yardLocationId && <span className="text-[11px] text-amber-300">Moving the yard changes every route and delivery fee.</span>}
      </div>
      <div className="text-[11px] text-slate-500">Orders already paid keep the fee they were quoted.</div>
    </Card>
  );
}
