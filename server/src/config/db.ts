import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env';

let memoryServer: MongoMemoryServer | null = null;

export async function connectDatabase(): Promise<{ inMemory: boolean }> {
  mongoose.set('strictQuery', true);

  if (env.mongoUri) {
    await mongoose.connect(env.mongoUri, { autoIndex: !env.isProduction });
    console.log('[db] Connected to MongoDB');
    return { inMemory: false };
  }

  memoryServer = await MongoMemoryServer.create();
  await mongoose.connect(memoryServer.getUri('campus_safety'));
  console.log('[db] MONGODB_URI not set - started in-memory MongoDB (development fallback)');
  console.log('[db] Data will be lost when the server stops. Set MONGODB_URI for persistence.');

  const { seedDemoData } = await import('../seed/seedData');
  await seedDemoData({ reset: false, quiet: true });
  return { inMemory: true };
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
