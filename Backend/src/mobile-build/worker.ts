import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuditModule } from 'src/common/audit/audit.module';
import {
  ApkToolchainService,
  ProcessTerminationError,
} from './apk-toolchain.service';
import { MobileBuildWorkerService } from './mobile-build-worker.service';
import { SourceSnapshotService } from './source-snapshot.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, AuditModule],
  providers: [
    SourceSnapshotService,
    ApkToolchainService,
    MobileBuildWorkerService,
  ],
})
class MobileBuildWorkerModule {}

let shutdownRequested = false;

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(
    MobileBuildWorkerModule,
    { logger: ['error', 'warn', 'log'] },
  );
  const worker = app.get(MobileBuildWorkerService);
  const shutdown = async () => {
    if (shutdownRequested) return;
    shutdownRequested = true;
    try {
      await worker.shutdown();
      await app.close();
      process.exit(0);
    } catch (error) {
      if (error instanceof ProcessTerminationError) {
        console.error(
          `${error.message}. Worker tetap hidup dengan lock tertahan sampai operator memastikan process tree berhenti.`,
        );
        setInterval(() => undefined, 1 << 30);
        return;
      }
      console.error(error instanceof Error ? error.message : error);
      await app.close().catch(() => undefined);
      process.exit(1);
    }
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
  await worker.bootstrap();
}

bootstrap().catch((error) => {
  if (shutdownRequested) return;
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
