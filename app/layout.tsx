import React from 'react';
import type { Metadata } from 'next';
import './globals.css';
import { BuildLinkProvider } from '@/lib/store';
import { Navbar } from '@/components/navbar';

export const metadata: Metadata = {
  title: 'BuildLink Ethiopia | B2B Construction Marketplace, Virtual Tara & Escrow',
  description: 'Production-ready B2B e-commerce, Isuzu logistics matching (Virtual Tara), and OTP-Gated Mobile Escrow platform for the Addis Ababa construction ecosystem.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0a0f1d] text-slate-100 min-h-screen flex flex-col selection:bg-safety-500 selection:text-charcoal-950">
        <BuildLinkProvider>
          <Navbar />
          <main className="flex-1">
            {children}
          </main>
          
          {/* Industrial Footer */}
          <footer className="bg-charcoal-950 border-t border-slate-800/80 py-8 px-4 text-slate-500 text-xs mt-12">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-safety-500 flex items-center justify-center text-charcoal-950 font-black text-xs">
                  BL
                </div>
                <span className="font-extrabold text-slate-300">BUILDLINK ETHIOPIA</span>
                <span className="text-slate-600">&bull;</span>
                <span>Addis Ababa Construction Ecosystem Engine</span>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-[11px]">
                <span className="text-escrow-400 font-mono">NBE Escrow Compliance</span>
                <span>Telebirr &bull; Chapa &bull; CBE Birr Gateway</span>
                <span>Virtual Tara Logistics Matching</span>
              </div>

              <div>
                &copy; {new Date().getFullYear()} BuildLink PLC. Addis Ababa, Ethiopia.
              </div>
            </div>
          </footer>
        </BuildLinkProvider>
      </body>
    </html>
  );
}
