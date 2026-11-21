import { agentRiskFlags, simulateFaydaLookup, supplierRiskFlags, validateAgent, validateBase, validateSupplierAll } from './verification';

// Calls the API routes and falls back to the same rules locally if the server is unreachable.

export async function serverValidateRegistration(payload: {
  role: 'BUYER' | 'SUPPLIER' | 'AGENT';
  base: { name: string; phone: string; password: string };
  supplier?: any;
  agent?: any;
}): Promise<{ success: boolean; errors: Record<string, string>; riskFlags: string[] }> {
  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    let errors = validateBase(payload.base);
    let riskFlags: string[] = [];
    if (payload.role === 'SUPPLIER') {
      errors = { ...errors, ...validateSupplierAll(payload.supplier) };
      if (!Object.keys(errors).length) riskFlags = supplierRiskFlags(payload.supplier, payload.base.name);
    }
    if (payload.role === 'AGENT') {
      errors = { ...errors, ...validateAgent(payload.agent) };
      if (!Object.keys(errors).length) riskFlags = agentRiskFlags(payload.agent, payload.base.name);
    }
    return { success: !Object.keys(errors).length, errors, riskFlags };
  }
}

export async function faydaSend(fin: string, name: string, phone: string) {
  try {
    const res = await fetch('/api/auth/fayda', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'send', fin, name, phone }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    return data as { maskedPhone: string; demoOtp: string; message: string };
  } catch (e: any) {
    if (e?.message && e.message !== 'Failed to fetch') throw e;
    const r = simulateFaydaLookup(fin, name, phone);
    return { maskedPhone: r.maskedPhone, demoOtp: String(Math.floor(100000 + Math.random() * 900000)), message: 'Fayda OTP sent.' };
  }
}

export async function faydaVerify(fin: string, otp: string, expectedOtp: string, name: string, phone: string) {
  try {
    const res = await fetch('/api/auth/fayda', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'verify', fin, otp, expectedOtp, name, phone }),
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    return data as { faydaName: string };
  } catch (e: any) {
    if (e?.message && e.message !== 'Failed to fetch') throw e;
    if (otp !== expectedOtp) throw new Error('Wrong Fayda OTP.');
    return { faydaName: simulateFaydaLookup(fin, name, phone).name };
  }
}
