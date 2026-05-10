import type { ReactNode } from 'react';
import Sidebar from '@/components/Sidebar';
import { TopBar } from '@/components/TopBar';
import { AuthGate } from '@/components/AuthGate';

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <div className="relative flex min-h-screen bg-bg">
        <div
          className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(60%_40%_at_50%_0%,rgba(91,141,239,0.12)_0%,transparent_70%)]"
          aria-hidden
        />
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar />
          <main className="flex-1 p-6">{children}</main>
        </div>
      </div>
    </AuthGate>
  );
}
