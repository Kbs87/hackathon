import { NextResponse } from 'next/server';
import { GEMINI_EXTRACTION_PROMPT, estimateMaterials, parseJobFallback, sanitizeJob, EstimateJob } from '@/lib/estimator';

export const dynamic = 'force-dynamic';

async function extractWithGemini(text: string): Promise<EstimateJob | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${GEMINI_EXTRACTION_PROMPT}\n\nUser request: ${text}` }] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json' },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!raw) return null;
    return sanitizeJob(JSON.parse(raw));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  const { text = '' } = await request.json();
  if (!text.trim()) {
    return NextResponse.json({ success: false, error: 'Describe the job first.' }, { status: 400 });
  }
  let source: 'gemini' | 'fallback' = 'gemini';
  let job = await extractWithGemini(text);
  if (!job) {
    source = 'fallback';
    job = parseJobFallback(text);
  }
  if (!job) {
    return NextResponse.json(
      { success: false, error: 'Could not read the dimensions. Try: "wall 6 m long, 3 m high, 20 cm blocks".' },
      { status: 422 }
    );
  }
  return NextResponse.json({ success: true, source, ...estimateMaterials(job) });
}
