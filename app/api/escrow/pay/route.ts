import { NextResponse } from 'next/server';
import { simulateChapaCheckout, validateCheckout } from '@/lib/payment-gateways';

export const dynamic = 'force-dynamic';

// Simulated Chapa initialize + verify. Returns a tx_ref; the order is held client-side.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const error = validateCheckout(body);
    if (error) {
      return NextResponse.json({ success: false, error }, { status: 400 });
    }
    const result = await simulateChapaCheckout({
      amount: Number(body.amount),
      phone: body.phone,
      channel: body.channel,
      purpose: body.purpose || 'BuildLink order',
    });
    return NextResponse.json({ success: true, ...result, escrowStatus: 'HELD' });
  } catch (e: any) {
    return NextResponse.json({ success: false, error: e?.message || 'Payment failed' }, { status: 500 });
  }
}
