'use client';

import React, { useState } from 'react';
import { Sparkles, Loader2, ShoppingCart, Info } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { getMaterial } from '@/lib/mock-data';
import { EstimateResult, estimateMaterials, parseJobFallback } from '@/lib/estimator';
import { Button } from './ui';

const EXAMPLES = [
  'Wall 6 m long, 3 m high, 20 cm blocks',
  'Room 4m by 5m, 3m high with 15 cm blocks',
  'Slab 8 by 10 m, 15 cm thick',
  'ግድግዳ 10 ሜትር ርዝመት 3 ሜትር ቁመት ባለ 20 ብሎኬት',
];

export function AiEstimator() {
  const { addManyToCart, addNotification } = useBuildLinkStore();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<(EstimateResult & { source: 'gemini' | 'fallback' }) | null>(null);
  const [qty, setQty] = useState<Record<string, number>>({});

  const run = async (input = text) => {
    if (!input.trim()) return;
    setLoading(true);
    setError('');
    try {
      let data: any;
      try {
        const res = await fetch('/api/ai/estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: input }),
        });
        data = await res.json();
      } catch {
        const job = parseJobFallback(input);
        data = job ? { success: true, source: 'fallback', ...estimateMaterials(job) } : { success: false, error: 'Could not read the dimensions.' };
      }
      if (!data.success) throw new Error(data.error);
      setResult(data);
      const q: Record<string, number> = {};
      data.lines.forEach((l: any) => (q[l.materialKey] = l.quantity));
      setQty(q);
    } catch (e: any) {
      setError(e?.message || 'Estimate failed');
      setResult(null);
    }
    setLoading(false);
  };

  const addAll = () => {
    if (!result) return;
    const lines = result.lines.map((l) => ({ materialKey: l.materialKey, quantity: qty[l.materialKey] || 0 })).filter((l) => l.quantity > 0);
    addManyToCart(lines);
    addNotification({ title: 'Added to cart', body: `${lines.length} materials from the AI estimate.`, type: 'SYSTEM', audience: 'BUYER' });
    setResult(null);
    setText('');
  };

  return (
    <div className="rounded-3xl border border-safety-500/30 bg-gradient-to-br from-safety-500/10 to-charcoal-900 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-white font-extrabold">
            <Sparkles className="w-5 h-5 text-safety-400" /> AI material estimator
          </div>
          <p className="text-xs text-slate-400 mt-0.5">Describe the job in English or Amharic. AI reads the dimensions, BuildLink formulas calculate the quantities.</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && run()}
          placeholder="e.g. Room 4m by 5m, 3m high, 20 cm blocks"
          className="flex-1 rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2.5 text-sm text-white outline-none focus:border-safety-500"
        />
        <Button onClick={() => run()} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Estimate'}
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => {
              setText(ex);
              run(ex);
            }}
            className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 hover:text-white border border-slate-700"
          >
            {ex}
          </button>
        ))}
      </div>
      {error && <div className="text-xs text-red-400">{error}</div>}

      {result && (
        <div className="rounded-2xl bg-charcoal-950 border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-sm font-bold text-white">{result.summary}</div>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${result.source === 'gemini' ? 'bg-blue-500/15 text-blue-300' : 'bg-slate-700 text-slate-300'}`}>
              {result.source === 'gemini' ? 'Parsed by Gemini' : 'Offline parser'}
            </span>
          </div>
          <div className="space-y-2">
            {result.lines.map((l) => {
              const m = getMaterial(l.materialKey);
              return (
                <div key={l.materialKey} className="flex items-center gap-3 text-xs">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-100">{m.name}</div>
                    <div className="text-[10px] text-slate-500 truncate">{l.basis}</div>
                  </div>
                  <input
                    type="number"
                    value={qty[l.materialKey] ?? 0}
                    onChange={(e) => setQty({ ...qty, [l.materialKey]: Math.max(0, Number(e.target.value)) })}
                    className="w-24 rounded-lg border border-slate-700 bg-charcoal-900 px-2 py-1 text-right text-white"
                  />
                  <span className="w-16 text-slate-400">{m.unit}</span>
                </div>
              );
            })}
          </div>
          <div className="text-[10px] text-slate-500 flex gap-1.5">
            <Info className="w-3 h-3 shrink-0 mt-0.5" />
            {result.assumptions.join('. ')}. Edit the quantities if needed.
          </div>
          <Button onClick={addAll} className="w-full">
            <span className="flex items-center justify-center gap-2"><ShoppingCart className="w-4 h-4" /> Add all to cart</span>
          </Button>
        </div>
      )}
    </div>
  );
}
