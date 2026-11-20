import { PrismaClient } from '@prisma/client';
import siteSeed from '../seeds/site.seed';

async function main() {
  const prisma = new PrismaClient();
  try {
    await siteSeed(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('[seed:site] Gagal menyelaraskan Site.', error);
  process.exitCode = 1;
});
