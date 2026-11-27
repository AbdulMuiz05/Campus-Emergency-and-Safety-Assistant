import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Socket } from 'socket.io-client';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { getToken } from '../lib/storage';
import { useAuth } from './AuthContext';

type Handler = (...args: unknown[]) => void;

interface RealtimeContextValue {
  connected: boolean;
  subscribe: (event: string, handler: Handler) => () => void;
  socket: Socket | null;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const handlers = useRef(new Map<string, Set<Handler>>());

  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setSocket(null);
      setConnected(false);
      return;
    }
    const token = getToken();
    if (!token) return;

    const instance = connectSocket(token);
    setSocket(instance);

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    instance.on('connect', onConnect);
    instance.on('disconnect', onDisconnect);
    instance.onAny((event: string, ...args: unknown[]) => {
      handlers.current.get(event)?.forEach((handler) => handler(...args));
    });
    setConnected(instance.connected);

    return () => {
      instance.off('connect', onConnect);
      instance.off('disconnect', onDisconnect);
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

  const value = useMemo(() => ({ connected, subscribe, socket }), [connected, subscribe, socket]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime must be used inside RealtimeProvider');
  return context;
}
