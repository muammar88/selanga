import { Controller, Get, Param } from '@nestjs/common';
import { SekolahService } from './sekolah.service';
import { FindSekolahPipe } from './pipes/sekolah-find.pipe';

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
    },
  ): {
    data: {
      title: string;
      theme_path: string;
      description?: string;
      logo?: string;
      icon?: string;
    };
  } {
    return {
      data: {
        title: sekolah.name,
        theme_path: sekolah.theme_path,
        description: sekolah.description,
        logo: sekolah.logo,
        icon: sekolah.icon,
      },
    };
  }
}
