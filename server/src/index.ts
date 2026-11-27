import http from 'node:http';
import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/db';
import { initSocketServer } from './sockets';
import { startTimerScheduler } from './services/timerScheduler.service';

async function main() {
  await connectDatabase();
  const app = createApp();
  const server = http.createServer(app);
  initSocketServer(server);
  const timerInterval = startTimerScheduler();

  server.listen(env.port, () => {
    console.log('');
    console.log('  Campus Emergency & Safety Assistant API');
    console.log(`  Environment : ${env.nodeEnv}`);
    console.log(`  Listening   : http://localhost:${env.port}`);
    console.log(`  Health      : http://localhost:${env.port}/api/health`);
    if (!env.isProduction) {
      console.log('  Demo login  : student@campus.edu / Student@123');
    }
    console.log('');
  });

  const shutdown = async (signal: string) => {
    console.log(`\n[server] ${signal} received - shutting down`);
    clearInterval(timerInterval);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

main().catch((error) => {
  console.error('[server] Failed to start:', error);
  process.exit(1);
});
