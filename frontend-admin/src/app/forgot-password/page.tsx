'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, MailCheck, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Button, Input, useToast } from '@/components/ui';
import { api } from '@/lib/api';

type Step = 'email' | 'reset';

export default function AdminForgotPasswordPage() {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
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

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/auth/password/forgot', { email });
      toast.success("If an account exists, we've sent a code.");
      setStep('reset');
      startCountdown(data.expiresInSeconds ?? 600);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not send code');
    } finally {
      setSubmitting(false);
    }
  }

  async function reset(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post('/auth/password/reset', { email, otp, newPassword });
      toast.success('Password reset — sign in with your new password.');
      router.replace('/login');
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not reset password');
    } finally {
      setSubmitting(false);
    }
  }

  async function resend() {
    setResending(true);
    try {
      const { data } = await api.post('/auth/password/forgot', { email });
      toast.success('New code sent.');
      startCountdown(data.expiresInSeconds ?? 600);
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? 'Could not resend');
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-bg">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[60vh] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(91,141,239,0.18)_0%,transparent_70%)]"
        aria-hidden
      />
      <div className="pointer-events-none absolute -top-32 right-0 h-[480px] w-[480px] rounded-full bg-brand/10 blur-3xl" aria-hidden />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-8 flex flex-col items-center text-center"
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-gradient text-white shadow-card">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">IndiaSmartTrade Admin</h1>
          <p className="mt-1 text-sm text-text-muted">
            {step === 'email'
              ? "We'll email a reset code if an account matches."
              : 'Enter the code and your new password.'}
          </p>
        </motion.div>

        <motion.div
          key={step}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-3xl border border-border bg-bg-surface/80 p-6 shadow-card backdrop-blur-md"
        >
          {step === 'email' ? (
            <>
              <Link
                href="/login"
                className="mb-3 inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
              >
                <ArrowLeft className="h-3 w-3" /> Back to sign in
              </Link>
              <h2 className="text-xl font-semibold">Forgot password</h2>
              <p className="mb-5 text-xs text-text-muted">
                Enter the admin email registered with IndiaSmartTrade.
              </p>
              <form onSubmit={requestReset} className="space-y-4">
                <Input
                  label="Email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="admin@indiasmarttrade.com"
                />
                <Button
                  type="submit"
                  fullWidth
                  loading={submitting}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                >
                  Send reset code
                </Button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep('email')}
                className="mb-3 inline-flex items-center gap-1 text-xs text-text-muted hover:text-text"
              >
                <ArrowLeft className="h-3 w-3" /> Use different email
              </button>
              <div className="mb-4 flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-brand/15 text-brand">
                  <MailCheck className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-xl font-semibold">Reset password</h2>
                  <p className="text-xs text-text-muted">
                    Code sent to <span className="font-medium text-text">{email}</span>.
                  </p>
                </div>
              </div>
              <form onSubmit={reset} className="space-y-4">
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
                <Input
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength={8}
                  helper="At least 8 characters with one letter and one number."
                />
                <Button
                  type="submit"
                  fullWidth
                  loading={submitting}
                  disabled={otp.length !== 6 || newPassword.length < 8}
                  rightIcon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Reset password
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
