import { NextResponse } from 'next/server';
import { simulatePaymentGateway } from '@/lib/payment-gateways';
import { calculateEscrowBreakdown, lockOrderDeposit } from '@/lib/escrow-engine';
import { INITIAL_DEMO_ORDER } from '@/lib/mock-data';
import { PaymentMethod } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { 
      orderId = 'order-demo-101', 
      paymentMethod = 'TELEBIRR', 
      depositAmount = 24595.2, 
      phone = '+251 911 482 910' 
    } = body;

    // Simulate Payment Gateway call (Telebirr / Chapa / CBE Birr)
    const gatewayResult = await simulatePaymentGateway(
      paymentMethod as PaymentMethod,
      depositAmount,
      phone,
      `Escrow 20% Deposit for Order ${orderId}`
    );

    // Apply Escrow State Machine Lock
    const lockedOrder = lockOrderDeposit(INITIAL_DEMO_ORDER, paymentMethod as PaymentMethod, gatewayResult.txRef);

    return NextResponse.json({
      success: true,
      message: `20% Deposit locked in BuildLink Escrow Vault via ${paymentMethod}.`,
      txRef: gatewayResult.txRef,
      fuelAdvanceDisbursed: lockedOrder.breakdown.driverFuelAdvance50Amount,
      status: lockedOrder.status,
      order: lockedOrder
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
