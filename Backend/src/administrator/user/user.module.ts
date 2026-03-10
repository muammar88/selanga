import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule], // WAJIB
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
