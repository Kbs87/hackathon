'use client';

import React from 'react';
import { Order } from '@/lib/types';
import { formatETB } from '@/lib/utils';

const TXN_LABEL: Record<string, string> = {
  CHAPA_COLLECTION_HELD: 'Chapa collection',
  TRANSFER_SUPPLIER: 'Transfer to supplier',
  TRANSFER_AGENT: 'Transfer to agent',
  PLATFORM_FEE: 'Platform fee',
  REFUND_BUYER: 'Refund to buyer',
};

export function OrderLedger({ order }: { order: Order }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="text-sm font-bold text-white mb-2">Money movements</div>
        <div className="space-y-1.5">
          {order.transactions.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 text-xs rounded-xl bg-charcoal-950 border border-slate-800 px-3 py-2">
              <div className="min-w-0">
                <div className="font-semibold text-slate-100">{TXN_LABEL[t.type]} &bull; {t.recipientName}</div>
                <div className="text-[10px] text-slate-500 truncate">{t.reference} &bull; {t.note}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="font-bold text-white">{formatETB(t.amount)}</div>
                <div className={`text-[10px] font-bold ${t.status === 'HELD' ? 'text-escrow-400' : t.status === 'RELEASED' ? 'text-emerald-300' : 'text-slate-300'}`}>{t.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="text-sm font-bold text-white mb-2">Audit trail</div>
        <div className="space-y-1.5 border-l border-slate-800 pl-3">
          {order.auditLogs
            .slice()
            .reverse()
            .map((l) => (
              <div key={l.id} className="text-xs">
                <span className="font-mono text-[10px] text-slate-500">{new Date(l.timestamp).toLocaleString()}</span>{' '}
                <span className="font-bold text-safety-400">{l.action}</span>{' '}
                <span className="text-slate-400">by {l.actorName}</span>
                <div className="text-slate-300">{l.details}</div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
