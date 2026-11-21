import { AgentProfile, SupplierProfile } from './types';

// Format, consistency and risk rules for registration. Shared by the forms
// and /api/auth/register. Duplicate checks need the account list, so they live in the store.

export function digitsOnly(value: string): string {
  return (value || '').replace(/\D/g, '');
}

/** Returns +2519XXXXXXXX / +2517XXXXXXXX, or null when the number is not Ethiopian mobile. */
export function normalizePhone(input: string): string | null {
  const d = digitsOnly(input);
  let local = '';
  if (d.length === 12 && d.startsWith('251')) local = d.slice(3);
  else if (d.length === 10 && d.startsWith('0')) local = d.slice(1);
  else if (d.length === 9) local = d;
  if (!/^[79]\d{8}$/.test(local)) return null;
  return `+251${local}`;
}

export function isValidTin(tin: string): boolean {
  return /^\d{10}$/.test(digitsOnly(tin)) && digitsOnly(tin) === tin.replace(/[\s-]/g, '');
}

export function isValidFin(fin: string): boolean {
  const d = digitsOnly(fin);
  return d.length === 12 && d === fin.replace(/[\s-]/g, '');
}

export function normalizePlate(plate: string): string {
  return (plate || '').toUpperCase().trim().replace(/\s+/g, '-').replace(/-+/g, '-');
}

/** Ethiopian plate such as 3-AA-12345 (region code 1-5, region letters, number). */
export function isValidPlate(plate: string): boolean {
  return /^[1-5]-[A-Z]{2}-[A-Z]?\d{4,6}$/.test(normalizePlate(plate));
}

export function isValidPassword(pw: string): boolean {
  return (pw || '').length >= 8;
}

function nameTokens(name: string): string[] {
  return (name || '')
    .toLowerCase()
    .replace(/(plc|p\.l\.c|share company|s\.c|trading|enterprise)/g, ' ')
    .replace(/[^a-z\u1200-\u137f\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Two names match when the first two words agree (Ethiopian name + father's name). */
export function namesMatch(a: string, b: string): boolean {
  const x = nameTokens(a);
  const y = nameTokens(b);
  if (!x.length || !y.length) return false;
  const n = Math.min(2, x.length, y.length);
  for (let i = 0; i < n; i++) if (x[i] !== y[i]) return false;
  return true;
}

export function daysUntil(isoDate: string): number {
  const t = new Date(isoDate).getTime();
  if (isNaN(t)) return -Infinity;
  return Math.floor((t - Date.now()) / 86400000);
}

// Simulated Fayda (National ID) registry. Unknown FINs return the applicant's own name
// so any valid FIN passes; these entries demonstrate a name mismatch.
export const FAYDA_REGISTRY: Record<string, { name: string; phone: string }> = {
  '111122223333': { name: 'Kebede Wolde Gebre', phone: '+251915308844' },
  '999988887777': { name: 'Almaz Tesfaye Bekele', phone: '+251916000111' },
};

export function simulateFaydaLookup(fin: string, applicantName: string, applicantPhone: string) {
  const record = FAYDA_REGISTRY[digitsOnly(fin)];
  const name = record ? record.name : applicantName;
  const phone = record ? record.phone : applicantPhone;
  return { name, phone, maskedPhone: phone.replace(/^(\+2519)\d{5}(\d{3})$/, '$1*****$2') };
}

export interface BaseRegistration {
  name: string;
  phone: string;
  password: string;
  confirmPassword?: string;
}

export function validateBase(b: BaseRegistration): Record<string, string> {
  const errors: Record<string, string> = {};
  if ((b.name || '').trim().split(/\s+/).length < 2) errors.name = 'Enter your full name (name and father name).';
  if (!normalizePhone(b.phone)) errors.phone = 'Enter a valid Ethiopian mobile number, for example 0911482910.';
  if (!isValidPassword(b.password)) errors.password = 'Password must be at least 8 characters.';
  if (b.confirmPassword !== undefined && b.confirmPassword !== b.password) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function validateSupplierBusiness(p: Partial<SupplierProfile>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.businessName || p.businessName.trim().length < 3) e.businessName = 'Enter the registered business name.';
  if (!p.tin || !isValidTin(p.tin)) e.tin = 'TIN must be exactly 10 digits.';
  if (!p.tradeLicenseNumber || p.tradeLicenseNumber.trim().length < 5) e.tradeLicenseNumber = 'Enter the trade license number.';
  if (!p.tradeLicenseExpiry) e.tradeLicenseExpiry = 'Enter the license expiry date.';
  else if (daysUntil(p.tradeLicenseExpiry) < 0) e.tradeLicenseExpiry = 'This trade license is expired. Renew it before registering.';
  return e;
}

export function validateFayda(fin: string, verified: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (!isValidFin(fin)) e.faydaFin = 'Fayda FIN must be exactly 12 digits.';
  else if (!verified) e.faydaFin = 'Complete the Fayda OTP check.';
  return e;
}

export function validateSupplierDelivery(p: Partial<SupplierProfile>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.yardLocationId) e.yardLocationId = 'Pick your yard location.';
  if (!p.truck || !isValidPlate(p.truck.plateNumber)) e.plateNumber = 'Plate must look like 3-AA-12345.';
  if (!p.truck || !(p.truck.capacityTons > 0)) e.capacityTons = 'Enter truck capacity in tons.';
  if (!p.categories || !p.categories.length) e.categories = 'Choose at least one material category.';
  if (!(Number(p.baseDeliveryFee) >= 0)) e.baseDeliveryFee = 'Enter a base delivery fee.';
  if (!(Number(p.ratePerKm) > 0)) e.ratePerKm = 'Enter a rate per km.';
  return e;
}

export function validateSupplierPayout(p: Partial<SupplierProfile>): Record<string, string> {
  const e: Record<string, string> = {};
  if (!p.bankName) e.bankName = 'Choose a bank.';
  if (!/^\d{8,16}$/.test(digitsOnly(p.bankAccountNumber || ''))) e.bankAccountNumber = 'Account number must be 8 to 16 digits.';
  if (!p.bankAccountHolder || p.bankAccountHolder.trim().length < 3) e.bankAccountHolder = 'Enter the account holder name.';
  if (!p.documents?.tradeLicense) e.tradeLicense = 'Upload the trade license.';
  if (!p.documents?.tinCertificate) e.tinCertificate = 'Upload the TIN certificate.';
  if (!p.documents?.faydaSelfie) e.faydaSelfie = 'Upload a selfie holding your Fayda card.';
  if (!p.consentAccepted) e.consent = 'Accept the terms to continue.';
  return e;
}

export function validateSupplierAll(p: Partial<SupplierProfile>): Record<string, string> {
  return {
    ...validateSupplierBusiness(p),
    ...validateFayda(p.faydaFin || '', !!p.faydaVerified),
    ...validateSupplierDelivery(p),
    ...validateSupplierPayout(p),
  };
}

/** Soft issues the admin sees in the verification queue. They do not block submission. */
export function supplierRiskFlags(p: SupplierProfile, ownerName: string): string[] {
  const flags: string[] = [];
  if (p.faydaName && !namesMatch(p.faydaName, ownerName)) {
    flags.push(`Fayda name "${p.faydaName}" does not match the owner name "${ownerName}"`);
  }
  if (!namesMatch(p.bankAccountHolder, p.businessName) && !namesMatch(p.bankAccountHolder, ownerName)) {
    flags.push('Bank account holder does not match the business or owner name');
  }
  const days = daysUntil(p.tradeLicenseExpiry);
  if (days >= 0 && days < 30) flags.push('Trade license expires in under 30 days');
  if (p.truck.capacityTons < 3) flags.push('Small truck: bulk orders may need several trips');
  return flags;
}

export function validateAgent(p: Partial<AgentProfile>): Record<string, string> {
  const e: Record<string, string> = { ...validateFayda(p.faydaFin || '', !!p.faydaVerified) };
  if (!p.areaLocationId) e.areaLocationId = 'Pick your work area.';
  if (!(Number(p.dailyRatePerWorker) > 0)) e.dailyRatePerWorker = 'Enter a daily rate per worker.';
  return e;
}

export function agentRiskFlags(p: AgentProfile, name: string): string[] {
  const flags: string[] = [];
  if (p.faydaName && !namesMatch(p.faydaName, name)) {
    flags.push(`Fayda name "${p.faydaName}" does not match "${name}"`);
  }
  if (p.dailyRatePerWorker > 900) flags.push('Daily rate is well above the usual 400 to 700 ETB');
  return flags;
}
