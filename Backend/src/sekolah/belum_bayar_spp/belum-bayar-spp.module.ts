import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { BelumBayarSppController } from './belum-bayar-spp.controller';
import { BelumBayarSppService } from './belum-bayar-spp.service';

@Module({
  imports: [PrismaModule],
  controllers: [BelumBayarSppController],
  providers: [BelumBayarSppService],
})
export class BelumBayarSppModule {}
