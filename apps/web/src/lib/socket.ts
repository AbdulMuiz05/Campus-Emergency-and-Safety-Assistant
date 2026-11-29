import { io, type Socket } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

// Serverless backends (e.g. Vercel Functions) cannot hold a persistent Socket.IO
// connection, so production tries once and then falls back to REST polling.
const allowReconnect = !import.meta.env.PROD;

let socket: Socket | null = null;
let activeToken: string | null = null;

export function connectSocket(token: string): Socket {
  if (socket && activeToken === token) return socket;
  disconnectSocket();
  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: allowReconnect,
    reconnectionAttempts: allowReconnect ? 8 : 0,
    timeout: allowReconnect ? 20000 : 6000,
  });
  activeToken = token;
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  socket?.removeAllListeners();
  socket?.disconnect();
  socket = null;
  activeToken = null;
}
