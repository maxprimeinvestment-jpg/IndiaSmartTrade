'use client';

import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
});

let refreshPromise: Promise<string> | null = null;

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    if (!original || !error.response) return Promise.reject(error);
    const url = original.url ?? '';
    if (url.includes('/auth/login') || url.includes('/auth/signup') || url.includes('/auth/refresh')) {
      return Promise.reject(error);
    }
    if (error.response.status !== 401 || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;

    const store = useAuthStore.getState();
    if (!store.refreshToken) {
      store.clearAuth();
      return Promise.reject(error);
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
            refreshToken: store.refreshToken,
          });
          const { accessToken, refreshToken, user } = res.data as {
            accessToken: string;
            refreshToken: string;
            user?: User;
          };
          useAuthStore.getState().setTokens({ accessToken, refreshToken, user });
          return accessToken;
        } finally {
          refreshPromise = null;
        }
      })().catch((err) => {
        useAuthStore.getState().clearAuth();
        throw err;
      });
    }

    try {
      const newToken = await refreshPromise;
      original.headers = original.headers ?? {};
      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch (e) {
      return Promise.reject(e);
    }
  },
);

type User = import('@shared/auth').User;
