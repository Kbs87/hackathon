import { NextResponse } from 'next/server';
import { ADDIS_LOCATIONS } from '@/lib/mock-data';
import { shortestPath } from '@/lib/routing';

export const dynamic = 'force-dynamic';

// GET /api/route/shortest?from=loc-gotera&to=loc-bole
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get('from') || 'loc-gotera';
  const to = searchParams.get('to') || 'loc-bole';
  const ids = ADDIS_LOCATIONS.map((l) => l.id);
  if (ids.indexOf(from) === -1 || ids.indexOf(to) === -1) {
    return NextResponse.json({ success: false, error: 'Unknown location id', locations: ids }, { status: 400 });
  }
  return NextResponse.json({ success: true, algorithm: 'dijkstra', route: shortestPath(from, to) });
}
