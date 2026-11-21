import { ChapaChannel } from './types';

// Simulated Chapa. The shapes follow Chapa's initialize/verify/transfer API so the
// real test-mode endpoints can replace these functions later.

export interface ChapaCheckoutRequest {
  amount: number;
  phone: string;
  channel: ChapaChannel;
  purpose: string;
}

export interface ChapaCheckoutResult {
  status: 'success' | 'failed';
  txRef: string;
  checkoutUrl: string;
  amount: number;
  currency: 'ETB';
  channel: ChapaChannel;
  message: string;
  paidAt: string;
}

export interface ChapaTransferResult {
  status: 'success';
  reference: string;
  amount: number;
  recipientName: string;
  bankName: string;
}

export const CHAPA_CHANNELS: { id: ChapaChannel; label: string; hint: string }[] = [
  { id: 'TELEBIRR', label: 'telebirr', hint: 'USSD push to your phone' },
  { id: 'CBE_BIRR', label: 'CBE Birr', hint: 'Commercial Bank of Ethiopia wallet' },
  { id: 'CARD', label: 'Card', hint: 'Visa or Mastercard' },
];

export function newTxRef(): string {
  return `BL-CHAPA-${Date.now().toString().slice(-8)}`;
}

export function validateCheckout(req: Partial<ChapaCheckoutRequest>): string | null {
  if (!req.amount || req.amount <= 0) return 'Amount must be greater than zero.';
  if (!req.phone || !/^\+251[79]\d{8}$/.test(req.phone)) return 'Enter a valid Ethiopian phone number.';
  if (!req.channel || !CHAPA_CHANNELS.some((c) => c.id === req.channel)) return 'Choose a payment channel.';
  return null;
}

export async function simulateChapaCheckout(req: ChapaCheckoutRequest): Promise<ChapaCheckoutResult> {
  const error = validateCheckout(req);
  if (error) throw new Error(error);
  await new Promise((r) => setTimeout(r, 900));
  const txRef = newTxRef();
  return {
    status: 'success',
    txRef,
    checkoutUrl: `https://checkout.chapa.co/checkout/payment/${txRef}`,
    amount: req.amount,
    currency: 'ETB',
    channel: req.channel,
    message: `Payment of ${req.amount} ETB received. BuildLink holds it until the delivery OTP is confirmed.`,
    paidAt: new Date().toISOString(),
  };
}

export function simulateChapaTransfer(amount: number, recipientName: string, bankName: string): ChapaTransferResult {
  return {
    status: 'success',
    reference: `TRF-${Math.floor(100000 + Math.random() * 900000)}`,
    amount,
    recipientName,
    bankName,
  };
}
