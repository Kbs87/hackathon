import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { BuildLinkProvider } from '@/lib/store';
import { Navbar } from '@/components/navbar';
import { AuthGate } from '@/components/auth-gate';
import { CartDrawerProvider } from '@/components/cart-drawer';

export const metadata: Metadata = {
  title: 'BuildLink Ethiopia | Verified materials, delivery and OTP-released payments',
  description:
    'Construction procurement for Addis Ababa: verified suppliers deliver on the shortest route, agents supply day workers, and Chapa payments are held until the site confirms delivery with an OTP.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0f1d] text-slate-100 min-h-screen flex flex-col selection:bg-safety-500 selection:text-charcoal-950">
        <BuildLinkProvider>
          <CartDrawerProvider>
            <Navbar />
            <main className="flex-1 flex flex-col">
              <AuthGate>{children}</AuthGate>
            </main>
          </CartDrawerProvider>
          <footer className="bg-charcoal-950 border-t border-slate-800/80 py-6 px-4 text-slate-500 text-xs">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-safety-500 flex items-center justify-center text-charcoal-950 font-black text-xs">BL</div>
                <span className="font-extrabold text-slate-300">BUILDLINK ETHIOPIA</span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <span className="text-escrow-400">Chapa payments held until delivery OTP</span>
                <span>TIN and Fayda verified suppliers</span>
                <span>Shortest-route delivery</span>
              </div>
              <div>&copy; {new Date().getFullYear()} BuildLink. Addis Ababa.</div>
            </div>
          </footer>
        </BuildLinkProvider>
      </body>
    </html>
  );
}
