import { PrismaClient } from '@prisma/client';
import { resolve } from 'path';
import {
  copyValidatedLegacyPpdbFiles,
  inspectLegacyPpdbFiles,
} from '../src/public/ppdb/ppdb-legacy-migration';

const args = process.argv.slice(2);
const hasFlag = (flag: string) => args.includes(flag);
const argumentValue = (flag: string, fallback: string) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

async function main() {
  const sourceDirectory = resolve(
    argumentValue('--source-dir', resolve(process.cwd(), 'uploads', 'ppdb')),
  );
  const destinationDirectory = resolve(
    argumentValue(
      '--dest-dir',
      process.env.PPDB_PRIVATE_UPLOAD_DIR ||
        resolve(process.cwd(), 'private-uploads', 'ppdb'),
    ),
  );
  const apply = hasFlag('--apply');
  const confirmed = hasFlag('--confirm');

  if (apply && !confirmed) {
    throw new Error(
      'Apply mode requires --confirm after reviewing the dry-run report.',
    );
  }

  const prisma = new PrismaClient();
  try {
    const records = await prisma.pendaftarPpdb.findMany({
      select: {
        id: true,
        files: true,
      },
    });

    if (!apply) {
      const report = await inspectLegacyPpdbFiles(records, sourceDirectory);
      console.log(
        JSON.stringify(
          {
            mode: 'dry-run',
            sourceDirectory,
            destinationDirectory,
            ...report,
          },
          null,
          2,
        ),
      );
      process.exitCode = report.issues.length > 0 ? 2 : 0;
      return;
    }

    const report = await copyValidatedLegacyPpdbFiles(
      records,
      sourceDirectory,
      destinationDirectory,
    );

    console.log(
      JSON.stringify(
        {
          mode: 'apply',
          sourceDirectory,
          destinationDirectory,
          ...report,
          databaseUpdated: false,
          note: 'References are filename-only. Back up the database and both file roots before rollout.',
        },
        null,
        2,
      ),
    );

    if (report.issues.length > 0 || report.conflicts.length > 0) {
      process.exitCode = 2;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    JSON.stringify({
      error: error instanceof Error ? error.message : 'Migration failed',
    }),
  );
  process.exitCode = 1;
});
