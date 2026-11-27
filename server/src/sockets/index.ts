import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { verifyToken } from '../utils/token';
import { setRealtimeServer } from '../services/realtime.service';

export function initSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: {
      origin: env.isProduction ? env.clientUrls : true,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token =
        (socket.handshake.auth?.token as string | undefined) ??
        (socket.handshake.query?.token as string | undefined);
      if (!token) return next(new Error('Authentication required'));
      const payload = verifyToken(token);
      const user = await User.findById(payload.sub).select('role isActive');
      if (!user || !user.isActive) return next(new Error('Account unavailable'));
      socket.data.user = { id: String(user._id), role: user.role };
      next();
    } catch {
      next(new Error('Invalid or expired session'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; role: string };
    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);
    if (user.role !== 'student') socket.join('staff');
    socket.emit('connected', { userId: user.id, role: user.role });
  });

  setRealtimeServer(io);
  return io;
}
