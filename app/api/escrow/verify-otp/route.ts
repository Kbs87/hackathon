import { NextResponse } from 'next/server';
import { verifyOtpAndRelease } from '@/lib/escrow-engine';
import { Order } from '@/lib/types';

export const dynamic = 'force-dynamic';

// Stateless check: the client sends the order and the OTP, the server returns the released order.
export async function POST(request: Request) {
  try {
    const { order, otpCode = '' } = (await request.json()) as { order: Order; otpCode: string };
    if (!order) {
      return NextResponse.json({ success: false, message: 'Order is required.' }, { status: 400 });
    }
    const result = verifyOtpAndRelease(order, otpCode);
    if (!result.success || !result.order) {
      return NextResponse.json({ success: false, message: result.message }, { status: 400 });
    }
    return NextResponse.json({
      success: true,
      message: result.message,
      order: result.order,
      payouts: {
        supplier: result.order.breakdown.supplierPayout,
        agent: result.order.breakdown.agentPayout,
        platformFee: result.order.breakdown.platformFee,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ success: false, message: e?.message || 'Error' }, { status: 500 });
  }
}
