import type { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { env } from './env';

let memoryServer: MongoMemoryServer | null = null;
let connectionPromise: Promise<{ inMemory: boolean }> | null = null;

export async function connectDatabase(): Promise<{ inMemory: boolean }> {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri, {
      autoIndex: !env.isProduction,
      serverSelectionTimeoutMS: 10_000,
    });
    console.log('[db] Connected to MongoDB');
    return { inMemory: false };
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri('campus_safety'));
  console.log('[db] MONGODB_URI not set - started in-memory MongoDB (development fallback)');
  console.log('[db] Data will be lost when the server stops. Set MONGODB_URI for persistence.');

  const { seedDemoData } = await import('../seed/seedData');
  await seedDemoData({ reset: false, quiet: true });
  return { inMemory: true };
}

/**
 * Connects at most once per process. Local startup and every serverless
 * invocation share the same connection instead of opening new pools.
 */
export function ensureDatabase(): Promise<{ inMemory: boolean }> {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve({ inMemory: Boolean(memoryServer) });
  }
  connectionPromise ??= connectDatabase().catch((error) => {
    connectionPromise = null;
    throw error;
  });
  return connectionPromise;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionPromise = null;
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
