import { NextResponse } from 'next/server';
import { matchNearestIsuzuTrucks } from '@/lib/virtual-tara';
import { ADDIS_LOCATIONS, MOCK_TRUCKS } from '@/lib/mock-data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get('lat') || '9.0054'); // default Bole
  const lng = parseFloat(searchParams.get('lng') || '38.7836');
  const weight = parseFloat(searchParams.get('weight') || '5.0');
  const volume = parseFloat(searchParams.get('volume') || '6.0');

  const matches = matchNearestIsuzuTrucks(lat, lng, weight, volume);

  return NextResponse.json({
    success: true,
    destination: { lat, lng },
    totalAvailableTrucks: MOCK_TRUCKS.length,
    hubs: ADDIS_LOCATIONS.filter((l) => l.type === 'FREIGHT_TARA'),
    matches
  });
}
