import { NextResponse } from 'next/server';
import { isValidFin, simulateFaydaLookup } from '@/lib/verification';

export const dynamic = 'force-dynamic';

// Simulated Fayda (NIDP) eKYC: "send" pushes an OTP to the phone on the Fayda record,
// "verify" checks it and returns the registered name for the name-match check.
export async function POST(request: Request) {
  const { action, fin = '', otp = '', expectedOtp = '', name = '', phone = '' } = await request.json();
  if (!isValidFin(fin)) {
    return NextResponse.json({ success: false, error: 'Fayda FIN must be exactly 12 digits.' }, { status: 400 });
  }
  const record = simulateFaydaLookup(fin, name, phone);

  if (action === 'send') {
    return NextResponse.json({
      success: true,
      maskedPhone: record.maskedPhone,
      demoOtp: String(Math.floor(100000 + Math.random() * 900000)),
      message: `Fayda OTP sent to the phone registered with this FIN (${record.maskedPhone}).`,
    });
  }

  if (action === 'verify') {
    if (!otp || otp !== expectedOtp) {
      return NextResponse.json({ success: false, error: 'Wrong Fayda OTP.' }, { status: 400 });
    }
    return NextResponse.json({ success: true, verified: true, faydaName: record.name });
  }

  return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
}
