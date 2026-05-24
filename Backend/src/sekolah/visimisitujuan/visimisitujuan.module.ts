import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { VisimisitujuanController } from './visimisitujuan.controller';
import { VisimisitujuanService } from './visimisitujuan.service';

@Module({
  imports: [PrismaModule],
  controllers: [VisimisitujuanController],
  providers: [VisimisitujuanService],
  exports: [VisimisitujuanService],
})
export class VisimisitujuanModule {}
