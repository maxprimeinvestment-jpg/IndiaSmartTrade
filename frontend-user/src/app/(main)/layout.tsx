import type { ReactNode } from 'react';
import BottomNav from '@/components/BottomNav';
import { TopBar } from '@/components/TopBar';
import { AuthGate } from '@/components/AuthGate';

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <div className="relative min-h-screen bg-bg">
        <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-hero-radial" aria-hidden />
        <TopBar />
        <div className="mx-auto flex max-w-2xl flex-col px-4 pb-24 pt-4">
          <main className="flex-1">{children}</main>
        </div>
        <BottomNav />
      </div>
    </AuthGate>
  );
}
