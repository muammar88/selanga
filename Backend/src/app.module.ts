import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AdministratorModule } from './administrator/administrator.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UpdateProfileModule } from './update_profile/update_profile.module';

@Module({
  imports: [
    AdministratorModule,
    SekolahModule,
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    UpdateProfileModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
