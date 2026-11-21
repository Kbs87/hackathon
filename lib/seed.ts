import { DEMO_PASSWORD, SEED_LISTINGS, SEED_USERS, getMaterial } from './mock-data';
import { hashPassword } from './auth';
import {
  acceptOrder,
  assignWorkers,
  holdPayment,
  markArrived,
  markCrewOnSite,
  rejectDelivery,
  startDelivery,
  verifyOtpAndRelease,
} from './escrow-engine';
import { deliveryFee, shortestPath } from './routing';
import { AuditLog, Order, OrderItem, SupplierListing, UserAccount } from './types';

function item(materialKey: string, quantity: number, unitPrice: number): OrderItem {
  const m = getMaterial(materialKey);
  return { materialKey, name: m.name, unit: m.unit, quantity, unitPrice, subtotal: quantity * unitPrice };
}

function buildSeedOrders(users: UserAccount[]): Order[] {
  const buyer = users.find((u) => u.id === 'user-buyer-1')!;
  const s1 = users.find((u) => u.id === 'user-supplier-1')!;
  const s3 = users.find((u) => u.id === 'user-supplier-3')!;
  const agent = users.find((u) => u.id === 'user-agent-1')!;

  // A completed order so the dashboards show released money
  const route1 = shortestPath(s1.supplier!.yardLocationId, 'loc-bole');
  let done = holdPayment(
    {
      orderNumber: 'BL-2026-101',
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerPhone: buyer.phone,
      supplierId: s1.id,
      supplierName: s1.supplier!.businessName,
      siteLocationId: 'loc-bole',
      siteAddress: 'Bole Bulbula, Site 4 (G+7 tower)',
      route: route1,
      items: [item('CEMENT_OPC_425', 100, 1180), item('REBAR_12', 800, 145)],
      deliveryFee: deliveryFee(s1.supplier!.baseDeliveryFee, s1.supplier!.ratePerKm, route1.distanceKm),
      labor: {
        agentId: agent.id,
        agentName: agent.name,
        agentPhone: agent.phone,
        workersRequested: 4,
        dailyRatePerWorker: agent.agent!.dailyRatePerWorker,
        cost: 4 * agent.agent!.dailyRatePerWorker,
        assignedWorkerIds: [],
        status: 'REQUESTED',
      },
    },
    { txRef: 'BL-CHAPA-41092231', channel: 'TELEBIRR', payerPhone: buyer.phone, paidAt: '2026-11-19T07:15:00.000Z' }
  );
  done = acceptOrder(done, s1.name);
  done = startDelivery(done, s1.name);
  done = assignWorkers(done, ['wk-1', 'wk-2', 'wk-3', 'wk-4'], agent.name);
  done = markArrived(done, s1.name);
  done = markCrewOnSite(done, agent.name);
  done = verifyOtpAndRelease(done, done.otpCode).order!;

  // A disputed order for the admin to resolve during the demo
  const route2 = shortestPath(s3.supplier!.yardLocationId, 'loc-cmc');
  let disputed = holdPayment(
    {
      orderNumber: 'BL-2026-102',
      buyerId: buyer.id,
      buyerName: buyer.name,
      buyerPhone: buyer.phone,
      supplierId: s3.id,
      supplierName: s3.supplier!.businessName,
      siteLocationId: 'loc-cmc',
      siteAddress: 'CMC, Michael Real Estate Block C',
      route: route2,
      items: [item('BLOCK_20', 800, 55)],
      deliveryFee: deliveryFee(s3.supplier!.baseDeliveryFee, s3.supplier!.ratePerKm, route2.distanceKm),
    },
    { txRef: 'BL-CHAPA-41097740', channel: 'CBE_BIRR', payerPhone: buyer.phone, paidAt: '2026-11-20T09:40:00.000Z' }
  );
  disputed = acceptOrder(disputed, s3.name);
  disputed = startDelivery(disputed, s3.name);
  disputed = markArrived(disputed, s3.name);
  disputed = rejectDelivery(disputed, 'About 120 blocks arrived cracked and the rest are 15 cm, not 20 cm');

  return [disputed, done];
}

export interface SeedState {
  users: UserAccount[];
  listings: SupplierListing[];
  orders: Order[];
  systemLogs: AuditLog[];
}

export async function buildSeedState(): Promise<SeedState> {
  const users = await Promise.all(
    SEED_USERS.map(async (u) => ({ ...u, passwordHash: await hashPassword(u.phone, DEMO_PASSWORD) }))
  );
  return {
    users,
    listings: SEED_LISTINGS.map((l) => ({ ...l })),
    orders: buildSeedOrders(users),
    systemLogs: [
      {
        id: 'log-seed-verify-1',
        userId: 'user-supplier-4',
        actorRole: 'SUPPLIER',
        actorName: 'Kebede Wolde',
        action: 'VERIFICATION_SUBMITTED',
        details: 'Kaliti Steel Traders submitted TIN, trade license, Fayda eKYC and bank details.',
        timestamp: '2026-11-21T07:30:00.000Z',
      },
    ],
  };
}
