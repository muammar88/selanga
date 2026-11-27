import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdministratorRingkasanController } from './administrator-ringkasan.controller';
import { AdministratorRingkasanService } from './administrator-ringkasan.service';

@Module({
  imports: [PrismaModule],
  controllers: [AdministratorRingkasanController],
  providers: [AdministratorRingkasanService],
})
export class AdministratorRingkasanModule {}
