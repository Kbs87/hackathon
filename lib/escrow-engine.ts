import {
  AuditLog,
  ChapaPayment,
  EscrowBreakdown,
  EscrowTransaction,
  LaborBooking,
  Order,
  OrderItem,
  OrderStatus,
  Role,
  RouteResult,
} from './types';

export const SUPPLIER_FEE_RATE = 0.05;

const round2 = (n: number) => Math.round(n * 100) / 100;

let idCounter = 0;
export function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function calculateEscrowBreakdown(
  materialCost: number,
  deliveryFee: number,
  laborCost: number
): EscrowBreakdown {
  const supplierGross = materialCost + deliveryFee;
  const supplierFee = round2(supplierGross * SUPPLIER_FEE_RATE);
  return {
    materialCost: round2(materialCost),
    deliveryFee: round2(deliveryFee),
    laborCost: round2(laborCost),
    totalHeld: round2(supplierGross + laborCost),
    supplierFee,
    supplierPayout: round2(supplierGross - supplierFee),
    agentPayout: round2(laborCost),
    platformFee: supplierFee,
  };
}

export function generate4DigitOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function log(
  order: Pick<Order, 'id'>,
  actorRole: Role | 'SYSTEM',
  actorName: string,
  action: string,
  details: string,
  timestamp: string
): AuditLog {
  return { id: makeId('log'), orderId: order.id, actorRole, actorName, action, details, timestamp };
}

function transition(order: Order, status: OrderStatus, entry: AuditLog, extra: Partial<Order> = {}): Order {
  return {
    ...order,
    ...extra,
    status,
    auditLogs: [...order.auditLogs, entry],
    updatedAt: entry.timestamp,
  };
}

function guard(order: Order, allowed: OrderStatus[], action: string) {
  if (allowed.indexOf(order.status) === -1) {
    throw new Error(`Cannot ${action} while the order is ${order.status}.`);
  }
}

export interface NewOrderInput {
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  supplierId: string;
  supplierName: string;
  siteLocationId: string;
  siteAddress: string;
  route: RouteResult;
  items: OrderItem[];
  deliveryFee: number;
  labor?: LaborBooking;
}

/**
 * The buyer paid the full amount through Chapa. BuildLink records the money as HELD.
 * Nothing goes to the supplier or agent until the buyer's OTP is verified.
 */
export function holdPayment(input: NewOrderInput, chapa: ChapaPayment): Order {
  const materialCost = input.items.reduce((s, i) => s + i.subtotal, 0);
  const breakdown = calculateEscrowBreakdown(materialCost, input.deliveryFee, input.labor?.cost || 0);
  const id = makeId('order');
  const ts = chapa.paidAt;

  const heldTxn: EscrowTransaction = {
    id: makeId('txn'),
    orderId: id,
    type: 'CHAPA_COLLECTION_HELD',
    recipientName: 'BuildLink escrow (held)',
    reference: chapa.txRef,
    amount: breakdown.totalHeld,
    status: 'HELD',
    note: `Full payment collected through Chapa (${chapa.channel}) and held until delivery OTP`,
    timestamp: ts,
  };

  const order: Order = {
    id,
    orderNumber: input.orderNumber,
    buyerId: input.buyerId,
    buyerName: input.buyerName,
    buyerPhone: input.buyerPhone,
    supplierId: input.supplierId,
    supplierName: input.supplierName,
    siteLocationId: input.siteLocationId,
    siteAddress: input.siteAddress,
    route: input.route,
    items: input.items,
    labor: input.labor,
    breakdown,
    otpCode: generate4DigitOTP(),
    status: 'PAID_HELD',
    chapa,
    transactions: [heldTxn],
    auditLogs: [],
    createdAt: ts,
    updatedAt: ts,
  };

  order.auditLogs.push(
    log(order, 'BUYER', input.buyerName, 'ORDER_PAID_HELD',
      `Paid ${breakdown.totalHeld} ETB via Chapa [${chapa.txRef}]. Funds held by BuildLink.`, ts)
  );
  if (input.labor) {
    order.auditLogs.push(
      log(order, 'SYSTEM', 'BuildLink', 'LABOR_REQUESTED',
        `${input.labor.workersRequested} workers requested from agent ${input.labor.agentName} at a fixed ${input.labor.cost} ETB.`, ts)
    );
  }
  return order;
}

export function acceptOrder(order: Order, actorName: string): Order {
  guard(order, ['PAID_HELD'], 'accept');
  const ts = new Date().toISOString();
  return transition(order, 'ACCEPTED',
    log(order, 'SUPPLIER', actorName, 'ORDER_ACCEPTED', 'Supplier accepted the order and is loading the truck.', ts));
}

export function startDelivery(order: Order, actorName: string): Order {
  guard(order, ['ACCEPTED'], 'start delivery');
  const ts = new Date().toISOString();
  return transition(order, 'IN_TRANSIT',
    log(order, 'SUPPLIER', actorName, 'DELIVERY_STARTED',
      `Truck left the yard on the shortest route (${order.route.distanceKm} km, about ${order.route.etaMinutes} min).`, ts));
}

export function markArrived(order: Order, actorName: string): Order {
  guard(order, ['IN_TRANSIT'], 'mark arrived');
  const ts = new Date().toISOString();
  return transition(order, 'ARRIVED',
    log(order, 'SUPPLIER', actorName, 'ARRIVED_AT_SITE',
      `Truck at ${order.siteAddress}. Waiting for the buyer to inspect and enter the OTP.`, ts));
}

export function assignWorkers(order: Order, workerIds: string[], actorName: string): Order {
  if (!order.labor) throw new Error('This order has no labor booking.');
  if (workerIds.length !== order.labor.workersRequested) {
    throw new Error(`Select exactly ${order.labor.workersRequested} workers.`);
  }
  const ts = new Date().toISOString();
  const entry = log(order, 'AGENT', actorName, 'WORKERS_ASSIGNED', `${workerIds.length} workers assigned to the site.`, ts);
  return {
    ...order,
    labor: { ...order.labor, assignedWorkerIds: workerIds, status: 'ASSIGNED' },
    auditLogs: [...order.auditLogs, entry],
    updatedAt: ts,
  };
}

export function markCrewOnSite(order: Order, actorName: string): Order {
  if (!order.labor || order.labor.status !== 'ASSIGNED') throw new Error('Assign workers first.');
  const ts = new Date().toISOString();
  const entry = log(order, 'AGENT', actorName, 'CREW_ON_SITE', 'Offloading crew arrived at the site.', ts);
  return {
    ...order,
    labor: { ...order.labor, status: 'ON_SITE' },
    auditLogs: [...order.auditLogs, entry],
    updatedAt: ts,
  };
}

function payoutTransactions(order: Order, refBase: string, ts: string, supplierName: string): EscrowTransaction[] {
  const txns: EscrowTransaction[] = [
    {
      id: makeId('txn'),
      orderId: order.id,
      type: 'TRANSFER_SUPPLIER',
      recipientName: supplierName,
      reference: `${refBase}-SUP`,
      amount: order.breakdown.supplierPayout,
      status: 'RELEASED',
      note: 'Chapa transfer: materials and delivery minus 5% platform fee',
      timestamp: ts,
    },
  ];
  if (order.labor && order.breakdown.agentPayout > 0) {
    txns.push({
      id: makeId('txn'),
      orderId: order.id,
      type: 'TRANSFER_AGENT',
      recipientName: order.labor.agentName,
      reference: `${refBase}-AGT`,
      amount: order.breakdown.agentPayout,
      status: 'RELEASED',
      note: `Chapa transfer: ${order.labor.workersRequested} workers, paid in full`,
      timestamp: ts,
    });
  }
  txns.push({
    id: makeId('txn'),
    orderId: order.id,
    type: 'PLATFORM_FEE',
    recipientName: 'BuildLink treasury',
    reference: `${refBase}-FEE`,
    amount: order.breakdown.platformFee,
    status: 'RELEASED',
    note: '5% marketplace fee on materials and delivery',
    timestamp: ts,
  });
  return txns;
}

function markHeldAs(order: Order, status: 'RELEASED' | 'REFUNDED'): EscrowTransaction[] {
  return order.transactions.map((t) => (t.type === 'CHAPA_COLLECTION_HELD' ? { ...t, status } : t));
}

/** The buyer inspected the goods and entered the OTP: release the held funds. */
export function verifyOtpAndRelease(order: Order, inputOtp: string): { success: boolean; message: string; order?: Order } {
  if (order.status !== 'ARRIVED') {
    return { success: false, message: 'The OTP can be entered only after the truck arrives at the site.' };
  }
  if (order.otpCode !== inputOtp.trim()) {
    return { success: false, message: 'Wrong OTP. Check the code sent to the buyer phone.' };
  }
  const ts = new Date().toISOString();
  const refBase = `TRF-${Math.floor(100000 + Math.random() * 900000)}`;
  const payouts = payoutTransactions(order, refBase, ts, order.supplierName);
  const entries = [
    log(order, 'BUYER', order.buyerName, 'OTP_VERIFIED', 'Buyer inspected the delivery and entered the correct OTP.', ts),
    log(order, 'SYSTEM', 'BuildLink escrow', 'FUNDS_RELEASED',
      `Released ${order.breakdown.supplierPayout} ETB to ${order.supplierName}` +
        (order.labor ? `, ${order.breakdown.agentPayout} ETB to ${order.labor.agentName}` : '') +
        `, fee ${order.breakdown.platformFee} ETB.`, ts),
  ];
  return {
    success: true,
    message: 'Delivery confirmed. Funds released through Chapa transfers.',
    order: {
      ...order,
      status: 'RELEASED',
      transactions: [...markHeldAs(order, 'RELEASED'), ...payouts],
      auditLogs: [...order.auditLogs, ...entries],
      updatedAt: ts,
    },
  };
}

/** The buyer rejected the goods. Money stays held for the admin. */
export function rejectDelivery(order: Order, reason: string): Order {
  guard(order, ['ARRIVED'], 'reject the delivery');
  const ts = new Date().toISOString();
  return transition(order, 'DISPUTED',
    log(order, 'BUYER', order.buyerName, 'DELIVERY_REJECTED', `Buyer rejected the delivery: ${reason}. Funds stay held.`, ts),
    { dispute: { reason, raisedAt: ts } });
}

export function refundOrder(order: Order, adminName: string): Order {
  guard(order, ['DISPUTED'], 'refund');
  const ts = new Date().toISOString();
  const refund: EscrowTransaction = {
    id: makeId('txn'),
    orderId: order.id,
    type: 'REFUND_BUYER',
    recipientName: order.buyerName,
    reference: `RFD-${Math.floor(100000 + Math.random() * 900000)}`,
    amount: order.breakdown.totalHeld,
    status: 'REFUNDED',
    note: 'Chapa refund to the buyer after admin review',
    timestamp: ts,
  };
  return {
    ...order,
    status: 'REFUNDED',
    transactions: [...markHeldAs(order, 'REFUNDED'), refund],
    dispute: { ...order.dispute!, resolution: 'REFUNDED', resolvedBy: adminName },
    auditLogs: [...order.auditLogs, log(order, 'ADMIN', adminName, 'DISPUTE_REFUNDED', `Refunded ${order.breakdown.totalHeld} ETB to the buyer.`, ts)],
    updatedAt: ts,
  };
}

export function releaseDisputed(order: Order, adminName: string): Order {
  guard(order, ['DISPUTED'], 'release');
  const ts = new Date().toISOString();
  const refBase = `TRF-${Math.floor(100000 + Math.random() * 900000)}`;
  return {
    ...order,
    status: 'RELEASED',
    transactions: [...markHeldAs(order, 'RELEASED'), ...payoutTransactions(order, refBase, ts, order.supplierName)],
    dispute: { ...order.dispute!, resolution: 'RELEASED', resolvedBy: adminName },
    auditLogs: [...order.auditLogs, log(order, 'ADMIN', adminName, 'DISPUTE_RELEASED', 'Admin reviewed the dispute and released the funds.', ts)],
    updatedAt: ts,
  };
}

export const ORDER_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PAID_HELD', label: 'Paid and held' },
  { status: 'ACCEPTED', label: 'Supplier accepted' },
  { status: 'IN_TRANSIT', label: 'On the way' },
  { status: 'ARRIVED', label: 'At site, OTP' },
  { status: 'RELEASED', label: 'Funds released' },
];

export function stepIndex(status: OrderStatus): number {
  if (status === 'DISPUTED') return 3;
  if (status === 'REFUNDED') return 4;
  const i = ORDER_STEPS.findIndex((s) => s.status === status);
  return i === -1 ? 0 : i;
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PAID_HELD: 'Paid, held',
  ACCEPTED: 'Accepted',
  IN_TRANSIT: 'In transit',
  ARRIVED: 'Arrived, awaiting OTP',
  RELEASED: 'Released',
  DISPUTED: 'Disputed, held',
  REFUNDED: 'Refunded',
};
