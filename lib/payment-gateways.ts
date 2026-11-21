import { PaymentMethod } from './types';

export interface PaymentSimulationResponse {
  success: boolean;
  gateway: PaymentMethod;
  txRef: string;
  amount: number;
  currency: 'ETB';
  customerPhone: string;
  ussdPrompt?: string;
  qrCodeUrl?: string;
  paymentUrl?: string;
  message: string;
  settledAt: string;
}

export async function simulatePaymentGateway(
  gateway: PaymentMethod,
  amount: number,
  customerPhone: string,
  purpose: string
): Promise<PaymentSimulationResponse> {
  const timestamp = Date.now();
  const txRef = `TXN-${gateway.substring(0, 3)}-${timestamp.toString().slice(-6)}`;

  // Simulated brief network latency
  await new Promise((resolve) => setTimeout(resolve, 800));

  let ussdPrompt = '';
  let qrCodeUrl = '';
  let paymentUrl = '';
  let message = '';

  switch (gateway) {
    case 'TELEBIRR':
      ussdPrompt = `Telebirr USSD *127#: Enter PIN to confirm payment of ${amount} ETB to BuildLink Escrow`;
      qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=telebirr://pay?txRef=${txRef}&amount=${amount}`;
      paymentUrl = `https://telebirr.et/pay?ref=${txRef}`;
      message = `Telebirr payment request sent to ${customerPhone}. Deposit secured in BuildLink Escrow Vault.`;
      break;

    case 'CHAPA':
      paymentUrl = `https://checkout.chapa.co/checkout/web/mock-${txRef}`;
      qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=chapa://checkout/${txRef}`;
      message = `Chapa multi-channel transaction processed successfully. Bank/Wallet authorization granted.`;
      break;

    case 'CBE_BIRR':
      ussdPrompt = `CBE Birr: Authenticate debit of ${amount} ETB to BuildLink Escrow Account`;
      qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=cbebirr://pay?ref=${txRef}&amount=${amount}`;
      message = `Commercial Bank of Ethiopia (CBE Birr) confirmation received. Reference: ${txRef}.`;
      break;
  }

  return {
    success: true,
    gateway,
    txRef,
    amount,
    currency: 'ETB',
    customerPhone,
    ussdPrompt,
    qrCodeUrl,
    paymentUrl,
    message,
    settledAt: new Date().toISOString()
  };
}
