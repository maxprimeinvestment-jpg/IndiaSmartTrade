'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button, Input, useToast } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

type Step = 'details' | 'otp';

export default function SignupPage() {
  const router = useRouter();
  const toast = useToast();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [step, setStep] = useState<Step>('details');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function startCountdown(seconds: number) {
    setSecondsLeft(seconds);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
    },
    [],
  );

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/signup/request-otp', {
        fullName,
        email,
        password,
        phone: phone || undefined,
      });
      // Backend with AUTH_OTP_ENABLED=false returns tokens directly — skip OTP screen.
      if (data.accessToken) {
        setAuth({
          user: data.user,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        toast.success('Account created — welcome.');
        router.replace('/quotes');
        return;
      }
      toast.success(`Code sent to ${data.email}`);
      setStep('otp');
      startCountdown(data.expiresInSeconds ?? 600);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not sign up');
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/signup/verify-otp', { email, otp });
      setAuth({ user: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken });
      toast.success('Account created — welcome.');
      router.replace('/quotes');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Invalid code');
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      const { data } = await api.post('/auth/signup/request-otp', {
        fullName,
        email,
        password,
        phone: phone || undefined,
      });
      toast.success('New code sent — check your inbox.');
      startCountdown(data.expiresInSeconds ?? 600);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not resend');
    } finally {
      setResending(false);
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
          className="mb-8 text-center"
        >
          <h1 className="text-4xl font-bold tracking-tight">IndiaSmartTrade</h1>
          <p className="mt-2 text-sm text-text-muted">
            {step === 'details'
              ? 'Create your trading account in seconds.'
              : 'Confirm your email to finish signing up.'}
          </p>
        </motion.div>

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-3xl border border-border bg-bg-surface/80 p-6 shadow-card backdrop-blur-md"
        >
          {step === 'details' ? (
            <>
              <h2 className="mb-1 text-xl font-semibold">Create account</h2>
              <p className="mb-5 text-xs text-text-muted">Free, takes under a minute.</p>
              <form onSubmit={requestOtp} className="space-y-4">
                <Input
                  label="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  minLength={2}
                  placeholder="Jane Trader"
                />
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="you@example.com"
                />
                <Input
                  label="Phone (optional)"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91…"
                />
                <Input
                  label="Password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  helper="At least 8 characters with one letter and one number."
                />
                <Button
                  type="submit"
                  fullWidth
                  loading={submitting}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Send verification code
                </Button>
              </form>
              <p className="mt-5 text-center text-xs text-text-muted">
                Already registered?{' '}
                <Link href="/login" className="font-medium text-brand hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('details')}
                className="mb-3 inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
              >
                <ArrowLeft className="h-3 w-3" /> Edit details
              </button>
              <div className="mb-4 flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand">
                  <MailCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-semibold">Confirm your email</h2>
                  <p className="text-xs text-text-muted">
                    We sent a 6-digit code to <span className="font-medium text-text">{email}</span>.
                  </p>
                </div>
              </div>
              <form onSubmit={verifyOtp} className="space-y-4">
                <Input
                  label="6-digit code"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  placeholder="123456"
                  className="text-center font-mono text-lg tracking-[0.4em]"
                />
                <Button
                  type="submit"
                  fullWidth
                  loading={submitting}
                  disabled={otp.length !== 6}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Verify and create account
                </Button>
              </form>
              <div className="mt-5 flex items-center justify-between text-xs">
                <span className="text-text-muted">
                  {secondsLeft > 0
                    ? `Code expires in ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
                    : 'Code expired'}
                </span>
                <button
                  type="button"
                  onClick={resend}
                  disabled={resending || secondsLeft > 540}
                  className="font-medium text-brand hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {resending ? 'Sending…' : 'Resend'}
                </button>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
