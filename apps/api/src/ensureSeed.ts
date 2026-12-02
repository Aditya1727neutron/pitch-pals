import { prisma } from './lib/prisma.js';
import { seedDatabase } from './seed.js';

async function ensureSeeded() {
  const count = await prisma.user.count();
  if (count === 0) {
    console.log('Database is empty — running initial Pitch Pals seed...');
    await seedDatabase();
  } else {
    console.log(`Database already has ${count} users — skipping initial seed.`);
  }
}

ensureSeeded()
  .catch((err) => {
    console.error('Ensure seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
