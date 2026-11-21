'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { formatETB } from '@/lib/utils';
import { StatusBadge } from '@/components/ui';

export default function BuyerOrdersPage() {
  const { currentUser, orders } = useBuildLinkStore();
  const mine = orders.filter((o) => o.buyerId === currentUser?.id);

  return (
    <div className="max-w-4xl mx-auto w-full px-4 py-8 space-y-4">
      <h1 className="text-3xl font-black text-white">My orders</h1>
      {mine.length === 0 && <div className="text-sm text-slate-400">No orders yet.</div>}
      {mine.map((o) => (
        <Link key={o.id} href={`/buyer/orders/${o.id}`} className="block rounded-2xl border border-slate-800 bg-charcoal-900 p-4 hover:border-safety-500/50">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white">{o.orderNumber}</div>
              <div className="text-xs text-slate-400">
                {o.supplierName} &bull; {o.items.map((i) => `${i.quantity} ${i.name}`).join(', ')}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="font-black text-white">{formatETB(o.breakdown.totalHeld)}</div>
                <StatusBadge status={o.status} />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-500" />
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
