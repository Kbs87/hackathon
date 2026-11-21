import { UserAccount } from './types';

function fallbackHash(input: string): string {
  // FNV-1a, used only when Web Crypto is unavailable (non-HTTPS LAN address)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
  }
  return `fnv-${h1.toString(16)}${h2.toString(16)}`;
}

/** SHA-256 of phone + password. Demo only: a real backend would use bcrypt or argon2. */
export async function hashPassword(phone: string, password: string): Promise<string> {
  const input = `buildlink:${phone}:${password}`;
  const subtle = typeof crypto !== 'undefined' ? crypto.subtle : undefined;
  if (!subtle) return fallbackHash(input);
  const bytes = new TextEncoder().encode(input);
  const digest = await subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function homePathFor(user: UserAccount | null | undefined): string {
  if (!user) return '/login';
  switch (user.role) {
    case 'BUYER':
      return '/buyer';
    case 'ADMIN':
      return '/admin';
    case 'SUPPLIER':
      return user.verificationStatus === 'VERIFIED' ? '/supplier' : '/pending-verification';
    case 'AGENT':
      return user.verificationStatus === 'VERIFIED' ? '/agent' : '/pending-verification';
    default:
      return '/login';
  }
}

/** Where a buyer goes after login or registration: the ?next= page if it is a buyer page, else the fallback. */
export function buyerNextPath(fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  const next = new URLSearchParams(window.location.search).get('next');
  if (!next || next.startsWith('//')) return fallback;
  return next === '/' || next.startsWith('/buyer') || next.startsWith('/store') ? next : fallback;
}

export const ROLE_LABEL: Record<UserAccount['role'], string> = {
  BUYER: 'Buyer',
  SUPPLIER: 'Supplier',
  AGENT: 'Agent',
  ADMIN: 'Admin',
};
