import { CartItem, OrderItem, RouteResult, SupplierListing, UserAccount } from './types';
import { getMaterial } from './mock-data';
import { deliveryFee, shortestPath } from './routing';

export interface SupplierQuote {
  supplier: UserAccount;
  route: RouteResult;
  items: OrderItem[];
  missing: string[];      // material keys this supplier cannot provide
  materialCost: number;
  deliveryFee: number;
  total: number;
  canFulfill: boolean;
  isCheapest: boolean;
  isFastest: boolean;
}

export function verifiedSuppliers(users: UserAccount[]): UserAccount[] {
  return users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.supplier);
}

/**
 * Smart ranking: for every verified supplier, price the whole cart with their listings,
 * add delivery priced by the shortest route from their yard, then sort by total and ETA.
 */
export function rankSupplierQuotes(
  cart: CartItem[],
  users: UserAccount[],
  listings: SupplierListing[],
  siteLocationId: string
): SupplierQuote[] {
  const quotes: SupplierQuote[] = verifiedSuppliers(users).map((supplier) => {
    const profile = supplier.supplier!;
    const route = shortestPath(profile.yardLocationId, siteLocationId);
    const items: OrderItem[] = [];
    const missing: string[] = [];
    cart.forEach((c) => {
      const listing = listings.find(
        (l) => l.supplierId === supplier.id && l.materialKey === c.materialKey && l.inStockQty >= c.quantity
      );
      const material = getMaterial(c.materialKey);
      if (!listing) {
        missing.push(c.materialKey);
        return;
      }
      items.push({
        materialKey: c.materialKey,
        name: material.name,
        unit: material.unit,
        quantity: c.quantity,
        unitPrice: listing.pricePerUnit,
        subtotal: listing.pricePerUnit * c.quantity,
      });
    });
    const materialCost = items.reduce((s, i) => s + i.subtotal, 0);
    const fee = deliveryFee(profile.baseDeliveryFee, profile.ratePerKm, route.distanceKm);
    return {
      supplier,
      route,
      items,
      missing,
      materialCost,
      deliveryFee: fee,
      total: materialCost + fee,
      canFulfill: missing.length === 0 && cart.length > 0,
      isCheapest: false,
      isFastest: false,
    };
  });

  quotes.sort((a, b) => {
    if (a.canFulfill !== b.canFulfill) return a.canFulfill ? -1 : 1;
    if (a.total !== b.total) return a.total - b.total;
    return a.route.etaMinutes - b.route.etaMinutes;
  });

  const able = quotes.filter((q) => q.canFulfill);
  if (able.length) {
    able[0].isCheapest = true;
    const fastest = able.reduce((best, q) => (q.route.etaMinutes < best.route.etaMinutes ? q : best), able[0]);
    fastest.isFastest = true;
  }
  return quotes;
}

/** Lowest price among verified suppliers, used on the catalog cards. */
export function bestPrice(materialKey: string, users: UserAccount[], listings: SupplierListing[]) {
  const ids = verifiedSuppliers(users).map((u) => u.id);
  const offers = listings.filter((l) => l.materialKey === materialKey && ids.indexOf(l.supplierId) !== -1);
  if (!offers.length) return null;
  const min = offers.reduce((m, l) => (l.pricePerUnit < m.pricePerUnit ? l : m), offers[0]);
  return { price: min.pricePerUnit, supplierCount: offers.length };
}
