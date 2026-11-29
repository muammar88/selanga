import { Global, Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdminAccessPolicyService } from './admin-access-policy.service';
import { AdminNavigationService } from './admin-navigation.service';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [AdminAccessPolicyService, AdminNavigationService],
  exports: [AdminAccessPolicyService, AdminNavigationService],
})
export class AdminAccessPolicyModule {}
