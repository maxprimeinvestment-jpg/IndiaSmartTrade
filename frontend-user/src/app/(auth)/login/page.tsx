'use client';

import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, TrendingUp, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button, Input, useToast } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

const features = [
  { icon: TrendingUp, text: 'Real-time forex, indices, commodities & crypto' },
  { icon: Zap, text: 'Up to 400× leverage with instant execution' },
  { icon: ShieldCheck, text: 'Closed-loop wallet with admin-verified deposits' },
];

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const setAuth = useAuthStore((s) => s.setAuth);
  const user = useAuthStore((s) => s.user);
  const [email, setEmail] = useState('trader@pipnova.io');
  const [password, setPassword] = useState('Password1');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) router.replace('/quotes');
  }, [user, router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      setAuth({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      toast.success(`Welcome back, ${data.user.fullName.split(' ')[0]}`);
      router.replace('/quotes');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Login failed');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-hero-radial" aria-hidden />
      <div className="pointer-events-none absolute -top-32 right-0 h-[480px] w-[480px] rounded-full bg-brand/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-bg-surface/80 px-3 py-1 text-[11px] uppercase tracking-wider text-text-muted backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-bull" />
            Markets are open
          </div>
          <h1 className="text-4xl font-bold tracking-tight">PipNova</h1>
          <p className="mt-2 text-sm text-text-muted">
            Trade live forex against a simulation. Internal execution, real prices.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="rounded-3xl border border-border bg-bg-surface/80 p-6 shadow-card backdrop-blur-md"
        >
          <h2 className="mb-1 text-xl font-semibold">Sign in</h2>
          <p className="mb-5 text-xs text-text-muted">Use your email and password.</p>
          <form onSubmit={onSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="flex justify-end">
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-brand hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <Button type="submit" fullWidth loading={submitting} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Sign in
            </Button>
          </form>
          <p className="mt-5 text-center text-xs text-text-muted">
            New to PipNova?{' '}
            <Link href="/signup" className="font-medium text-brand hover:underline">
              Create account
            </Link>
          </p>
        </motion.div>

        <motion.ul
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-8 space-y-2.5"
        >
          {features.map((f) => (
            <li key={f.text} className="flex items-center gap-3 text-xs text-text-muted">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand/15 text-brand">
                <f.icon className="h-3.5 w-3.5" />
              </span>
              {f.text}
            </li>
          ))}
        </motion.ul>
      </div>
    </div>
  );
}
