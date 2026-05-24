import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JalurPpdbController } from './jalur-ppdb.controller';
import { JalurPpdbService } from './jalur-ppdb.service';

@Module({
  imports: [PrismaModule],
  controllers: [JalurPpdbController],
  providers: [JalurPpdbService],
  exports: [JalurPpdbService],
})
export class JalurPpdbModule {}
