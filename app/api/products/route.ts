import { NextResponse } from 'next/server';
import { MATERIALS, SEED_LISTINGS, SEED_USERS } from '@/lib/mock-data';

export const dynamic = 'force-dynamic';

// Catalog with offers from verified suppliers only (seed data).
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const verified = SEED_USERS.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED');

  const materials = MATERIALS.filter((m) => !category || category === 'ALL' || m.category === category).map((m) => ({
    ...m,
    offers: SEED_LISTINGS.filter((l) => l.materialKey === m.key && verified.some((v) => v.id === l.supplierId)).map((l) => ({
      supplierId: l.supplierId,
      supplierName: verified.find((v) => v.id === l.supplierId)!.companyName,
      pricePerUnit: l.pricePerUnit,
      inStockQty: l.inStockQty,
    })),
  }));

  return NextResponse.json({ success: true, count: materials.length, materials });
}
