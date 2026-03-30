import { Controller, Get, Param, UseGuards } from '@nestjs/common';
<<<<<<< HEAD
import { SekolahService } from './sekolah.service';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { JwtSekolahAuthGuard } from './common/guards/jwt-auth.guard';
=======
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';
import { SekolahService } from './sekolah.service';
>>>>>>> ba6a4122cae91aa45618c9b911f2e404ee5f6ddd

@Controller('sekolah')
export class SekolahController {
  constructor(private readonly sekolahService: SekolahService) {}

  @Get(':uuid/uuid_check')
  findOne(
    @Param('uuid', FindSekolahPipe)
    sekolah: {
      name: string;
      theme_path: string;
      description?: string;
      logo?: string;
      icon?: string;
      meta?: any;
    },
  ): {
    data: {
      title: string;
      theme_path: string;
      description?: string;
      logo?: string;
      icon?: string;
      meta?: any;
    };
  } {
    return {
      data: {
        title: sekolah.name,
        theme_path: sekolah.theme_path,
        description: sekolah.description,
        logo: sekolah.logo,
        icon: sekolah.icon,
        meta: sekolah.meta,
      },
    };
  }

  @Get(':uuid/dashboard')
  @UseGuards(JwtSekolahAuthGuard)
  async index() {
    return await this.sekolahService.index();
  }
}
