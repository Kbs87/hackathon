import { NextResponse } from 'next/server';
import { MOCK_PRODUCTS } from '@/lib/mock-data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');

  let filtered = MOCK_PRODUCTS;
  if (category && category !== 'ALL') {
    filtered = filtered.filter((p) => p.category === category);
  }

  return NextResponse.json({
    success: true,
    count: filtered.length,
    products: filtered
  });
}
