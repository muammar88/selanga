import { Module } from '@nestjs/common';
import { JabatanService } from './jabatan.service';
import { EmployeeJabatanController, JabatanController } from './jabatan.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [JabatanController, EmployeeJabatanController],
  providers: [JabatanService],
})
export class JabatanModule {}
