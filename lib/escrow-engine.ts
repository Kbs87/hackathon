import { 
  ActiveOrder, 
  EscrowSplitBreakdown, 
  OrderStatus, 
  PaymentMethod, 
  EscrowTransactionRecord, 
  AuditLogRecord 
} from './types';

export function calculateEscrowBreakdown(
  materialCost: number,
  freightCost: number,
  laborCost: number
): EscrowSplitBreakdown {
  const totalOrderAmount = parseFloat((materialCost + freightCost + laborCost).toFixed(2));
  
  // Escrow Milestones
  const deposit20Amount = parseFloat((totalOrderAmount * 0.20).toFixed(2));
  const remaining80Amount = parseFloat((totalOrderAmount * 0.80).toFixed(2));
  
  // Logistics fuel advance (50% of freight fee)
  const driverFuelAdvance50Amount = parseFloat((freightCost * 0.50).toFixed(2));
  
  // Split Commissions & Net Payouts upon delivery & OTP verification
  const supplierFee = parseFloat((materialCost * 0.05).toFixed(2)); // 5% BuildLink marketplace fee
  const supplierPayout = parseFloat((materialCost - supplierFee).toFixed(2)); // 95%
  
  const driverCommissionFee = parseFloat((freightCost * 0.10).toFixed(2)); // 10% BuildLink logistics fee
  const driverTotalEarnings = parseFloat((freightCost - driverCommissionFee).toFixed(2)); // 90%
  const driverFinalPayoutAmount = parseFloat((driverTotalEarnings - driverFuelAdvance50Amount).toFixed(2)); // Remaining 40%
  
  const laborCrewPayout = parseFloat(laborCost.toFixed(2)); // 100% full wage protection
  const platformTreasuryTotal = parseFloat((supplierFee + driverCommissionFee).toFixed(2));

  return {
    materialCost,
    freightCost,
    laborCost,
    totalOrderAmount,
    deposit20Amount,
    remaining80Amount,
    driverFuelAdvance50Amount,
    driverFinalPayoutAmount,
    supplierPayout,
    supplierFee,
    driverTotalEarnings,
    driverCommissionFee,
    laborCrewPayout,
    platformTreasuryTotal
  };
}

export function generate4DigitOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

/**
 * Step 1: Deposit Payment
 * Buyer deposits 20%. Order is LOCKED in escrow.
 * Automatically dispatches 50% fuel advance to Isuzu Driver.
 */
export function lockOrderDeposit(
  order: ActiveOrder,
  paymentMethod: PaymentMethod,
  referenceCode: string
): ActiveOrder {
  const now = new Date().toISOString();
  
  const depositTxn: EscrowTransactionRecord = {
    id: `txn-dep-${Date.now()}`,
    orderId: order.id,
    transactionType: 'DEPOSIT_20',
    recipientType: 'ESCROW_VAULT',
    recipientName: 'BuildLink Secure Escrow Vault',
    paymentGateway: paymentMethod,
    referenceCode,
    amount: order.breakdown.deposit20Amount,
    status: 'LOCKED_IN_ESCROW',
    notes: '20% Buyer Escrow Commitment Locked',
    timestamp: now
  };

  const fuelAdvanceTxn: EscrowTransactionRecord = {
    id: `txn-fuel-${Date.now()}`,
    orderId: order.id,
    transactionType: 'FUEL_ADVANCE_50',
    recipientType: 'DRIVER',
    recipientName: order.driver ? `${order.driver.name} (Isuzu Driver)` : 'Assigned Driver',
    paymentGateway: paymentMethod,
    referenceCode: `ADV-${referenceCode.slice(-6)}`,
    amount: order.breakdown.driverFuelAdvance50Amount,
    status: 'RELEASED_TO_BENEFICIARY',
    notes: '50% Driver Fuel Advance Auto-Disbursed on Order Lock',
    timestamp: now
  };

  const depositLog: AuditLogRecord = {
    id: `log-${Date.now()}-1`,
    orderId: order.id,
    actorRole: 'BUYER',
    actorName: order.buyer.name,
    action: 'DEPOSIT_20_LOCKED',
    details: `Paid ${order.breakdown.deposit20Amount} ETB (20% deposit) via ${paymentMethod} [Ref: ${referenceCode}]. Escrow locked.`,
    timestamp: now
  };

  const fuelLog: AuditLogRecord = {
    id: `log-${Date.now()}-2`,
    orderId: order.id,
    actorRole: 'SYSTEM_ESCROW',
    actorName: 'BuildLink Escrow Engine',
    action: 'FUEL_ADVANCE_DISBURSED',
    details: `Auto-transferred ${order.breakdown.driverFuelAdvance50Amount} ETB fuel advance to driver ${order.driver?.name || 'fleet wallet'}.`,
    timestamp: now
  };

  return {
    ...order,
    status: 'ORDER_LOCKED',
    currentStep: 2,
    paymentMethod,
    escrowTransactions: [...order.escrowTransactions, depositTxn, fuelAdvanceTxn],
    auditLogs: [...order.auditLogs, depositLog, fuelLog],
    updatedAt: now
  };
}

/**
 * Step 2: Driver Dispatches & Transit
 */
export function dispatchOrderToTransit(order: ActiveOrder): ActiveOrder {
  const now = new Date().toISOString();
  
  const transitLog: AuditLogRecord = {
    id: `log-${Date.now()}`,
    orderId: order.id,
    actorRole: 'DRIVER',
    actorName: order.driver?.name || 'Driver',
    action: 'DISPATCHED_IN_TRANSIT',
    details: `Truck ${order.truck?.plateNumber || ''} loaded and en route to ${order.deliverySiteAddress}. Live GPS tracking active.`,
    timestamp: now
  };

  return {
    ...order,
    status: 'IN_TRANSIT',
    currentStep: 3,
    auditLogs: [...order.auditLogs, transitLog],
    updatedAt: now
  };
}

/**
 * Step 3: Truck Arrives at Site Gate
 */
export function markTruckArrivedAtSite(order: ActiveOrder): ActiveOrder {
  const now = new Date().toISOString();
  
  const arrivedLog: AuditLogRecord = {
    id: `log-${Date.now()}`,
    orderId: order.id,
    actorRole: 'DRIVER',
    actorName: order.driver?.name || 'Driver',
    action: 'ARRIVED_AT_SITE',
    details: `Truck arrived at construction site gate. Awaiting 4-digit OTP from Site Manager (${order.buyer.name}).`,
    timestamp: now
  };

  return {
    ...order,
    status: 'ARRIVED_AT_SITE',
    currentStep: 4,
    auditLogs: [...order.auditLogs, arrivedLog],
    updatedAt: now
  };
}

/**
 * Step 4: Site Manager enters 4-Digit OTP
 * Validates OTP -> Changes state to DELIVERED_AND_VERIFIED -> Instantly releases split payouts.
 */
export function verifyDeliveryOTP(order: ActiveOrder, inputOtp: string): {
  success: boolean;
  message: string;
  updatedOrder?: ActiveOrder;
} {
  if (order.otpCode !== inputOtp.trim()) {
    return {
      success: false,
      message: 'Invalid 4-Digit OTP. Please check the SMS sent to the Site Manager phone.'
    };
  }

  const now = new Date().toISOString();
  const refBase = `SPLIT-${Math.floor(100000 + Math.random() * 900000)}`;

  // 1. Supplier Settlement (95%)
  const supplierTxn: EscrowTransactionRecord = {
    id: `txn-sup-${Date.now()}`,
    orderId: order.id,
    transactionType: 'FINAL_PAYOUT_SUPPLIER',
    recipientType: 'SUPPLIER',
    recipientName: order.supplier.companyName || order.supplier.name,
    paymentGateway: order.paymentMethod,
    referenceCode: `${refBase}-SUP`,
    amount: order.breakdown.supplierPayout,
    status: 'RELEASED_TO_BENEFICIARY',
    notes: `95% Material Cost Settlement for ${order.orderNumber}`,
    timestamp: now
  };

  // 2. Driver Final Balance (Remaining 40%)
  const driverTxn: EscrowTransactionRecord = {
    id: `txn-drv-${Date.now()}`,
    orderId: order.id,
    transactionType: 'FINAL_PAYOUT_DRIVER',
    recipientType: 'DRIVER',
    recipientName: order.driver?.name || 'Driver',
    paymentGateway: order.paymentMethod,
    referenceCode: `${refBase}-DRV`,
    amount: order.breakdown.driverFinalPayoutAmount,
    status: 'RELEASED_TO_BENEFICIARY',
    notes: `Remaining 40% Freight Balance settled upon delivery`,
    timestamp: now
  };

  // 3. Labor Crew Payout (100%)
  const laborTxn: EscrowTransactionRecord = {
    id: `txn-lab-${Date.now()}`,
    orderId: order.id,
    transactionType: 'FINAL_PAYOUT_LABOR',
    recipientType: 'LABOR_CREW',
    recipientName: order.laborCrew?.crewName || 'Offloading Crew',
    paymentGateway: order.paymentMethod,
    referenceCode: `${refBase}-LAB`,
    amount: order.breakdown.laborCrewPayout,
    status: 'RELEASED_TO_BENEFICIARY',
    notes: `100% Daily offloading wage protection released to crew leader`,
    timestamp: now
  };

  // 4. Platform Fee Treasury Record
  const platformTxn: EscrowTransactionRecord = {
    id: `txn-fee-${Date.now()}`,
    orderId: order.id,
    transactionType: 'PLATFORM_FEE_SUPPLIER',
    recipientType: 'PLATFORM_TREASURY',
    recipientName: 'BuildLink Platform Treasury',
    paymentGateway: order.paymentMethod,
    referenceCode: `${refBase}-FEE`,
    amount: order.breakdown.platformTreasuryTotal,
    status: 'RELEASED_TO_BENEFICIARY',
    notes: `5% Marketplace + 10% Logistics Platform Commission`,
    timestamp: now
  };

  const otpLog: AuditLogRecord = {
    id: `log-${Date.now()}-otp`,
    orderId: order.id,
    actorRole: 'BUYER',
    actorName: order.buyer.name,
    action: 'OTP_VERIFIED_BY_SITE_MANAGER',
    details: `4-Digit OTP [${inputOtp}] verified on-site. Escrow funds unlocked.`,
    timestamp: now
  };

  const splitLog: AuditLogRecord = {
    id: `log-${Date.now()}-split`,
    orderId: order.id,
    actorRole: 'SYSTEM_ESCROW',
    actorName: 'BuildLink Escrow Engine',
    action: 'ESCROW_SPLIT_DISBURSED',
    details: `Auto-split executed: Supplier (${order.breakdown.supplierPayout} ETB), Driver (${order.breakdown.driverFinalPayoutAmount} ETB balance), Labor (${order.breakdown.laborCrewPayout} ETB), Treasury (${order.breakdown.platformTreasuryTotal} ETB).`,
    timestamp: now
  };

  const updatedOrder: ActiveOrder = {
    ...order,
    status: 'DELIVERED_AND_VERIFIED',
    currentStep: 5,
    isOtpVerified: true,
    escrowTransactions: [
      ...order.escrowTransactions,
      supplierTxn,
      driverTxn,
      laborTxn,
      platformTxn
    ],
    auditLogs: [...order.auditLogs, otpLog, splitLog],
    updatedAt: now
  };

  return {
    success: true,
    message: 'OTP Verified successfully! All escrow payouts have been disbursed.',
    updatedOrder
  };
}
