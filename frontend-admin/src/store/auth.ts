'use client';

import { create } from 'zustand';
import type { User } from '@shared/auth';

const REFRESH_KEY = 'indiasmarttrade:admin:auth:refresh';

type AuthState = {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isHydrated: boolean;
  setAuth: (data: { user: User; accessToken: string; refreshToken: string }) => void;
  setTokens: (data: { accessToken: string; refreshToken: string; user?: User }) => void;
  setUser: (user: User | null) => void;
  clearAuth: () => void;
  markHydrated: () => void;
};

export const useAdminAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  refreshToken: null,
  isHydrated: false,
  setAuth: ({ user, accessToken, refreshToken }) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REFRESH_KEY, refreshToken);
    }
    set({ user, accessToken, refreshToken });
  },
  setTokens: ({ accessToken, refreshToken, user }) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(REFRESH_KEY, refreshToken);
    }
    set((s) => ({ accessToken, refreshToken, user: user ?? s.user }));
  },
  setUser: (user) => set({ user }),
  clearAuth: () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(REFRESH_KEY);
    }
    set({ user: null, accessToken: null, refreshToken: null });
  },
  markHydrated: () => set({ isHydrated: true }),
}));

export function readStoredRefresh(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(REFRESH_KEY);
}
