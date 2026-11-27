// Runs from Backend before reset when Windows has the generated engine open.
const fs = require('node:fs');

try {
  const { Prisma, PrismaClient } = require('@prisma/client');
  const readSchema = (path) => fs.readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  const current =
    Prisma.prismaVersion.client === require('@prisma/client/package.json').version &&
    Prisma.prismaVersion.client === require('prisma/package.json').version &&
    Prisma.prismaVersion.engine === require('@prisma/engines-version').enginesVersion &&
    readSchema('prisma/schema.prisma') === readSchema('node_modules/.prisma/client/schema.prisma');
  if (!current) throw new Error('Schema atau versi Prisma Client berbeda.');
  require('.prisma/client/query_engine-windows.dll.node');
  new PrismaClient(); // Verify client initialization without opening a database connection.
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
