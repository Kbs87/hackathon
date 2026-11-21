'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, KeyRound, ThumbsDown, MessageSquare, Users, Phone } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { getLocation } from '@/lib/mock-data';
import { formatETB } from '@/lib/utils';
import { EscrowProgressStepper } from '@/components/escrow-progress-stepper';
import { AddisMapTracker } from '@/components/addis-map-tracker';
import { OtpVerificationModal } from '@/components/otp-verification-modal';
import { OrderLedger } from '@/components/order-ledger';
import { Button, Card, StatusBadge } from '@/components/ui';

export default function BuyerOrderPage() {
  const params = useParams<{ id: string }>();
  const { orders, users, currentUser, rejectDelivery } = useBuildLinkStore();
  const order = orders.find((o) => o.id === params.id && o.buyerId === currentUser?.id);
  const [otpOpen, setOtpOpen] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');

  if (!order) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-slate-400">
        Order not found. <Link href="/buyer/orders" className="text-safety-400 underline">My orders</Link>
      </div>
    );
  }
  const supplier = users.find((u) => u.id === order.supplierId);
  const agent = order.labor ? users.find((u) => u.id === order.labor!.agentId) : undefined;
  const assigned = agent?.agent?.workers.filter((w) => order.labor!.assignedWorkerIds.indexOf(w.id) !== -1) || [];

  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-8 space-y-5">
      <Link href="/buyer/orders" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
        <ArrowLeft className="w-3.5 h-3.5" /> My orders
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-black text-white">{order.orderNumber}</h1>
          <div className="text-xs text-slate-400">
            {order.supplierName} to {order.siteAddress} ({getLocation(order.siteLocationId).name}) &bull; Chapa {order.chapa.txRef}
          </div>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <EscrowProgressStepper order={order} />

      {order.status === 'ARRIVED' && (
        <Card className="border-amber-500/40 bg-amber-500/5 space-y-3">
          <div className="font-bold text-white">The truck is at your site</div>
          <p className="text-xs text-slate-300">Inspect quantity and quality. If everything is right, enter your OTP to release the money. If not, reject and the money stays held.</p>
          <div className="text-xs text-slate-400">
            Demo: your SMS OTP is <span className="font-mono font-bold text-amber-300">{order.otpCode}</span> (also in the notification bell).
          </div>
          {!rejecting ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="success" onClick={() => setOtpOpen(true)}>
                <span className="flex items-center gap-1.5"><KeyRound className="w-4 h-4" /> Enter OTP and release</span>
              </Button>
              <Button variant="danger" onClick={() => setRejecting(true)}>
                <span className="flex items-center gap-1.5"><ThumbsDown className="w-4 h-4" /> Reject delivery</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="What is wrong? e.g. 20 bags missing, blocks cracked"
                className="w-full rounded-xl border border-slate-700 bg-charcoal-950 p-3 text-sm text-white outline-none"
                rows={2}
              />
              <div className="flex gap-2">
                <Button variant="danger" disabled={reason.trim().length < 5} onClick={() => { rejectDelivery(order.id, reason.trim()); setRejecting(false); }}>
                  Submit dispute
                </Button>
                <Button variant="secondary" onClick={() => setRejecting(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {order.status === 'DISPUTED' && (
        <Card className="border-red-500/40 bg-red-500/5 text-sm text-red-200 flex gap-2">
          <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" /> Disputed: {order.dispute?.reason}. {formatETB(order.breakdown.totalHeld)} stays held until an admin decides.
        </Card>
      )}

      <div className="grid lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 space-y-5">
          <AddisMapTracker route={order.route} status={order.status} plateNumber={supplier?.supplier?.truck.plateNumber} title="Live delivery on the shortest route" />
          <Card>
            <OrderLedger order={order} />
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-5">
          <Card className="space-y-2 text-sm">
            <div className="font-bold text-white">What you paid for</div>
            {order.items.map((i) => (
              <div key={i.materialKey} className="flex justify-between text-xs text-slate-300">
                <span>{i.name} &times; {i.quantity}</span>
                <span>{formatETB(i.subtotal)}</span>
              </div>
            ))}
            <div className="flex justify-between text-xs text-slate-300"><span>Delivery {order.route.distanceKm} km</span><span>{formatETB(order.breakdown.deliveryFee)}</span></div>
            {order.labor && <div className="flex justify-between text-xs text-slate-300"><span>{order.labor.workersRequested} workers</span><span>{formatETB(order.breakdown.laborCost)}</span></div>}
            <div className="flex justify-between pt-2 border-t border-slate-800 font-black text-white"><span>Total</span><span>{formatETB(order.breakdown.totalHeld)}</span></div>
          </Card>
          {supplier?.supplier && (
            <Card className="text-xs space-y-1">
              <div className="font-bold text-white text-sm">Supplier and truck</div>
              <div className="text-slate-300">{supplier.supplier.businessName} &bull; TIN {supplier.supplier.tin}</div>
              <div className="text-slate-400">{supplier.supplier.truck.model} {supplier.supplier.truck.plateNumber}</div>
              <div className="text-slate-400 flex items-center gap-1"><Phone className="w-3 h-3" /> {supplier.phone}</div>
            </Card>
          )}
          {order.labor && (
            <Card className="text-xs space-y-1">
              <div className="font-bold text-white text-sm flex items-center gap-1.5"><Users className="w-4 h-4 text-safety-400" /> Workers via {order.labor.agentName}</div>
              <div className="text-slate-400">Status: {order.labor.status === 'REQUESTED' ? 'waiting for the agent to assign' : order.labor.status === 'ASSIGNED' ? 'assigned, on the way' : order.status === 'RELEASED' ? 'completed, paid' : 'on site'}</div>
              {assigned.map((w) => <div key={w.id} className="text-slate-300">• {w.name} ({w.skill})</div>)}
            </Card>
          )}
        </div>
      </div>

      <OtpVerificationModal isOpen={otpOpen} onClose={() => setOtpOpen(false)} order={order} />
    </div>
  );
}
