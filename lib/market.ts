import { ADDIS_LOCATIONS, MATERIALS, getLocation, getMaterial } from './mock-data';
import { deliveryFee, shortestPath } from './routing';
import { rankSupplierQuotes } from './quotes';
import { calculateDistanceKm } from './utils';
import { COLLECTIONS, ModelKind, kindOf } from './storefront';
import { CartItem, Material, ProductCategory, SupplierListing, UserAccount } from './types';

export const CATEGORY_LABEL: Record<string, { label: string; amharic: string }> = {
  CEMENT: { label: 'Cement', amharic: 'ሲሚንቶ' },
  BLOCKS: { label: 'Blocks', amharic: 'ብሎኬት' },
  SAND: { label: 'Sand', amharic: 'አሸዋ' },
  AGGREGATE: { label: 'Aggregate', amharic: 'ገረጋንቲ' },
  STEEL_REBAR: { label: 'Steel', amharic: 'ብረት' },
  ROOFING: { label: 'Roofing', amharic: 'ቆርቆሮ' },
  TIMBER: { label: 'Timber', amharic: 'እንጨት' },
  PLUMBING: { label: 'Plumbing', amharic: 'ቧንቧ' },
  ELECTRICAL: { label: 'Electrical', amharic: 'ኤሌክትሪክ' },
  FINISHING: { label: 'Paint & finishing', amharic: 'ቀለም' },
  TILES: { label: 'Tiles', amharic: 'ሴራሚክ' },
};

export const ALL_CATEGORIES = Object.keys(CATEGORY_LABEL) as ProductCategory[];

/** Quantity a typical Addis site orders at once, used to compare delivered prices */
const TYPICAL_QTY: Record<string, number> = {
  CEMENT: 50,
  BLOCKS: 1000,
  SAND: 5,
  AGGREGATE: 5,
  STEEL_REBAR: 1000,
  ROOFING: 60,
  TIMBER: 50,
  PLUMBING: 20,
  ELECTRICAL: 5,
  FINISHING: 10,
  TILES: 100,
};

export function typicalQty(m: Material): number {
  return TYPICAL_QTY[m.category] || 10;
}

export function modelKindFor(materialKey: string): ModelKind {
  const c = COLLECTIONS.find((x) => x.materialKeys.includes(materialKey));
  return c ? kindOf(c, materialKey) : 'CEMENT_BAG';
}

export function stepFor(materialKey: string): number {
  return COLLECTIONS.find((c) => c.materialKeys.includes(materialKey))?.step || 1;
}

export interface SupplierOffer {
  supplierId: string;
  supplierName: string;
  yardName: string;
  rating: number;
  pricePerUnit: number;
  inStockQty: number;
  minOrderQty: number;
  distanceKm: number;
  etaMinutes: number;
  deliveryFee: number;
}

export interface ProductMarket {
  material: Material;
  offers: SupplierOffer[]; // cheapest first
  cheapest: SupplierOffer | null;
  nearest: SupplierOffer | null;
  avgPrice: number;
  spreadPct: number;
  savingsPct: number;
  totalStock: number;
}

export function buildMarket(users: UserAccount[], listings: SupplierListing[], siteLocationId: string): ProductMarket[] {
  const suppliers = users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.supplier);
  return MATERIALS.map((material) => {
    const offers: SupplierOffer[] = [];
    suppliers.forEach((s) => {
      const l = listings.find((x) => x.supplierId === s.id && x.materialKey === material.key && x.inStockQty > 0);
      if (!l) return;
      const p = s.supplier!;
      const route = shortestPath(p.yardLocationId, siteLocationId);
      offers.push({
        supplierId: s.id,
        supplierName: p.businessName,
        yardName: getLocation(p.yardLocationId).name,
        rating: s.rating,
        pricePerUnit: l.pricePerUnit,
        inStockQty: l.inStockQty,
        minOrderQty: l.minOrderQty,
        distanceKm: route.distanceKm,
        etaMinutes: route.etaMinutes,
        deliveryFee: deliveryFee(p.baseDeliveryFee, p.ratePerKm, route.distanceKm),
      });
    });
    offers.sort((a, b) => a.pricePerUnit - b.pricePerUnit || a.distanceKm - b.distanceKm);
    const prices = offers.map((o) => o.pricePerUnit);
    const cheapest = offers[0] || null;
    const nearest = offers.length ? offers.reduce((n, o) => (o.distanceKm < n.distanceKm ? o : n), offers[0]) : null;
    const avgPrice = prices.length ? prices.reduce((s, p) => s + p, 0) / prices.length : 0;
    return {
      material,
      offers,
      cheapest,
      nearest,
      avgPrice,
      spreadPct: prices.length > 1 ? Math.round(((Math.max(...prices) - Math.min(...prices)) / Math.min(...prices)) * 100) : 0,
      savingsPct: cheapest ? Math.max(0, Math.round(((material.delalaAvgPrice - cheapest.pricePerUnit) / material.delalaAvgPrice) * 100)) : 0,
      totalStock: offers.reduce((s, o) => s + o.inStockQty, 0),
    };
  });
}

export function deliveredCost(o: SupplierOffer, qty: number): number {
  return o.pricePerUnit * qty + o.deliveryFee;
}

/** Closest named Addis hub to a GPS point */
export function nearestHub(lat: number, lng: number): string {
  let best = ADDIS_LOCATIONS[0];
  let bestKm = Infinity;
  ADDIS_LOCATIONS.forEach((l) => {
    const km = calculateDistanceKm(lat, lng, l.lat, l.lng);
    if (km < bestKm) {
      bestKm = km;
      best = l;
    }
  });
  return best.id;
}

/* ------------------------------ Market analysis ----------------------------- */

export type InsightKind = 'BUY_NOW' | 'SPREAD' | 'NEARBY' | 'BUNDLE' | 'SUBSTITUTE' | 'STOCK' | 'TIMING' | 'AI_TIP';

export interface MarketInsight {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  impactEtb?: number;
  action?: { label: string; materialKey: string; qty: number };
}

export interface MarketAnalysis {
  headline: string;
  summary: string;
  avgSavingsPct: number;
  categories: { category: ProductCategory; label: string; savingsPct: number; spreadPct: number }[];
  insights: MarketInsight[];
  source: 'buildlink' | 'gemini';
  siteName: string;
}

const etb = (n: number) => `ETB ${Math.round(n).toLocaleString('en-US')}`;

export function analyzeMarket(
  market: ProductMarket[],
  ctx: { cart: CartItem[]; users: UserAccount[]; listings: SupplierListing[]; siteLocationId: string }
): MarketAnalysis {
  const site = getLocation(ctx.siteLocationId);
  const live = market.filter((m) => m.cheapest);
  const insights: MarketInsight[] = [];
  const avgSavingsPct = live.length ? Math.round(live.reduce((s, m) => s + m.savingsPct, 0) / live.length) : 0;

  const categories = Object.keys(CATEGORY_LABEL)
    .map((c) => {
      const items = live.filter((m) => m.material.category === c);
      if (!items.length) return null;
      return {
        category: c as ProductCategory,
        label: CATEGORY_LABEL[c].label,
        savingsPct: Math.round(items.reduce((s, m) => s + m.savingsPct, 0) / items.length),
        spreadPct: Math.max(...items.map((m) => m.spreadPct)),
      };
    })
    .filter(Boolean) as MarketAnalysis['categories'];

  // Best deal against the broker price
  const bestDeal = [...live].sort((a, b) => b.savingsPct - a.savingsPct)[0];
  if (bestDeal && bestDeal.savingsPct > 0) {
    const q = typicalQty(bestDeal.material);
    insights.push({
      id: 'buy-now',
      kind: 'BUY_NOW',
      title: `Strongest deal: ${bestDeal.material.name}`,
      body: `${bestDeal.savingsPct}% below the broker average. ${q.toLocaleString()} ${bestDeal.material.unit} from ${bestDeal.cheapest!.supplierName} saves about ${etb(
        (bestDeal.material.delalaAvgPrice - bestDeal.cheapest!.pricePerUnit) * q
      )} compared with buying through a delala.`,
      impactEtb: (bestDeal.material.delalaAvgPrice - bestDeal.cheapest!.pricePerUnit) * q,
      action: { label: `Add ${q.toLocaleString()} ${bestDeal.material.unit}`, materialKey: bestDeal.material.key, qty: q },
    });
  }

  // Cheapest per unit is not always cheapest delivered
  const nearbyWins = live
    .map((m) => {
      const q = typicalQty(m.material);
      const byDelivered = [...m.offers].sort((a, b) => deliveredCost(a, q) - deliveredCost(b, q));
      const winner = byDelivered[0];
      const cheapest = m.cheapest!;
      if (winner.supplierId === cheapest.supplierId) return null;
      return { m, q, winner, cheapest, saved: deliveredCost(cheapest, q) - deliveredCost(winner, q) };
    })
    .filter(Boolean)
    .sort((a, b) => b!.saved - a!.saved)[0];
  if (nearbyWins) {
    const { m, q, winner, cheapest, saved } = nearbyWins;
    insights.push({
      id: 'nearby',
      kind: 'NEARBY',
      title: `Closer beats cheaper for ${m.material.name}`,
      body: `${cheapest.supplierName} has the lowest unit price, but ${winner.supplierName} is ${winner.distanceKm} km from ${site.name} versus ${
        cheapest.distanceKm
      } km. For ${q.toLocaleString()} ${m.material.unit} delivered, the closer yard is ${etb(saved)} cheaper and about ${Math.max(
        0,
        cheapest.etaMinutes - winner.etaMinutes
      )} minutes faster.`,
      impactEtb: saved,
    });
  }

  // Large price gap between suppliers
  const widest = [...live].filter((m) => m.offers.length > 1).sort((a, b) => b.spreadPct - a.spreadPct)[0];
  if (widest && widest.spreadPct >= 3) {
    const priciest = widest.offers[widest.offers.length - 1];
    insights.push({
      id: 'spread',
      kind: 'SPREAD',
      title: `Compare before you buy ${widest.material.name}`,
      body: `Verified prices differ by ${widest.spreadPct}%: from ${etb(widest.cheapest!.pricePerUnit)} at ${widest.cheapest!.supplierName} to ${etb(
        priciest.pricePerUnit
      )} at ${priciest.supplierName}. Checkout ranks every supplier by total delivered cost automatically.`,
    });
  }

  // Cheaper substitutes that are fit for purpose
  const sub = (premium: string, value: string, use: string, keep: string) => {
    const a = market.find((m) => m.material.key === premium)?.cheapest;
    const b = market.find((m) => m.material.key === value)?.cheapest;
    if (!a || !b || b.pricePerUnit >= a.pricePerUnit) return;
    const vm = getMaterial(value);
    const q = typicalQty(vm);
    insights.push({
      id: `sub-${value}`,
      kind: 'SUBSTITUTE',
      title: `Use ${vm.name} for ${use}`,
      body: `${vm.name} is ${etb(a.pricePerUnit - b.pricePerUnit)} cheaper per ${vm.unit} than ${getMaterial(premium).name}. ${keep} and switch for ${use}: about ${etb(
        (a.pricePerUnit - b.pricePerUnit) * q
      )} saved per ${q.toLocaleString()} ${vm.unit}.`,
      impactEtb: (a.pricePerUnit - b.pricePerUnit) * q,
      action: { label: `Add ${q.toLocaleString()} ${vm.unit}`, materialKey: value, qty: q },
    });
  };
  sub('CEMENT_OPC_425', 'CEMENT_PPC_325', 'masonry and plaster', 'Keep the stronger grade for slabs and columns');
  sub('BLOCK_15', 'BLOCK_10', 'internal partition walls', 'Keep 15 cm blocks for external walls');
  sub('ROOF_G28', 'ROOF_G32', 'site sheds and temporary fences', 'Keep the thicker gauge on the permanent roof');
  sub('TILE_PORCELAIN', 'TILE_CERAMIC', 'bedrooms and low-traffic floors', 'Keep porcelain for kitchens, halls and shop floors');

  // One supplier for the whole cart saves extra delivery trips
  if (ctx.cart.length > 1) {
    const quotes = rankSupplierQuotes(ctx.cart, ctx.users, ctx.listings, ctx.siteLocationId);
    const one = quotes.find((q) => q.canFulfill);
    if (one) {
      const split = ctx.cart.reduce((s, c) => {
        const m = market.find((x) => x.material.key === c.materialKey)?.cheapest;
        return m ? s + deliveredCost(m, c.quantity) : s;
      }, 0);
      insights.push({
        id: 'bundle',
        kind: 'BUNDLE',
        title: `Order your whole cart from ${one.supplier.supplier!.businessName}`,
        body:
          split > one.total
            ? `They stock all ${ctx.cart.length} items. One truck and one delivery fee comes to ${etb(one.total)}, ${etb(split - one.total)} less than buying each item from its cheapest supplier with separate deliveries.`
            : `They stock all ${ctx.cart.length} items, so you get a single truck and one OTP release for ${etb(one.total)} delivered to ${site.name}.`,
        impactEtb: Math.max(0, split - one.total),
      });
    }
  } else {
    const allRounder = ctx.users
      .filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended && u.supplier)
      .map((u) => ({ u, n: ctx.listings.filter((l) => l.supplierId === u.id && l.inStockQty > 0).length, km: shortestPath(u.supplier!.yardLocationId, ctx.siteLocationId).distanceKm }))
      .sort((a, b) => b.n - a.n || a.km - b.km)[0];
    if (allRounder) {
      insights.push({
        id: 'bundle',
        kind: 'BUNDLE',
        title: 'Bundle to pay one delivery fee',
        body: `${allRounder.u.supplier!.businessName} stocks ${allRounder.n} of our ${MATERIALS.length} materials and is ${allRounder.km} km from ${site.name}. Putting cement, blocks and sand in one order avoids paying for several trucks.`,
      });
    }
  }

  // Thin supply close to the site
  const thin = live
    .map((m) => ({ m, nearStock: m.offers.filter((o) => o.distanceKm <= 8).reduce((s, o) => s + o.inStockQty, 0) }))
    .filter((x) => x.nearStock < typicalQty(x.m.material) * 20)
    .sort((a, b) => a.nearStock / typicalQty(a.m.material) - b.nearStock / typicalQty(b.m.material))[0];
  if (thin) {
    insights.push({
      id: 'stock',
      kind: 'STOCK',
      title: `${thin.m.material.name} is scarce near ${site.name}`,
      body:
        thin.nearStock > 0
          ? `Only ${thin.nearStock.toLocaleString()} ${thin.m.material.unit} is in stock within 8 km. Book large quantities early, or accept a longer delivery from ${thin.m.cheapest!.yardName}.`
          : `No verified yard within 8 km has it. The nearest stock is ${thin.m.nearest!.distanceKm} km away at ${thin.m.nearest!.yardName}, so plan for about ${thin.m.nearest!.etaMinutes} minutes of delivery.`,
    });
  }

  // Cheaper sellers going through verification
  const pendingIds = new Set(ctx.users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'PENDING_VERIFICATION').map((u) => u.id));
  const pending = ctx.listings.filter((l) => pendingIds.has(l.supplierId));
  const undercut = pending
    .map((l) => ({ l, m: market.find((x) => x.material.key === l.materialKey) }))
    .filter((x) => x.m?.cheapest && x.l.pricePerUnit < x.m.cheapest.pricePerUnit)
    .sort((a, b) => b.m!.cheapest!.pricePerUnit - b.l.pricePerUnit - (a.m!.cheapest!.pricePerUnit - a.l.pricePerUnit))[0];
  if (undercut) {
    const m = undercut.m!;
    insights.push({
      id: 'timing',
      kind: 'TIMING',
      title: `${m.material.name} prices may drop soon`,
      body: `A new supplier is going through TIN and Fayda verification with ${m.material.name} at ${etb(undercut.l.pricePerUnit)}, below today's best verified price of ${etb(
        m.cheapest!.pricePerUnit
      )}. If this part of the work can wait a few days, holding off may pay.`,
    });
  }

  const best = categories.length ? [...categories].sort((a, b) => b.savingsPct - a.savingsPct)[0] : null;
  return {
    headline: `Verified prices are ${avgSavingsPct}% below the broker average today`,
    summary: best
      ? `${best.label} is the best value right now, ${best.savingsPct}% under delala prices. Delivery estimates are calculated for ${site.name} by shortest road route.`
      : `Delivery estimates are calculated for ${site.name} by shortest road route.`,
    avgSavingsPct,
    categories,
    insights,
    source: 'buildlink',
    siteName: site.name,
  };
}
