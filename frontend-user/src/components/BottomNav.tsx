'use client';

import { motion } from 'framer-motion';
import { Bell, History, LineChart, MoreHorizontal, User } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

const tabs = [
  { href: '/quotes', label: 'Quotes', icon: LineChart },
  { href: '/positions', label: 'Positions', icon: Bell },
  { href: '/history', label: 'History', icon: History },
  { href: '/profile', label: 'Profile', icon: User },
  { href: '/more', label: 'More', icon: MoreHorizontal },
] as const;

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg-surface/95 backdrop-blur-md"
      aria-label="Primary"
    >
      <ul className="mx-auto flex max-w-2xl items-stretch px-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <li key={tab.href} className="relative flex-1">
              <Link
                href={tab.href}
                className={cn(
                  'relative flex flex-col items-center gap-0.5 px-2 py-3 text-[10px] font-medium tracking-wide transition-colors',
                  active ? 'text-brand' : 'text-text-muted hover:text-text',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="activeTabPill"
                    className="absolute inset-x-3 top-1.5 h-1 rounded-full bg-brand"
                    transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                  />
                )}
                <Icon className="h-5 w-5" strokeWidth={2.2} />
                <span className="uppercase">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="h-[env(safe-area-inset-bottom,0)] bg-bg-surface" />
    </nav>
  );
}
