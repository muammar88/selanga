import { Module } from '@nestjs/common';
import { StrukturController } from './struktur.controller';
import { StrukturService } from './struktur.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [StrukturController],
  providers: [StrukturService],
})
export class StrukturModule {}
