import { NextResponse } from 'next/server';
import { verifyDeliveryOTP } from '@/lib/escrow-engine';
import { INITIAL_DEMO_ORDER } from '@/lib/mock-data';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId = 'order-demo-101', otpCode = '' } = body;

    const result = verifyDeliveryOTP(INITIAL_DEMO_ORDER, otpCode);

    if (!result.success) {
      return NextResponse.json({
        success: false,
        message: result.message
      }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: result.message,
      order: result.updatedOrder,
      splitPayouts: {
        supplier: result.updatedOrder?.breakdown.supplierPayout,
        driverFinalBalance: result.updatedOrder?.breakdown.driverFinalPayoutAmount,
        laborCrew: result.updatedOrder?.breakdown.laborCrewPayout,
        platformTreasury: result.updatedOrder?.breakdown.platformTreasuryTotal
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
