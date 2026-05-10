'use client';

import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@shared/websocket';
import { useAuthStore } from '@/store/auth';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000';

let socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
let lastToken: string | null = null;

export function getSocket(): Socket<ServerToClientEvents, ClientToServerEvents> | null {
  if (typeof window === 'undefined') return null;
  const token = useAuthStore.getState().accessToken;
  if (!token) {
    if (socket) {
      socket.disconnect();
      socket = null;
      lastToken = null;
    }
    return null;
  }
  if (socket && socket.connected && lastToken === token) return socket;
  if (socket) {
    socket.disconnect();
  }
  lastToken = token;
  socket = io(WS_URL, {
    transports: ['websocket'],
    auth: { token },
    reconnection: true,
  });
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = null;
  }
}
