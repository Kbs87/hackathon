import { NextResponse } from 'next/server';
import type { MarketAnalysis, MarketInsight } from '@/lib/market';

export const dynamic = 'force-dynamic';

const PROMPT = `You are a construction materials market analyst for Addis Ababa, Ethiopia.
You receive a JSON market snapshot computed from verified supplier listings (prices in ETB) and rule-based insights.
Return JSON only: {"headline": string, "summary": string, "tips": string[]}.
- headline: under 90 characters, the single most useful takeaway for a buyer today.
- summary: 2 sentences, plain English, mention concrete numbers from the snapshot.
- tips: up to 3 short practical buying suggestions not already covered by the insights (site logistics, timing, quality checks at the gate).
Never invent prices or suppliers that are not in the snapshot.`;

async function narrate(analysis: MarketAnalysis, snapshot: unknown) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${PROMPT}\n\nSnapshot: ${JSON.stringify({ snapshot, analysis })}` }] }],
        generationConfig: { temperature: 0.3, responseMimeType: 'application/json' },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    const out = JSON.parse(raw);
    if (typeof out?.headline !== 'string' || typeof out?.summary !== 'string') return null;
    const tips: string[] = Array.isArray(out.tips) ? out.tips.filter((t: unknown) => typeof t === 'string').slice(0, 3) : [];
    return { headline: out.headline.slice(0, 140), summary: out.summary.slice(0, 500), tips };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const { analysis, snapshot } = (await request.json()) as { analysis?: MarketAnalysis; snapshot?: unknown };
  if (!analysis?.insights) {
    return NextResponse.json({ success: false, error: 'Missing market analysis' }, { status: 400 });
  }
  const ai = await narrate(analysis, snapshot);
  if (!ai) return NextResponse.json({ success: true, analysis });

  const tips: MarketInsight[] = ai.tips.map((t, i) => ({ id: `ai-tip-${i}`, kind: 'AI_TIP', title: 'AI suggestion', body: t }));
  return NextResponse.json({
    success: true,
    analysis: { ...analysis, headline: ai.headline, summary: ai.summary, insights: [...analysis.insights, ...tips], source: 'gemini' },
  });
}
