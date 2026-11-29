import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { getToken } from '../lib/storage';
import { useAuth } from './AuthContext';

type Handler = (...args: unknown[]) => void;

interface RealtimeContextValue {
  connected: boolean;
  /** Production only: Socket.IO is unavailable, so the UI relies on REST polling. */
  degraded: boolean;
  subscribe: (event: string, handler: Handler) => () => void;
  socket: Socket | null;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const handlers = useRef(new Map<string, Set<Handler>>());

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      setDegraded(false);
      return;
    }
    const token = getToken();
    if (!token) return;

    const instance = connectSocket(token);
    setSocket(instance);
    setDegraded(false);

    const onConnect = () => {
      setConnected(true);
      setDegraded(false);
    };
    const onDisconnect = () => setConnected(false);
    const onConnectError = () => {
      setConnected(false);
      if (import.meta.env.PROD) {
        setDegraded(true);
        instance.disconnect();
      }
    };
    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.on('connect_error', onConnectError);
    instance.onAny((event: string, ...args: unknown[]) => {
      handlers.current.get(event)?.forEach((handler) => handler(...args));
    });
    setConnected(instance.connected);

    return () => {
      instance.off('connect', onConnect);
      instance.off('disconnect', onDisconnect);
      instance.off('connect_error', onConnectError);
      disconnectSocket();
      setSocket(null);
      setConnected(false);
    };
  }, [user?.id]);

  const subscribe = useCallback((event: string, handler: Handler) => {
    const set = handlers.current.get(event) ?? new Set<Handler>();
    set.add(handler);
    handlers.current.set(event, set);
    return () => {
      set.delete(handler);
    };
  }, []);

  const value = useMemo(
    () => ({ connected, degraded, subscribe, socket }),
    [connected, degraded, subscribe, socket],
  );
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used inside RealtimeProvider');
  return context;
}
