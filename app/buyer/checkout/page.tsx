'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Trash2, MapPin, Users, Lock, BadgeCheck, Zap, Coins, AlertCircle } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, getLocation, getMaterial } from '@/lib/mock-data';
import { rankSupplierQuotes, SupplierQuote } from '@/lib/quotes';
import { formatETB } from '@/lib/utils';
import { AddisMapTracker } from '@/components/addis-map-tracker';
import { PaymentModal } from '@/components/payment-modal';
import { Button, Card, Field, Select } from '@/components/ui';

export default function CheckoutPage() {
  const router = useRouter();
  const { currentUser, users, listings, cart, setCartQty, removeFromCart, siteLocationId, siteAddress, setSite, placeOrder } = useBuildLinkStore();
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [wantLabor, setWantLabor] = useState(true);
  const [agentId, setAgentId] = useState('');
  const [workers, setWorkers] = useState(4);
  const [payOpen, setPayOpen] = useState(false);
  const [placedId, setPlacedId] = useState('');
  const [snapshot, setSnapshot] = useState<{ quote: SupplierQuote; total: number; labor?: { agentId: string; workers: number } } | null>(null);

  const quotes = useMemo(() => rankSupplierQuotes(cart, users, listings, siteLocationId), [cart, users, listings, siteLocationId]);
  const selected = quotes.find((q) => q.supplier.id === selectedSupplierId && q.canFulfill) || quotes.find((q) => q.canFulfill);

  const agents = users.filter((u) => u.role === 'AGENT' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.agent);
  const agent = agents.find((a) => a.id === agentId) || agents[0];
  const maxWorkers = agent?.agent?.workers.length || 1;
  const workerCount = Math.min(workers, maxWorkers);
  const laborCost = wantLabor && agent ? agent.agent!.dailyRatePerWorker * workerCount : 0;
  const total = (selected?.total || 0) + laborCost;

  if (!cart.length && !snapshot) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <div className="text-xl font-black text-white">Your cart is empty</div>
        <p className="text-sm text-slate-400">Use the AI estimator or add materials from the marketplace.</p>
        <Link href="/buyer" className="inline-block py-2.5 px-5 rounded-xl bg-safety-500 text-charcoal-950 font-bold text-sm">Go to marketplace</Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto w-full px-4 py-8 space-y-6">
      <div>
        <Link href="/buyer" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
          <ArrowLeft className="w-3.5 h-3.5" /> Marketplace
        </Link>
        <h1 className="text-3xl font-black text-white mt-2">Checkout</h1>
        <p className="text-xs text-slate-400">One order: materials, delivery by the supplier&apos;s own truck, and optional workers. One Chapa payment, held until you enter the OTP.</p>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-5">
          <Card className="space-y-3">
            <div className="text-sm font-bold text-white">1. Materials</div>
            {cart.map((c) => {
              const m = getMaterial(c.materialKey);
              return (
                <div key={c.materialKey} className="flex items-center gap-2 text-sm">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-100 truncate">{m.name}</div>
                    <div className="text-[10px] text-slate-500">{m.unit}</div>
                  </div>
                  <input
                    type="number"
                    value={c.quantity}
                    onChange={(e) => setCartQty(c.materialKey, Math.max(0, Number(e.target.value)))}
                    className="w-24 rounded-lg border border-slate-700 bg-charcoal-950 px-2 py-1 text-right text-white"
                  />
                  <button onClick={() => removeFromCart(c.materialKey)} className="p-1.5 text-slate-500 hover:text-red-400" aria-label="Remove">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </Card>

          <Card className="space-y-3">
            <div className="text-sm font-bold text-white flex items-center gap-1.5"><MapPin className="w-4 h-4 text-safety-400" /> 2. Delivery site</div>
            <Select
              label="Area"
              value={siteLocationId}
              onChange={(e) => setSite(e.target.value)}
              options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: `${l.name} ${l.amharicName}` }))}
            />
            <Field label="Site address / landmark" value={siteAddress} onChange={(e) => setSite(siteLocationId, e.target.value)} />
          </Card>

          <Card className="space-y-3">
            <label className="flex items-center justify-between">
              <span className="text-sm font-bold text-white flex items-center gap-1.5"><Users className="w-4 h-4 text-safety-400" /> 3. Offloading workers (optional)</span>
              <input type="checkbox" checked={wantLabor} onChange={(e) => setWantLabor(e.target.checked)} />
            </label>
            {wantLabor && agent && (
              <>
                <Select
                  label="Agent (ሰራተኛ እና አሰሪ አገናኝ)"
                  value={agent.id}
                  onChange={(e) => setAgentId(e.target.value)}
                  options={agents.map((a) => ({ value: a.id, label: `${a.name} • ${getLocation(a.agent!.areaLocationId).name} • ${a.agent!.dailyRatePerWorker} ETB/worker` }))}
                />
                <div className="flex items-center gap-3">
                  <Field label={`Workers (max ${maxWorkers})`} type="number" min={1} max={maxWorkers} value={workerCount} onChange={(e) => setWorkers(Math.max(1, Number(e.target.value)))} className="w-32" />
                  <div className="text-xs text-slate-400 mt-5">
                    Fixed price: <span className="text-white font-bold">{formatETB(laborCost)}</span> for one day. The agent cannot change it after you pay.
                  </div>
                </div>
              </>
            )}
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-white">4. Choose a supplier</div>
              <div className="text-[11px] text-slate-400">Ranked by delivered price, then shortest route</div>
            </div>
            {quotes.map((q) => {
              const isSel = selected?.supplier.id === q.supplier.id;
              return (
                <button
                  key={q.supplier.id}
                  disabled={!q.canFulfill}
                  onClick={() => setSelectedSupplierId(q.supplier.id)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all ${
                    isSel ? 'border-safety-500 bg-safety-500/10' : q.canFulfill ? 'border-slate-800 bg-charcoal-950 hover:border-slate-600' : 'border-slate-800 bg-charcoal-950 opacity-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                        {q.supplier.supplier!.businessName}
                        <BadgeCheck className="w-4 h-4 text-escrow-400" />
                        {q.isCheapest && <span className="text-[10px] px-1.5 py-0.5 rounded bg-escrow-500/20 text-escrow-300 flex items-center gap-0.5"><Coins className="w-3 h-3" /> Cheapest</span>}
                        {q.isFastest && <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 flex items-center gap-0.5"><Zap className="w-3 h-3" /> Fastest</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Yard {getLocation(q.supplier.supplier!.yardLocationId).name} &bull; {q.route.distanceKm} km &bull; about {q.route.etaMinutes} min &bull; {q.supplier.supplier!.truck.model} {q.supplier.supplier!.truck.plateNumber}
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">TIN and Fayda verified &bull; rating {q.supplier.rating}</div>
                      {!q.canFulfill && q.missing.length > 0 && (
                        <div className="text-[11px] text-amber-300 mt-1 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" /> Does not stock: {q.missing.map((k) => getMaterial(k).name).join(', ')}
                        </div>
                      )}
                    </div>
                    {q.canFulfill && (
                      <div className="text-right shrink-0">
                        <div className="font-black text-white">{formatETB(q.total)}</div>
                        <div className="text-[10px] text-slate-400">incl. delivery {formatETB(q.deliveryFee)}</div>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </Card>

          {selected && <AddisMapTracker route={selected.route} title={`Shortest route from ${selected.supplier.supplier!.businessName}`} height={320} />}

          {selected && (
            <Card className="space-y-2 text-sm">
              <div className="text-sm font-bold text-white">5. Pay once with Chapa</div>
              {selected.items.map((i) => (
                <div key={i.materialKey} className="flex justify-between text-xs text-slate-300">
                  <span>{i.name} &times; {i.quantity} @ {formatETB(i.unitPrice)}</span>
                  <span>{formatETB(i.subtotal)}</span>
                </div>
              ))}
              <div className="flex justify-between text-xs text-slate-300">
                <span>Delivery ({selected.route.distanceKm} km, {selected.supplier.supplier!.baseDeliveryFee} + {selected.supplier.supplier!.ratePerKm}/km)</span>
                <span>{formatETB(selected.deliveryFee)}</span>
              </div>
              {laborCost > 0 && (
                <div className="flex justify-between text-xs text-slate-300">
                  <span>{workerCount} workers via {agent!.name}</span>
                  <span>{formatETB(laborCost)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-800 font-black text-white text-lg">
                <span>Total held</span>
                <span>{formatETB(total)}</span>
              </div>
              <div className="text-[11px] text-escrow-400 flex gap-1.5">
                <Lock className="w-3.5 h-3.5 shrink-0" /> Held by BuildLink until you enter your delivery OTP. If you reject the goods, the money stays held for admin review.
              </div>
              <Button
                className="w-full mt-2"
                onClick={() => {
                  setSnapshot({ quote: selected, total, labor: wantLabor && agent ? { agentId: agent.id, workers: workerCount } : undefined });
                  setPayOpen(true);
                }}
              >
                Pay {formatETB(total)} with Chapa
              </Button>
            </Card>
          )}
        </div>
      </div>

      {snapshot && currentUser && (
        <PaymentModal
          isOpen={payOpen}
          onClose={() => {
            setPayOpen(false);
            if (!placedId) setSnapshot(null);
          }}
          amount={snapshot.total}
          defaultPhone={currentUser.phone}
          purpose={`Order from ${snapshot.quote.supplier.supplier!.businessName}`}
          onPay={async (channel, phone) => {
            const order = await placeOrder({ quote: snapshot.quote, labor: snapshot.labor, channel, phone });
            setPlacedId(order.id);
            return { txRef: order.chapa.txRef };
          }}
          onDone={() => router.push(placedId ? `/buyer/orders/${placedId}` : '/buyer/orders')}
        />
      )}
    </div>
  );
}
