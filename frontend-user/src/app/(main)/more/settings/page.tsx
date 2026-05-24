'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Badge, Button, Input, Skeleton, useToast } from '@/components/ui';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/auth';
import type { User } from '@shared/auth';

export default function SettingsPage() {
  const toast = useToast();
  const router = useRouter();
  const qc = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const meQ = useQuery<User>({
    queryKey: ['users', 'me'],
    queryFn: async () => (await api.get<User>('/users/me')).data,
  });

  useEffect(() => {
    if (meQ.data) {
      setFullName(meQ.data.fullName);
      setPhone(meQ.data.phone ?? '');
      setAvatarUrl(meQ.data.avatarUrl);
    }
  }, [meQ.data]);

  const dirty =
    !!meQ.data &&
    (fullName.trim() !== meQ.data.fullName ||
      phone.trim() !== (meQ.data.phone ?? '') ||
      avatarUrl !== meQ.data.avatarUrl);

  const save = useMutation({
    mutationFn: async () => {
      const body: Record<string, string | undefined> = {};
      if (fullName.trim() !== meQ.data?.fullName) body.fullName = fullName.trim();
      if (phone.trim() !== (meQ.data?.phone ?? '')) body.phone = phone.trim() || undefined;
      if (avatarUrl !== meQ.data?.avatarUrl && avatarUrl) body.avatarUrl = avatarUrl;
      const { data } = await api.patch<User>('/users/me', body);
      return data;
    },
    onSuccess: (u) => {
      toast.success('Profile updated');
      setUser(u);
      qc.setQueryData(['users', 'me'], u);
    },
    onError: (e: any) => toast.error(e?.response?.data?.message ?? 'Failed to save'),
  });

  async function uploadAvatar(file: File) {
    setUploading(true);
    try {
      const sigRes = await api.post('/upload/signature', { folder: 'indiasmarttrade/avatars' });
      let url: string;
      if (sigRes.data.provider === 'stub') {
        const form = new FormData();
        form.append('file', file);
        const r = await api.post('/upload/dev', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        url = r.data.url;
      } else {
        const form = new FormData();
        form.append('file', file);
        form.append('api_key', sigRes.data.apiKey);
        form.append('timestamp', String(sigRes.data.timestamp));
        form.append('signature', sigRes.data.signature);
        form.append('folder', sigRes.data.folder);
        form.append('upload_preset', sigRes.data.uploadPreset);
        const r = await fetch(sigRes.data.url, { method: 'POST', body: form });
        const json = await r.json();
        if (!json.secure_url) throw new Error('Cloudinary upload failed');
        url = json.secure_url;
      }
      setAvatarUrl(url);
    } catch (e: any) {
      toast.error(e?.message ?? 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  const logout = useMutation({
    mutationFn: async () => {
      try {
        if (refreshToken) await api.post('/auth/logout', { refreshToken });
      } catch {
        /* swallow — we still clear local state */
      }
    },
    onSettled: () => {
      clearAuth();
      router.replace('/login');
    },
  });

  return (
    <section className="space-y-5">
      <header className="space-y-1.5">
        <Link href="/more" className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-text">
          <ArrowLeft className="h-3 w-3" /> Back
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-xs text-text-muted">Profile, security, and account.</p>
      </header>

      {meQ.isLoading || !meQ.data ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-3xl border border-border bg-bg-surface p-5"
          >
            <div className="mb-4 flex items-center gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="group relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl border border-border bg-bg-elevated"
              >
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <UserIcon className="h-7 w-7 text-text-muted" />
                )}
                <span className="absolute inset-0 grid place-items-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin text-white" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-white" />
                  )}
                </span>
              </button>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold">{meQ.data.fullName}</p>
                <p className="truncate text-xs text-text-muted">{meQ.data.email}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <Badge tone={meQ.data.status === 'ACTIVE' ? 'bull' : 'warn'}>
                    {meQ.data.status}
                  </Badge>
                  <Badge tone="neutral">{meQ.data.role}</Badge>
                </div>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
              />
            </div>

            <div className="space-y-3">
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                leftAddon={<UserIcon className="h-4 w-4" />}
              />
              <Input
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional"
                leftAddon={<Phone className="h-4 w-4" />}
              />
              <Input
                label="Email"
                value={meQ.data.email}
                disabled
                leftAddon={<Mail className="h-4 w-4" />}
                helper="Email is locked. Contact support to change."
              />
              <Button
                fullWidth
                disabled={!dirty}
                loading={save.isPending}
                onClick={() => save.mutate()}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Save changes
              </Button>
            </div>
          </motion.div>

          <div className="rounded-3xl border border-border bg-bg-surface p-5">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-bull" />
              <h2 className="text-sm font-semibold">Security</h2>
            </div>
            <div className="divide-y divide-border">
              <Row
                icon={KeyRound}
                title="Password"
                desc="Reset via email — coming in a future update"
                trailing={<Badge tone="neutral">Soon</Badge>}
                disabled
              />
              <Row
                icon={ShieldCheck}
                title="Two-factor auth"
                desc="Add an authenticator app for an extra layer"
                trailing={<Badge tone="neutral">Soon</Badge>}
                disabled
              />
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-bg-surface p-5">
            <h2 className="mb-3 text-sm font-semibold">Account</h2>
            <p className="mb-3 text-xs text-text-muted">
              Member since {new Date(meQ.data.createdAt).toLocaleDateString()}.
            </p>
            <Button
              variant="destructive"
              fullWidth
              loading={logout.isPending}
              onClick={() => logout.mutate()}
              leftIcon={<LogOut className="h-4 w-4" />}
            >
              Sign out
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function Row({
  icon: Icon,
  title,
  desc,
  trailing,
  disabled,
}: {
  icon: typeof KeyRound;
  title: string;
  desc: string;
  trailing?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <div className={cn('flex items-center gap-3 py-3', disabled && 'opacity-60')}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-bg-elevated text-text-muted">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-[11px] text-text-muted">{desc}</p>
      </div>
      {trailing}
    </div>
  );
}
