import { connectDatabase, disconnectDatabase } from '../config/db';
import { seedDemoData } from '../seed/seedData';

async function run() {
  console.log('[seed] Connecting to database...');
  await connectDatabase();
  await seedDemoData({ reset: true });
  console.log('[seed] Done. Demo credentials are listed above.');
  await disconnectDatabase();
  process.exit(0);
}

run().catch((error) => {
  console.error('[seed] Failed:', error);
  process.exit(1);
});
