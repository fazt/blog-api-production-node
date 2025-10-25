import { PrismaClient } from '@prisma/client';
import { execSync } from 'child_process';
import { beforeAll, afterAll, beforeEach } from 'vitest';

const prisma = new PrismaClient();

export async function setupTestDatabase() {
  // Push schema to test database
  execSync('npx prisma db push --skip-generate', {
    env: {
      ...process.env,
      DATABASE_URL: process.env.DATABASE_URL || 'file:./test.db',
    },
  });
}

export async function cleanDatabase() {
  const tables = await prisma.$queryRaw<Array<{ name: string }>>`
    SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name != '_prisma_migrations';
  `;

  for (const { name } of tables) {
    await prisma.$executeRawUnsafe(`DELETE FROM "${name}";`);
  }
}

export async function disconnectDatabase() {
  await prisma.$disconnect();
}

// Test lifecycle hooks
export function useTestDatabase() {
  beforeAll(async () => {
    await setupTestDatabase();
  });

  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });
}

export { prisma as testPrisma };
