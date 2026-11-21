'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BrainCircuit,
  Clock,
  Layers,
  Lightbulb,
  MapPin,
  Plus,
  RefreshCw,
  Repeat,
  Scale,
  Sparkles,
  TrendingDown,
  TriangleAlert,
} from 'lucide-react';
import { InsightKind, MarketAnalysis, ProductMarket, analyzeMarket } from '@/lib/market';
import { CartItem, SupplierListing, UserAccount } from '@/lib/types';

const KIND_STYLE: Record<InsightKind, { icon: React.ComponentType<{ className?: string }>; tone: string; tag: string }> = {
  BUY_NOW: { icon: TrendingDown, tone: 'text-escrow-400 bg-escrow-500/10 border-escrow-500/30', tag: 'Buy now' },
  NEARBY: { icon: MapPin, tone: 'text-sky-300 bg-sky-500/10 border-sky-500/30', tag: 'Delivery' },
  SPREAD: { icon: Scale, tone: 'text-amber-300 bg-amber-500/10 border-amber-500/30', tag: 'Compare' },
  SUBSTITUTE: { icon: Repeat, tone: 'text-violet-300 bg-violet-500/10 border-violet-500/30', tag: 'Save' },
  BUNDLE: { icon: Layers, tone: 'text-safety-300 bg-safety-500/10 border-safety-500/30', tag: 'Bundle' },
  STOCK: { icon: TriangleAlert, tone: 'text-red-300 bg-red-500/10 border-red-500/30', tag: 'Supply' },
  TIMING: { icon: Clock, tone: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30', tag: 'Timing' },
  AI_TIP: { icon: Lightbulb, tone: 'text-yellow-200 bg-yellow-500/10 border-yellow-500/30', tag: 'AI tip' },
};

interface Props {
  market: ProductMarket[];
  cart: CartItem[];
  users: UserAccount[];
  listings: SupplierListing[];
  siteLocationId: string;
  onAdd: (materialKey: string, qty: number) => void;
}

export function AiMarketPanel({ market, cart, users, listings, siteLocationId, onAdd }: Props) {
  const local = useMemo(
    () => analyzeMarket(market, { cart, users, listings, siteLocationId }),
    [market, cart, users, listings, siteLocationId]
  );
  const [analysis, setAnalysis] = useState<MarketAnalysis>(local);
  const [loading, setLoading] = useState(false);
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    setAnalysis(local);
    setLoading(true);
    try {
      const snapshot = market.map((m) => ({
        material: m.material.name,
        unit: m.material.unit,
        brokerAvg: m.material.delalaAvgPrice,
        bestVerified: m.cheapest?.pricePerUnit,
        bestSupplier: m.cheapest?.supplierName,
        nearestSupplier: m.nearest ? `${m.nearest.supplierName} (${m.nearest.distanceKm} km)` : null,
        suppliers: m.offers.length,
        stock: m.totalStock,
      }));
      const res = await fetch('/api/ai/market', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis: local, snapshot }),
      });
      const data = await res.json();
      if (id === requestId.current && data?.success && data.analysis) setAnalysis(data.analysis);
    } catch {
      // Keep the built-in analysis when the AI service is unreachable
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [local, market]);

  useEffect(() => {
    const t = setTimeout(refresh, 400);
    return () => clearTimeout(t);
  }, [refresh]);

  const maxSavings = Math.max(20, ...analysis.categories.map((c) => c.savingsPct));

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-slate-800 bg-gradient-to-br from-charcoal-900 via-charcoal-900 to-[#101a33] p-5 sm:p-7">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
      <div className="relative flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-violet-300">
            <BrainCircuit className="h-4 w-4" /> AI market analysis
            <span className="rounded-full border border-slate-700 bg-charcoal-950 px-2 py-0.5 text-[10px] normal-case tracking-normal text-slate-400">
              {analysis.source === 'gemini' ? 'Gemini + BuildLink data' : 'BuildLink market model'}
            </span>
          </div>
          <h2 className="mt-2 text-xl font-black text-white sm:text-2xl">{analysis.headline}</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-300">{analysis.summary}</p>
        </div>
        <button
          onClick={refresh}
          disabled={loading}
          className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-xs font-bold text-slate-200 hover:border-violet-400/50 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> {loading ? 'Analyzing' : 'Refresh'}
        </button>
      </div>

      <div className="relative mt-5 grid gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-charcoal-950/70 p-4">
          <div className="text-xs font-bold text-slate-300">Price index vs broker (delala)</div>
          <div className="mt-0.5 text-[11px] text-slate-500">How far below broker prices verified sellers are, by category</div>
          <div className="mt-4 space-y-3">
            {analysis.categories.map((c) => (
              <div key={c.category}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{c.label}</span>
                  <span className="font-black text-escrow-400">-{c.savingsPct}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-escrow-600 to-escrow-400 transition-all duration-700"
                    style={{ width: `${(c.savingsPct / maxSavings) * 100}%` }}
                  />
                </div>
                {c.spreadPct > 0 && <div className="mt-0.5 text-[10px] text-slate-500">{c.spreadPct}% gap between suppliers</div>}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400">
            <MapPin className="h-3.5 w-3.5 text-safety-400" /> Delivery analysis for {analysis.siteName}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
          {analysis.insights.slice(0, 8).map((ins) => {
            const s = KIND_STYLE[ins.kind];
            const Icon = s.icon;
            return (
              <div key={ins.id} className="flex flex-col rounded-2xl border border-slate-800 bg-charcoal-950/70 p-4">
                <div className="flex items-center gap-2">
                  <span className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black ${s.tone}`}>
                    <Icon className="h-3 w-3" /> {s.tag}
                  </span>
                  {ins.impactEtb ? (
                    <span className="text-[10px] font-bold text-escrow-400">saves ~ETB {Math.round(ins.impactEtb).toLocaleString('en-US')}</span>
                  ) : null}
                </div>
                <div className="mt-2 text-sm font-extrabold text-white">{ins.title}</div>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-400">{ins.body}</p>
                {ins.action && (
                  <button
                    onClick={() => onAdd(ins.action!.materialKey, ins.action!.qty)}
                    className="mt-3 flex w-fit items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700"
                  >
                    <Plus className="h-3.5 w-3.5" /> {ins.action.label}
                  </button>
                )}
              </div>
            );
          })}
          {!analysis.insights.length && (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-800 p-4 text-xs text-slate-400">
              <Sparkles className="h-4 w-4" /> Not enough listings yet to analyze.
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
