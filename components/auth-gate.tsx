'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { buyerNextPath, homePathFor } from '@/lib/auth';
import { Role, UserAccount } from '@/lib/types';

const ROLE_ROUTES: { prefix: string; role: Role; needsVerified: boolean }[] = [
  { prefix: '/buyer', role: 'BUYER', needsVerified: false },
  { prefix: '/supplier', role: 'SUPPLIER', needsVerified: true },
  { prefix: '/agent', role: 'AGENT', needsVerified: true },
  { prefix: '/admin', role: 'ADMIN', needsVerified: false },
];

function redirectFor(pathname: string, user: UserAccount | null, hasDraftFor: (role: string) => boolean): string | null {
  if (pathname === '/login') {
    if (!user) return null;
    return user.role === 'BUYER' ? buyerNextPath(homePathFor(user)) : homePathFor(user);
  }

  if (pathname.startsWith('/register/supplier') || pathname.startsWith('/register/agent')) {
    const role = pathname.startsWith('/register/supplier') ? 'SUPPLIER' : 'AGENT';
    const resubmitting = user && user.role === role && user.verificationStatus === 'REJECTED';
    if (resubmitting || hasDraftFor(role)) return null;
    return user ? homePathFor(user) : '/register';
  }

  if (pathname.startsWith('/pending-verification')) {
    if (!user) return '/login';
    if (user.role !== 'SUPPLIER' && user.role !== 'AGENT') return homePathFor(user);
    if (user.verificationStatus === 'VERIFIED') return homePathFor(user);
    return null;
  }

  const rule = ROLE_ROUTES.find((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`));
  if (!rule) return null;
  if (!user) return '/login';
  if (user.role !== rule.role) return homePathFor(user);
  if (rule.needsVerified && user.verificationStatus !== 'VERIFIED') return '/pending-verification';
  return null;
}

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { ready, currentUser, registrationDraft } = useBuildLinkStore();
  const pathname = usePathname() || '/';
  const router = useRouter();

  const target = ready ? redirectFor(pathname, currentUser, (role) => registrationDraft?.role === role) : null;

  useEffect(() => {
    if (target && target !== pathname) router.replace(target);
  }, [target, pathname, router]);

  if (!ready || (target && target !== pathname)) {
    return (
      <div className="flex-1 flex items-center justify-center py-32 text-slate-400 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-safety-500" />
        Loading BuildLink...
      </div>
    );
  }
  return <>{children}</>;
}
