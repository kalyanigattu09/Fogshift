import { seedDatabase } from './db';

async function main() {
  console.log('Seeding FogShift DynamoDB table...');
  await seedDatabase();
  console.log('Done! 12 employees, 6 shifts, and 5 fog delays seeded.');
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
