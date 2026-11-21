import { NextResponse } from 'next/server';
import {
  agentRiskFlags,
  supplierRiskFlags,
  validateAgent,
  validateBase,
  validateSupplierAll,
} from '@/lib/verification';

export const dynamic = 'force-dynamic';

// Stateless registration checks (formats, expiry, consistency, risk flags).
// Duplicate TIN, FIN and phone checks run against the account list in the client store.
export async function POST(request: Request) {
  const { role, base, supplier, agent } = await request.json();
  if (['BUYER', 'SUPPLIER', 'AGENT'].indexOf(role) === -1) {
    return NextResponse.json({ success: false, errors: { role: 'Admin accounts cannot be created here.' } }, { status: 400 });
  }
  let errors: Record<string, string> = validateBase(base || {});
  let riskFlags: string[] = [];

  if (role === 'SUPPLIER') {
    errors = { ...errors, ...validateSupplierAll(supplier || {}) };
    if (!Object.keys(errors).length) riskFlags = supplierRiskFlags(supplier, base.name);
  }
  if (role === 'AGENT') {
    errors = { ...errors, ...validateAgent(agent || {}) };
    if (!Object.keys(errors).length) riskFlags = agentRiskFlags(agent, base.name);
  }

  const ok = Object.keys(errors).length === 0;
  return NextResponse.json({ success: ok, errors, riskFlags }, { status: ok ? 200 : 400 });
}
